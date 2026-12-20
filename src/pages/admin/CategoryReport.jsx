import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Download, Eye, Plus, Tags } from "lucide-react";
import { useShops } from "../../hooks/useShops";
import { downloadCsv } from "../../lib/csv";
import { CATEGORIES, categoryLabel } from "../../data/mall";
import { EmptyState } from "../../components/ui/States";
import { LevelLabel, UnitPlate } from "../../components/ui/Signage";
import { NotProvided, PageHeader, SectionTitle, ShopsGate } from "./AdminUI";
import { SHOP_CSV_COLUMNS, exportName, offerCounts, sortShops } from "./adminData";

const PAGE_SIZE = 6;

function CategoryChip({ label, count, selected, onSelect }) {
  return (
    <button type="button" className="chip min-h-[40px]" aria-pressed={selected} onClick={onSelect}>
      {label}
      <span className={`num ${selected ? "text-white/75" : count === 0 ? "text-ink-4" : "text-ink-3"}`}>{count}</span>
    </button>
  );
}

export default function CategoryReport() {
  const shopsState = useShops();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawCategory = searchParams.get("category");
  const category = rawCategory && Object.hasOwn(CATEGORIES, rawCategory) ? rawCategory : null;
  // Page is tied to the category it was chosen for, so switching category starts at page 1.
  const [pageState, setPageState] = useState({ category, page: 1 });
  const page = pageState.category === category ? pageState.page : 1;

  const counts = useMemo(() => {
    const result = {};
    for (const shop of shopsState.shops) result[shop.shopType] = (result[shop.shopType] || 0) + 1;
    return result;
  }, [shopsState.shops]);

  const rows = useMemo(
    () => sortShops(category ? shopsState.shops.filter((s) => s.shopType === category) : shopsState.shops, "unit"),
    [shopsState.shops, category]
  );

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageRows = rows.slice(start, start + PAGE_SIZE);

  const selectCategory = (key) => {
    setSearchParams(key ? { category: key } : {}, { replace: true });
    setPageState({ category: key, page: 1 });
  };
  const goToPage = (n) => setPageState({ category, page: n });

  const selectionLabel = category ? categoryLabel(category) : "All categories";
  const ready = shopsState.status === "ready";

  return (
    <>
      <PageHeader
        title="Categories"
        description="See which shops trade in each category and how many current offers they run."
        actions={
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!ready || rows.length === 0}
            onClick={() => downloadCsv(exportName(`${category || "all"}-shops`), SHOP_CSV_COLUMNS, rows)}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </button>
        }
      />

      <ShopsGate shopsState={shopsState} loadingLabel="Loading categories">
        <div role="group" aria-label="Filter by category" className="mb-6 flex flex-wrap gap-2">
          <CategoryChip
            label="All categories"
            count={shopsState.shops.length}
            selected={!category}
            onSelect={() => selectCategory(null)}
          />
          {Object.entries(CATEGORIES).map(([key, label]) => (
            <CategoryChip
              key={key}
              label={label}
              count={counts[key] || 0}
              selected={category === key}
              onSelect={() => selectCategory(key)}
            />
          ))}
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon={Tags}
            title={category ? `No shops in ${selectionLabel} yet` : "No shops yet"}
            action={
              <Link to="/admin/create_shop" className="btn btn-primary">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add a shop
              </Link>
            }
          >
            {category
              ? `When you add a shop and choose ${selectionLabel} as its category, it appears here.`
              : "Shops you add appear here, grouped by category."}
          </EmptyState>
        ) : (
          <section aria-labelledby="category-heading" className="panel overflow-hidden">
            <SectionTitle
              id="category-heading"
              title={selectionLabel}
              description={`${rows.length} ${rows.length === 1 ? "shop" : "shops"}, sorted by unit number.`}
            />
            <div className="overflow-x-auto">
              <table className="data-table min-w-[680px]">
                <caption className="sr-only">
                  Shops in {selectionLabel}, page {currentPage} of {totalPages}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Unit</th>
                    <th scope="col">Shop</th>
                    <th scope="col">Level</th>
                    <th scope="col">Owner</th>
                    <th scope="col">Current offers</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((shop) => {
                    const { active } = offerCounts(shop);
                    return (
                      <tr key={shop.id}>
                        <td>
                          <UnitPlate unit={shop.shopNumber} level={shop.shopFloor} size="sm" />
                        </td>
                        <td>
                          <span className="block font-semibold text-ink">{shop.shopName}</span>
                          {!category && <span className="block text-[0.8125rem] text-ink-3">{categoryLabel(shop.shopType)}</span>}
                        </td>
                        <td>
                          <LevelLabel level={shop.shopFloor} short />
                        </td>
                        <td className="text-ink-2">{shop.shopOwnerName || <NotProvided />}</td>
                        <td>
                          {active > 0 ? (
                            <span className="tag-offer num">{active} current</span>
                          ) : (
                            <span className="text-ink-4">None</span>
                          )}
                        </td>
                        <td className="text-right">
                          <Link to={`/admin/view/${shop.id}`} className="btn btn-sm btn-ghost" aria-label={`View ${shop.shopName}`}>
                            <Eye className="h-4 w-4" aria-hidden="true" />
                            View
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line px-5 py-3 sm:px-6">
              <p className="text-sm text-ink-3 num" aria-live="polite">
                Showing {start + 1}–{start + pageRows.length} of {rows.length}
              </p>
              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    className="icon-btn h-10 w-10 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Previous page"
                    disabled={currentPage === 1}
                    onClick={() => goToPage(currentPage - 1)}
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <span className="min-w-[4.5rem] text-center text-sm text-ink-2 num">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    className="icon-btn h-10 w-10 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Next page"
                    disabled={currentPage === totalPages}
                    onClick={() => goToPage(currentPage + 1)}
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </section>
        )}
      </ShopsGate>
    </>
  );
}
