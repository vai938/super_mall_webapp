import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Columns3, RotateCw, X } from "lucide-react";
import { useShops } from "../../hooks/useShops";
import { useLocalStorageState } from "../../hooks/useLocalStorageState";
import { formatDate } from "../../lib/format";
import { ErrorState, LoadingRegion, Skeleton } from "../../components/ui/States";
import Hero from "./Hero";
import DirectoryView from "./DirectoryView";
import OffersView from "./OffersView";
import CompareView from "./CompareView";
import FloorGuideView from "./FloorGuideView";
import ShopDialog from "./ShopDialog";
import { flattenOffers } from "./shopUtils";

const VIEWS = ["directory", "offers", "compare", "floors"];
const MAX_COMPARE = 4;
const NAV_LABELS = { directory: "Directory", offers: "Offers", compare: "Compare", floors: "Floor guide" };

const VIEW_COPY = {
  directory: { title: "Shop directory", text: "Every shop in the mall, grouped by level." },
  offers: { title: "Offers", text: "Current and upcoming deals from shops across the mall." },
  compare: { title: "Compare offers", text: "Prices, savings, dates and locations side by side." },
  floors: { title: "Floor guide", text: "Pick a level to see where each shop is." },
};

function ViewSkeleton() {
  return (
    <LoadingRegion label="Loading shops" className="space-y-4">
      <Skeleton className="h-[120px] w-full rounded-lg" />
      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-line px-5 py-4 last:border-b-0">
            <Skeleton className="h-10 w-16" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-1/4" />
            </div>
            <Skeleton className="hidden h-5 w-20 sm:block" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}

export default function Home() {
  const { status, shops, error, stale, savedAt, reloading, retry } = useShops();
  const location = useLocation();
  const navigate = useNavigate();
  const sectionRef = useRef(null);

  const hash = location.hash.replace("#", "");
  const view = VIEWS.includes(hash) ? hash : "directory";

  const [openShopId, setOpenShopId] = useState(null);
  const [level, setLevel] = useState(1);
  const [highlightId, setHighlightId] = useState(null);
  const [compareIds, setCompareIds] = useLocalStorageState("vista-square:compare", []);

  const offers = useMemo(() => flattenOffers(shops), [shops]);
  const openShop = shops.find((s) => s.id === openShopId) || null;
  const loading = status === "loading";

  // Bring the section into view when it's chosen from the header or a link.
  useEffect(() => {
    if (!hash || !sectionRef.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sectionRef.current.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [hash]);

  useEffect(() => {
    document.title =
      view === "directory"
        ? "Vista Square: shop directory, offers and floor guide"
        : `${VIEW_COPY[view].title} | Vista Square`;
  }, [view]);

  const goTo = useCallback((target) => navigate({ hash: `#${target}` }), [navigate]);

  const selectLevel = useCallback(
    (n) => {
      setLevel(n);
      setHighlightId(null);
      goTo("floors");
    },
    [goTo]
  );

  const openShopById = useCallback((idOrShop) => {
    setOpenShopId(typeof idOrShop === "string" ? idOrShop : idOrShop.id);
  }, []);

  const showOnPlan = (shop) => {
    setOpenShopId(null);
    setLevel(Number(shop.shopFloor));
    setHighlightId(shop.id);
    goTo("floors");
  };

  const toggleCompare = useCallback(
    (key) =>
      setCompareIds((ids) =>
        ids.includes(key) ? ids.filter((id) => id !== key) : ids.length >= MAX_COMPARE ? ids : [...ids, key]
      ),
    [setCompareIds]
  );

  const liveCompareCount = compareIds.filter((id) => offers.some((o) => o.key === id)).length;
  const counts = {
    directory: shops.length,
    offers: offers.filter((o) => o.status.key !== "ended").length,
    compare: liveCompareCount,
  };

  const content = () => {
    if (loading) return <ViewSkeleton />;
    if (status === "error") {
      return <ErrorState title="The directory couldn't be loaded" error={error} onRetry={retry} retrying={reloading} />;
    }
    switch (view) {
      case "offers":
        return (
          <OffersView offers={offers} compareIds={compareIds} onToggleCompare={toggleCompare} onOpenShop={openShopById} />
        );
      case "compare":
        return (
          <CompareView
            offers={offers}
            compareIds={compareIds}
            onToggleCompare={toggleCompare}
            onClear={() => setCompareIds([])}
            onOpenShop={openShopById}
          />
        );
      case "floors":
        return (
          <FloorGuideView
            shops={shops}
            offers={offers}
            level={level}
            onSelectLevel={(n) => {
              setLevel(n);
              setHighlightId(null);
            }}
            highlightId={highlightId}
            onOpenShop={openShopById}
          />
        );
      default:
        return <DirectoryView shops={shops} onOpenShop={openShopById} />;
    }
  };

  return (
    <>
      <Hero shops={shops} loading={loading} onOpenShop={openShopById} onSelectLevel={selectLevel} />

      <div ref={sectionRef}>
        <nav aria-label="Directory sections" className="sticky top-16 z-30 border-b border-line bg-canvas/95 backdrop-blur-md supports-[backdrop-filter]:bg-canvas/80">
          <div className="shell no-scrollbar flex gap-0 overflow-x-auto px-1.5 sm:gap-1 sm:px-6 lg:px-8">
            {VIEWS.map((v) => {
              const active = v === view;
              return (
                <Link
                  key={v}
                  to={{ hash: `#${v}` }}
                  aria-current={active ? "page" : undefined}
                  className={`relative inline-flex h-12 shrink-0 items-center gap-1.5 px-2 text-sm font-semibold sm:gap-2 sm:px-3 sm:text-[0.9375rem] transition-colors ${
                    active ? "text-ink" : "text-ink-3 hover:text-ink"
                  }`}
                >
                  {NAV_LABELS[v]}
                  {counts[v] !== undefined && !loading && (
                    <span
                      className={`rounded-full px-1.5 text-xs leading-5 num ${
                        active ? "bg-navy text-white" : "bg-ink/[0.07] text-ink-2"
                      }`}
                    >
                      {counts[v]}
                    </span>
                  )}
                  {active && <span aria-hidden="true" className="absolute inset-x-2 bottom-0 h-[2px] bg-brass sm:inset-x-3" />}
                </Link>
              );
            })}
          </div>
        </nav>

        <section aria-labelledby="view-title" className="shell pt-8 sm:pt-10">
          <div className="mb-6">
            <h2 id="view-title" className="text-[2.1rem] font-[720] tracking-[-0.02em] sm:text-[2.75rem]">
              {VIEW_COPY[view].title}
            </h2>
            <p className="mt-1 text-ink-3">{VIEW_COPY[view].text}</p>
          </div>

          {stale && error && (
            <div role="status" className="mb-6 flex flex-wrap items-center gap-3 rounded-lg border border-line-strong bg-surface px-4 py-3 text-sm">
              <p className="flex-1 text-ink-2">
                {error.message} Showing the copy saved{savedAt ? ` on ${formatDate(new Date(savedAt).toISOString())}` : ""}.
              </p>
              <button type="button" className="btn btn-sm btn-secondary" onClick={retry} disabled={reloading}>
                <RotateCw className={`h-4 w-4 ${reloading ? "animate-spin" : ""}`} aria-hidden="true" />
                Try again
              </button>
            </div>
          )}

          {content()}
        </section>
      </div>

      {liveCompareCount > 0 && view !== "compare" && (
        <div className="pointer-events-none sticky bottom-4 z-30 mt-10">
          <div className="shell flex justify-end">
            <div className="pointer-events-auto flex items-center gap-1 rounded-[4px] bg-navy p-1.5 pl-4 text-white shadow-lift">
              <Columns3 className="h-4 w-4 text-brass" aria-hidden="true" />
              <span className="mx-2 text-sm num">
                {liveCompareCount} of {MAX_COMPARE} selected
              </span>
              <Link to={{ hash: "#compare" }} className="btn btn-sm btn-brass">
                Compare
              </Link>
              <button
                type="button"
                className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-md text-white/70 hover:bg-white/10 hover:text-white"
                onClick={() => setCompareIds([])}
                aria-label="Clear comparison"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      <ShopDialog
        shop={openShop}
        onClose={() => setOpenShopId(null)}
        compareIds={compareIds}
        onToggleCompare={toggleCompare}
        onShowOnPlan={showOnPlan}
      />
    </>
  );
}
