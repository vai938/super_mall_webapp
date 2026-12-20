import { AlertTriangle, RotateCw } from "lucide-react";

export function Skeleton({ className = "" }) {
  return <span aria-hidden="true" className={`skeleton block ${className}`} />;
}

/** Wraps skeleton content and announces loading to assistive tech. */
export function LoadingRegion({ label = "Loading", children, className = "" }) {
  return (
    <div role="status" aria-live="polite" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action, compact = false }) {
  return (
    <div
      className={`flex flex-col items-start gap-3 rounded-[4px] border border-dashed border-line-strong bg-surface/60 ${
        compact ? "px-5 py-6" : "px-6 py-10 sm:px-10"
      }`}
    >
      {Icon && (
        <span className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink-3">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      )}
      <div className="max-w-prose">
        <h3 className="text-lg font-bold">{title}</h3>
        {children && <div className="mt-1 text-[0.9375rem] text-ink-2">{children}</div>}
      </div>
      {action}
    </div>
  );
}

export function ErrorState({ title = "Something went wrong", error, onRetry, retrying = false, children }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-[4px] border border-danger/25 bg-danger-soft px-6 py-8 sm:px-8">
      <span className="flex h-10 w-10 items-center justify-center rounded-md bg-surface text-danger">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="max-w-prose">
        <h3 className="text-lg font-bold">{title}</h3>
        <p className="mt-1 text-[0.9375rem] text-ink-2">
          {error?.message || "The request failed. Try again in a moment."}
        </p>
        {children}
      </div>
      {onRetry && (
        <button type="button" className="btn btn-secondary" onClick={onRetry} disabled={retrying}>
          <RotateCw className={`h-4 w-4 ${retrying ? "animate-spin" : ""}`} aria-hidden="true" />
          {retrying ? "Retrying" : "Try again"}
        </button>
      )}
    </div>
  );
}
