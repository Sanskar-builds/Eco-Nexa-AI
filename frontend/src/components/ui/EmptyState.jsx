import { Loader2, WifiOff, RefreshCw } from 'lucide-react';

export function LoadingState({ label = 'Loading campus data...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center">
      <Loader2 className="w-7 h-7 text-emerald-600 animate-spin mb-3" />
      <p className="text-sm font-medium text-[#94A3B8]">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center rounded-xl border border-dashed border-[#34344A] bg-[#F8FBFA]">
      {Icon && (
        <div className="w-11 h-11 rounded-2xl bg-white border border-[#29293E] flex items-center justify-center text-[#94A3B8] mb-3 shadow-xs">
          <Icon className="w-5 h-5" />
        </div>
      )}
      <p className="text-sm font-semibold text-[#F8FAFC]">{title}</p>
      {description && (
        <p className="text-xs text-[#94A3B8] mt-1 max-w-sm">{description}</p>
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
  'w-full rounded-xl border border-[#34344A] bg-white px-3.5 py-2 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/25 focus:border-[#7C3AED] transition-shadow';

export const primaryBtnClass =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-[#7C3AED] px-4 py-2 text-sm font-semibold text-white hover:bg-[#7C3AED] active:bg-[#5B21B6] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/50 transition-colors disabled:opacity-60';

export const secondaryBtnClass =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-white border border-[#34344A] px-4 py-2 text-sm font-semibold text-[#CBD5E1] hover:bg-[#0B0B14] hover:border-[#A78BFA] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/25 transition-colors disabled:opacity-60';
