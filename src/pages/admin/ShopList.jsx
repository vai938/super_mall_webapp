import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Download, Eye, Pencil, Plus, SearchX, Store, Tag, Trash2 } from "lucide-react";
import { useShops } from "../../hooks/useShops";
import { useFeedback } from "../../components/ui/Feedback";
import { EmptyState } from "../../components/ui/States";
import { LevelLabel, UnitPlate } from "../../components/ui/Signage";
import { deleteShop } from "../../services/mallStore";
import { CATEGORIES, LEVELS, categoryLabel } from "../../data/mall";
import { downloadCsv } from "../../lib/csv";
import { pluralize } from "../../lib/format";
import {
  SHOP_CSV_COLUMNS,
  exportName,
  normalizeText,
  offerCounts,
  parseLevel,
  sortShops,
} from "./adminData";
import { PageHeader, SearchField, ShopsGate, SortableTh } from "./AdminUI";

const SORT_OPTIONS = [
  { value: "unit:asc", label: "Unit, low to high" },
  { value: "unit:desc", label: "Unit, high to low" },
  { value: "name:asc", label: "Name, A to Z" },
  { value: "name:desc", label: "Name, Z to A" },
  { value: "level:asc", label: "Level, 1 to 5" },
  { value: "level:desc", label: "Level, 5 to 1" },
];

function OffersCell({ shop }) {
  const counts = offerCounts(shop);
  if (counts.active) return <span className="tag-offer num">{counts.active} current</span>;
  if (counts.upcoming) return <span className="text-sm font-medium text-ink-2 num">{counts.upcoming} upcoming</span>;
  return <span className="text-sm text-ink-4">None</span>;
}

function RowActions({ shop, onDelete, deleting }) {
  return (
    <div className="flex items-center justify-end gap-0.5">
      <Link to={`/admin/view/${shop.id}`} className="icon-btn h-10 w-10" aria-label={`View ${shop.shopName}`} title="View">
        <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
      </Link>
      <Link
        to={`/admin/edit/${shop.id}`}
        className="icon-btn h-10 w-10"
        aria-label={`Edit ${shop.shopName}`}
        title="Edit details"
      >
        <Pencil className="h-[18px] w-[18px]" aria-hidden="true" />
      </Link>
      <Link
        to={`/admin/view/offer/${shop.id}`}
        className="icon-btn h-10 w-10"
        aria-label={`Manage offers for ${shop.shopName}`}
        title="Manage offers"
      >
        <Tag className="h-[18px] w-[18px]" aria-hidden="true" />
      </Link>
      <button
        type="button"
        onClick={() => onDelete(shop)}
        disabled={deleting}
        className="icon-btn h-10 w-10 hover:bg-danger-soft hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
        aria-label={`Delete ${shop.shopName}`}
        title="Delete shop"
      >
        <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
      </button>
    </div>
  );
}

