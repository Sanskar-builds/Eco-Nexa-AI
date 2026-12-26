import { Loader2, WifiOff, RefreshCw } from 'lucide-react';

export function LoadingState({ label = 'Loading campus data...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center">
      <Loader2 className="w-7 h-7 text-emerald-600 animate-spin mb-3" />
      <p className="text-sm font-medium text-[#5B7469]">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center rounded-xl border border-dashed border-[#D3E0D8] bg-[#F8FBFA]">
      {Icon && (
        <div className="w-11 h-11 rounded-2xl bg-white border border-[#E2EBE6] flex items-center justify-center text-[#647D72] mb-3 shadow-xs">
          <Icon className="w-5 h-5" />
        </div>
      )}
      <p className="text-sm font-semibold text-[#0F241C]">{title}</p>
      {description && (
        <p className="text-xs text-[#647D72] mt-1 max-w-sm">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function OfflineBanner({ onRetry }) {
  return (
    <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <WifiOff className="w-5 h-5 text-rose-600 shrink-0" />
        <div>
          <p className="text-sm font-semibold text-rose-900">
            Backend API is unreachable
          </p>
          <p className="text-xs text-rose-700">
            Start the backend server on <code className="font-mono bg-rose-100 px-1.5 py-0.5 rounded">http://localhost:5000</code> using <code className="font-mono bg-rose-100 px-1.5 py-0.5 rounded">npm run dev</code> in <code className="font-mono">Eco-Nexa-AI/backend</code>.
          </p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

export function FormField({ label, required, hint, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-[#2E483E] mb-1.5">
        {label}
        {required && <span className="text-rose-500 ml-0.5">*</span>}
      </label>
      {children}
      {hint && <p className="text-[11px] text-[#7A9186] mt-1">{hint}</p>}
    </div>
  );
}

export const inputClass =
  'w-full rounded-xl border border-[#D4DDD8] bg-white px-3.5 py-2 text-sm text-[#12211B] placeholder:text-[#8A9B93] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/25 focus:border-[#2D6A4F] transition-shadow';

export const primaryBtnClass =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2D6A4F] active:bg-[#133124] focus:outline-none focus:ring-2 focus:ring-[#52B788]/50 transition-colors disabled:opacity-60';

export const secondaryBtnClass =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-white border border-[#D4DDD8] px-4 py-2 text-sm font-semibold text-[#2E4038] hover:bg-[#F5F7F6] hover:border-[#B7E4C7] focus:outline-none focus:ring-2 focus:ring-[#52B788]/25 transition-colors disabled:opacity-60';
