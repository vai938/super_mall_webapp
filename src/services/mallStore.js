import { isFirebaseConfigured } from "../lib/firebase";
import { isDemoSession } from "./demoSession";
import { createLocalAdapter } from "./data/localAdapter";

/*
 * Shop data access. The adapter is chosen in one place:
 * - "demo":    Firebase isn't configured. Sample data, kept in localStorage.
 * - "sandbox": a demo admin session is active. A private copy of the sample
 *              data, kept in sessionStorage for this tab only.
 * - "live":    Firestore (loaded on demand).
 * The local adapters never import Firebase, so demo sessions can't write to it.
 */

const browserStorage = (name) => {
  try {
    return typeof window !== "undefined" ? window[name] : null;
  } catch {
    return null;
  }
};

const demoAdapter = createLocalAdapter({
  storage: browserStorage("localStorage"),
  key: "vista-square:demo-data:v2",
  label: "demo",
});

const sandboxAdapter = createLocalAdapter({
  storage: browserStorage("sessionStorage"),
  key: "vista-square:sandbox-data:v1",
  label: "sandbox",
});

export function getDataMode() {
  if (!isFirebaseConfigured) return "demo";
  if (isDemoSession()) return "sandbox";
  return "live";
}

async function adapter() {
  const mode = getDataMode();
  if (mode === "demo") return demoAdapter;
  if (mode === "sandbox") return sandboxAdapter;
  const { firestoreAdapter } = await import("./data/firestoreAdapter");
  return firestoreAdapter;
}

/* ---------- change notifications ---------- */

const listeners = new Set();
export const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const notifyChange = () => listeners.forEach((fn) => fn());

/* ---------- normalisation ---------- */

const makeId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export const newOfferId = () => makeId("offer");

export const normalizeShop = (shop) => ({
  ...shop,
  shopNumber: Number(shop.shopNumber) || shop.shopNumber,
  shopFloor: Number(shop.shopFloor) || shop.shopFloor,
  shopOffer: Array.isArray(shop.shopOffer)
    ? shop.shopOffer.map((offer, index) => ({
        ...offer,
        offerId: offer?.offerId || `${shop.id}-offer-${index + 1}`,
        offerName: offer?.offerName || "",
        offerDiscription: offer?.offerDiscription || "",
      }))
    : [],
});

const byUnit = (a, b) => (Number(a.shopNumber) || 0) - (Number(b.shopNumber) || 0);

/* ---------- public API ---------- */

export async function listShops() {
  const source = await adapter();
  const result = await source.list();
  return {
    ...result,
    source: getDataMode(),
    shops: result.shops.map(normalizeShop).sort(byUnit),
  };
}

export async function getShop(id) {
  const shop = await (await adapter()).get(id);
  return shop ? normalizeShop(shop) : null;
}

export async function createShop(data) {
  const shop = await (await adapter()).create({
    ...data,
    shopOffer: data.shopOffer || [],
    createdAt: new Date().toISOString(),
  });
  notifyChange();
  return shop;
}

export async function updateShop(id, fields) {
  await (await adapter()).update(id, { ...fields, updatedAt: new Date().toISOString() });
  notifyChange();
}

export async function deleteShop(id) {
  await (await adapter()).remove(id);
  notifyChange();
}

/** Restores the sample data (demo and sandbox modes only). */
export async function resetDemoData() {
  await (await adapter()).reset();
  notifyChange();
}
