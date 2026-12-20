import { useMemo } from "react";
import { ArrowUpDown, Store, Tag } from "lucide-react";
import { LEVELS, categoryLabel, getLevel, levelColor } from "../../data/mall";
import { formatPrice, pluralize } from "../../lib/format";
import { LevelMark, OfferStatus } from "../../components/ui/Signage";
import { EmptyState } from "../../components/ui/States";
import { currentOffers } from "./shopUtils";

function LevelPicker({ shops, offers, level, onSelect }) {
  return (
    <div role="group" aria-label="Choose a level" className="grid grid-cols-5 gap-2 lg:grid-cols-1 lg:gap-0 lg:self-start lg:overflow-hidden lg:rounded-lg lg:border lg:border-line lg:bg-surface">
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
            className={`relative flex flex-col items-center gap-1 rounded-lg border px-2 py-3 text-center transition-colors lg:flex-row lg:gap-3 lg:rounded-none lg:border-0 lg:border-b lg:border-line lg:px-4 lg:py-3.5 lg:text-left lg:last:border-b-0 ${
              selected ? "border-ink bg-surface lg:bg-canvas" : "border-line bg-surface hover:bg-canvas/70"
            }`}
          >
            {selected && (
              <span aria-hidden="true" className="absolute inset-x-2 bottom-0 h-[3px] bg-signal lg:inset-x-auto lg:inset-y-0 lg:left-0 lg:h-auto lg:w-[3px]" />
            )}
            <LevelMark level={l.number} size="lg" />
            <span className="lg:min-w-0 lg:flex-1">
              <span className="sr-only">Level {l.number}: </span>
              <span className="hidden font-display text-lg font-bold leading-tight lg:block" aria-hidden="true">
                {l.name}
              </span>
              <span className="block text-xs text-ink-3 lg:text-sm num">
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

function UnitTile({ shop, highlighted, onOpen }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(shop)}
      className={`group relative flex min-h-[92px] flex-col justify-between rounded-plate border bg-surface p-2.5 text-left transition-[border-color,box-shadow] hover:border-ink/40 hover:shadow-panel ${
        highlighted ? "border-ink ring-4 ring-signal" : "border-line-strong"
      }`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="font-display text-lg font-bold leading-none num">{shop.shopNumber}</span>
        {currentOffers(shop).length > 0 && (
          <span className="tag-offer px-1 py-0.5 text-[0.6875rem]">
            <Tag className="h-3 w-3" aria-hidden="true" />
            <span className="num">{currentOffers(shop).length}</span>
            <span className="sr-only"> current offers</span>
          </span>
        )}
      </span>
      <span className="mt-2 line-clamp-2 text-[0.8125rem] font-semibold leading-snug text-ink">{shop.shopName}</span>
      <span className="sr-only">, {categoryLabel(shop.shopType)}</span>
    </button>
  );
}

/** Schematic corridor plan: units alternate either side of the concourse. */
function LevelPlan({ level, shops, highlightId, onOpenShop }) {
  const north = shops.filter((_, i) => i % 2 === 0);
  const south = shops.filter((_, i) => i % 2 === 1);
  const color = levelColor(level);
  const cols = Math.max(north.length, south.length, 2);
  const grid = { gridTemplateColumns: `repeat(${cols}, minmax(7.5rem, 10.5rem))` };

  return (
    <figure className="overflow-x-auto rounded-lg border border-line bg-canvas p-3 sm:p-4" tabIndex={0} aria-label={`Level ${level} plan, scrolls sideways`}>
      <div className="min-w-max sm:min-w-0">
        <div className="grid gap-2" style={grid}>
          {north.map((s) => (
            <UnitTile key={s.id} shop={s} highlighted={s.id === highlightId} onOpen={onOpenShop} />
          ))}
        </div>
        <div className="my-2 flex items-center gap-3 rounded-plate px-3 py-2 text-xs font-semibold text-white" style={{ backgroundColor: color }}>
          <ArrowUpDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Lifts and escalators</span>
          <span aria-hidden="true" className="h-px flex-1 border-t border-dashed border-white/50" />
          <span className="hidden sm:inline">Main concourse, level {level}</span>
        </div>
        {south.length > 0 && (
          <div className="grid gap-2" style={grid}>
            {south.map((s) => (
              <UnitTile key={s.id} shop={s} highlighted={s.id === highlightId} onOpen={onOpenShop} />
            ))}
          </div>
        )}
      </div>
      <figcaption className="mt-3 text-xs text-ink-3">Schematic layout, not to scale. Select a unit for details.</figcaption>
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
    <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-8">
      <LevelPicker shops={shops} offers={offers} level={level} onSelect={onSelectLevel} />

      <div className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex items-center gap-3">
            <LevelMark level={level} size="lg" />
            <div>
              <h3 className="text-2xl font-bold sm:text-3xl">{info?.name}</h3>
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
          <h4 id="level-offers" className="text-lg font-bold">
            Offers on this level
          </h4>
          {levelOffers.length ? (
            <ul className="mt-3 divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
              {levelOffers.map((o) => (
                <li key={o.key}>
                  <button
                    type="button"
                    onClick={() => onOpenShop(o.shopId)}
                    className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 text-left hover:bg-canvas/70"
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
                      <span className="block font-display text-xl font-bold num">{formatPrice(o.offerDiscountPrice)}</span>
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
