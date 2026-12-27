const TONE_CLASSES = {
  emerald: 'bg-[#211A35] text-[#7C3AED] border-[#A78BFA]',
  amber: 'bg-amber-50 text-amber-800 border-amber-200/80',
  sky: 'bg-sky-50 text-sky-700 border-sky-200/80',
  rose: 'bg-rose-50 text-rose-700 border-rose-200/80',
  violet: 'bg-violet-50 text-violet-700 border-violet-200/80',
  slate: 'bg-[#1B1B30] text-[#94A3B8] border-[#34344A]',
};

export function Badge({ children, tone = 'slate', dot = false, className = '' }) {
  const dotColors = {
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    sky: 'bg-sky-500',
    rose: 'bg-rose-500',
    violet: 'bg-violet-500',
    slate: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold border whitespace-nowrap ${
        TONE_CLASSES[tone] || TONE_CLASSES.slate
      } ${className}`}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full ${dotColors[tone] || dotColors.slate}`}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}

export function statusTone(status) {
  switch (status) {
    case 'Resolved':
    case 'verified':
      return 'emerald';
    case 'In Progress':
      return 'sky';
    case 'Pending':
    case 'estimated':
      return 'amber';
    default:
      return 'slate';
  }
}

export function priorityTone(priority) {
  switch (priority) {
    case 'high':
      return 'rose';
    case 'medium':
      return 'amber';
    case 'low':
      return 'slate';
    default:
      return 'slate';
  }
}
