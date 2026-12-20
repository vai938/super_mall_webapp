import { useCallback, useEffect, useRef, useState } from "react";
import { getShop, subscribe } from "../../services/mallStore";
import { getOfferStatus, getDiscountPercent, toAmount } from "../../lib/format";
import { categoryLabel, getLevel } from "../../data/mall";

/* Shared data helpers for the admin console screens. */

export const offersOf = (shop) => (Array.isArray(shop?.shopOffer) ? shop.shopOffer : []);

/** Counts a shop's offers by status: { active, upcoming, ended, total }. */
export function offerCounts(shop) {
  const counts = { active: 0, upcoming: 0, ended: 0, total: 0 };
  for (const offer of offersOf(shop)) {
    counts[getOfferStatus(offer).key] += 1;
    counts.total += 1;
  }
  return counts;
}

export const levelName = (number) => getLevel(number)?.name || `Level ${number}`;

/** Local date as YYYY-MM-DD (the format offer dates are stored in). */
export function todayIso() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Discount label derived from prices, e.g. "23%", or "" when prices don't allow it. */
export function derivedDiscountLabel(offer) {
  const original = toAmount(offer?.offerOriginalPrice);
  const price = toAmount(offer?.offerDiscountPrice);
  if (!original || !price || original <= price) return "";
  return `${getDiscountPercent({ offerOriginalPrice: original, offerDiscountPrice: price })}%`;
}

export const normalizeText = (value) => String(value ?? "").toLowerCase().trim();

/** Reads a level number from a query string value; null if it isn't a mall level. */
export function parseLevel(value) {
  const n = Number(value);
  return getLevel(n) ? n : null;
}

const compareText = (a, b) => String(a || "").localeCompare(String(b || ""), "en", { sensitivity: "base" });
const unitOf = (shop) => Number(shop.shopNumber) || 0;

export const SORTERS = {
  unit: (a, b) => unitOf(a) - unitOf(b),
  name: (a, b) => compareText(a.shopName, b.shopName) || unitOf(a) - unitOf(b),
  level: (a, b) => (Number(a.shopFloor) || 0) - (Number(b.shopFloor) || 0) || unitOf(a) - unitOf(b),
  owner: (a, b) => compareText(a.shopOwnerName, b.shopOwnerName) || unitOf(a) - unitOf(b),
};

export function sortShops(shops, key = "unit", dir = "asc") {
  const sorter = SORTERS[key] || SORTERS.unit;
  const sorted = [...shops].sort(sorter);
  return dir === "desc" ? sorted.reverse() : sorted;
}

/** CSV columns for shop exports. */
export const SHOP_CSV_COLUMNS = [
  { label: "Unit", value: (s) => s.shopNumber },
  { label: "Shop", value: (s) => s.shopName },
  { label: "Level", value: (s) => levelName(s.shopFloor) },
  { label: "Category", value: (s) => categoryLabel(s.shopType) },
  { label: "Owner", value: (s) => s.shopOwnerName },
  { label: "Owner occupation", value: (s) => s.ownerOccupation },
  { label: "Phone", value: (s) => s.contactPhone },
  { label: "Email", value: (s) => s.email },
  { label: "Instagram", value: (s) => s.instagramId },
  { label: "Current offers", value: (s) => offerCounts(s).active },
  { label: "Upcoming offers", value: (s) => offerCounts(s).upcoming },
  { label: "Total offers", value: (s) => offerCounts(s).total },
];

/** File-name friendly date stamp for exports. */
export const exportName = (label) => `vista-square-${label}-${todayIso()}.csv`;

/**
 * Loads one shop by id.
 * status: "loading" | "ready" | "missing" | "error".
 * With { live: true } it reloads when the store reports a change.
 */
export function useShop(id, { live = false } = {}) {
  const [state, setState] = useState({ status: "loading", shop: null, error: null });
  const requestId = useRef(0);

  const load = useCallback(
    async ({ quiet = false } = {}) => {
      const reqId = ++requestId.current;
      if (!quiet) setState({ status: "loading", shop: null, error: null });
      try {
        const shop = await getShop(id);
        if (reqId !== requestId.current) return;
        setState(shop ? { status: "ready", shop, error: null } : { status: "missing", shop: null, error: null });
      } catch (error) {
        if (reqId !== requestId.current) return;
        setState((s) => (quiet && s.shop ? { ...s, error } : { status: "error", shop: null, error }));
      }
    },
    [id]
  );

  useEffect(() => {
    load();
    if (!live) return undefined;
    return subscribe(() => load({ quiet: true }));
  }, [load, live]);

  return { ...state, retry: load };
}

/** Asks the browser to confirm before closing the tab while `dirty` is true. */
export function useUnsavedChangesWarning(dirty) {
  useEffect(() => {
    if (!dirty) return undefined;
    const handler = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);
}
