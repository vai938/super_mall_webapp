import { DEMO_SHOPS } from "../../data/demoShops";

/*
 * Local data adapter used for demo data. It has no Firebase dependency, so
 * anything running on it cannot reach Firestore.
 */

const VERSION = 2;
const RESEED_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

const makeId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const clone = (value) => JSON.parse(JSON.stringify(value));

export function createLocalAdapter({ storage, key, label }) {
  // In-memory copy; the storage area only keeps it across reloads.
  let memory = null;

  const persist = (record) => {
    memory = record;
    try {
      storage?.setItem(key, JSON.stringify(record));
    } catch {
      /* storage full or blocked: keep working from memory */
    }
  };

  const seed = () => {
    persist({ version: VERSION, seededAt: Date.now(), modified: false, shops: clone(DEMO_SHOPS) });
    return memory;
  };

  const load = () => {
    if (!memory) {
      try {
        const raw = storage?.getItem(key);
        memory = raw ? JSON.parse(raw) : null;
      } catch {
        memory = null;
      }
    }
    if (!memory || memory.version !== VERSION || !Array.isArray(memory.shops)) return seed();
    // Untouched sample data is refreshed so offer dates stay current.
    if (!memory.modified && Date.now() - memory.seededAt > RESEED_AFTER_MS) return seed();
    return memory;
  };

  const save = (shops) => persist({ ...load(), modified: true, shops });

  return {
    kind: "local",
    label,
    async list() {
      return { shops: clone(load().shops), stale: false };
    },
    async get(id) {
      const shop = load().shops.find((s) => s.id === id);
      return shop ? clone(shop) : null;
    },
    async create(data) {
      const shop = { id: makeId("shop"), ...clone(data) };
      save([shop, ...load().shops]);
      return shop;
    },
    async update(id, fields) {
      const shops = load().shops;
      if (!shops.some((s) => s.id === id)) throw new Error("This shop no longer exists.");
      save(shops.map((s) => (s.id === id ? { ...s, ...clone(fields) } : s)));
    },
    async remove(id) {
      save(load().shops.filter((s) => s.id !== id));
    },
    async reset() {
      seed();
    },
  };
}
