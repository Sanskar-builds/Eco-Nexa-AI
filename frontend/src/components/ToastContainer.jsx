import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';
import { useCampus } from '../context/CampusContext.jsx';

export function ToastContainer() {
  const { toasts, dismissToast } = useCampus();

  if (toasts.length === 0) return null;

  const toneConfig = {
    success: {
      icon: CheckCircle2,
      wrap: 'border-emerald-200 bg-white',
      iconCls: 'text-emerald-600 bg-emerald-50',
    },
    warning: {
      icon: AlertTriangle,
      wrap: 'border-amber-200 bg-white',
      iconCls: 'text-amber-600 bg-amber-50',
    },
    danger: {
      icon: XCircle,
      wrap: 'border-rose-200 bg-white',
      iconCls: 'text-rose-600 bg-rose-50',
    },
    info: {
      icon: Info,
      wrap: 'border-sky-200 bg-white',
      iconCls: 'text-sky-600 bg-sky-50',
    },
  };

  return (
    <div
      className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2.5 w-[340px] max-w-[calc(100vw-2.5rem)] no-print"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const cfg = toneConfig[t.tone] || toneConfig.info;
        const Icon = cfg.icon;
        return (
          <div
            key={t.id}
            className={`animate-toast-in rounded-xl border shadow-lg p-3.5 flex items-start gap-3 ${cfg.wrap}`}
          >
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${cfg.iconCls}`}>
              <Icon className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[#F8FAFC]">{t.title}</p>
              <p className="text-xs text-[#94A3B8] mt-0.5 break-words">{t.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]/60"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
