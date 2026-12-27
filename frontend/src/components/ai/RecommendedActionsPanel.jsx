import { Link } from 'react-router-dom';
import { ClipboardCheck, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Card, CardHeader } from '../ui/Card.jsx';
import { Badge } from '../ui/Badge.jsx';
import { LoadingState, EmptyState } from '../ui/EmptyState.jsx';
import { GlassBubbleCard } from '../liquid-glass/GlassBubbleCard.jsx';

export function RecommendedActionsPanel({ actions = [], loading = false }) {
  return (
    <Card className="flex flex-col h-full">
      <CardHeader
        title="Recommended Actions"
        subtitle="Prioritized tasks returned by backend AI engine"
        icon={ClipboardCheck}
        iconTone="emerald"
        action={
          <Link
            to="/actions"
            className="text-xs font-semibold text-[#7C3AED] hover:underline inline-flex items-center gap-1"
          >
            Action Queue <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        }
      />

      {loading ? (
        <LoadingState label="Loading recommended actions..." />
      ) : actions.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No recommended actions returned"
          description="No action items were returned by the backend AI endpoints yet."
        />
      ) : (
        <div className="space-y-2.5 flex-1 overflow-y-auto pr-0.5">
          {actions.map((text, idx) => (
            <GlassBubbleCard
              key={idx}
              interactive
              className="rounded-xl p-3.5"
              contentClassName="flex items-start gap-3"
            >
              <span className="w-6 h-6 rounded-lg bg-[#7C3AED] text-[#2E1F4D] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-xs text-[#F8FAFC] leading-relaxed">{text}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="emerald" className="!py-0 !px-1.5 !text-[10px]">
                    Backend AI
                  </Badge>
                  <Link
                    to="/actions"
                    className="text-[10.5px] font-bold text-[#7C3AED] hover:underline inline-flex items-center gap-0.5"
                  >
                    Assign ticket <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </GlassBubbleCard>
          ))}
        </div>
      )}
    </Card>
  );
}
