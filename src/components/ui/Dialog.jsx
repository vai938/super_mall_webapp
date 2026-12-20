import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

/**
 * Modal dialog built on the native <dialog> element, which provides focus
 * containment, Escape to close and an inert background.
 */
export default function Dialog({ open, onClose, title, description, children, footer, size = "md", labelledBy }) {
  const ref = useRef(null);
  const titleId = useId();
  const descId = useId();
  const lastFocused = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      lastFocused.current = document.activeElement;
      dialog.showModal();
      document.documentElement.style.overflow = "hidden";
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return undefined;
    const handleClose = () => {
      document.documentElement.style.overflow = "";
      if (lastFocused.current && typeof lastFocused.current.focus === "function") {
        lastFocused.current.focus();
      }
    };
    dialog.addEventListener("close", handleClose);
    return () => {
      dialog.removeEventListener("close", handleClose);
      document.documentElement.style.overflow = "";
    };
  }, []);

  const widths = { sm: "max-w-md", md: "max-w-2xl", lg: "max-w-3xl" };

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy || (title ? titleId : undefined)}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`m-auto w-[calc(100%-1.5rem)] ${widths[size]} max-h-[calc(100dvh-1.5rem)] overflow-hidden rounded-[6px] border border-line bg-surface p-0 text-ink shadow-lift backdrop:bg-navy/40 backdrop:backdrop-blur-[2px] open:animate-dialog-in`}
    >
      {open && (
        <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col">
          {title && (
            <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
              <div>
                <h2 id={titleId} className="text-xl font-bold">
                  {title}
                </h2>
                {description && (
                  <p id={descId} className="mt-1 text-sm text-ink-3">
                    {description}
                  </p>
                )}
              </div>
              <button type="button" onClick={onClose} className="icon-btn -mr-2 shrink-0" aria-label="Close">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          )}
          <div className="overflow-y-auto overscroll-contain">{children}</div>
          {footer && (
            <div className="flex flex-col-reverse gap-2 border-t border-line bg-canvas/60 px-5 py-3 sm:flex-row sm:justify-end sm:px-6">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
