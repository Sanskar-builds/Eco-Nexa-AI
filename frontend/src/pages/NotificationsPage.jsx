import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Zap,
  Droplets,
  Recycle,
  ClipboardCheck,
  CheckCheck,
  Check,
  ArrowRight,
  RotateCcw,
  AlertOctagon,
  Radio,
  FlaskConical,
  History,
  Inbox,
} from 'lucide-react';
import { useNotifications } from '../context/NotificationContext.jsx';
import { useCampus } from '../context/CampusContext.jsx';
import { NOTIFICATION_CATEGORIES } from '../data/demoNotifications.js';
import { formatDateTime } from '../lib/format.js';
import { Card } from '../components/ui/Card.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { EmptyState, secondaryBtnClass } from '../components/ui/EmptyState.jsx';
import { cn } from '../lib/utils.js';

const CATEGORY_META = {
  electricity: { label: 'Electricity', icon: Zap, boxCls: 'bg-amber-50 text-amber-700 border-amber-200' },
  water: { label: 'Water', icon: Droplets, boxCls: 'bg-sky-50 text-sky-700 border-sky-200' },
  waste: { label: 'Waste', icon: Recycle, boxCls: 'bg-[#211A35] text-[#7C3AED] border-[#A78BFA]' },
  actions: { label: 'Actions', icon: ClipboardCheck, boxCls: 'bg-violet-50 text-violet-700 border-violet-200' },
};

const SEVERITY_TONE = {
  critical: 'rose',
  warning: 'amber',
  info: 'emerald',
};

export function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    resetDemoNotifications,
  } = useNotifications();
  const { socketConnected, pushToast } = useCampus();

  const [category, setCategory] = useState('all');
  const [severity, setSeverity] = useState('');
  const [viewTab, setViewTab] = useState('all'); // 'all' | 'unread' | 'history'

  const criticalCount = useMemo(
    () => notifications.filter((n) => n.severity === 'critical' && !n.read).length,
    [notifications]
  );
  const liveCount = useMemo(
    () => notifications.filter((n) => n.source === 'live').length,
    [notifications]
  );
  const readCount = notifications.length - unreadCount;

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (category !== 'all' && n.category !== category) return false;
      if (severity && n.severity !== severity) return false;
      if (viewTab === 'unread' && n.read) return false;
      if (viewTab === 'history' && !n.read) return false;
      return true;
    });
  }, [notifications, category, severity, viewTab]);

  return (
    <div className="space-y-6 min-w-0 max-w-full overflow-x-clip">
      {/* Live Socket + Demo Status Bar */}
      <div className="rounded-2xl border border-[#A78BFA] bg-[#211A35] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#7C3AED]">
          <Badge tone={socketConnected ? 'emerald' : 'slate'} dot>
            <Radio className="w-3 h-3" />
            {socketConnected ? 'Socket.IO Live Connected' : 'Socket.IO Offline'}
          </Badge>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-300 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
            <FlaskConical className="w-3 h-3" /> Demo Seeded + Live Events
          </span>
          <span className="font-medium">
            Demo notifications fill the inbox until dedicated backend persistence APIs are added; live Socket.IO events merge automatically.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              markAllAsRead();
              pushToast('All Read', 'All notifications moved to Alert History.', 'success');
            }}
            disabled={unreadCount === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#7C3AED] hover:bg-[#5B21B6] disabled:opacity-45 px-3.5 py-2 text-xs font-bold text-white transition-colors"
          >
            <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
            Mark All as Read
          </button>
          <button
            type="button"
            onClick={() => {
              resetDemoNotifications();
              pushToast('Reset Complete', 'Demo notifications restored.', 'info');
            }}
            className={secondaryBtnClass}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Demo
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Notifications"
          value={notifications.length}
          icon={Bell}
          tone="emerald"
          sublabel={`${readCount} archived in history`}
        />
        <StatCard
          label="Unread Alerts"
          value={unreadCount}
          icon={Inbox}
          tone={unreadCount > 0 ? 'amber' : 'emerald'}
          sublabel="Requires review"
        />
        <StatCard
          label="Critical Unread"
          value={criticalCount}
          icon={AlertOctagon}
          tone={criticalCount > 0 ? 'rose' : 'emerald'}
          sublabel="Spikes & water leakages"
        />
        <StatCard
          label="Live Socket.IO Events"
          value={liveCount}
          icon={Radio}
          tone="sky"
          sublabel="Received in real time"
        />
      </div>

      {/* Tabs + Category & Severity Filters */}
      <Card padding="p-4" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Inbox / Unread / Alert History Tabs */}
          <div className="inline-flex rounded-xl border border-[#34344A] bg-[#0B0B14] p-0.5">
            {[
              { id: 'all', label: `All (${notifications.length})`, icon: Bell },
              { id: 'unread', label: `Unread (${unreadCount})`, icon: Inbox },
              { id: 'history', label: `Alert History (${readCount})`, icon: History },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setViewTab(t.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors',
                    viewTab === t.id
                      ? 'bg-[#7C3AED] text-white'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  )}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            aria-label="Filter by severity"
            className="rounded-xl border border-[#34344A] bg-white px-3 py-1.5 text-xs font-semibold text-[#F8FAFC]"
          >
            <option value="">All Severities</option>
            <option value="critical">Critical</option>
            <option value="warning">Warning</option>
            <option value="info">Info</option>
          </select>
        </div>

        {/* Category Filter Chips: All, Electricity, Water, Waste, Actions */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {NOTIFICATION_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={cn(
                  'rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors',
                  active
                    ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                    : 'bg-white text-[#94A3B8] border-[#34344A] hover:border-[#7C3AED] hover:bg-[#211A35]'
                )}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Notification Feed */}
      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={Bell}
            title="No notifications match filters"
            description="Adjust the tab, category, or severity filter to inspect other alerts."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => {
            const meta = CATEGORY_META[n.category] || CATEGORY_META.actions;
            const Icon = meta.icon;
            return (
              <Card
                key={n.id}
                padding="p-4"
                className={cn(
                  'flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors',
                  !n.read && n.severity === 'critical'
                    ? '!border-rose-300 bg-rose-50/45'
                    : !n.read
                    ? '!border-[#C4B5FD] bg-[#211A35]/45'
                    : ''
                )}
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <span className={cn('w-10 h-10 rounded-xl border flex items-center justify-center shrink-0', meta.boxCls)}>
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!n.read && (
                        <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" aria-label="Unread" />
                      )}
                      <h3 className={cn('text-sm', n.read ? 'font-semibold text-[#94A3B8]' : 'font-bold text-[#F8FAFC]')}>
                        {n.title}
                      </h3>
                      <Badge tone={SEVERITY_TONE[n.severity] || 'slate'} className="capitalize">
                        {n.severity}
                      </Badge>
                      <Badge tone="slate">{meta.label}</Badge>
                      <Badge tone={n.source === 'live' ? 'emerald' : 'amber'}>
                        {n.source === 'live' ? 'LIVE' : 'DEMO'}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">{n.detail}</p>
                    <p className="text-[11px] text-[#94A3B8] tabular-nums">
                      {formatDateTime(n.timestamp)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => markAsRead(n.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#A78BFA] bg-white hover:bg-[#211A35] px-3 py-1.5 text-xs font-bold text-[#7C3AED] transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Mark as Read
                    </button>
                  )}
                  <Link
                    to={n.route || '/'}
                    onClick={() => {
                      if (!n.read) markAsRead(n.id);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#7C3AED] hover:bg-[#5B21B6] px-3 py-1.5 text-xs font-bold text-white transition-colors"
                  >
                    Open <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
