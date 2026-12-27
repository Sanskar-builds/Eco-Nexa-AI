import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api.js';
import { getSocket } from '../lib/socket.js';

const CampusContext = createContext(null);

export function CampusProvider({ children }) {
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
    return refreshCore();
  }, [refreshCore]);

  useEffect(() => {
    refreshCore();
  }, [refreshCore]);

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
    };
  }, [pushToast, pushLiveEvent, triggerRefresh]);

  return (
    <CampusContext.Provider
      value={{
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
