import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, ListChecks, Plus, Store, Tag } from "lucide-react";
import { useShops } from "../../hooks/useShops";
import { EmptyState } from "../../components/ui/States";
import { LevelMark, OfferStatus, UnitPlate } from "../../components/ui/Signage";
import { LEVELS, categoryLabel, levelColor } from "../../data/mall";
import { formatDate, getOfferStatus, pluralize } from "../../lib/format";
import { offerCounts, offersOf, todayIso } from "./adminData";
import { PageHeader, SectionTitle, ShopsGate, StatStrip } from "./AdminUI";

function summarise(shops) {
  const offers = shops.flatMap((shop) =>
    offersOf(shop).map((offer) => ({ offer, shop, status: getOfferStatus(offer) }))
  );
  const byStatus = (key) => offers.filter((o) => o.status.key === key);

  const levels = LEVELS.map((level) => {
    const onLevel = shops.filter((s) => Number(s.shopFloor) === level.number);
    return {
      ...level,
      shops: onLevel.length,
      activeOffers: onLevel.reduce((sum, s) => sum + offerCounts(s).active, 0),
    };
  });

  const endingSoon = byStatus("active")
    .filter((o) => o.status.daysLeft !== null && o.status.daysLeft <= 7)
    .sort((a, b) => a.status.daysLeft - b.status.daysLeft || Number(a.shop.shopNumber) - Number(b.shop.shopNumber));

  const withoutOffers = shops
    .map((shop) => ({ shop, counts: offerCounts(shop) }))
    .filter(({ counts }) => counts.active + counts.upcoming === 0);

  return {
    shopCount: shops.length,
    active: byStatus("active").length,
    upcoming: byStatus("upcoming").length,
    ended: byStatus("ended").length,
    levels,
    occupiedLevels: levels.filter((l) => l.shops > 0).length,
    maxPerLevel: Math.max(1, ...levels.map((l) => l.shops)),
    categoriesInUse: new Set(shops.map((s) => s.shopType).filter(Boolean)).size,
    endingSoon,
    withoutOffers,
  };
}

