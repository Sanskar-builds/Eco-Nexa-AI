import { RefreshCw, ServerOff, FlaskConical, Sparkles, Cpu } from 'lucide-react';
import { Card } from '../ui/Card.jsx';
import { Badge } from '../ui/Badge.jsx';
import { EmptyState, secondaryBtnClass } from '../ui/EmptyState.jsx';

export function EngineBadge({ source }) {
  if (!source) return null;
  const isGemini = source === 'gemini-ai';
  return (
    <Badge tone={isGemini ? 'emerald' : 'slate'} dot>
      {isGemini ? (
        <>
          <Sparkles className="w-3 h-3" aria-hidden="true" />
          Gemini AI (Live)
        </>
      ) : (
        <>
          <Cpu className="w-3 h-3" aria-hidden="true" />
          Rule-Based Fallback (Backend)
        </>
      )}
    </Badge>
  );
}

export function EstimateBadge({ label = 'Estimate · Backend Projection' }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-300 px-2 py-0.5 text-[10px] font-bold text-amber-800 whitespace-nowrap">
      <FlaskConical className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}

export function AiApiErrorState({ title, error, onRetry }) {
  return (
    <Card>
      <EmptyState
        icon={ServerOff}
        title={title}
        description={
          error ||
          'Unable to reach the backend AI endpoint. No placeholder AI answers are invented.'
        }
        action={
          onRetry && (
            <button type="button" onClick={onRetry} className={secondaryBtnClass}>
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Retry Request
            </button>
          )
        }
      />
    </Card>
  );
}
