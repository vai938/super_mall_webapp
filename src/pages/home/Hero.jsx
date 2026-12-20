import { useId, useState } from "react";
import { Search } from "lucide-react";
import { LEVELS } from "../../data/mall";
import { pluralize } from "../../lib/format";
import { LevelMark } from "../../components/ui/Signage";
import { Skeleton } from "../../components/ui/States";
import { currentOffers } from "./shopUtils";

/** The mall's directory board: one row per level, top floor first. */
function DirectoryBoard({ shops, loading, onSelectLevel }) {
  const levels = [...LEVELS].reverse();
  return (
    <section aria-labelledby="board-title" className="overflow-hidden rounded-xl bg-ink text-white shadow-lift">
      <div className="flex items-baseline justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
        <h2 id="board-title" className="font-display text-xl font-bold text-white">
          Directory
        </h2>
        <span className="text-sm text-white/60">Choose a level</span>
      </div>
      <ol>
        {levels.map((level, index) => {
          const onLevel = shops.filter((s) => Number(s.shopFloor) === level.number);
          const offers = onLevel.reduce((sum, s) => sum + currentOffers(s).length, 0);
          return (
            <li key={level.number} className="border-b border-white/10 last:border-b-0">
              <button
                type="button"
                onClick={() => onSelectLevel(level.number)}
                className="group flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors hover:bg-white/[0.06] focus-visible:bg-white/[0.06] sm:px-6"
                style={{ animationDelay: `${index * 70}ms` }}
              >
                <LevelMark level={level.number} size="lg" className="animate-board-in" />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-bold leading-tight text-white">{level.name}</span>
                  <span className="block truncate text-sm text-white/65">{level.zone}</span>
                </span>
                <span className="hidden shrink-0 text-right text-sm sm:block">
                  {loading ? (
                    <Skeleton className="h-4 w-16 bg-white/10" />
                  ) : (
                    <>
                      <span className="block font-semibold text-white num">{pluralize(onLevel.length, "shop")}</span>
                      <span className={`block num ${offers ? "text-signal" : "text-white/50"}`}>
                        {offers ? pluralize(offers, "offer") : "No offers"}
                      </span>
                    </>
                  )}
                </span>
                <span className="text-right text-sm sm:hidden">
                  {!loading && <span className="font-semibold num">{pluralize(onLevel.length, "shop")}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/**
 * Quick unit search from the original design: a level and/or a unit number.
 * A level alone opens that level in the floor guide; a unit opens the shop.
 */
function UnitSearch({ shops, onOpenShop, onSelectLevel }) {
  const [level, setLevel] = useState("");
  const [unit, setUnit] = useState("");
  const [result, setResult] = useState(null);
  const levelId = useId();
  const unitId = useId();
  const messageId = useId();

  const submit = (event) => {
    event.preventDefault();
    const unitNumber = unit.trim();

    if (!unitNumber && !level) {
      setResult({ tone: "error", text: "Enter a unit number, choose a level, or both." });
      return;
    }
    if (!unitNumber) {
      setResult(null);
      onSelectLevel(Number(level));
      return;
    }
    if (!/^\d{1,3}$/.test(unitNumber)) {
      setResult({ tone: "error", text: "Unit numbers are one to three digits, like 204." });
      return;
    }

    const shop = shops.find((s) => String(s.shopNumber) === String(Number(unitNumber)));
    if (shop && (!level || Number(level) === Number(shop.shopFloor))) {
      setResult(null);
      onOpenShop(shop);
      return;
    }
    if (shop) {
      setResult({
        tone: "error",
        text: `Unit ${shop.shopNumber} is on level ${shop.shopFloor}, not level ${level}.`,
        shop,
      });
      return;
    }
    const onLevel = level ? shops.filter((s) => Number(s.shopFloor) === Number(level)) : [];
    setResult({
      tone: "error",
      text: `No shop is assigned to unit ${Number(unitNumber)}${level ? ` on level ${level}` : ""}.`,
      suggestions: onLevel.slice(0, 6),
    });
  };

  return (
    <form onSubmit={submit} noValidate aria-describedby={result ? messageId : undefined} className="mt-8 max-w-xl">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2 sm:grid-cols-[10rem_minmax(0,1fr)_auto]">
        <div>
          <label htmlFor={levelId} className="field-label">
            Level
          </label>
          <select id={levelId} className="input" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">Any level</option>
            {LEVELS.map((l) => (
              <option key={l.number} value={l.number}>
                {l.number === 1 ? "Level 1 (ground)" : `Level ${l.number}`}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={unitId} className="field-label">
            Unit number
          </label>
          <input
            id={unitId}
            className="input num"
            inputMode="numeric"
            autoComplete="off"
            placeholder="e.g. 204"
            maxLength={3}
            value={unit}
            onChange={(e) => setUnit(e.target.value.replace(/[^\d]/g, ""))}
          />
        </div>
        <button type="submit" className="btn btn-primary col-span-2 self-end sm:col-span-1 sm:min-h-[42px]">
          <Search className="h-4 w-4" aria-hidden="true" />
          Find unit
        </button>
      </div>

      <div id={messageId} aria-live="polite" className="min-h-[1.5rem]">
        {result && (
          <div className="mt-3 rounded-md border border-line bg-surface px-3 py-2.5 text-sm">
            <p className="font-medium text-ink">{result.text}</p>
            {result.shop && (
              <button type="button" className="link mt-1 text-sm" onClick={() => onOpenShop(result.shop)}>
                Open unit {result.shop.shopNumber}, {result.shop.shopName}
              </button>
            )}
            {result.suggestions?.length > 0 && (
              <p className="mt-1 text-ink-3">
                Shops on level {level}:{" "}
                {result.suggestions.map((s, i) => (
                  <span key={s.id}>
                    {i > 0 && ", "}
                    <button type="button" className="link text-sm" onClick={() => onOpenShop(s)}>
                      {s.shopNumber}
                    </button>
                  </span>
                ))}
              </p>
            )}
          </div>
        )}
      </div>
    </form>
  );
}

export default function Hero({ shops, loading, onOpenShop, onSelectLevel }) {
  const offerCount = shops.reduce((sum, s) => sum + currentOffers(s).length, 0);
  return (
    <section className="border-b border-line bg-surface">
      <div className="shell grid items-start gap-10 py-10 sm:py-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16 lg:py-16">
        <div className="pt-2">
          <h1 className="max-w-[16ch] text-[2.5rem] font-bold leading-[1.05] tracking-[-0.025em] sm:text-[3.4rem]">
            Find any shop by its level and unit number.
          </h1>
          <p className="mt-5 max-w-[52ch] text-lg text-ink-2">
            {loading ? (
              <Skeleton className="h-5 w-80 max-w-full" />
            ) : (
              <>
                {pluralize(shops.length, "shop")} across five levels, with {pluralize(offerCount, "current offer")}. Check
                deals and compare products before you visit.
              </>
            )}
          </p>
          <UnitSearch shops={shops} onOpenShop={onOpenShop} onSelectLevel={onSelectLevel} />
        </div>
        <DirectoryBoard shops={shops} loading={loading} onSelectLevel={onSelectLevel} />
      </div>
    </section>
  );
}