function LevelBreakdown({ levels, maxPerLevel }) {
  return (
    <section aria-labelledby="levels-title" className="panel">
      <SectionTitle
        id="levels-title"
        title="Levels"
        description="Shops and current offers on each level."
        action={
          <Link to="/admin/view/floor" className="link text-sm">
            Open level report
          </Link>
        }
      />
      <ul className="divide-y divide-line">
        {levels.map((level) => (
          <li key={level.number}>
            <Link
              to={`/admin/view/floor?level=${level.number}`}
              className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-5 py-4 transition-colors hover:bg-canvas/60 sm:grid-cols-[auto_minmax(0,1fr)_9rem_auto] sm:px-6"
            >
              <LevelMark level={level.number} />
              <div className="min-w-0">
                <p className="font-semibold text-ink">{level.name}</p>
                <p className="truncate text-sm text-ink-3">{level.zone}</p>
              </div>
              <div className="col-span-3 row-start-2 sm:col-span-1 sm:row-start-auto" aria-hidden="true">
                <div className="h-1.5 w-full rounded-full bg-ink/[0.06]">
                  <div
                    className="h-1.5 rounded-full"
                    style={{
                      width: `${(level.shops / maxPerLevel) * 100}%`,
                      backgroundColor: levelColor(level.number),
                    }}
                  />
                </div>
              </div>
              <div className="col-start-3 row-start-1 flex items-center gap-3 text-right sm:col-start-auto sm:row-start-auto">
                <div className="text-sm leading-tight">
                  <p className="font-semibold text-ink num">{pluralize(level.shops, "shop")}</p>
                  <p className="text-ink-3 num">{level.activeOffers} current {level.activeOffers === 1 ? "offer" : "offers"}</p>
                </div>
                <ChevronRight className="h-4 w-4 text-ink-4 group-hover:text-ink" aria-hidden="true" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function EndingSoon({ items }) {
  return (
    <section aria-labelledby="ending-title" className="panel">
      <SectionTitle id="ending-title" title="Offers ending in the next 7 days" />
      {items.length === 0 ? (
        <div className="px-5 py-6 sm:px-6">
          <p className="text-[0.9375rem] text-ink-2">No current offers end in the next 7 days.</p>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {items.map(({ offer, shop }) => (
            <li key={`${shop.id}-${offer.offerId}`} className="flex items-start gap-3 px-5 py-3.5 sm:px-6">
              <UnitPlate unit={shop.shopNumber} level={shop.shopFloor} size="sm" className="mt-0.5" />
              <div className="min-w-0 flex-1">
                <Link to={`/admin/view/${shop.id}`} className="font-semibold text-ink hover:underline">
                  {offer.offerName || "Untitled offer"}
                </Link>
                <p className="truncate text-sm text-ink-3">{shop.shopName}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                  <OfferStatus offer={offer} />
                  {offer.offerExpier && (
                    <span className="text-[0.8125rem] text-ink-3">Ends {formatDate(offer.offerExpier)}</span>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ShopsWithoutOffers({ items }) {
  return (
    <section aria-labelledby="no-offers-title" className="panel">
      <SectionTitle
        id="no-offers-title"
        title="Shops without offers"
        description="Shops with no current or upcoming offers."
      />
      {items.length === 0 ? (
        <div className="px-5 py-6 sm:px-6">
          <p className="text-[0.9375rem] text-ink-2">Every shop has at least one current or upcoming offer.</p>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {items.map(({ shop, counts }) => (
            <li
              key={shop.id}
              className="flex items-center gap-3 px-5 py-3.5 sm:px-6"
            >
              <UnitPlate unit={shop.shopNumber} level={shop.shopFloor} size="sm" />
              <div className="min-w-0 flex-1">
                <Link to={`/admin/view/${shop.id}`} className="block truncate font-semibold text-ink hover:underline">
                  {shop.shopName}
                </Link>
                <p className="truncate text-sm text-ink-3">
                  {counts.ended ? `${categoryLabel(shop.shopType)}, ${pluralize(counts.ended, "ended offer")}` : categoryLabel(shop.shopType)}
                </p>
              </div>
              <Link
                to={`/admin/view/offer/${shop.id}`}
                className="btn btn-sm btn-ghost shrink-0"
                aria-label={`Add an offer for ${shop.shopName}`}
              >
                <Tag className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Add an offer</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Dashboard() {
  const shopsState = useShops();
  const summary = useMemo(() => summarise(shopsState.shops), [shopsState.shops]);
  const asOf = formatDate(todayIso());

  const actions = (
    <>
      <Link to="/admin/create_shop" className="btn btn-primary">
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add a shop
      </Link>
      <Link to="/admin/list_of_all_shop" className="btn btn-secondary">
        <ListChecks className="h-4 w-4" aria-hidden="true" />
        All shops
      </Link>
    </>
  );

  return (
    <>
      <PageHeader
        title="Overview"
        description={`Shops, offers and levels across Vista Square, as of ${asOf}.`}
        actions={actions}
      />
      <ShopsGate shopsState={shopsState} loadingLabel="Loading the overview">
        {summary.shopCount === 0 ? (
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
            Add the first shop to start building the directory. Offers, level and category figures appear here once
            shops exist.
          </EmptyState>
        ) : (
          <div className="space-y-6">
            <StatStrip
              label="Key figures"
              items={[
                { label: "Shops", value: summary.shopCount },
                { label: "Current offers", value: summary.active },
                { label: "Upcoming offers", value: summary.upcoming },
                { label: "Ended offers", value: summary.ended },
                { label: "Levels with shops", value: `${summary.occupiedLevels} of ${LEVELS.length}` },
                { label: "Categories in use", value: summary.categoriesInUse },
              ]}
            />
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
              <LevelBreakdown levels={summary.levels} maxPerLevel={summary.maxPerLevel} />
              <EndingSoon items={summary.endingSoon} />
            </div>
            <ShopsWithoutOffers items={summary.withoutOffers} />
          </div>
        )}
      </ShopsGate>
    </>
  );
}
