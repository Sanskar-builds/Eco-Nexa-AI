import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Sparkles,
  Zap,
  Droplets,
  Recycle,
  CheckCircle2,
  RotateCcw,
  Filter,
  History,
} from 'lucide-react';
import { Card, CardHeader } from '../ui/Card.jsx';
import { Badge } from '../ui/Badge.jsx';
import { LoadingState, EmptyState } from '../ui/EmptyState.jsx';
import { cn } from '../../lib/utils.js';

const SEVERITY_TONE = {
  Critical: 'rose',
  High: 'amber',
  Medium: 'sky',
};

const TYPE_META = {
  electricity: { label: 'Electricity', icon: Zap, tone: 'amber' },
  water: { label: 'Water Leakage', icon: Droplets, tone: 'rose' },
  waste: { label: 'Waste Anomaly', icon: Recycle, tone: 'emerald' },
};

export function UnusualConsumptionAlertsPanel({
  alerts = [],
  reviewedMap = {},
  onMarkReviewed,
  onReopen,
  loading = false,
  compact = false,
}) {
  const [viewTab, setViewTab] = useState('active'); // 'active' | 'history'
  const [deptFilter, setDeptFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Unique departments from real backend alerts only
  const deptOptions = useMemo(
    () => Array.from(new Set(alerts.map((a) => a.department).filter(Boolean))).sort(),
    [alerts]
  );

  const activeAlerts = useMemo(
    () => alerts.filter((a) => !reviewedMap[a.id]),
    [alerts, reviewedMap]
  );

  const historyAlerts = useMemo(
    () => alerts.filter((a) => Boolean(reviewedMap[a.id])),
    [alerts, reviewedMap]
  );

  const applyFilters = (list) =>
    list.filter((a) => {
      if (deptFilter && a.department !== deptFilter) return false;
      if (typeFilter && a.type !== typeFilter) return false;
      if (dateFilter && a.date && !String(a.date).startsWith(dateFilter)) return false;
      if (dateFilter && !a.date) return false;
      return true;
    });

  const shownAlerts = applyFilters(viewTab === 'active' ? activeAlerts : historyAlerts);
  const wasteAlertCount = activeAlerts.filter((a) => a.type === 'waste').length;

  return (
    <Card className="flex flex-col h-full space-y-4">
      <div className="space-y-3">
        <CardHeader
          title="Unusual Consumption & Anomaly Alerts"
          subtitle="Strictly real alerts received from backend APIs — zero invented anomalies"
          icon={AlertTriangle}
          iconTone="rose"
          action={
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={activeAlerts.length > 0 ? 'rose' : 'emerald'} dot>
                {activeAlerts.length} Active
              </Badge>
              <Badge tone="slate">
                {historyAlerts.length} Reviewed
              </Badge>
            </div>
          }
        />

        {/* Tabs: Active vs Alert History */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl border border-[#D4DDD8] bg-[#F5F7F6] p-0.5">
            <button
              type="button"
              onClick={() => setViewTab('active')}
              className={cn(
                'inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-bold transition-colors',
                viewTab === 'active'
                  ? 'bg-[#1B4332] text-white'
                  : 'text-[#4B5D55] hover:text-[#12211B]'
              )}
            >
              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
              Active ({activeAlerts.length})
            </button>
            <button
              type="button"
              onClick={() => setViewTab('history')}
              className={cn(
                'inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-bold transition-colors',
                viewTab === 'history'
                  ? 'bg-[#1B4332] text-white'
                  : 'text-[#4B5D55] hover:text-[#12211B]'
              )}
            >
              <History className="w-3 h-3" aria-hidden="true" />
              Alert History ({historyAlerts.length})
            </button>
          </div>

          {!compact && (
            <span className="text-[11px] text-[#61736B]">
              Waste anomalies from backend: <strong>{wasteAlertCount}</strong>
            </span>
          )}
        </div>

        {/* Date, Department & Stream Filters */}
        {!compact && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E3E8E5] bg-[#F8FAF9] p-2.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1B4332]">
              <Filter className="w-3 h-3" /> Filters
            </span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter alerts by type"
              className="rounded-lg border border-[#D4DDD8] bg-white px-2.5 py-1 text-xs text-[#12211B]"
            >
              <option value="">All Streams</option>
              <option value="electricity">Electricity</option>
              <option value="water">Water Leakage</option>
              <option value="waste">Waste</option>
            </select>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              aria-label="Filter alerts by department"
              className="rounded-lg border border-[#D4DDD8] bg-white px-2.5 py-1 text-xs text-[#12211B]"
            >
              <option value="">All Departments</option>
              {deptOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter alerts by date"
              className="rounded-lg border border-[#D4DDD8] bg-white px-2.5 py-1 text-xs text-[#12211B]"
            />
            {(deptFilter || typeFilter || dateFilter) && (
              <button
                type="button"
                onClick={() => {
                  setDeptFilter('');
                  setTypeFilter('');
                  setDateFilter('');
                }}
                className="text-[11px] font-bold text-[#1B4332] hover:underline ml-auto"
              >
                Reset
              </button>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <LoadingState label="Checking backend anomalies..." />
      ) : shownAlerts.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title={
            viewTab === 'active'
              ? typeFilter === 'waste'
                ? 'No unusual waste alerts reported by backend'
                : 'No matching active alerts'
              : 'No reviewed alerts in history yet'
          }
          description={
            viewTab === 'active'
              ? 'Only real anomalies returned by backend endpoints appear here. Mark active alerts as reviewed to archive them.'
              : 'Click "Mark as Reviewed" on any active alert to record it in history.'
          }
        />
      ) : (
        <div className="space-y-3 flex-1 overflow-y-auto pr-0.5">
          {shownAlerts.map((u) => {
            const meta = TYPE_META[u.type] || TYPE_META.electricity;
            const TypeIcon = meta.icon;
            const reviewedAt = reviewedMap[u.id];
            const isReviewed = Boolean(reviewedAt);

            return (
              <div
                key={u.id}
                className={cn(
                  'rounded-2xl border p-3.5 space-y-2 transition-colors',
                  isReviewed
                    ? 'bg-[#F8FAF9] border-[#E3E8E5]'
                    : u.severity === 'Critical'
                    ? 'bg-rose-50/70 border-rose-200'
                    : u.type === 'water'
                    ? 'bg-rose-50/70 border-rose-200'
                    : u.type === 'waste'
                    ? 'bg-[#EEF9F0]/60 border-[#B7E4C7]'
                    : 'bg-amber-50/70 border-amber-200'
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <TypeIcon className="w-3.5 h-3.5 shrink-0 text-[#1B4332]" aria-hidden="true" />
                      <span className="text-xs font-bold text-[#12211B]">{u.title}</span>
                      <Badge tone={SEVERITY_TONE[u.severity] || 'slate'} className="!py-0 !px-1.5 !text-[10px]">
                        {u.severity}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-[#54675F] mt-0.5">
                      {u.location} {u.date ? `· ${u.date}` : ''}
                    </p>
                  </div>
                  <Badge tone={meta.tone} className="!py-0.5 !px-2 !text-[10px]">
                    {meta.label}
                  </Badge>
                </div>

                <p className="text-xs text-[#2E4038] leading-snug">{u.detail}</p>

                {u.suggestedAction && (
                  <p className="text-[11px] text-[#4B5D55]">
                    <strong className="text-[#12211B]">Suggested action:</strong> {u.suggestedAction}
                  </p>
                )}

                <div className="pt-2 border-t border-black/5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-mono text-[#73857D]">
                      {u.sourceEndpoint || 'Backend API'}
                    </span>
                    <Link
                      to={u.actionRoute || '/actions'}
                      className="inline-flex items-center gap-1 font-bold text-[#1B4332] hover:underline"
                    >
                      Inspect <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </Link>
                  </div>

                  {isReviewed ? (
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-[#61736B]">
                        Reviewed {new Date(reviewedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {onReopen && (
                        <button
                          type="button"
                          onClick={() => onReopen(u.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#D4DDD8] bg-white px-2 py-0.5 text-[10.5px] font-bold text-[#2E4038] hover:bg-[#EEF9F0]"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Reopen
                        </button>
                      )}
                    </div>
                  ) : (
                    onMarkReviewed && (
                      <button
                        type="button"
                        onClick={() => onMarkReviewed(u.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1B4332] hover:bg-[#133124] px-2.5 py-1 text-[10.5px] font-bold text-white transition-colors"
                      >
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        Mark as Reviewed
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
