import { useId, useMemo, useState } from "react";
import { Check, Plus, Search, Tag } from "lucide-react";
import { LEVELS } from "../../data/mall";
import { formatDate, formatPrice, pluralize } from "../../lib/format";
import { LevelMark, OfferStatus, UnitPlate } from "../../components/ui/Signage";
import { EmptyState } from "../../components/ui/States";
import { matchesOffer } from "./shopUtils";

const STATUS_FILTERS = {
  open: "Current and upcoming",
  active: "Current only",
  upcoming: "Upcoming only",
  ended: "Ended",
  all: "All offers",
};

const SORTS = {
  saving: "Biggest discount",
  price: "Lowest price",
  ending: "Ending soonest",
};

export function CompareToggle({ offerKey, selected, onToggle, full }) {
  const disabled = !selected && full;
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      title={disabled ? "You can compare up to four offers" : undefined}
      onClick={() => onToggle(offerKey)}
      className={`btn btn-sm ${selected ? "btn-primary" : "btn-secondary"}`}
    >
      {selected ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
      {selected ? "Comparing" : "Compare"}
    </button>
  );
}

function ShopLink({ offer, onOpenShop }) {
  return (
    <button
      type="button"
      onClick={() => onOpenShop(offer.shopId)}
      className="group inline-flex items-center gap-2.5 rounded-[3px] text-left"
    >
      <UnitPlate unit={offer.shopNumber} level={offer.shopFloor} size="sm" />
      <span className="text-sm leading-tight">
        <span className="block font-semibold text-ink underline decoration-ink/20 underline-offset-[3px] transition-colors group-hover:decoration-brass">
          {offer.shopName}
        </span>
        <span className="mt-0.5 inline-flex items-center gap-1.5 text-ink-3">
          <LevelMark level={offer.shopFloor} size="sm" />
          Level {offer.shopFloor}
        </span>
      </span>
    </button>
  );
}

function DiscountLine({ offer }) {
  if (offer.percent) return <span className="tag-offer num">{offer.percent}% off</span>;
  return offer.offerDiscount ? <span className="tag-offer">{offer.offerDiscount}</span> : null;
}

function RegularPrice({ offer, className = "" }) {
  if (!offer.offerOriginalPrice) return null;
  return (
    <span className={`text-ink-3 ${className}`}>
      <span className="sr-only">Regular price </span>
      <s className="num decoration-ink/40">{formatPrice(offer.offerOriginalPrice)}</s>
    </span>
  );
}

/** The first offer in the list, set as a feature with large price typography. */
function LeadOffer({ offer, compareIds, onToggleCompare, onOpenShop }) {
  const selected = compareIds.includes(offer.key);
  return (
    <li className="relative grid overflow-hidden rounded-[4px] border border-line bg-surface lg:col-span-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[2px] bg-brass" />
      <div className="flex flex-col justify-between gap-6 border-b border-line bg-[linear-gradient(180deg,#F6F1E7_0%,#FAF9F6_100%)] p-6 sm:p-8 md:border-b-0 md:border-r">
        <div className="flex flex-wrap items-center gap-3">
          <DiscountLine offer={offer} />
          {offer.saving ? (
            <span className="text-sm font-semibold text-brass-deep num">You save {formatPrice(offer.saving)}</span>
          ) : null}
        </div>
        <div>
          <p className="figure text-[3.4rem] num sm:text-[4.6rem]">{formatPrice(offer.offerDiscountPrice)}</p>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-3 text-[0.9375rem]">
            <RegularPrice offer={offer} className="text-lg" />
            {offer.offerExpier && <span className="text-ink-3">until {formatDate(offer.offerExpier)}</span>}
          </p>
        </div>
      </div>
      <div className="flex flex-col p-6 sm:p-8">
        <OfferStatus offer={offer} />
        <h3 className="mt-2 text-[1.75rem] font-[720] leading-[1.1] tracking-[-0.015em] sm:text-[2.1rem]">{offer.offerName}</h3>
        {offer.offerDiscription && <p className="mt-3 max-w-[52ch] text-[0.9375rem] text-ink-2">{offer.offerDiscription}</p>}
        {offer.stock && <p className="mt-2 text-sm text-ink-3">{offer.stock}</p>}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-7">
          <ShopLink offer={offer} onOpenShop={onOpenShop} />
          <CompareToggle offerKey={offer.key} selected={selected} full={compareIds.length >= 4} onToggle={onToggleCompare} />
        </div>
      </div>
    </li>
  );
}

