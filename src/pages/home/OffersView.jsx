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

function OfferRow({ offer, compareIds, onToggleCompare, onOpenShop }) {
  const selected = compareIds.includes(offer.key);
  const ended = offer.status.key === "ended";
  return (
    <li className={`grid gap-4 px-4 py-5 sm:px-5 md:grid-cols-[minmax(0,1fr)_11rem] ${ended ? "bg-canvas/50" : ""}`}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          {offer.percent ? <span className="tag-offer num">{offer.percent}% off</span> : offer.offerDiscount && <span className="tag-offer">{offer.offerDiscount}</span>}
          <OfferStatus offer={offer} />
        </div>
        <h3 className={`mt-2 text-xl font-bold leading-snug ${ended ? "text-ink-2" : ""}`}>{offer.offerName}</h3>
        {offer.offerDiscription && <p className="mt-1 max-w-[65ch] text-[0.9375rem] text-ink-2">{offer.offerDiscription}</p>}
        <button
          type="button"
          onClick={() => onOpenShop(offer.shopId)}
          className="group mt-3 inline-flex items-center gap-2.5 rounded-md text-left"
        >
          <UnitPlate unit={offer.shopNumber} level={offer.shopFloor} size="sm" />
          <span className="text-sm">
            <span className="font-semibold text-ink underline decoration-ink/25 underline-offset-2 group-hover:decoration-ink">
              {offer.shopName}
            </span>
            <span className="ml-2 inline-flex items-center gap-1 text-ink-3">
              <LevelMark level={offer.shopFloor} size="sm" />
              Level {offer.shopFloor}
            </span>
          </span>
        </button>
      </div>

      <div className="flex flex-row items-end justify-between gap-3 border-t border-line pt-4 md:flex-col md:items-end md:justify-start md:border-0 md:pt-0 md:text-right">
        <div>
          <p className="font-display text-3xl font-bold leading-none num">{formatPrice(offer.offerDiscountPrice)}</p>
          {offer.offerOriginalPrice && (
            <p className="mt-1 text-sm text-ink-3">
              <span className="sr-only">Regular price </span>
              <s className="num">{formatPrice(offer.offerOriginalPrice)}</s>
            </p>
          )}
          {offer.offerExpier && (
            <p className="mt-1 text-[0.8125rem] text-ink-3">Until {formatDate(offer.offerExpier)}</p>
          )}
          {offer.stock && <p className="text-[0.8125rem] text-ink-3">{offer.stock}</p>}
        </div>
        <CompareToggle
          offerKey={offer.key}
          selected={selected}
          full={compareIds.length >= 4}
          onToggle={onToggleCompare}
        />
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
        <ul className="mt-4 divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
          {filtered.map((offer) => (
            <OfferRow
              key={offer.key}
              offer={offer}
              compareIds={compareIds}
              onToggleCompare={onToggleCompare}
              onOpenShop={onOpenShop}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
