export default function Minimap({ path, player, rivals = [], className = "" }) {
  const points = (path || []).map((p) => `${(p.x * 100).toFixed(2)},${(p.y * 100).toFixed(2)}`).join(" ");
  return (
    <div className={`apex-glass relative overflow-hidden rounded-xl ${className}`}>
      <svg viewBox="-4 -4 108 108" className="h-full w-full">
        <polyline
          points={points}
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <polyline
          points={points}
          fill="none"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="1.6"
          strokeLinejoin="round"
          strokeDasharray="2 3"
        />
        {rivals.map((r, i) => (
          <circle key={i} cx={r.x * 100} cy={r.y * 100} r="2.1" fill="#8ea0b8" opacity="0.9" />
        ))}
        {player && (
          <>
            <circle cx={player.x * 100} cy={player.y * 100} r="5.4" fill="#e11d2b" opacity="0.28" />
            <circle cx={player.x * 100} cy={player.y * 100} r="2.6" fill="#ff3b3b" />
          </>
        )}
      </svg>
    </div>
  );
}