export function AeroShards({
  shardColor = '#D4AF37',
  accentColor = '#F2DFA8',
  className = '',
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <div
        className="absolute -top-24 -right-24 h-80 w-80 rotate-12 rounded-3xl opacity-15 blur-2xl"
        style={{ background: `linear-gradient(135deg, ${shardColor}, ${accentColor})` }}
      />
      <div
        className="absolute bottom-12 -left-20 h-72 w-72 -rotate-12 rounded-3xl opacity-10 blur-2xl"
        style={{ background: `linear-gradient(135deg, ${accentColor}, transparent)` }}
      />
    </div>
  );
}

export default AeroShards;
