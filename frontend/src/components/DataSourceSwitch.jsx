import { Database, FlaskConical } from 'lucide-react';
import { useCampus } from '../context/CampusContext.jsx';
import { cn } from '../lib/utils.js';

export function DataSourceSwitch({ variant = 'inline', compact = false, className = '' }) {
  const { dataSource, setDataSource } = useCampus();
  const isDept = dataSource === 'department';

  if (variant === 'sidebar') {
    if (compact) {
      return (
        <button
          type="button"
          onClick={() => setDataSource(isDept ? 'demo' : 'department')}
          title={isDept ? 'Active: Department Data (click for DummySensor Data)' : 'Active: DummySensor Data (click for Department Data)'}
          aria-label="Switch global data source"
          className={cn(
            'w-full flex items-center justify-center p-2.5 rounded-xl border transition-all',
            isDept
              ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
              : 'border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#F2DFA8]',
            className
          )}
        >
          {isDept ? <Database className="w-4 h-4" /> : <FlaskConical className="w-4 h-4" />}
        </button>
      );
    }

    return (
      <div className={cn('rounded-xl border border-[#D4AF37]/20 bg-[#121514] p-2.5 space-y-2', className)}>
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#D4AF37]/80">
            Data Source
          </span>
          <span
            className={cn(
              'text-[10px] font-semibold px-1.5 py-0.5 rounded-full',
              isDept
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                : 'bg-[#D4AF37]/15 text-[#F2DFA8] border border-[#D4AF37]/30'
            )}
          >
            {isDept ? 'Department' : 'DummySensor'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#0B0D0C] p-1 border border-white/10">
          <button
            type="button"
            onClick={() => setDataSource('demo')}
            className={cn(
              'flex items-center justify-center gap-1 rounded-md py-1.5 text-[11px] font-semibold transition-all',
              !isDept
                ? 'bg-[#D4AF37] text-[#0B0D0C] shadow-sm'
                : 'text-[#94A3B8] hover:text-white'
            )}
          >
            <FlaskConical className="w-3 h-3" />
            DummySensor
          </button>
          <button
            type="button"
            onClick={() => setDataSource('department')}
            className={cn(
              'flex items-center justify-center gap-1 rounded-md py-1.5 text-[11px] font-semibold transition-all',
              isDept
                ? 'bg-emerald-500 text-white shadow-sm'
                : 'text-[#94A3B8] hover:text-white'
            )}
          >
            <Database className="w-3 h-3" />
            Dept
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'inline-flex flex-wrap items-center gap-2 rounded-2xl border px-3 py-1.5',
        isDept
          ? 'border-emerald-500/35 bg-emerald-500/10'
          : 'border-[#D4AF37]/30 bg-[#151525]/80',
        className
      )}
    >
      <span className="text-[11px] font-semibold text-[#94A3B8] hidden sm:inline">
        Active Source:
      </span>
      <div className="inline-flex items-center rounded-xl bg-[#0B0B14] p-0.5 border border-white/10">
        <button
          type="button"
          onClick={() => setDataSource('demo')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all',
            !isDept
              ? 'bg-[#D4AF37] text-[#0B0D0C] shadow-sm'
              : 'text-[#94A3B8] hover:text-white'
          )}
        >
          <FlaskConical className="w-3.5 h-3.5" />
          DummySensor Data
        </button>
        <button
          type="button"
          onClick={() => setDataSource('department')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all',
            isDept
              ? 'bg-emerald-500 text-white shadow-sm'
              : 'text-[#94A3B8] hover:text-white'
          )}
        >
          <Database className="w-3.5 h-3.5" />
          Department Data
        </button>
      </div>
    </div>
  );
}
