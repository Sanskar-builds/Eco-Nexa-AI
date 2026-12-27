export function AnimatedBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#0B0B14]"
    >
      <div className="absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-[#7C3AED]/15 blur-[130px] animate-pulse" />
      <div className="absolute top-1/3 -right-32 h-[460px] w-[460px] rounded-full bg-emerald-500/10 blur-[120px]" />
      <div className="absolute -bottom-40 left-1/3 h-[420px] w-[420px] rounded-full bg-[#D4AF37]/10 blur-[120px]" />
    </div>
  );
}

export default AnimatedBackground;
