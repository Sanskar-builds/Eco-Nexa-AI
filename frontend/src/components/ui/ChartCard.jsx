import { ResponsiveContainer } from 'recharts';
import { Card, CardHeader } from './Card.jsx';
import { EmptyState } from './EmptyState.jsx';

export const RESOURCE_CHART_COLORS = {
  electricity: '#D97706',
  water: '#3B82F6',
  waste: '#7C3AED',
  comparison: '#64748B',
  danger: '#E11D48',
};

const PERIODS = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
];

export function ChartCard({
  title,
  subtitle,
  icon,
  iconTone = 'emerald',
  action,
  height = 280,
  loading = false,
  isEmpty = false,
  emptyTitle = 'No chart data yet',
  emptyDescription = 'Data will appear here once readings are recorded.',
  emptyIcon,
  footer,
  fillHeight = false,
  className = '',
  period,
  onPeriodChange,
  compare = false,
  onCompareChange,
  children,
}) {
  return (
    <Card className={`${fillHeight ? 'flex flex-col h-full min-h-0' : ''} ${className}`}>
      <CardHeader
        title={title}
        subtitle={subtitle}
        icon={icon}
        iconTone={iconTone}
        action={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {onPeriodChange && (
              <div className="inline-flex rounded-lg border border-[#34344A] bg-[#151525] p-0.5" role="group" aria-label={`${title} time range`}>
                {PERIODS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={period === item.id}
                    onClick={() => onPeriodChange(item.id)}
                    className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-colors ${period === item.id ? 'bg-[#7C3AED] text-white' : 'text-[#94A3B8] hover:bg-white'}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
            {onCompareChange && (
              <label className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#94A3B8] whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={compare}
                  onChange={(event) => onCompareChange(event.target.checked)}
                  className="accent-[#7C3AED]"
                />
                Previous period
              </label>
            )}
            {action}
          </div>
        }
      />

      {loading ? (
        <div className="h-[210px] w-full rounded-xl border border-[#25253A] bg-[#151525] p-4 animate-pulse" role="status" aria-label={`Loading ${title} chart`}>
          <div className="flex h-full items-end gap-3 border-b border-l border-[#25253A] px-3 pb-0">
            {[38, 62, 46, 78, 55, 88, 68, 48].map((height, index) => (
              <span key={index} className="flex-1 rounded-t-md bg-[#29293E]" style={{ height: `${height}%` }} />
            ))}
          </div>
        </div>
      ) : isEmpty ? (
        <EmptyState
          icon={emptyIcon || icon}
          title={emptyTitle}
          description={emptyDescription}
        />
      ) : (
        <>
          <div
            style={fillHeight ? undefined : { height }}
            className={fillHeight ? 'w-full flex-1 min-h-[150px]' : 'w-full'}
            role="group"
            data-chart-stage="illumination-ready"
            aria-label={[title, subtitle].filter(Boolean).join('. ')}
          >
            <ResponsiveContainer width="100%" height="100%">
              {children}
            </ResponsiveContainer>
          </div>
          {footer && <div className="mt-3 shrink-0">{footer}</div>}
        </>
      )}
    </Card>
  );
}
