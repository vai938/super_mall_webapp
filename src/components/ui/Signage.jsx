import { getOfferStatus } from "../../lib/format";
import { getLevel, levelColor } from "../../data/mall";

/**
 * Level marker drawn like a lift button: a ring in the level's wayfinding
 * colour around the level number. `filled` is used for the selected level.
 */
export function LevelMark({ level, size = "md", filled = false, className = "" }) {
  const sizes = {
    sm: "h-5 w-5 text-[0.6875rem] border",
    md: "h-7 w-7 text-[0.8125rem] border-[1.5px]",
    lg: "h-10 w-10 text-[1rem] border-[1.5px]",
  };
  const color = levelColor(level);
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-sans font-extrabold leading-none num transition-colors duration-300 ${sizes[size]} ${className}`}
      style={filled ? { backgroundColor: color, borderColor: color, color: "#FAF9F6" } : { borderColor: color, color, backgroundColor: "#FFFFFF" }}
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
    sm: "h-7 min-w-[3rem] pl-2.5 pr-1.5 text-[0.875rem]",
    md: "h-10 min-w-[4rem] pl-3 pr-2 text-[1.0625rem]",
    lg: "h-14 min-w-[5.5rem] pl-4 pr-3 text-[1.5rem]",
  };
  return (
    <span className={`plate relative overflow-hidden ${sizes[size]} ${className}`}>
      <span className="sr-only">Unit </span>
      {unit}
      {level && (
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-[3px]"
          style={{ backgroundColor: levelColor(level) }}
        />
      )}
    </span>
  );
}

const STATUS_STYLES = {
  active: "text-success",
  upcoming: "text-navy",
  ended: "text-ink-3",
};

export function OfferStatus({ offer, className = "" }) {
  const status = getOfferStatus(offer);
  return (
    <span className={`inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold ${STATUS_STYLES[status.key]} ${className}`}>
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${
          status.key === "active" ? "bg-success" : status.key === "upcoming" ? "bg-navy" : "bg-ink-4"
        }`}
      />
      {status.label}
    </span>
  );
}
