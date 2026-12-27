import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { getSocket } from '../lib/socket.js';
import { useAuth } from './AuthContext.jsx';
import { DEMO_NOTIFICATIONS } from '../data/demoNotifications.js';

const NotificationContext = createContext(null);
const STORAGE_KEY = 'econexa_notifications_v1';
const MAX_NOTIFICATIONS = 60;

function loadStoredNotifications() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEMO_NOTIFICATIONS.map((n) => ({ ...n }));
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEMO_NOTIFICATIONS.map((n) => ({ ...n }));
    }
    return parsed.filter((n) => n && typeof n.id === 'string' && typeof n.title === 'string');
  } catch {
    return DEMO_NOTIFICATIONS.map((n) => ({ ...n }));
  }
}

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState(loadStoredNotifications);
  const { pathname } = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications.slice(0, MAX_NOTIFICATIONS)));
    } catch {
      // Ignore storage errors safely
    }
  }, [notifications]);

  const addNotification = useCallback((entry) => {
    setNotifications((prev) => {
      // Deduplicate repeated alerts for the same entity & unresolved status within 10 minutes
      if (entry.dedupeKey) {
        const recent = prev.find(
          (n) =>
            n.dedupeKey === entry.dedupeKey &&
            !n.read &&
            Date.now() - new Date(n.timestamp).getTime() < 600000
        );
        if (recent) return prev;
      }
      const next = {
        id: entry.id || `live-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category: entry.category || 'actions',
        severity: entry.severity || 'info',
        title: entry.title,
        detail: entry.detail || '',
        timestamp: entry.timestamp || new Date().toISOString(),
        route: entry.route || '/',
        source: entry.source || 'live',
        dedupeKey: entry.dedupeKey,
        read: false,
      };
      // Keep unread critical alerts visible at the top among notifications
      const sevRank = { critical: 0, warning: 1, info: 2 };
      return [next, ...prev]
        .sort((a, b) => {
          if (!a.read && !b.read) {
            const diff = (sevRank[a.severity] ?? 2) - (sevRank[b.severity] ?? 2);
            if (diff !== 0) return diff;
          }
          return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
        })
        .slice(0, MAX_NOTIFICATIONS);
    });
  }, []);

  // Subscribe to live backend Socket.IO events
  useEffect(() => {
    const socket = getSocket();

    const onElec = (rec) =>
      addNotification({
        category: 'electricity',
        severity: rec?.is_unusual ? 'critical' : 'info',
        title: rec?.is_unusual
          ? `Spike Alert: ${rec?.department_code || 'Dept'} ${rec?.room_number || ''}`
          : `Electricity reading: ${rec?.room_number || 'Room'}`,
        detail: `${rec?.kwh_used ?? 0} kWh logged via live sensor.`,
        route: '/electricity',
        source: 'live',
        dedupeKey: `iot-e-${rec?.room_number}-${rec?.is_unusual}`,
      });

    const onWater = (rec) =>
      addNotification({
        category: 'water',
        severity: rec?.leakage_detected ? 'critical' : 'info',
        title: rec?.leakage_detected
          ? `Leakage Alert: ${rec?.tank_name || 'Tank'}`
          : `Water update: ${rec?.tank_name || 'Tank'}`,
        detail: `${rec?.tank_level_percent ?? 0}% level · ${rec?.liters_consumed ?? 0} L consumed.`,
        route: '/water',
        source: 'live',
        dedupeKey: `iot-w-${rec?.tank_name}-${rec?.leakage_detected}`,
      });

    const onWaste = (rec) =>
      addNotification({
        category: 'waste',
        severity: 'info',
        title: `Waste log updated (${rec?.department_code || 'Campus'})`,
        detail: `Wet ${rec?.wet_waste_kg ?? 0} kg · Dry ${rec?.dry_waste_kg ?? 0} kg.`,
        route: '/waste',
        source: 'live',
        dedupeKey: `iot-ws-${rec?.department_code}`,
      });

    const onLeakAlert = (alert) =>
      addNotification({
        category: 'water',
        severity: 'critical',
        title: `Live Leakage: ${alert?.tank_name || 'Tank'}`,
        detail: alert?.message || `${alert?.liters_wasted ?? 0} L wasted detected.`,
        route: '/water',
        source: 'live',
        dedupeKey: `sim-leak-${alert?.tank_name}`,
      });

    const onClassAlert = (alert) =>
      addNotification({
        category: 'electricity',
        severity: 'warning',
        title: `After-Hours Power: ${alert?.room_number || 'Classroom'}`,
        detail: alert?.message || 'Active power outside scheduled hours.',
        route: '/electricity',
        source: 'live',
        dedupeKey: `sim-cls-${alert?.room_number}`,
      });

    const onNewComplaint = (c) =>
      addNotification({
        category: 'actions',
        severity: c?.priority === 'critical' ? 'critical' : 'warning',
        title: `New Issue: ${c?.title || 'Complaint'}`,
        detail: `${c?.location || 'Campus'} · Reported via Actions module.`,
        route: '/actions',
        source: 'live',
        dedupeKey: `act-new-${c?.id}`,
      });

    const onActionUpdated = (c) =>
      addNotification({
        category: 'actions',
        severity: 'info',
        title: `Ticket #${c?.id || ''} → ${c?.status || 'Updated'}`,
        detail: `${c?.title || 'Complaint'} status updated.`,
        route: '/actions',
        source: 'live',
        dedupeKey: `act-upd-${c?.id}-${c?.status}`,
      });

    socket.on('iot:electricity', onElec);
    socket.on('iot:water', onWater);
    socket.on('iot:waste', onWaste);
    socket.on('water-leakage-alert', onLeakAlert);
    socket.on('classroom-power-alert', onClassAlert);
    socket.on('action:new_complaint', onNewComplaint);
    socket.on('action:updated', onActionUpdated);

    return () => {
      socket.off('iot:electricity', onElec);
      socket.off('iot:water', onWater);
      socket.off('iot:waste', onWaste);
      socket.off('water-leakage-alert', onLeakAlert);
      socket.off('classroom-power-alert', onClassAlert);
      socket.off('action:new_complaint', onNewComplaint);
      socket.off('action:updated', onActionUpdated);
    };
  }, [addNotification]);

  const markAsRead = useCallback((id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const resetDemoNotifications = useCallback(() => {
    setNotifications(DEMO_NOTIFICATIONS.map((n) => ({ ...n })));
  }, []);

  const activeSectionCategory = useMemo(() => {
    if (pathname.startsWith('/electricity')) return 'electricity';
    if (pathname.startsWith('/water')) return 'water';
    if (pathname.startsWith('/waste')) return 'waste';
    if (pathname.startsWith('/actions')) return 'actions';
    if (user?.role === 'electricity_admin') return 'electricity';
    if (user?.role === 'water_admin') return 'water';
    if (user?.role === 'waste_admin') return 'waste';
    return null; // Main Admin / Overview shows all notifications
  }, [pathname, user?.role]);

  const visibleNotifications = useMemo(() => {
    if (!activeSectionCategory) return notifications;
    return notifications.filter((n) => n.category === activeSectionCategory);
  }, [notifications, activeSectionCategory]);

  const unreadCount = useMemo(
    () => visibleNotifications.filter((n) => !n.read).length,
    [visibleNotifications]
  );

  return (
    <NotificationContext.Provider
      value={{
        notifications: visibleNotifications,
        allNotifications: notifications,
        activeSectionCategory,
        unreadCount,
        markAsRead,
        markAllAsRead,
        resetDemoNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used inside NotificationProvider');
  return ctx;
}
