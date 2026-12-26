import { ResponsiveContainer } from 'recharts';
import { Card, CardHeader } from './Card.jsx';
import { LoadingState, EmptyState } from './EmptyState.jsx';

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
  className = '',
  children,
}) {
  return (
    <Card className={className}>
      <CardHeader
        title={title}
        subtitle={subtitle}
        icon={icon}
        iconTone={iconTone}
        action={action}
      />

      {loading ? (
        <LoadingState label="Loading chart data..." />
      ) : isEmpty ? (
        <EmptyState
          icon={emptyIcon || icon}
          title={emptyTitle}
          description={emptyDescription}
        />
      ) : (
        <>
          <div style={{ height }} className="w-full">
            <ResponsiveContainer width="100%" height="100%">
              {children}
            </ResponsiveContainer>
          </div>
          {footer && <div className="mt-3">{footer}</div>}
        </>
      )}
    </Card>
  );
}
