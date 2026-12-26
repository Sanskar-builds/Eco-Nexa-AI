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
  fillHeight = false,
  className = '',
  children,
}) {
  return (
    <Card className={`${fillHeight ? 'flex flex-col h-full min-h-0' : ''} ${className}`}>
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
          <div
            style={fillHeight ? undefined : { height }}
            className={fillHeight ? 'w-full flex-1 min-h-[150px]' : 'w-full'}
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
