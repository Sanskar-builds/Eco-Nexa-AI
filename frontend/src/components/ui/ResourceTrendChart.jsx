import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartCard } from './ChartCard.jsx';
import { SeriesFilterBar, toggleIndependentSelection } from './SeriesFilterBar.jsx';

function parseDate(value) {
  if (!value) return null;
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function startOfWeek(date) {
  const result = new Date(date);
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7));
  result.setHours(12, 0, 0, 0);
  return result;
}

function addMonths(date, amount) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1, 12);
}

function makeBuckets(anchor, period) {
  const count = period === 'daily' ? 7 : period === 'weekly' ? 4 : 6;
  if (period === 'daily') {
    return Array.from({ length: count }, (_, index) => {
      const current = new Date(anchor);
      current.setDate(current.getDate() - (count - index - 1));
      const previous = new Date(current);
      previous.setDate(previous.getDate() - count);
      return {
        label: current.toLocaleDateString('en', { weekday: 'short', day: 'numeric' }),
        start: current,
        end: new Date(current.getFullYear(), current.getMonth(), current.getDate() + 1, 12),
        previousStart: previous,
        previousEnd: new Date(previous.getFullYear(), previous.getMonth(), previous.getDate() + 1, 12),
      };
    });
  }
  if (period === 'weekly') {
    const latestWeek = startOfWeek(anchor);
    return Array.from({ length: count }, (_, index) => {
      const start = new Date(latestWeek);
      start.setDate(start.getDate() - (count - index - 1) * 7);
      const previousStart = new Date(start);
      previousStart.setDate(previousStart.getDate() - count * 7);
      const end = new Date(start);
      end.setDate(end.getDate() + 7);
      const previousEnd = new Date(previousStart);
      previousEnd.setDate(previousEnd.getDate() + 7);
      return { label: `Week ${index + 1}`, start, end, previousStart, previousEnd };
    });
  }
  const latestMonth = new Date(anchor.getFullYear(), anchor.getMonth(), 1, 12);
  return Array.from({ length: count }, (_, index) => {
    const start = addMonths(latestMonth, index - count + 1);
    const previousStart = addMonths(start, -count);
    return {
      label: start.toLocaleDateString('en', { month: 'short', year: '2-digit' }),
      start,
      end: addMonths(start, 1),
      previousStart,
      previousEnd: addMonths(previousStart, 1),
    };
  });
}

export function ResourceTrendChart({
  title,
  subtitle,
  icon,
  rows,
  dateKey = 'record_date',
  metrics,
  loading = false,
  height = 270,
  emptyDescription = 'Add timestamped readings to build a trend.',
}) {
  const [period, setPeriod] = useState('weekly');
  const [compare, setCompare] = useState(false);
  const allMetricKeys = useMemo(() => metrics.map((m) => m.key), [metrics]);
  const [selectedKeys, setSelectedKeys] = useState(() => metrics.map((m) => m.key));
  const activeMetrics = useMemo(() => {
    const valid = selectedKeys.filter((k) => allMetricKeys.includes(k));
    const useKeys = valid.length > 0 ? valid : allMetricKeys;
    return metrics.filter((m) => useKeys.includes(m.key));
  }, [metrics, selectedKeys, allMetricKeys]);
  const handleSelectSeries = (id, event) => {
    setSelectedKeys((prev) => toggleIndependentSelection(prev, id, allMetricKeys, event));
  };
  const datedRows = useMemo(
    () => (rows || []).map((row) => ({ row, date: parseDate(row[dateKey]) })).filter((item) => item.date),
    [rows, dateKey]
  );
  const data = useMemo(() => {
    if (!datedRows.length) return [];
    const anchor = datedRows.reduce((latest, item) => (item.date > latest ? item.date : latest), datedRows[0].date);
    return makeBuckets(anchor, period).map((bucket) => {
      const output = { label: bucket.label };
      metrics.forEach((metric) => {
        output[metric.key] = datedRows
          .filter(({ date }) => date >= bucket.start && date < bucket.end)
          .reduce((sum, { row }) => sum + Number(row[metric.key] || 0), 0);
        if (compare) {
          const previous = datedRows
            .filter(({ date }) => date >= bucket.previousStart && date < bucket.previousEnd)
            .reduce((sum, { row }) => sum + Number(row[metric.key] || 0), 0);
          output[`${metric.key}Previous`] = previous || null;
        }
      });
      return output;
    });
  }, [datedRows, period, compare, metrics]);

  return (
    <ChartCard
      title={title}
      subtitle={subtitle}
      icon={icon}
      height={height}
      loading={loading}
      isEmpty={!datedRows.length}
      emptyTitle="No dated readings available"
      emptyDescription={emptyDescription}
      period={period}
      onPeriodChange={setPeriod}
      compare={compare}
      onCompareChange={setCompare}
      footer={
        metrics.length > 1 ? (
          <SeriesFilterBar
            items={metrics.map((m) => ({ id: m.key, label: m.label, color: m.color }))}
            selectedIds={activeMetrics.map((m) => m.key)}
            onSelect={handleSelectSeries}
            allLabel="All Series"
          />
        ) : undefined
      }
    >
      <BarChart data={data} barGap={4} accessibilityLayer>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(130, 146, 158, 0.14)" vertical={false} />
        <XAxis dataKey="label" tick={{ fill: '#82929E', fontSize: 11 }} axisLine={{ stroke: '#1B2933' }} tickLine={false} />
        <YAxis tick={{ fill: '#82929E', fontSize: 10.5 }} axisLine={false} tickLine={false} />
        <Tooltip
          cursor={{ fill: 'rgba(0, 229, 255, 0.08)' }}
          contentStyle={{ borderRadius: 12, border: '1px solid rgba(0, 229, 255, 0.35)', fontSize: 12 }}
        />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        {activeMetrics.map((metric) => (
          <Bar key={metric.key} dataKey={metric.key} name={metric.label} fill={metric.color} radius={[5, 5, 0, 0]} maxBarSize={28} />
        ))}
        {compare && activeMetrics.map((metric) => (
          <Bar key={`${metric.key}-previous`} dataKey={`${metric.key}Previous`} name={`${metric.label} · previous`} fill={metric.previousColor || '#64748B'} fillOpacity={0.6} radius={[4, 4, 0, 0]} maxBarSize={18} />
        ))}
      </BarChart>
    </ChartCard>
  );
}
