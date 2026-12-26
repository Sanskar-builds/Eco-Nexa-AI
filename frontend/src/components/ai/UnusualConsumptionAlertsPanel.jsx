import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Sparkles } from 'lucide-react';
import { Card, CardHeader } from '../ui/Card.jsx';
import { Badge } from '../ui/Badge.jsx';
import { LoadingState, EmptyState } from '../ui/EmptyState.jsx';

export function UnusualConsumptionAlertsPanel({ alerts = [], loading = false }) {
  return (
    <Card className="flex flex-col h-full">
      <CardHeader
        title="Unusual Consumption Alerts"
        subtitle="Flagged live by GET /api/ai/analysis"
        icon={AlertTriangle}
        iconTone="rose"
        action={
          <Badge tone={alerts.length > 0 ? 'rose' : 'emerald'} dot>
            {alerts.length} Active
          </Badge>
        }
      />

      {loading ? (
        <LoadingState label="Checking backend anomalies..." />
      ) : alerts.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No unusual consumption alerts"
          description="The backend AI analysis reported zero spikes or leakage anomalies."
        />
      ) : (
        <div className="space-y-3 flex-1 overflow-y-auto pr-0.5">
          {alerts.map((u, i) => {
            const isWater = u.type === 'water';
            const target = isWater ? '/water' : '/electricity';
            return (
              <Link
                key={i}
                to={target}
                className={`block rounded-xl border p-3.5 transition-colors ${
                  isWater
                    ? 'bg-rose-50/70 border-rose-200 hover:border-rose-400'
                    : 'bg-amber-50/70 border-amber-200 hover:border-amber-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-bold text-[#12211B] truncate">
                    {u.location}
                  </span>
                  <Badge tone={isWater ? 'rose' : 'amber'} className="capitalize shrink-0">
                    {u.type}
                  </Badge>
                </div>
                <p className="text-xs text-[#4B5D55] leading-snug">{u.detail}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#1B4332]">
                  Inspect module <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </Card>
  );
}
