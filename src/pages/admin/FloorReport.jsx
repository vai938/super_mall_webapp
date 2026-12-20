import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Download, Eye, Plus, Store } from "lucide-react";
import { useShops } from "../../hooks/useShops";
import { downloadCsv } from "../../lib/csv";
import { LEVELS, categoryLabel, getLevel, levelColor } from "../../data/mall";
import { EmptyState } from "../../components/ui/States";
import { LevelMark, UnitPlate } from "../../components/ui/Signage";
import { NotProvided, PageHeader, SectionTitle, ShopsGate, StatStrip } from "./AdminUI";
import { SHOP_CSV_COLUMNS, exportName, levelName, offerCounts, parseLevel, sortShops } from "./adminData";

function OffersCell({ shop }) {
  const { active } = offerCounts(shop);
  return active > 0 ? <span className="tag-offer num">{active} current</span> : <span className="text-ink-4">None</span>;
}

export default function FloorReport() {
  const shopsState = useShops();
  const [searchParams, setSearchParams] = useSearchParams();
  const level = parseLevel(searchParams.get("level")) || 1;
  const levelInfo = getLevel(level);

  const countsByLevel = useMemo(() => {
    const counts = {};
    for (const shop of shopsState.shops) {
      const n = Number(shop.shopFloor);
      counts[n] = (counts[n] || 0) + 1;
    }
    return counts;
  }, [shopsState.shops]);

  const rows = useMemo(
    () => sortShops(shopsState.shops.filter((s) => Number(s.shopFloor) === level), "unit"),
    [shopsState.shops, level]
  );

  const stats = useMemo(() => {
    let active = 0;
    let upcoming = 0;
    for (const shop of rows) {
      const counts = offerCounts(shop);
      active += counts.active;
      upcoming += counts.upcoming;
    }
    return {
      categories: new Set(rows.map((s) => s.shopType).filter(Boolean)).size,
      active,
      upcoming,
    };
  }, [rows]);

  const selectLevel = (n) => setSearchParams({ level: String(n) }, { replace: true });

  const addHref = `/admin/create_shop?floor=${level}`;
  const ready = shopsState.status === "ready";

  return (
    <>
      <PageHeader
        title="Levels"
        description="Shops, categories and current offers on each level of the mall."
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={!ready || rows.length === 0}
              onClick={() => downloadCsv(exportName(`level-${level}-shops`), SHOP_CSV_COLUMNS, rows)}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export CSV
            </button>
            <Link to={addHref} className="btn btn-primary">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add a shop on level {level}
            </Link>
          </>
        }
      />

      <ShopsGate shopsState={shopsState} loadingLabel="Loading levels">
        <div role="group" aria-label="Choose a level" className="mb-8 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {LEVELS.map((info) => {
            const selected = info.number === level;
            const count = countsByLevel[info.number] || 0;
            return (
              <button
                key={info.number}
                type="button"
                aria-pressed={selected}
                onClick={() => selectLevel(info.number)}
                className={`relative flex min-h-[64px] items-center gap-3 overflow-hidden rounded-lg border bg-surface px-3.5 py-3 text-left transition-colors ${
                  selected ? "border-navy text-navy" : "border-line text-ink-2 hover:border-line-strong hover:text-ink"
                }`}
              >
                <LevelMark level={info.number} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{info.name}</span>
                  <span className="block text-[0.8125rem] text-ink-3 num">
                    {count} {count === 1 ? "shop" : "shops"}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[3px]"
                  style={{ backgroundColor: selected ? levelColor(info.number) : "transparent" }}
                />
              </button>
            );
          })}
        </div>

        <section aria-labelledby="level-heading">
          <div className="mb-4 flex items-start gap-3">
            <LevelMark level={level} size="lg" />
            <div>
              <h2 id="level-heading" className="text-2xl font-bold">
                {levelName(level)}
              </h2>
              {levelInfo?.zone && <p className="text-ink-3">{levelInfo.zone}</p>}
            </div>
          </div>

          <StatStrip
            label={`Figures for ${levelName(level)}`}
            className="mb-6"
            items={[
              { label: "Shops", value: rows.length },
              { label: "Categories", value: stats.categories },
              {
                label: "Current offers",
                value: stats.active,
                hint: stats.upcoming ? `${stats.upcoming} upcoming` : "None upcoming",
              },
            ]}
          />

          {rows.length === 0 ? (
            <EmptyState
              icon={Store}
              title={`No shops on level ${level} yet`}
              action={
                <Link to={addHref} className="btn btn-primary">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add a shop on level {level}
                </Link>
              }
            >
              Shops you add with a unit number from {level * 100} to {level * 100 + 99} appear here.
            </EmptyState>
          ) : (
            <div className="panel overflow-hidden">
              <SectionTitle title={`Shops on ${levelName(level)}`} description="Sorted by unit number." />
              <div className="overflow-x-auto">
                <table className="data-table min-w-[680px]">
                  <caption className="sr-only">Shops on {levelName(level)}</caption>
                  <thead>
                    <tr>
                      <th scope="col">Unit</th>
                      <th scope="col">Shop</th>
                      <th scope="col">Category</th>
                      <th scope="col">Owner</th>
                      <th scope="col">Offers</th>
                      <th scope="col">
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
                        <td className="font-semibold text-ink">{shop.shopName}</td>
                        <td className="text-ink-2">{categoryLabel(shop.shopType)}</td>
                        <td className="text-ink-2">{shop.shopOwnerName || <NotProvided />}</td>
                        <td>
                          <OffersCell shop={shop} />
                        </td>
                        <td className="text-right">
                          <Link to={`/admin/view/${shop.id}`} className="btn btn-sm btn-ghost" aria-label={`View ${shop.shopName}`}>
                            <Eye className="h-4 w-4" aria-hidden="true" />
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </ShopsGate>
    </>
  );
}
