import { useMemo } from 'react';
import { Layers, RefreshCw } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext.jsx';
import { formatNumber } from '../../lib/format.js';
import { ChartCard } from '../ui/ChartCard.jsx';
import { secondaryBtnClass } from '../ui/EmptyState.jsx';

export function CombinedResourceAnalysisPanel({
  electricityRows = [],
  waterRows = [],
  wasteRows = [],
  loading = false,
  onRetry,
}) {
  const { isDark } = useTheme();

  const combinedByDept = useMemo(() => {
    const map = new Map();
    const ensure = (code) => {
      if (!map.has(code)) {
        map.set(code, { dept: code, electricity: 0, waterScaled: 0, waste: 0 });
      }
      return map.get(code);
    };
    electricityRows.forEach((r) => {
      const e = ensure(r.department_code || `Dept-${r.department_id}`);
      e.electricity = +(e.electricity + Number(r.kwh_used || 0)).toFixed(1);
    });
    waterRows.forEach((r) => {
      const e = ensure(r.department_code || `Dept-${r.department_id}`);
      e.waterScaled = Math.round(e.waterScaled + Number(r.liters_consumed || 0) / 10);
    });
    wasteRows.forEach((r) => {
      const e = ensure(r.department_code || `Dept-${r.department_id}`);
      e.waste = +(e.waste + Number(r.wet_waste_kg || 0) + Number(r.dry_waste_kg || 0)).toFixed(1);
    });
    return Array.from(map.values());
  }, [electricityRows, waterRows, wasteRows]);

  return (
    <ChartCard
      title="Combined Resource Analysis"
      subtitle="Live backend telemetry by department (Electricity kWh, Water ÷10 L, Waste kg)"
      icon={Layers}
      iconTone="emerald"
      height={285}
      loading={loading}
      isEmpty={combinedByDept.length === 0}
      emptyTitle="No combined telemetry available"
      emptyDescription="Add electricity, water & waste records in the backend to view multi-resource trends."
      action={
        onRetry && (
          <button type="button" onClick={onRetry} className={secondaryBtnClass}>
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Refresh
          </button>
        )
      }
    >
      <BarChart data={combinedByDept} barGap={4} accessibilityLayer>
        <CartesianGrid strokeDasharray="3 3" stroke="#29293E" vertical={false} />
        <XAxis dataKey="dept" tick={{ fill: '#94A3B8', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#29293E' }} tickLine={false} />
        <YAxis tick={{ fill: '#94A3B8', fontSize: 11.5 }} axisLine={false} tickLine={false} />
        <Tooltip
          contentStyle={{ borderRadius: 12, border: '1px solid #34344A', fontSize: 12 }}
          formatter={(v, name) =>
            name === 'Water (÷10 L)'
              ? [`${formatNumber(v * 10)} L`, 'Water']
              : name === 'Waste (kg)'
              ? [`${formatNumber(v, 1)} kg`, 'Waste']
              : [`${formatNumber(v, 1)} kWh`, 'Electricity']
          }
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="electricity" name="Electricity (kWh)" fill="#D97706" radius={[5, 5, 0, 0]} maxBarSize={28} />
        <Bar dataKey="waterScaled" name="Water (÷10 L)" fill="#3B82F6" radius={[5, 5, 0, 0]} maxBarSize={28} />
        <Bar dataKey="waste" name="Waste (kg)" fill={isDark ? '#3B82F6' : '#7C3AED'} radius={[5, 5, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ChartCard>
  );
}
