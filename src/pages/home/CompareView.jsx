import { Columns3, X } from "lucide-react";
import { Link } from "react-router-dom";
import { categoryLabel } from "../../data/mall";
import { formatDate, formatPrice } from "../../lib/format";
import { LevelMark, OfferStatus, UnitPlate } from "../../components/ui/Signage";
import { EmptyState } from "../../components/ui/States";

function Best({ children }) {
  return (
    <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-brass-deep">
      <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-brass" />
      {children}
    </span>
  );
}

export default function CompareView({ offers, compareIds, onToggleCompare, onClear, onOpenShop }) {
  // Keep the order in which offers were picked.
  const selected = compareIds.map((id) => offers.find((o) => o.key === id)).filter(Boolean);
  const missing = compareIds.length - selected.length;

  if (selected.length === 0) {
    return (
      <EmptyState
        icon={Columns3}
        title="Pick offers to compare"
        action={
          <Link to={{ hash: "#offers" }} className="btn btn-primary">
            Browse offers
          </Link>
        }
      >
        Choose up to four offers with the Compare button, then see their prices, savings, dates and locations side by
        side.
        {missing > 0 && " Some offers you picked earlier are no longer available."}
      </EmptyState>
    );
  }

  const prices = selected.map((o) => o.price).filter((p) => p !== null);
  const lowest = prices.length > 1 ? Math.min(...prices) : null;
  const percents = selected.map((o) => o.percent || 0);
  const biggest = selected.length > 1 && Math.max(...percents) > 0 ? Math.max(...percents) : null;

  const rows = [
    {
      label: "Offer price",
      render: (o) => (
        <>
          <span className="figure block text-[2.1rem] num">{formatPrice(o.offerDiscountPrice)}</span>
          {lowest !== null && o.price === lowest && <Best>Lowest price</Best>}
        </>
      ),
    },
    {
      label: "Regular price",
      render: (o) => <s className="text-ink-3 decoration-ink/40 num">{formatPrice(o.offerOriginalPrice)}</s>,
    },
    {
      label: "You save",
      render: (o) =>
        o.saving ? (
          <>
            <span className="font-semibold num">
              {formatPrice(o.saving)}
              {o.percent ? ` (${o.percent}%)` : ""}
            </span>
            {biggest !== null && o.percent === biggest && (
              <>
                <br />
                <Best>Biggest discount</Best>
              </>
            )}
          </>
        ) : (
          <span className="text-ink-3">{o.offerDiscount || "—"}</span>
        ),
    },
    { label: "Status", render: (o) => <OfferStatus offer={o} /> },
    {
      label: "Runs",
      render: (o) =>
        o.offerReleaseDate || o.offerExpier ? (
          <span className="text-ink-2">
            {formatDate(o.offerReleaseDate) || "Now"} to {formatDate(o.offerExpier) || "no end date"}
          </span>
        ) : (
          <span className="text-ink-3">Not specified</span>
        ),
    },
    {
      label: "Availability",
      render: (o) => <span className="text-ink-2">{o.stock || <span className="text-ink-3">Not specified</span>}</span>,
    },
    {
      label: "What's included",
      render: (o) => <span className="block max-w-[34ch] text-ink-2">{o.offerDiscription || "No details provided."}</span>,
    },
    { label: "Category", render: (o) => <span className="text-ink-2">{categoryLabel(o.shopType)}</span> },
    {
      label: "Where",
      render: (o) => (
        <button type="button" onClick={() => onOpenShop(o.shopId)} className="group inline-flex items-center gap-2 text-left">
          <UnitPlate unit={o.shopNumber} level={o.shopFloor} size="sm" />
          <span className="text-sm">
            <span className="block font-semibold underline decoration-ink/25 underline-offset-2 group-hover:decoration-ink">
              {o.shopName}
            </span>
            <span className="inline-flex items-center gap-1 text-ink-3">
              <LevelMark level={o.shopFloor} size="sm" /> Level {o.shopFloor}
            </span>
          </span>
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-2">
          Comparing <strong className="font-semibold text-ink num">{selected.length}</strong> of up to 4 offers.
          {selected.length === 1 && " Add at least one more to see the differences."}
        </p>
        <div className="flex gap-2">
          {selected.length < 4 && (
            <Link to={{ hash: "#offers" }} className="btn btn-sm btn-secondary">
              Add another offer
            </Link>
          )}
          <button type="button" className="btn btn-sm btn-ghost" onClick={onClear}>
            Clear comparison
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-[4px] border border-line bg-surface shadow-panel" tabIndex={0} role="region" aria-label="Offer comparison table, scrolls sideways">
        <table className="w-full min-w-[560px] sm:min-w-[640px] border-collapse text-left text-[0.9375rem]">
          <caption className="sr-only">Side-by-side comparison of the selected offers</caption>
          <thead>
            <tr>
              <td className="sticky left-0 z-10 w-24 border-b border-r border-line bg-canvas/60 px-3 py-4 align-bottom text-xs font-semibold text-ink-3 backdrop-blur sm:w-40 sm:px-5">
                Specification
              </td>
              {selected.map((o) => (
                <th key={o.key} scope="col" className="relative min-w-[180px] border-b border-ink/20 px-3 pb-4 pt-5 align-top font-normal sm:min-w-[210px] sm:px-5">
                  <span aria-hidden="true" className="absolute inset-x-3 top-0 h-[2px] bg-brass sm:inset-x-5" />
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-display text-[1.2rem] font-[700] leading-snug text-ink">{o.offerName}</span>
                    <button
                      type="button"
                      onClick={() => onToggleCompare(o.key)}
                      className="icon-btn -mr-2 -mt-1 h-8 w-8 shrink-0"
                      aria-label={`Remove ${o.offerName} from comparison`}
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <span className="mt-1 block text-sm text-ink-3">{o.shopName}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-b border-line last:border-b-0">
                <th
                  scope="row"
                  className="sticky left-0 z-10 w-24 border-r border-line bg-[#F3F1EC] px-3 py-3.5 align-top text-[0.8125rem] font-semibold text-ink-2 sm:w-40 sm:px-5 sm:text-sm"
                >
                  {row.label}
                </th>
                {selected.map((o) => (
                  <td key={o.key} className="px-3 py-3.5 align-top sm:px-5">
                    {row.render(o)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
