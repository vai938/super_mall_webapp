import { useId, useMemo, useState } from "react";
import { ChevronRight, LayoutGrid, List, Search, Store } from "lucide-react";
import { CATEGORIES, LEVELS, categoryLabel, getLevel } from "../../data/mall";
import { pluralize } from "../../lib/format";
import { LevelMark, UnitPlate } from "../../components/ui/Signage";
import { EmptyState } from "../../components/ui/States";
import { currentOffers, matchesShop } from "./shopUtils";

const SORTS = {
  "level-asc": "Level, lowest first",
  "level-desc": "Level, highest first",
  name: "Name, A to Z",
};

function OffersCount({ shop }) {
  const count = currentOffers(shop).length;
  return count ? (
    <span className="tag-offer num">{pluralize(count, "offer")}</span>
  ) : (
    <span className="text-sm text-ink-4">No current offers</span>
  );
}

function ShopRow({ shop, onOpen }) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(shop)}
        className="group grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3.5 text-left transition-colors hover:bg-white sm:grid-cols-[auto_minmax(0,1.4fr)_minmax(0,1fr)_9rem_auto] sm:px-5"
      >
        <UnitPlate unit={shop.shopNumber} level={shop.shopFloor} className="row-span-2 sm:row-span-1" />
        <span className="min-w-0">
          <span className="block truncate font-display text-lg font-bold leading-tight text-ink">{shop.shopName}</span>
          <span className="block truncate text-sm text-ink-3">{categoryLabel(shop.shopType)}</span>
        </span>
        <span className="hidden min-w-0 truncate text-sm text-ink-2 sm:block">{shop.shopOwnerName}</span>
        <span className="col-start-2 sm:col-start-auto">
          <OffersCount shop={shop} />
        </span>
        <ChevronRight
          className="col-start-3 row-span-2 row-start-1 h-5 w-5 text-ink-4 transition-transform group-hover:translate-x-0.5 group-hover:text-ink sm:col-start-5 sm:row-span-1"
          aria-hidden="true"
        />
      </button>
    </li>
  );
}

function ShopCard({ shop, onOpen }) {
  return (
    <li className="flex">
      <button
        type="button"
        onClick={() => onOpen(shop)}
        className="flex w-full flex-col rounded-[4px] border border-line bg-surface p-5 text-left transition-[border-color,box-shadow,transform] duration-300 ease-weighted hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-panel"
      >
        <span className="flex items-center justify-between gap-3">
          <UnitPlate unit={shop.shopNumber} level={shop.shopFloor} />
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2">
            <LevelMark level={shop.shopFloor} size="sm" />
            Level {shop.shopFloor}
          </span>
        </span>
        <span className="mt-4 font-display text-xl font-bold leading-tight text-ink">{shop.shopName}</span>
        <span className="mt-0.5 text-sm text-ink-3">{categoryLabel(shop.shopType)}</span>
        {shop.description && <span className="mt-3 line-clamp-2 text-[0.9375rem] text-ink-2">{shop.description}</span>}
        <span className="mt-auto flex items-center justify-between gap-3 pt-5">
          <OffersCount shop={shop} />
          <span className="text-sm font-semibold text-ink">View shop</span>
        </span>
      </button>
    </li>
  );
}

export default function DirectoryView({ shops, onOpenShop }) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("all");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("level-asc");
  const [layout, setLayout] = useState("list");
  const searchId = useId();
  const categoryId = useId();
  const sortId = useId();

  const filtered = useMemo(() => {
    const list = shops.filter(
      (s) =>
        (level === "all" || Number(s.shopFloor) === Number(level)) &&
        (category === "all" || s.shopType === category) &&
        matchesShop(s, query)
    );
    if (sort === "name") return list.sort((a, b) => a.shopName.localeCompare(b.shopName));
    const dir = sort === "level-desc" ? -1 : 1;
    return list.sort(
      (a, b) => dir * (Number(a.shopFloor) - Number(b.shopFloor)) || Number(a.shopNumber) - Number(b.shopNumber)
    );
  }, [shops, level, category, query, sort]);

  const groups = useMemo(() => {
    if (sort === "name") return [{ level: null, shops: filtered }];
    const order = sort === "level-desc" ? [...LEVELS].reverse() : LEVELS;
    return order
      .map((l) => ({ level: l.number, shops: filtered.filter((s) => Number(s.shopFloor) === l.number) }))
      .filter((g) => g.shops.length);
  }, [filtered, sort]);

  const filtersActive = query || level !== "all" || category !== "all";
  const usedCategories = Object.entries(CATEGORIES).filter(([key]) => shops.some((s) => s.shopType === key));

  const clear = () => {
    setQuery("");
    setLevel("all");
    setCategory("all");
  };

  return (
    <div>
      <div className="panel p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_13rem_13rem]">
          <div>
            <label htmlFor={searchId} className="field-label">
              Search the directory
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
              <input
                id={searchId}
                type="search"
                className="input pl-9"
                placeholder="Shop, owner, product or unit number"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label htmlFor={categoryId} className="field-label">
              Category
            </label>
            <select id={categoryId} className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">All categories</option>
              {usedCategories.map(([key, label]) => (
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

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <div role="group" aria-label="Filter by level" className="flex flex-wrap gap-2">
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
          <div role="group" aria-label="Layout" className="flex rounded-[4px] border border-line-strong bg-white p-0.5">
            {[
              { key: "list", label: "List", icon: List },
              { key: "cards", label: "Cards", icon: LayoutGrid },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                aria-pressed={layout === key}
                onClick={() => setLayout(key)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-[3px] px-2.5 text-sm font-semibold transition-colors ${
                  layout === key ? "bg-navy text-white" : "text-ink-2 hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between gap-3" aria-live="polite">
        <p className="text-sm text-ink-2">
          <strong className="font-semibold text-ink num">{filtered.length}</strong> of {pluralize(shops.length, "shop")}
        </p>
        {filtersActive && (
          <button type="button" className="link text-sm" onClick={clear}>
            Clear filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-4">
          {shops.length === 0 ? (
            <EmptyState icon={Store} title="The directory is empty">
              No shops have been added yet. Shops appear here as soon as the mall office adds them.
            </EmptyState>
          ) : (
            <EmptyState
              icon={Search}
              title={
                level !== "all" && !query && category === "all"
                  ? `No shops on level ${level} yet`
                  : "No shops match these filters"
              }
              action={
                <button type="button" className="btn btn-secondary" onClick={clear}>
                  Clear filters
                </button>
              }
            >
              {query ? `Nothing matches “${query}”. ` : ""}Try another search or show every level.
            </EmptyState>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-8">
          {groups.map((group) => (
            <section key={group.level ?? "all"} aria-labelledby={group.level ? `group-${group.level}` : undefined}>
              {group.level && (
                <h3 id={`group-${group.level}`} className="mb-3 flex items-baseline gap-2.5 text-[1.35rem] font-[720]">
                  <LevelMark level={group.level} className="self-center" />
                  {getLevel(group.level)?.name}
                  <span className="hidden font-sans text-sm font-medium tracking-normal text-ink-3 sm:inline">
                    {getLevel(group.level)?.zone}
                  </span>
                </h3>
              )}
              {layout === "list" ? (
                <ul className="divide-y divide-line overflow-hidden rounded-[4px] border border-line bg-surface">
                  {group.shops.map((shop) => (
                    <ShopRow key={shop.id} shop={shop} onOpen={onOpenShop} />
                  ))}
                </ul>
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {group.shops.map((shop) => (
                    <ShopCard key={shop.id} shop={shop} onOpen={onOpenShop} />
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
