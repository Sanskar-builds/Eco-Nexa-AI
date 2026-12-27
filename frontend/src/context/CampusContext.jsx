import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api.js';
import { getSocket } from '../lib/socket.js';

const CampusContext = createContext(null);
const DATA_SOURCE_STORAGE_KEY = 'econexa_data_source';

function readStoredDataSource() {
  try {
    const saved = localStorage.getItem(DATA_SOURCE_STORAGE_KEY);
    return saved === 'department' ? 'department' : 'demo';
  } catch {
    return 'demo';
  }
}

export function CampusProvider({ children }) {
  const [dataSource, setDataSourceState] = useState(readStoredDataSource);
  const [departmentDashboard, setDepartmentDashboard] = useState({
    source: 'department',
    hasData: false,
    records: [],
    overview: null,
    electricity: [],
    water: [],
    waste: [],
    leaderboard: [],
    impact: { records: [], totals: null },
  });
  const [departmentLoading, setDepartmentLoading] = useState(false);
  const [departmentError, setDepartmentError] = useState('');
  const [health, setHealth] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [overview, setOverview] = useState(null);
  const [backendOnline, setBackendOnline] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [liveEvents, setLiveEvents] = useState([]);
  // Live 10-second simulator streams from backend Socket.IO
  const [liveBins, setLiveBins] = useState([]);
  const [liveWaterTanks, setLiveWaterTanks] = useState([]);
  const [liveElectricityRooms, setLiveElectricityRooms] = useState([]);
  const [lastStreamAt, setLastStreamAt] = useState(null);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((title, message, tone = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [{ id, title, message, tone }, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const pushLiveEvent = useCallback((type, title, detail, tone = 'info') => {
    setLiveEvents((prev) =>
      [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type,
          title,
          detail,
          tone,
          at: new Date().toISOString(),
        },
        ...prev,
      ].slice(0, 12)
    );
  }, []);

  const setDataSource = useCallback((nextMode) => {
    const normalized = nextMode === 'department' ? 'department' : 'demo';
    setDataSourceState(normalized);
    try {
      localStorage.setItem(DATA_SOURCE_STORAGE_KEY, normalized);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleDataSource = useCallback(() => {
    setDataSourceState((prev) => {
      const next = prev === 'department' ? 'demo' : 'department';
      try {
        localStorage.setItem(DATA_SOURCE_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const refreshDepartmentData = useCallback(async (params = {}) => {
    setDepartmentLoading(true);
    setDepartmentError('');
    try {
      const res = await api.getDepartmentDashboard(params);
      if (res?.data) {
        setDepartmentDashboard(res.data);
      }
      return res?.data || null;
    } catch (err) {
      setDepartmentError(err.message || 'Unable to load department data');
      setDepartmentDashboard({
        source: 'department',
        hasData: false,
        records: [],
        overview: null,
        electricity: [],
        water: [],
        waste: [],
        leaderboard: [],
        impact: { records: [], totals: null },
      });
      return null;
    } finally {
      setDepartmentLoading(false);
    }
  }, []);

  const refreshCore = useCallback(async () => {
    try {
      const [h, d, o] = await Promise.all([
        api.health(),
        api.departments(),
        api.overview(),
      ]);
      setHealth(h);
      setDepartments(d.data || []);
      setOverview(o.data || null);
      setBackendOnline(true);
      return true;
    } catch {
      setBackendOnline(false);
      return false;
    }
  }, []);

  const triggerRefresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
    refreshDepartmentData();
    return refreshCore();
  }, [refreshCore, refreshDepartmentData]);

  useEffect(() => {
    refreshCore();
  }, [refreshCore]);

  useEffect(() => {
    if (dataSource === 'department') {
      refreshDepartmentData();
    }
  }, [dataSource, refreshDepartmentData]);

  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => setSocketConnected(true);
    const onDisconnect = () => setSocketConnected(false);

    const onElectricity = (rec) => {
      const tone = rec?.is_unusual ? 'warning' : 'success';
      const msg = `${rec?.department_code || 'Dept'} ${rec?.room_number}: ${rec?.kwh_used} kWh${
        rec?.is_unusual ? ' (Spike!)' : ''
      }`;
      pushToast('Electricity Update', msg, tone);
      pushLiveEvent('electricity', 'Electricity reading logged', msg, tone);
      triggerRefresh();
    };

    const onWater = (rec) => {
      const tone = rec?.leakage_detected ? 'danger' : 'info';
      const msg = `${rec?.tank_name} at ${rec?.tank_level_percent}% (${rec?.liters_consumed} L)${
        rec?.leakage_detected ? ' — Leakage Alert!' : ''
      }`;
      pushToast('Water Sensor Update', msg, tone);
      pushLiveEvent('water', 'Water telemetry received', msg, tone);
      triggerRefresh();
    };

    const onWaste = (rec) => {
      const msg = `${rec?.department_code || 'Dept'}: Wet ${rec?.wet_waste_kg} kg, Dry ${rec?.dry_waste_kg} kg, Recyclable ${rec?.recyclable_kg} kg`;
      pushToast('Waste Log Updated', msg, 'success');
      pushLiveEvent('waste', 'Waste segregation logged', msg, 'success');
      triggerRefresh();
    };

    const onNewComplaint = (c) => {
      const msg = `${c?.title} (${c?.location})`;
      pushToast('New Issue Reported', msg, 'warning');
      pushLiveEvent('action', 'New complaint submitted', msg, 'warning');
      triggerRefresh();
    };

    const onActionUpdated = (c) => {
      const msg = `#${c?.id} "${c?.title}" → ${c?.status}`;
      pushToast('Action Status Updated', msg, c?.status === 'Resolved' ? 'success' : 'info');
      pushLiveEvent('action', 'Complaint updated', msg, c?.status === 'Resolved' ? 'success' : 'info');
      triggerRefresh();
    };

    const onWasteLiveData = (bins) => {
      if (Array.isArray(bins)) {
        setLiveBins(bins);
        setLastStreamAt(new Date().toISOString());
      }
    };

    const onWaterLiveData = (tanks) => {
      if (Array.isArray(tanks)) {
        setLiveWaterTanks(tanks);
        setLastStreamAt(new Date().toISOString());
      }
    };

    const onElectricityLiveData = (rooms) => {
      if (Array.isArray(rooms)) {
        setLiveElectricityRooms(rooms);
        setLastStreamAt(new Date().toISOString());
      }
    };

    const onWaterLeakageAlert = (alert) => {
      pushLiveEvent(
        'water',
        `Leakage alert: ${alert?.tank_name || 'Tank'}`,
        alert?.message || `${alert?.liters_wasted || 0} L wasted`,
        'danger'
      );
    };

    const onClassroomPowerAlert = (alert) => {
      pushLiveEvent(
        'electricity',
        `Classroom alert: ${alert?.room_number || 'Room'}`,
        alert?.message || 'Power active outside schedule',
        'warning'
      );
    };

    const onDepartmentDataUpdated = (payload) => {
      const rec = payload?.record;
      const msg = rec
        ? `${rec.department_code || 'Dept'} (${rec.week_start} → ${rec.week_end}) ${payload.action || 'updated'}`
        : 'Department weekly submission updated';
      pushToast('Department Data Updated', msg, 'success');
      pushLiveEvent('department', 'Weekly department submission', msg, 'success');
      refreshDepartmentData();
      setRefreshTick((t) => t + 1);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('iot:electricity', onElectricity);
    socket.on('iot:water', onWater);
    socket.on('iot:waste', onWaste);
    socket.on('waste-live-data', onWasteLiveData);
    socket.on('water-live-data', onWaterLiveData);
    socket.on('electricity-live-data', onElectricityLiveData);
    socket.on('water-leakage-alert', onWaterLeakageAlert);
    socket.on('classroom-power-alert', onClassroomPowerAlert);
    socket.on('action:new_complaint', onNewComplaint);
    socket.on('action:updated', onActionUpdated);
    socket.on('department_data:updated', onDepartmentDataUpdated);

    if (socket.connected) setSocketConnected(true);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('iot:electricity', onElectricity);
      socket.off('iot:water', onWater);
      socket.off('iot:waste', onWaste);
      socket.off('waste-live-data', onWasteLiveData);
      socket.off('water-live-data', onWaterLiveData);
      socket.off('electricity-live-data', onElectricityLiveData);
      socket.off('water-leakage-alert', onWaterLeakageAlert);
      socket.off('classroom-power-alert', onClassroomPowerAlert);
      socket.off('action:new_complaint', onNewComplaint);
      socket.off('action:updated', onActionUpdated);
      socket.off('department_data:updated', onDepartmentDataUpdated);
    };
  }, [pushToast, pushLiveEvent, triggerRefresh, refreshDepartmentData]);

  return (
    <CampusContext.Provider
      value={{
        dataSource,
        isDepartmentMode: dataSource === 'department',
        setDataSource,
        toggleDataSource,
        departmentDashboard,
        departmentLoading,
        departmentError,
        refreshDepartmentData,
        health,
        departments,
        overview,
        backendOnline,
        socketConnected,
        refreshTick,
        liveEvents,
        liveBins,
        liveWaterTanks,
        liveElectricityRooms,
        lastStreamAt,
        toasts,
        dismissToast,
        pushToast,
        triggerRefresh,
      }}
    >
      {children}
    </CampusContext.Provider>
  );
}

export function useCampus() {
  const ctx = useContext(CampusContext);
  if (!ctx) throw new Error('useCampus must be used inside CampusProvider');
  return ctx;
}
