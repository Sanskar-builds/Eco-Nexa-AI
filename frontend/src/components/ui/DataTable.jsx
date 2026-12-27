import { Card, CardHeader } from './Card.jsx';
import { LoadingState, EmptyState } from './EmptyState.jsx';

export function DataTable({
  title,
  subtitle,
  icon,
  iconTone = 'emerald',
  action,
  columns = [],
  rows = [],
  keyField = 'id',
  loading = false,
  emptyIcon,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your filters or add a new entry.',
  rowClassName,
  fillHeight = false,
  className = '',
}) {
  return (
    <Card className={`min-w-0 max-w-full ${fillHeight ? 'flex flex-col h-full min-h-0' : ''} ${className}`}>
      {(title || subtitle || action) && (
        <CardHeader
          title={title}
          subtitle={subtitle}
          icon={icon}
          iconTone={iconTone}
          action={action}
        />
      )}

      {loading ? (
        <LoadingState label="Loading records..." />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={emptyIcon || icon}
          title={emptyTitle}
          description={emptyDescription}
        />
      ) : (
        <div className={`overflow-auto -mx-5 px-5 ${fillHeight ? 'flex-1 min-h-0' : ''}`}>
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-[#1B1B30] border-y border-[#29293E] text-left text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                {columns.map((col, idx) => (
                  <th
                    key={col.key || idx}
                    className={`py-2.5 px-3 whitespace-nowrap ${
                      col.align === 'right'
                        ? 'text-right'
                        : col.align === 'center'
                        ? 'text-center'
                        : 'text-left'
                    } ${col.headerClassName || ''}`}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25253A]">
              {rows.map((row, rowIndex) => {
                const key = row[keyField] ?? rowIndex;
                const extraRowClass = rowClassName
                  ? rowClassName(row)
                  : 'hover:bg-[#151525]';
                return (
                  <tr
                    key={key}
                    className={`transition-colors ${extraRowClass}`}
                  >
                    {columns.map((col, colIndex) => (
                      <td
                        key={col.key || colIndex}
                        className={`py-3 px-3 ${
                          col.align === 'right'
                            ? 'text-right'
                            : col.align === 'center'
                            ? 'text-center'
                            : 'text-left'
                        } ${col.cellClassName || ''}`}
                      >
                        {col.render ? col.render(row, rowIndex) : row[col.key]}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