function OfferEntry({ offer, compareIds, onToggleCompare, onOpenShop }) {
  const selected = compareIds.includes(offer.key);
  const ended = offer.status.key === "ended";
  return (
    <li className={`flex flex-col border-t border-ink/15 pt-5 ${ended ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <DiscountLine offer={offer} />
        <OfferStatus offer={offer} />
      </div>
      <h3 className="mt-3 text-[1.45rem] font-[700] leading-[1.15] tracking-[-0.01em]">{offer.offerName}</h3>
      {offer.offerDiscription && (
        <p className="mt-1.5 line-clamp-2 max-w-[60ch] text-[0.9375rem] text-ink-2">{offer.offerDiscription}</p>
      )}
      <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="figure text-[2.4rem] num">{formatPrice(offer.offerDiscountPrice)}</span>
        <RegularPrice offer={offer} />
        {offer.offerExpier && <span className="text-[0.8125rem] text-ink-3">until {formatDate(offer.offerExpier)}</span>}
      </div>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-5">
        <ShopLink offer={offer} onOpenShop={onOpenShop} />
        <CompareToggle offerKey={offer.key} selected={selected} full={compareIds.length >= 4} onToggle={onToggleCompare} />
      </div>
    </li>
  );
}

export default function OffersView({ offers, compareIds, onToggleCompare, onOpenShop }) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("all");
  const [status, setStatus] = useState("open");
  const [sort, setSort] = useState("saving");
  const searchId = useId();
  const statusId = useId();
  const sortId = useId();

  const filtered = useMemo(() => {
    const list = offers.filter((o) => {
      const statusOk =
        status === "all" ||
        (status === "open" ? o.status.key !== "ended" : o.status.key === status);
      return statusOk && (level === "all" || Number(o.shopFloor) === Number(level)) && matchesOffer(o, query);
    });
    const byEnd = (o) => (o.offerExpier ? new Date(o.offerExpier).getTime() : Infinity);
    const sorters = {
      saving: (a, b) => (b.percent || 0) - (a.percent || 0),
      price: (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity),
      ending: (a, b) => byEnd(a) - byEnd(b),
    };
    return list.sort(sorters[sort]);
  }, [offers, status, level, query, sort]);

  const filtersActive = query || level !== "all" || status !== "open";
  const clear = () => {
    setQuery("");
    setLevel("all");
    setStatus("open");
  };

  const emptyTitle = () => {
    if (offers.length === 0) return "No offers yet";
    if (level !== "all" && !query) {
      return status === "ended" ? `No ended offers on level ${level}` : `No offers on level ${level} yet`;
    }
    return "No offers match these filters";
  };

  return (
    <div>
      <div className="panel p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_13rem_13rem]">
          <div>
            <label htmlFor={searchId} className="field-label">
              Search offers
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
              <input
                id={searchId}
                type="search"
                className="input pl-9"
                placeholder="Product, shop or unit number"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label htmlFor={statusId} className="field-label">
              Show
            </label>
            <select id={statusId} className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
              {Object.entries(STATUS_FILTERS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={sortId} className="field-label">
              Sort by
            </label>
            <select id={sortId} className="input" value={sort} onChange={(e) => setSort(e.target.value)}>
              {Object.entries(SORTS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div role="group" aria-label="Filter by level" className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
          <button type="button" className="chip" aria-pressed={level === "all"} onClick={() => setLevel("all")}>
            All levels
          </button>
          {LEVELS.map((l) => (
            <button
              key={l.number}
              type="button"
              className="chip"
              aria-pressed={Number(level) === l.number}
              onClick={() => setLevel(String(l.number))}
            >
              <LevelMark level={l.number} size="sm" />
              <span className="sr-only">Level </span>
              <span className="hidden sm:inline" aria-hidden="true">
                Level{" "}
              </span>
              {l.number}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between gap-3" aria-live="polite">
        <p className="text-sm text-ink-2">
          <strong className="font-semibold text-ink num">{filtered.length}</strong> {filtered.length === 1 ? "offer" : "offers"}
          {compareIds.length > 0 && <span className="text-ink-3">, {compareIds.length} of 4 selected to compare</span>}
        </p>
        {filtersActive && (
          <button type="button" className="link text-sm" onClick={clear}>
            Clear filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={Tag}
            title={emptyTitle()}
            action={
              filtersActive && (
                <button type="button" className="btn btn-secondary" onClick={clear}>
                  {level !== "all" && !query ? "Show all levels" : "Clear filters"}
                </button>
              )
            }
          >
            {offers.length === 0
              ? "Shops haven't published any offers. Check back soon."
              : query
                ? `Nothing matches “${query}”. Try a shorter search.`
                : `Offers appear here as soon as shops publish them. ${pluralize(
                    offers.filter((o) => o.status.key !== "ended").length,
                    "offer is",
                    "offers are"
                  )} running elsewhere in the mall.`}
          </EmptyState>
        </div>
      ) : (
        <ul className="mt-5 grid gap-x-12 gap-y-12 lg:grid-cols-2">
          {filtered.map((offer, index) => {
            const props = { offer, compareIds, onToggleCompare, onOpenShop };
            return index === 0 && filtered.length >= 3 ? (
              <LeadOffer key={offer.key} {...props} />
            ) : (
              <OfferEntry key={offer.key} {...props} />
            );
          })}
        </ul>
      )}
    </div>
  );
}
