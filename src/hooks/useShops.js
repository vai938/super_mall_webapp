import { useCallback, useEffect, useRef, useState } from "react";
import { listShops, subscribe } from "../services/mallStore";

/**
 * Loads the shop list and reloads it whenever the data changes.
 * status: "loading" | "ready" | "error". Existing data is kept while reloading.
 */
export function useShops() {
  const [state, setState] = useState({
    status: "loading",
    shops: [],
    source: null,
    stale: false,
    savedAt: null,
    error: null,
    reloading: false,
  });
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setState((s) => ({ ...s, reloading: s.status !== "loading", error: s.status === "error" ? null : s.error }));
    try {
      const result = await listShops();
      if (id !== requestId.current) return;
      setState({
        status: "ready",
        shops: result.shops,
        source: result.source,
        stale: Boolean(result.stale),
        savedAt: result.savedAt || null,
        error: result.error || null,
        reloading: false,
      });
    } catch (error) {
      if (id !== requestId.current) return;
      setState((s) => ({ ...s, status: s.shops.length ? "ready" : "error", error, reloading: false }));
    }
  }, []);

  useEffect(() => {
    load();
    return subscribe(load);
  }, [load]);

  const retry = useCallback(() => {
    setState((s) => (s.status === "error" ? { ...s, status: "loading", error: null } : s));
    load();
  }, [load]);

  return { ...state, reload: load, retry };
}
