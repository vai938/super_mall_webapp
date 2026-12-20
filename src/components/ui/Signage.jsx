import { getOfferStatus } from "../../lib/format";
import { getLevel, levelColor } from "../../data/mall";

/** Square level marker in the level's wayfinding colour. */
export function LevelMark({ level, size = "md", className = "" }) {
  const sizes = {
    sm: "h-5 w-5 text-xs",
    md: "h-7 w-7 text-sm",
    lg: "h-10 w-10 text-lg",
  };
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-plate font-display font-bold text-white num ${sizes[size]} ${className}`}
      style={{ backgroundColor: levelColor(level) }}
    >
      {level}
    </span>
  );
}

/** "Level 2" label with its colour marker. */
export function LevelLabel({ level, short = false, className = "" }) {
  const info = getLevel(level);
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2 ${className}`}>
      <LevelMark level={level} size="sm" />
      <span>{short ? `Level ${level}` : info?.name || `Level ${level}`}</span>
    </span>
  );
}

/** Unit number plate, the main identifier for a shop. */
export function UnitPlate({ unit, level, size = "md", className = "" }) {
  const sizes = {
    sm: "h-7 min-w-[3rem] px-1.5 text-base",
    md: "h-10 min-w-[4rem] px-2 text-xl",
    lg: "h-14 min-w-[5.5rem] px-3 text-3xl",
  };
  return (
    <span className={`plate relative overflow-hidden ${sizes[size]} ${className}`}>
      <span className="sr-only">Unit </span>
      {unit}
      {level && (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[3px]"
          style={{ backgroundColor: levelColor(level) }}
        />
      )}
    </span>
  );
}

const STATUS_STYLES = {
  active: "text-success",
  upcoming: "text-level-2",
  ended: "text-ink-3",
};

export function OfferStatus({ offer, className = "" }) {
  const status = getOfferStatus(offer);
  return (
    <span className={`inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold ${STATUS_STYLES[status.key]} ${className}`}>
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${
          status.key === "active" ? "bg-success" : status.key === "upcoming" ? "bg-level-2" : "bg-ink-4"
        }`}
      />
      {status.label}
    </span>
  );
}
