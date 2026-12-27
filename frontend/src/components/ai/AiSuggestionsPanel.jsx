import { Lightbulb, RefreshCw, ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardHeader } from '../ui/Card.jsx';
import { Badge } from '../ui/Badge.jsx';
import { LoadingState, EmptyState, secondaryBtnClass } from '../ui/EmptyState.jsx';
import { EngineBadge, EstimateBadge, AiApiErrorState } from './AiShared.jsx';
import { GlassBubbleCard } from '../liquid-glass/GlassBubbleCard.jsx';

export function AiSuggestionsPanel({ data, loading, error, onRetry }) {
  if (loading) {
    return (
      <Card>
        <LoadingState label="Fetching live AI suggestions from /api/ai/suggestions..." />
      </Card>
    );
  }

  if (error) {
    return (
      <AiApiErrorState
        title="Could not load AI Suggestions"
        error={error}
        onRetry={onRetry}
      />
    );
  }

  if (!data) {
    return (
      <Card>
        <EmptyState
          icon={Lightbulb}
          title="No AI suggestions received yet"
          description="Request live backend recommendations from GET /api/ai/suggestions."
          action={
            onRetry && (
              <button type="button" onClick={onRetry} className={secondaryBtnClass}>
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                Load Suggestions
              </button>
            )
          }
        />
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#1B2933] bg-[#0B1720] p-5 sm:p-6 text-[#F4F7FA] flex flex-wrap items-center justify-between gap-4 shadow-[0_12px_32px_rgba(0,0,0,0.42)]">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <EngineBadge source={data.source} />
            <EstimateBadge label="Advisory · Rules & Recommendations" />
          </div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#F4F7FA]">
            Eco-Nexa AI Rules &amp; Resource Suggestions
          </h2>
          <p className="text-xs sm:text-sm text-[#82929E] mt-1 max-w-2xl leading-relaxed">
            {data.summary ||
              `Generated from live campus telemetry. Leading department: ${data.top_department || 'N/A'}. Open complaints: ${data.pending_complaints_count ?? 0}.`}
          </p>
        </div>
        <div className="rounded-xl bg-[#101E28] border border-[#1B2933] px-4 py-3 text-center shrink-0">
          <p className="text-[10px] text-[#82929E] uppercase font-semibold tracking-wider">Rules</p>
          <p className="text-2xl font-extrabold tabular-nums text-[#00E5FF]">
            {data.recommendations?.length || 0}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader
          title="Resource-Saving Suggestion Cards"
          subtitle="Returned live by GET /api/ai/suggestions — recommendations are advisory, not verified savings"
          icon={Lightbulb}
          iconTone="emerald"
          action={
            onRetry && (
              <button type="button" onClick={onRetry} className={secondaryBtnClass}>
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                Refresh
              </button>
            )
          }
        />
        {data.recommendations?.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.recommendations.map((rec, i) => (
              <GlassBubbleCard
                key={i}
                interactive
                className="p-4"
                contentClassName="flex flex-col justify-between gap-3 h-full"
              >
                <div className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-[#7C3AED] text-[#2E1F4D] text-xs font-bold flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="emerald" className="!py-0 !px-1.5 !text-[10px]">
                        <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                        Backend Suggestion
                      </Badge>
                    </div>
                    <p className="text-[13px] text-[#F8FAFC] leading-relaxed">{rec}</p>
                  </div>
                </div>
                <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
                  <span className="text-[#94A3B8]">Estimate · Unverified</span>
                  <Link
                    to="/actions"
                    className="inline-flex items-center gap-1 font-bold text-[#7C3AED] hover:underline"
                  >
                    Create Action <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </Link>
                </div>
              </GlassBubbleCard>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Lightbulb}
            title="No recommendations returned"
            description="The backend returned an empty recommendations array."
          />
        )}
      </Card>
    </div>
  );
}
