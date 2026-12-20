import { useId, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Plus, SearchX, Users } from "lucide-react";
import { useShops } from "../../hooks/useShops";
import { downloadCsv } from "../../lib/csv";
import { telHref } from "../../lib/format";
import { LEVELS, categoryLabel } from "../../data/mall";
import { EmptyState } from "../../components/ui/States";
import { LevelLabel, UnitPlate } from "../../components/ui/Signage";
import { NotProvided, PageHeader, SearchField, ShopsGate } from "./AdminUI";
import { exportName, levelName, normalizeText, parseLevel, sortShops } from "./adminData";

const OWNER_CSV_COLUMNS = [
  { label: "Owner", value: (s) => s.shopOwnerName },
  { label: "Occupation", value: (s) => s.ownerOccupation },
  { label: "Shop", value: (s) => s.shopName },
  { label: "Unit", value: (s) => s.shopNumber },
  { label: "Level", value: (s) => levelName(s.shopFloor) },
  { label: "Category", value: (s) => categoryLabel(s.shopType) },
  { label: "Phone", value: (s) => s.contactPhone },
  { label: "Email", value: (s) => s.email },
];

const digitsOnly = (value) => String(value ?? "").replace(/\D/g, "");

function matches(shop, query) {
  if (!query) return true;
  const text = normalizeText(query);
  if ([shop.shopOwnerName, shop.shopName, shop.contactPhone].some((v) => normalizeText(v).includes(text))) return true;
  const digits = digitsOnly(query);
  return digits.length >= 3 && digitsOnly(shop.contactPhone).includes(digits);
}

export default function OwnerRegistry() {
  const shopsState = useShops();
  const levelFilterId = useId();
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("");

  const levelNumber = parseLevel(level);
  const filtered = useMemo(
    () =>
      sortShops(
        shopsState.shops.filter((s) => (!levelNumber || Number(s.shopFloor) === levelNumber) && matches(s, query.trim())),
        "owner"
      ),
    [shopsState.shops, levelNumber, query]
  );

  const isFiltered = Boolean(query.trim() || levelNumber);
  const clearFilters = () => {
    setQuery("");
    setLevel("");
  };
  const total = shopsState.shops.length;
  const ready = shopsState.status === "ready";

  return (
    <>
      <PageHeader
        title="Shop owners"
        description="Contact details for the owner of every shop, with their unit and level."
        actions={
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!ready || filtered.length === 0}
            onClick={() => downloadCsv(exportName("shop-owners"), OWNER_CSV_COLUMNS, filtered)}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </button>
        }
      />

      <ShopsGate shopsState={shopsState} loadingLabel="Loading shop owners">
        {total === 0 ? (
          <EmptyState
            icon={Users}
            title="No shop owners yet"
            action={
              <Link to="/admin/create_shop" className="btn btn-primary">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add a shop
              </Link>
            }
          >
            Owners are listed here once you add their shop.
          </EmptyState>
        ) : (
          <>
            <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px] sm:items-end">
              <SearchField
                id="owner-search"
                label="Search owners"
                value={query}
                onChange={setQuery}
                placeholder="Owner, shop or phone number"
              />
              <div>
                <label htmlFor={levelFilterId} className="field-label">
                  Level
                </label>
                <select id={levelFilterId} className="input" value={level} onChange={(e) => setLevel(e.target.value)}>
                  <option value="">All levels</option>
                  {LEVELS.map((l) => (
                    <option key={l.number} value={l.number}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mb-3 flex min-h-[40px] flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-ink-3 num" aria-live="polite">
                {isFiltered
                  ? `${filtered.length} of ${total} ${total === 1 ? "owner" : "owners"}`
                  : `${total} ${total === 1 ? "owner" : "owners"}`}
              </p>
              {isFiltered && (
                <button type="button" className="btn btn-sm btn-ghost" onClick={clearFilters}>
                  Clear filters
                </button>
              )}
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="No owners match these filters"
                action={
                  <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                    Clear filters
                  </button>
                }
              >
                Check the spelling, search by part of a phone number, or choose a different level.
              </EmptyState>
            ) : (
              <div className="panel overflow-x-auto">
                <table className="data-table min-w-[960px]">
                  <caption className="sr-only">Shop owners, sorted by owner name</caption>
                  <thead>
                    <tr>
                      <th scope="col">Owner</th>
                      <th scope="col">Shop</th>
                      <th scope="col">Unit</th>
                      <th scope="col">Level</th>
                      <th scope="col">Category</th>
                      <th scope="col">Phone</th>
                      <th scope="col">Email</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((shop) => {
                      const tel = telHref(shop.contactPhone);
                      return (
                        <tr key={shop.id}>
                          <td className="max-w-[220px]">
                            <span className="block font-semibold text-ink">{shop.shopOwnerName || <NotProvided />}</span>
                            {shop.ownerOccupation && (
                              <span className="block text-[0.8125rem] leading-snug text-ink-3">{shop.ownerOccupation}</span>
                            )}
                          </td>
                          <td>
                            <Link to={`/admin/view/${shop.id}`} className="link">
                              {shop.shopName}
                            </Link>
                          </td>
                          <td>
                            <UnitPlate unit={shop.shopNumber} level={shop.shopFloor} size="sm" />
                          </td>
                          <td className="whitespace-nowrap">
                            <LevelLabel level={shop.shopFloor} short />
                          </td>
                          <td className="text-ink-2">{categoryLabel(shop.shopType)}</td>
                          <td className="whitespace-nowrap">
                            {tel ? (
                              <a href={tel} className="link font-medium num">
                                {shop.contactPhone}
                              </a>
                            ) : (
                              <NotProvided />
                            )}
                          </td>
                          <td>
                            {shop.email ? (
                              <a href={`mailto:${shop.email}`} className="link break-all font-medium">
                                {shop.email}
                              </a>
                            ) : (
                              <NotProvided />
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </ShopsGate>
    </>
  );
}
