/** Vista Square wordmark: a sign plate with the level-marker square. */
export default function Logo({ subtitle, inverted = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 64 64" className="h-9 w-9 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="10" fill={inverted ? "#FFFFFF" : "#17202A"} />
        <rect x="10" y="48" width="44" height="5" fill="#FFC20E" />
        <path d="M13 13h8.5l6.5 21 6.5-21H43L32.6 42h-9.2z" fill={inverted ? "#17202A" : "#FFFFFF"} />
        <rect x="45" y="13" width="7" height="7" fill="#FFC20E" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className={`font-display text-[1.3rem] font-bold tracking-[-0.01em] ${inverted ? "text-white" : "text-ink"}`}>
          Vista Square
        </span>
        {subtitle && (
          <span className={`mt-1 text-xs font-medium ${inverted ? "text-white/70" : "text-ink-3"}`}>{subtitle}</span>
        )}
      </span>
    </span>
  );
}
