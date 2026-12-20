import { useMemo } from "react";
import { ArrowUpDown, Compass, Store, Tag } from "lucide-react";
import { LEVELS, categoryLabel, getLevel, levelColor } from "../../data/mall";
import StackDiagram from "./model/StackDiagram";
import { buildModel, fitFrame, hitTest, levelSlots } from "./model/mallModel";
import { formatPrice, pluralize } from "../../lib/format";
import { LevelMark, OfferStatus } from "../../components/ui/Signage";
import { EmptyState } from "../../components/ui/States";
import { currentOffers } from "./shopUtils";

const MINI = { width: 300, height: 270 };

/** Small version of the hero model with the chosen level raised. Selecting a level in it switches the plan. */
function LevelModel({ shops, level, highlightId, onSelect }) {
  const model = useMemo(() => buildModel(shops), [shops]);
  const frame = useMemo(() => fitFrame(model, MINI.width, MINI.height, 6), [model]);
  const handleClick = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const scale = MINI.width / rect.width;
    const hit = hitTest(model, frame, level, [(event.clientX - rect.left) * scale, (event.clientY - rect.top) * scale]);
    if (hit) onSelect(hit.level);
  };
  return (
    <div className="hidden cursor-pointer lg:block" onClick={handleClick} aria-hidden="true">
      <StackDiagram model={model} frame={frame} active={level} highlightKey={highlightId} className="h-auto w-full" />
    </div>
  );
}

