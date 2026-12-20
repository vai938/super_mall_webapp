import { useEffect, useId, useState } from "react";
import { Search } from "lucide-react";
import { LEVELS } from "../../data/mall";
import { pluralize } from "../../lib/format";
import { Skeleton } from "../../components/ui/States";
import { currentOffers } from "./shopUtils";
import MallModel from "./model/MallModel";


/** Finds the shop a partly typed search points at, for highlighting in the model. */
function previewMatch(shops, level, unit) {
  const unitNumber = unit.trim();
  if (unitNumber) {
    const shop = shops.find((s) => String(s.shopNumber) === String(Number(unitNumber)));
    if (shop && (!level || Number(level) === Number(shop.shopFloor))) {
      return { key: shop.id, level: Number(shop.shopFloor), shop };
    }
    return null;
  }
  return level ? { key: null, level: Number(level), shop: null } : null;
}

/**
 * Quick unit search from the original design: a level and/or a unit number.
 * A level alone opens that level in the floor guide; a unit opens the shop.
 */
function UnitSearch({ shops, onOpenShop, onSelectLevel, onPreview }) {
  const [level, setLevel] = useState("");
  const [unit, setUnit] = useState("");
  const [result, setResult] = useState(null);
  const levelId = useId();
  const unitId = useId();
  const messageId = useId();

  const preview = previewMatch(shops, level, unit);
  const previewKey = preview ? `${preview.level}:${preview.key}` : "";
  useEffect(() => {
    onPreview(preview);
    // Only re-run when the matched unit or level changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewKey, onPreview]);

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
    <form
      onSubmit={submit}
      noValidate
      aria-describedby={result ? messageId : undefined}
      className="mt-9 max-w-xl border-t border-ink/15 pt-6"
    >
      <h2 className="mb-4 font-sans text-[0.9375rem] font-bold tracking-normal text-ink">Find a unit</h2>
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
        <button type="submit" className="btn btn-primary col-span-2 self-end sm:col-span-1 sm:min-h-[44px]">
          <Search className="h-4 w-4" aria-hidden="true" />
          Find unit
        </button>
      </div>

      {!result && preview?.shop && (
        <p className="mt-3 flex items-center gap-2 text-sm text-ink-2">
          <span aria-hidden="true" className="h-2 w-2 rotate-45 bg-brass" />
          <span>
            <span className="font-semibold text-ink">{preview.shop.shopName}</span> is marked on level {preview.level}.
            Press Find unit to open it.
          </span>
        </p>
      )}

      <div id={messageId} aria-live="polite" className="min-h-[1.5rem]">
        {result && (
          <div className="mt-3 rounded-[3px] border border-line-strong bg-white px-3 py-2.5 text-sm">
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
  const [preview, setPreview] = useState(null);

  return (
    <section className="relative overflow-hidden border-b border-line bg-surface">
      <div className="mx-auto grid w-full max-w-[1360px] gap-10 px-4 pb-10 pt-10 sm:px-6 sm:pt-14 lg:px-8 xl:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] xl:gap-12 xl:pb-14 xl:pt-16">
        <div className="xl:pt-10">
          <h1 className="max-w-[13ch] text-[2.6rem] font-[760] leading-[1.03] tracking-[-0.025em] text-ink sm:text-[3.6rem] xl:text-[4.1rem]">
            Find any shop by its level and unit number.
          </h1>
          <p className="mt-6 max-w-[46ch] text-[1.0625rem] font-medium leading-relaxed text-ink-2">
            {loading ? (
              <Skeleton className="h-5 w-80 max-w-full" />
            ) : (
              <>
                {pluralize(shops.length, "shop")} across five levels, with {pluralize(offerCount, "current offer")}. Check
                deals and compare products before you visit.
              </>
            )}
          </p>
          <UnitSearch shops={shops} onOpenShop={onOpenShop} onSelectLevel={onSelectLevel} onPreview={setPreview} />
        </div>

        <div className="min-w-0">
          <MallModel
            shops={shops}
            loading={loading}
            highlight={preview}
            onOpenLevel={onSelectLevel}
            onOpenShop={onOpenShop}
          />
        </div>
      </div>
    </section>
  );
}
