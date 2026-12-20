/** Vista Square wordmark: three stacked floor plates, the top one in brass. */
export function LogoMark({ className = "h-9 w-9", inverted = false }) {
  const edge = inverted ? "#1B2A4A" : "#FAF9F6";
  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-hidden="true">
      <g stroke={edge} strokeWidth="2.5" strokeLinejoin="round">
        <path d="M32 36 56 48 32 60 8 48Z" fill={inverted ? "#8E9AB3" : "#1B2A4A"} />
        <path d="M32 22 56 34 32 46 8 34Z" fill={inverted ? "#E9E5DB" : "#3A4B6E"} />
        <path d="M32 8 56 20 32 32 8 20Z" fill="#B08D57" />
      </g>
    </svg>
  );
}

export default function Logo({ subtitle, inverted = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark inverted={inverted} />
      <span className="flex flex-col leading-none">
        <span
          className={`font-display text-[1.4rem] font-[700] tracking-[-0.02em] ${inverted ? "text-white" : "text-ink"}`}
        >
          Vista Square
        </span>
        {subtitle && (
          <span className={`mt-1 text-xs font-medium ${inverted ? "text-white/70" : "text-ink-3"}`}>{subtitle}</span>
        )}
      </span>
    </span>
  );
}
