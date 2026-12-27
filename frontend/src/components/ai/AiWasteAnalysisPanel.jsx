import { useMemo, useState } from 'react';
import { Building2, Recycle, RefreshCw } from 'lucide-react';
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
import { Card, CardHeader } from '../ui/Card.jsx';
import { ChartCard } from '../ui/ChartCard.jsx';
import { LoadingState, EmptyState, secondaryBtnClass } from '../ui/EmptyState.jsx';
import { EngineBadge, AiApiErrorState } from './AiShared.jsx';
import { SeriesFilterBar, resolveSingleSelection } from '../ui/SeriesFilterBar.jsx';

export function AiWasteAnalysisPanel({ analysis, wasteRecords = [], loading, error, onRetry }) {
  const { isDark } = useTheme();
  const [selectedWasteMetric, setSelectedWasteMetric] = useState('wet');

  const wasteByDept = useMemo(() => {
    const map = new Map();
    wasteRecords.forEach((r) => {
      const key = r.department_code || `Dept-${r.department_id}`;
      const existing = map.get(key) || {
        dept: key,
        name: r.department_name || key,
        wet: 0,
        dry: 0,
        recyclable: 0,
        total: 0,
      };
      existing.wet = +(existing.wet + Number(r.wet_waste_kg || 0)).toFixed(2);
      existing.dry = +(existing.dry + Number(r.dry_waste_kg || 0)).toFixed(2);
      existing.recyclable = +(existing.recyclable + Number(r.recyclable_kg || 0)).toFixed(2);
      existing.total = +(existing.wet + existing.dry).toFixed(2);
      map.set(key, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [wasteRecords]);

  const highestWasteDept = wasteByDept[0] || null;

  if (loading) {
    return (
      <Card>
        <LoadingState label="Running backend AI waste analysis..." />
      </Card>
    );
  }

  if (error) {
    return (
      <AiApiErrorState
        title="Could not load AI Waste Analysis"
        error={error}
        onRetry={onRetry}
      />
    );
  }

  if (!analysis && wasteRecords.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={Recycle}
          title="No waste analysis received"
          description="Trigger POST /api/ai/waste-analysis to inspect live backend waste insights."
          action={
            onRetry && (
              <button type="button" onClick={onRetry} className={secondaryBtnClass}>
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                Run Analysis
              </button>
            )
          }
        />
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      {analysis && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <span className="text-xs font-semibold text-[#94A3B8]">Segregation Status</span>
              <EngineBadge source={analysis.source} />
            </div>
            <p className="text-2xl font-extrabold text-[#7C3AED] mt-1">
              {analysis.segregation_status || 'N/A'}
            </p>
            <p className="text-[11px] text-[#94A3B8] mt-1">
              Recycling rate: {formatNumber(analysis.waste_summary?.recycling_rate_pct ?? 0, 1)}%
            </p>
          </Card>

          <Card>
            <p className="text-xs font-semibold text-[#94A3B8] mb-1">Highest Waste Generator</p>
            <p className="text-2xl font-extrabold text-rose-700 mt-1">
              {highestWasteDept ? highestWasteDept.dept : 'N/A'}
            </p>
            <p className="text-[11px] text-[#94A3B8] mt-1">
              {highestWasteDept
                ? `${formatNumber(highestWasteDept.total, 1)} kg (Wet + Dry from /api/waste)`
                : 'No department waste data returned'}
            </p>
          </Card>

          <Card>
            <p className="text-xs font-semibold text-[#94A3B8] mb-1">Total Tracked Waste</p>
            <p className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums mt-1">
              {formatNumber(
                (analysis.waste_summary?.total_wet_kg || 0) +
                  (analysis.waste_summary?.total_dry_kg || 0),
                1
              )}{' '}
              <span className="text-sm font-medium text-[#94A3B8]">kg</span>
            </p>
            <p className="text-[11px] text-[#94A3B8] mt-1">
              Recovered: {formatNumber(analysis.waste_summary?.total_recyclable_kg || 0, 1)} kg
            </p>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <ChartCard
          className="lg:col-span-2"
          title="Department-wise Waste Generation"
          subtitle="Live backend data from GET /api/waste (sorted highest first)"
          icon={Building2}
          iconTone="emerald"
          height={275}
          isEmpty={wasteByDept.length === 0}
          emptyTitle="No waste records in backend"
          emptyDescription="Add waste entries to populate department-wise analysis."
          action={
            onRetry && (
              <button type="button" onClick={onRetry} className={secondaryBtnClass}>
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                Re-run
              </button>
            )
          }
          footer={
            <SeriesFilterBar
              items={[
                { id: 'wet', label: 'Green · Wet (kg)', color: '#20D6A0' },
                { id: 'dry', label: 'Yellow · Dry (kg)', color: '#FFB547' },
                { id: 'recyclable', label: 'Pink · Recyclable (kg)', color: '#F472B6' },
              ]}
              selectedId={selectedWasteMetric}
              onSelect={(id) => setSelectedWasteMetric(resolveSingleSelection(id, ['wet', 'dry', 'recyclable']))}
              ariaLabel="Select AI waste chart series"
            />
          }
        >
          <BarChart data={wasteByDept} barGap={4} accessibilityLayer>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(130, 146, 158, 0.14)" vertical={false} />
            <XAxis dataKey="dept" tick={{ fill: '#82929E', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#1B2933' }} tickLine={false} />
            <YAxis tick={{ fill: '#82929E', fontSize: 11.5 }} axisLine={false} tickLine={false} />
            <Tooltip
              cursor={{ fill: 'rgba(0, 229, 255, 0.08)' }}
              contentStyle={{ borderRadius: 12, border: '1px solid rgba(0, 229, 255, 0.35)', fontSize: 12 }}
              formatter={(v, n) => [`${formatNumber(v, 1)} kg`, n]}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {selectedWasteMetric === 'wet' && (
              <Bar dataKey="wet" name="Wet (kg)" fill="#20D6A0" radius={[6, 6, 0, 0]} maxBarSize={42} />
            )}
            {selectedWasteMetric === 'dry' && (
              <Bar dataKey="dry" name="Dry (kg)" fill="#FFB547" radius={[6, 6, 0, 0]} maxBarSize={42} />
            )}
            {selectedWasteMetric === 'recyclable' && (
              <Bar dataKey="recyclable" name="Recyclable (kg)" fill="#F472B6" radius={[6, 6, 0, 0]} maxBarSize={42} />
            )}
          </BarChart>
        </ChartCard>

        <Card>
          <CardHeader
            title="Recycling Opportunities"
            subtitle="From POST /api/ai/waste-analysis"
            icon={Recycle}
            iconTone="emerald"
          />
          {analysis?.recycling_opportunities?.length > 0 ? (
            <ul className="space-y-2.5">
              {analysis.recycling_opportunities.map((op, i) => (
                <li
                  key={i}
                  className="rounded-xl bg-[#211A35] border border-[#2E1F4D] p-3 text-xs text-[#7C3AED] leading-relaxed"
                >
                  {op}
                </li>
              ))}
            </ul>
          ) : analysis?.analysis ? (
            <p className="text-xs text-[#E2E8F0] whitespace-pre-wrap leading-relaxed">
              {analysis.analysis}
            </p>
          ) : (
            <p className="text-xs text-[#94A3B8]">No waste opportunities returned.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
