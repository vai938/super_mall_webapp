import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import Dialog from "./Dialog";

/* Toasts and confirmation dialogs, replacing window.alert / window.confirm. */

const FeedbackContext = createContext(null);

const TOAST_ICONS = { success: CheckCircle2, error: AlertTriangle, info: Info };

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const resolver = useRef(null);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const toast = useCallback(
    (message, { tone = "success", duration = 4200 } = {}) => {
      const id = Math.random().toString(36).slice(2);
      setToasts((list) => [...list.slice(-2), { id, message, tone }]);
      if (duration) setTimeout(() => dismiss(id), duration);
    },
    [dismiss]
  );

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        resolver.current = resolve;
        setConfirmState(options);
      }),
    []
  );

  const settle = (result) => {
    resolver.current?.(result);
    resolver.current = null;
    setConfirmState(null);
  };

  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}

      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-6"
      >
        {toasts.map((t) => {
          const Icon = TOAST_ICONS[t.tone] || Info;
          return (
            <div
              key={t.id}
              role={t.tone === "error" ? "alert" : "status"}
              className="pointer-events-auto flex w-full max-w-md animate-toast-in items-start gap-3 rounded-[4px] bg-navy px-4 py-3 text-sm text-white shadow-lift"
            >
              <Icon
                className={`mt-0.5 h-4 w-4 shrink-0 ${t.tone === "error" ? "text-[#FF9C8F]" : "text-brass"}`}
                aria-hidden="true"
              />
              <p className="flex-1 leading-snug">{t.message}</p>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="-m-1 rounded p-1 text-white/70 hover:text-white"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>

      <Dialog
        open={Boolean(confirmState)}
        onClose={() => settle(false)}
        title={confirmState?.title}
        description={confirmState?.message}
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => settle(false)}>
              {confirmState?.cancelLabel || "Cancel"}
            </button>
            <button
              type="button"
              className={`btn ${confirmState?.tone === "danger" ? "btn-danger" : "btn-primary"}`}
              onClick={() => settle(true)}
              autoFocus
            >
              {confirmState?.confirmLabel || "Confirm"}
            </button>
          </>
        }
      >
        {confirmState?.detail && <div className="px-5 py-4 text-sm text-ink-2 sm:px-6">{confirmState.detail}</div>}
      </Dialog>
    </FeedbackContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useFeedback() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error("useFeedback must be used inside <FeedbackProvider>.");
  return ctx;
}