export default function ShopList() {
  const shopsState = useShops();
  const { shops } = shopsState;
  const { confirm, toast } = useFeedback();
  const [params, setParams] = useSearchParams();
  const [sort, setSort] = useState({ key: "unit", dir: "asc" });
  const [deletingId, setDeletingId] = useState(null);

  const query = params.get("q") || "";
  const level = parseLevel(params.get("level"));
  const category = Object.hasOwn(CATEGORIES, params.get("category") || "") ? params.get("category") : "";
  const filtered = Boolean(query.trim() || level || category);

  const setParam = (key, value) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true }
    );
  };

  const clearFilters = () => setParams({}, { replace: true });

  const rows = useMemo(() => {
    const q = normalizeText(query);
    const matches = shops.filter((shop) => {
      if (level && Number(shop.shopFloor) !== level) return false;
      if (category && shop.shopType !== category) return false;
      if (!q) return true;
      return (
        normalizeText(shop.shopName).includes(q) ||
        normalizeText(shop.shopOwnerName).includes(q) ||
        String(shop.shopNumber).includes(q)
      );
    });
    return sortShops(matches, sort.key, sort.dir);
  }, [shops, query, level, category, sort]);

  const handleSort = (key) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));

  const handleDelete = async (shop) => {
    const ok = await confirm({
      title: `Delete ${shop.shopName}?`,
      message: `Unit ${shop.shopNumber} and all of its offers will be removed from the directory. This can't be undone.`,
      confirmLabel: "Delete shop",
      tone: "danger",
    });
    if (!ok) return;
    setDeletingId(shop.id);
    try {
      await deleteShop(shop.id);
      toast(`Deleted ${shop.shopName}.`);
    } catch (error) {
      toast(error?.message || `${shop.shopName} couldn't be deleted. Try again.`, { tone: "error" });
    } finally {
      setDeletingId(null);
    }
  };

  const handleExport = () => {
    downloadCsv(exportName(filtered ? "shops-filtered" : "shops"), SHOP_CSV_COLUMNS, rows);
  };

  const ready = shopsState.status === "ready";

  return (
    <>
      <PageHeader
        title="All shops"
        description="Every shop in the directory. Search or filter, then open a shop to change its details or offers."
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleExport}
              disabled={!ready || rows.length === 0}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export CSV
            </button>
            <Link to="/admin/create_shop" className="btn btn-primary">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add a shop
            </Link>
          </>
        }
      />

      <ShopsGate shopsState={shopsState} loadingLabel="Loading shops">
        {shops.length === 0 ? (
          <EmptyState
            icon={Store}
            title="No shops in the directory yet"
            action={
              <Link to="/admin/create_shop" className="btn btn-primary">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add a shop
              </Link>
            }
          >
            Shops you add appear here and in the public directory.
          </EmptyState>
        ) : (
          <div className="space-y-4">
            <div className="panel grid gap-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-[minmax(0,1fr)_12rem_14rem]">
              <SearchField
                id="shop-search"
                label="Search"
                value={query}
                onChange={(value) => setParam("q", value)}
                placeholder="Shop name, owner or unit"
                className="sm:col-span-2 lg:col-span-1"
              />
              <div>
                <label htmlFor="shop-level" className="field-label">
                  Level
                </label>
                <select
                  id="shop-level"
                  className="input"
                  value={level || ""}
                  onChange={(e) => setParam("level", e.target.value)}
                >
                  <option value="">All levels</option>
                  {LEVELS.map((l) => (
                    <option key={l.number} value={l.number}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="shop-category" className="field-label">
                  Category
                </label>
                <select
                  id="shop-category"
                  className="input"
                  value={category}
                  onChange={(e) => setParam("category", e.target.value)}
                >
                  <option value="">All categories</option>
                  {Object.entries(CATEGORIES).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p aria-live="polite" className="text-sm text-ink-2">
                {filtered
                  ? `Showing ${rows.length} of ${pluralize(shops.length, "shop")}`
                  : `${pluralize(shops.length, "shop")}`}
              </p>
              <div className="flex items-center gap-2">
                {filtered && (
                  <button type="button" className="btn btn-sm btn-ghost" onClick={clearFilters}>
                    Clear filters
                  </button>
                )}
                <label htmlFor="shop-sort" className="sr-only">
                  Sort shops
                </label>
                <select
                  id="shop-sort"
                  className="input min-h-[40px] w-auto text-sm sm:hidden"
                  value={`${sort.key}:${sort.dir}`}
                  onChange={(e) => {
                    const [key, dir] = e.target.value.split(":");
                    setSort({ key, dir });
                  }}
                >
                  {SORT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {rows.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="No shops match these filters"
                action={
                  <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                    Clear filters
                  </button>
                }
              >
                Check the spelling, or search by unit number instead. Clearing the filters shows all{" "}
                {pluralize(shops.length, "shop")}.
              </EmptyState>
            ) : (
              <>
                {/* Tablet and desktop */}
                <div className="panel hidden overflow-x-auto sm:block">
                  <table className="data-table">
                    <caption className="sr-only">
                      Shops in the directory, sorted by {sort.key} ({sort.dir === "asc" ? "ascending" : "descending"})
                    </caption>
                    <thead>
                      <tr>
                        <SortableTh label="Unit" sortKey="unit" sort={sort} onSort={handleSort} className="w-24" />
                        <SortableTh label="Shop" sortKey="name" sort={sort} onSort={handleSort} />
                        <SortableTh
                          label="Level"
                          sortKey="level"
                          sort={sort}
                          onSort={handleSort}
                          className="hidden md:table-cell"
                        />
                        <th scope="col" className="hidden lg:table-cell">
                          Category
                        </th>
                        <th scope="col">Offers</th>
                        <th scope="col" className="text-right">
                          <span className="sr-only">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((shop) => (
                        <tr key={shop.id}>
                          <td>
                            <UnitPlate unit={shop.shopNumber} level={shop.shopFloor} size="sm" />
                          </td>
                          <td className="min-w-[12rem]">
                            <Link to={`/admin/view/${shop.id}`} className="font-semibold text-ink hover:underline">
                              {shop.shopName}
                            </Link>
                            <p className="text-[0.8125rem] text-ink-3">{shop.shopOwnerName}</p>
                          </td>
                          <td className="hidden whitespace-nowrap md:table-cell">
                            <LevelLabel level={shop.shopFloor} short />
                          </td>
                          <td className="hidden text-ink-2 lg:table-cell">{categoryLabel(shop.shopType)}</td>
                          <td className="whitespace-nowrap">
                            <OffersCell shop={shop} />
                          </td>
                          <td className="py-1.5">
                            <RowActions shop={shop} onDelete={handleDelete} deleting={deletingId === shop.id} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Phones */}
                <ul className="panel divide-y divide-line sm:hidden" aria-label="Shops">
                  {rows.map((shop) => (
                    <li key={shop.id} className="px-4 py-4">
                      <div className="flex items-start gap-3">
                        <UnitPlate unit={shop.shopNumber} level={shop.shopFloor} size="sm" className="mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <Link to={`/admin/view/${shop.id}`} className="font-semibold text-ink hover:underline">
                            {shop.shopName}
                          </Link>
                          <p className="text-[0.8125rem] text-ink-3">
                            {shop.shopOwnerName}
                            <br />
                            {categoryLabel(shop.shopType)}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                            <LevelLabel level={shop.shopFloor} short />
                            <OffersCell shop={shop} />
                          </div>
                        </div>
                      </div>
                      <div className="-mx-2 mt-2">
                        <RowActions shop={shop} onDelete={handleDelete} deleting={deletingId === shop.id} />
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </ShopsGate>
    </>
  );
}
