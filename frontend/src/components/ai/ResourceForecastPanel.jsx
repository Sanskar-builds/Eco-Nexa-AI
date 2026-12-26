import { Zap, Droplets, Recycle, TrendingDown, Sparkles } from 'lucide-react';
import { formatNumber } from '../../lib/format.js';
import { Card, CardHeader } from '../ui/Card.jsx';
import { LoadingState, EmptyState } from '../ui/EmptyState.jsx';
import { EngineBadge, EstimateBadge } from './AiShared.jsx';

export function ResourceForecastPanel({ forecast, source, loading = false }) {
  return (
    <Card className="space-y-4">
      <CardHeader
        title="Resource Usage Forecast"
        subtitle="Next-month projections returned by GET /api/ai/analysis"
        icon={TrendingDown}
        iconTone="violet"
        action={
          <div className="flex flex-wrap items-center gap-1.5">
            <EstimateBadge label="Estimate · Projection" />
            <EngineBadge source={source} />
          </div>
        }
      />

      {loading ? (
        <LoadingState label="Loading backend forecast projections..." />
      ) : !forecast ? (
        <EmptyState
          icon={Sparkles}
          title="No forecast data returned"
          description="Backend did not include forecast_next_month projections yet. No simulated forecasts are fabricated here."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-[#E3E8E5] bg-[#F8FAF9] p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#54675F]">
              <span className="inline-flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-600" aria-hidden="true" />
                Electricity Forecast
              </span>
              <span className="text-[9.5px] font-bold text-amber-800 bg-amber-50 border border-amber-300 rounded px-1.5 py-0.5">
                EST
              </span>
            </div>
            <p className="text-2xl font-extrabold tabular-nums text-[#12211B]">
              {formatNumber(forecast.electricity_kwh_projected, 1)}{' '}
              <span className="text-xs font-medium text-[#61736B]">kWh</span>
            </p>
            <p className="text-[11px] text-[#61736B]">Estimated next-month demand</p>
          </div>

          <div className="rounded-2xl border border-[#E3E8E5] bg-[#F8FAF9] p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#54675F]">
              <span className="inline-flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-sky-600" aria-hidden="true" />
                Water Forecast
              </span>
              <span className="text-[9.5px] font-bold text-amber-800 bg-amber-50 border border-amber-300 rounded px-1.5 py-0.5">
                EST
              </span>
            </div>
            <p className="text-2xl font-extrabold tabular-nums text-[#12211B]">
              {formatNumber(forecast.water_liters_projected, 1)}{' '}
              <span className="text-xs font-medium text-[#61736B]">L</span>
            </p>
            <p className="text-[11px] text-[#61736B]">Estimated next-month usage</p>
          </div>

          <div className="rounded-2xl border border-[#E3E8E5] bg-[#EEF9F0]/60 p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#1B4332]">
              <span className="inline-flex items-center gap-1.5">
                <Recycle className="w-4 h-4 text-[#2D6A4F]" aria-hidden="true" />
                Recycling Target
              </span>
              <span className="text-[9.5px] font-bold text-amber-800 bg-amber-50 border border-amber-300 rounded px-1.5 py-0.5">
                EST
              </span>
            </div>
            <p className="text-2xl font-extrabold tabular-nums text-[#1B4332]">
              {formatNumber(forecast.waste_recycling_rate_target_pct, 1)}
              <span className="text-xs font-medium text-[#61736B]">%</span>
            </p>
            <p className="text-[11px] text-[#4B5D55]">Projected diversion target</p>
          </div>
        </div>
      )}
    </Card>
  );
}