function LevelPicker({ shops, offers, level, onSelect }) {
  return (
    <div role="group" aria-label="Choose a level" className="grid grid-cols-5 gap-2 lg:grid-cols-1 lg:gap-0 lg:border-t lg:border-line">
      {[...LEVELS].reverse().map((l) => {
        const count = shops.filter((s) => Number(s.shopFloor) === l.number).length;
        const offerCount = offers.filter((o) => Number(o.shopFloor) === l.number && o.status.key === "active").length;
        const selected = l.number === level;
        return (
          <button
            key={l.number}
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(l.number)}
            className={`relative flex flex-col items-center gap-1 rounded-[4px] border px-2 py-3 text-center transition-colors duration-300 lg:flex-row lg:gap-3 lg:rounded-none lg:border-0 lg:border-b lg:border-line lg:px-2 lg:py-3 lg:text-left ${
              selected ? "border-navy bg-white lg:bg-transparent" : "border-line bg-surface hover:bg-white lg:bg-transparent lg:hover:bg-white/60"
            }`}
          >
            <LevelMark level={l.number} size="lg" filled={selected} />
            <span className="lg:min-w-0 lg:flex-1">
              <span className="sr-only">Level {l.number}: </span>
              <span
                className={`hidden font-display text-[1.1rem] font-[700] leading-tight lg:block ${selected ? "text-navy" : ""}`}
                aria-hidden="true"
              >
                {l.name}
              </span>
              <span className="block text-xs text-ink-3 lg:text-[0.8125rem] num">
                {pluralize(count, "shop")}
                <span className="hidden lg:inline">{offerCount ? `, ${pluralize(offerCount, "offer")}` : ""}</span>
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

const HATCH = {
  backgroundImage: "repeating-linear-gradient(135deg, rgba(22,28,42,0.07) 0 1px, transparent 1px 7px)",
};

function UnitCell({ shop, row, level, highlighted, onOpen }) {
  // The fascia, in the level colour, faces the concourse.
  const fascia = row === "north" ? "bottom-0" : "top-0";
  if (!shop) {
    return <div aria-hidden="true" className="min-h-[104px] border-ink/40 bg-white/40" style={HATCH} />;
  }
  const offers = currentOffers(shop).length;
  return (
    <button
      type="button"
      onClick={() => onOpen(shop)}
      className={`group relative flex min-h-[104px] flex-col justify-between p-3 text-left transition-colors duration-200 ${
        highlighted ? "bg-brass-soft" : "bg-white hover:bg-[#F7F4EE]"
      }`}
    >
      <span aria-hidden="true" className={`absolute inset-x-0 ${fascia} h-[3px]`} style={{ backgroundColor: levelColor(level) }} />
      {highlighted && <span aria-hidden="true" className="pointer-events-none absolute inset-0 ring-2 ring-inset ring-brass" />}
      <span className="flex items-center justify-between gap-2">
        <span className="text-[0.8125rem] font-bold tracking-[0.04em] text-ink-2 num">{shop.shopNumber}</span>
        {offers > 0 && (
          <span className="tag-offer px-1 text-[0.6875rem]">
            <Tag className="h-3 w-3" aria-hidden="true" />
            <span className="num">{offers}</span>
            <span className="sr-only"> current {offers === 1 ? "offer" : "offers"}</span>
          </span>
        )}
      </span>
      <span className="mt-2 line-clamp-2 font-display text-[1rem] font-[700] leading-snug text-ink">{shop.shopName}</span>
      <span className="sr-only">, {categoryLabel(shop.shopType)}</span>
    </button>
  );
}

/** Architectural plan of a level: two rows of units either side of the concourse and atrium. */
function LevelPlan({ level, shops, highlightId, onOpenShop }) {
  const { columns, north, south } = levelSlots(shops);
  const grid = { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` };
  const row = (list, name) => (
    <div className="grid divide-x divide-ink/40" style={grid}>
      {list.map((shop, i) => (
        <UnitCell
          key={shop ? shop.id : `${name}-${i}`}
          shop={shop}
          row={name}
          level={level}
          highlighted={shop?.id === highlightId}
          onOpen={onOpenShop}
        />
      ))}
    </div>
  );

  return (
    <figure
      className="rounded-[4px] border border-line bg-[#FCFBF8] p-3 sm:p-5"
      style={{
        backgroundImage:
          "linear-gradient(rgba(58,86,131,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(58,86,131,0.06) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      <div className="overflow-x-auto" tabIndex={0} aria-label={`Level ${level} plan, scrolls sideways`}>
        <div
          key={level}
          className="animate-plan-in border-2 border-ink/85 bg-white shadow-panel"
          style={{ minWidth: `${columns * 8.5}rem` }}
        >
          {row(north, "north")}
          <div className="relative flex h-[76px] items-center border-y border-ink/40 bg-[#F4F1EA] px-4">
            <span className="text-xs font-semibold text-ink-3">Concourse</span>
            <span
              aria-hidden="true"
              className="absolute left-1/2 top-1/2 flex h-[46px] w-[32%] min-w-[9rem] -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-2 border border-dashed border-ink/45 bg-white/50"
            >
              <span className="h-5 w-5 rounded-full border border-brass bg-navy/10" />
              <ArrowUpDown className="h-4 w-4 text-ink-3" />
            </span>
            <span className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-ink-3">
              <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
              Lifts and escalators in the atrium
            </span>
          </div>
          {row(south, "south")}
        </div>
      </div>
      <figcaption className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-3">
        <span className="inline-flex items-center gap-1.5">
          <Compass className="h-4 w-4 text-ink-2" aria-hidden="true" />
          North is up. Schematic, not to scale.
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-3 w-4 border border-ink/50 bg-white" style={{ boxShadow: `inset 0 -3px 0 ${levelColor(level)}` }} />
          Shop in the directory
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-3 w-4 border border-ink/50" style={HATCH} />
          Other unit
        </span>
      </figcaption>
    </figure>
  );
}

export default function FloorGuideView({ shops, offers, level, onSelectLevel, highlightId, onOpenShop }) {
  const info = getLevel(level);
  const onLevel = useMemo(
    () => shops.filter((s) => Number(s.shopFloor) === level).sort((a, b) => a.shopNumber - b.shopNumber),
    [shops, level]
  );
  const levelOffers = offers.filter((o) => Number(o.shopFloor) === level && o.status.key !== "ended");

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-10">
      <div className="lg:sticky lg:top-32 lg:self-start">
        <LevelModel shops={shops} level={level} highlightId={highlightId} onSelect={onSelectLevel} />
        <LevelPicker shops={shops} offers={offers} level={level} onSelect={onSelectLevel} />
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex items-center gap-3">
            <LevelMark level={level} size="lg" filled />
            <div key={level} className="animate-plan-in">
              <h3 className="text-[1.75rem] font-[720] tracking-[-0.015em] sm:text-[2.1rem]">{info?.name}</h3>
              <p className="text-ink-3">{info?.zone}</p>
            </div>
          </div>
          <p className="text-sm text-ink-2 num">
            {pluralize(onLevel.length, "shop")}, {pluralize(levelOffers.filter((o) => o.status.key === "active").length, "current offer")}
          </p>
        </div>

        <div className="mt-5">
          {onLevel.length ? (
            <LevelPlan level={level} shops={onLevel} highlightId={highlightId} onOpenShop={onOpenShop} />
          ) : (
            <EmptyState icon={Store} title={`No shops on level ${level} yet`}>
              Units on this level haven&apos;t been let yet. Choose another level to see its shops.
            </EmptyState>
          )}
        </div>

        <section aria-labelledby="level-offers" className="mt-8">
          <h4 id="level-offers" className="text-xl font-[700]">
            Offers on this level
          </h4>
          {levelOffers.length ? (
            <ul className="mt-3 divide-y divide-line overflow-hidden rounded-[4px] border border-line bg-surface">
              {levelOffers.map((o) => (
                <li key={o.key}>
                  <button
                    type="button"
                    onClick={() => onOpenShop(o.shopId)}
                    className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3.5 text-left transition-colors hover:bg-white sm:px-5"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{o.offerName}</span>
                      <span className="flex flex-wrap items-center gap-x-3 text-sm text-ink-3">
                        <span>
                          Unit <span className="num">{o.shopNumber}</span>, {o.shopName}
                        </span>
                        <OfferStatus offer={o} />
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="figure block text-[1.6rem] num">{formatPrice(o.offerDiscountPrice)}</span>
                      {o.percent ? <span className="tag-offer num">{o.percent}% off</span> : null}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-3">
              <EmptyState compact icon={Tag} title="No offers on this floor yet">
                Shops on level {level} haven&apos;t published any current offers.
              </EmptyState>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
