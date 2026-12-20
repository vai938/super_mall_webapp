import { getFirebase, withTimeout } from "../../lib/firebase";

/* Firestore adapter. Writes succeed only for administrators (see firestore.rules). */

const CACHE_KEY = "vista-square:live-cache:v1";

const friendlyError = (error, action) => {
  const code = error?.code || "";
  if (code === "permission-denied") {
    return new Error(`You don't have permission to ${action}. Sign in with an administrator account.`);
  }
  if (code === "unavailable" || /timed out|network|offline/i.test(error?.message || "")) {
    return new Error(`Couldn't reach the database to ${action}. Check your connection and try again.`);
  }
  return new Error(`Couldn't ${action}. Please try again.`);
};

const readCache = () => {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
  } catch {
    return null;
  }
};

const writeCache = (shops) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), shops }));
  } catch {
    /* cache is optional */
  }
};

async function sdk() {
  const { db, firestore } = await getFirebase();
  return { db, fs: firestore };
}

export const firestoreAdapter = {
  kind: "firestore",
  label: "live",

  /** Falls back to the last copy seen in this browser when the request fails. */
  async list() {
    try {
      const { db, fs } = await sdk();
      const snapshot = await withTimeout(fs.getDocs(fs.collection(db, "shops")));
      const shops = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      writeCache(shops);
      return { shops, stale: false };
    } catch (error) {
      const cached = readCache();
      if (Array.isArray(cached?.shops) && cached.shops.length) {
        return {
          shops: cached.shops,
          stale: true,
          savedAt: cached.savedAt,
          error: friendlyError(error, "load the latest shop list"),
        };
      }
      throw friendlyError(error, "load the shop list");
    }
  },

  async get(id) {
    try {
      const { db, fs } = await sdk();
      const snap = await withTimeout(fs.getDoc(fs.doc(db, "shops", id)));
      return snap.exists() ? { id: snap.id, ...snap.data() } : null;
    } catch (error) {
      throw friendlyError(error, "load this shop");
    }
  },

  async create(data) {
    try {
      const { db, fs } = await sdk();
      const ref = await withTimeout(fs.addDoc(fs.collection(db, "shops"), data));
      return { id: ref.id, ...data };
    } catch (error) {
      throw friendlyError(error, "create the shop");
    }
  },

  async update(id, fields) {
    try {
      const { db, fs } = await sdk();
      await withTimeout(fs.updateDoc(fs.doc(db, "shops", id), fields));
    } catch (error) {
      throw friendlyError(error, "save your changes");
    }
  },

  async remove(id) {
    try {
      const { db, fs } = await sdk();
      await withTimeout(fs.deleteDoc(fs.doc(db, "shops", id)));
    } catch (error) {
      throw friendlyError(error, "delete the shop");
    }
  },

  async reset() {
    throw new Error("Sample data can only be restored in demo mode.");
  },
};
