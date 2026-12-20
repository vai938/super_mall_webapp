import { Link } from "react-router-dom";
import { ArrowDown, ArrowUp, ArrowUpDown, CloudOff, RotateCw, Search, X } from "lucide-react";
import { ErrorState, LoadingRegion, Skeleton } from "../../components/ui/States";

/* Building blocks shared by the admin console screens. */

/** "All shops / Unit 204" trail for detail and editor pages. */
export function Breadcrumb({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-3">
      <ol className="flex flex-wrap items-center gap-x-2 text-sm text-ink-3">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={item.label} className="flex items-center gap-2">
              {item.to && !last ? (
                <Link to={item.to} className="font-medium text-ink-2 underline-offset-[3px] hover:text-ink hover:underline">
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className={last ? "font-medium text-ink" : ""}>
                  {item.label}
                </span>
              )}
              {!last && (
                <span aria-hidden="true" className="text-ink-4">
                  /
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Screen title, one-line description and the screen's primary actions. */
export function PageHeader({ title, description, actions, breadcrumb, leading }) {
  return (
    <header className="mb-8">
      {breadcrumb && <Breadcrumb items={breadcrumb} />}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          {leading}
          <div className="min-w-0">
            <h1 className="font-display text-[2rem] font-[720] tracking-[-0.02em] sm:text-[2.6rem]">{title}</h1>
            {description && <div className="mt-1.5 max-w-2xl text-ink-3">{description}</div>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap gap-2 lg:shrink-0 lg:justify-end">{actions}</div>}
      </div>
    </header>
  );
}

/** Panel section title with optional supporting text and an action on the right. */
export function SectionTitle({ id, title, description, action }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-line px-5 py-4 sm:px-6">
      <div>
        <h2 id={id} className="text-[1.3rem] font-[700]">
          {title}
        </h2>
        {description && <p className="mt-0.5 text-sm text-ink-3">{description}</p>}
      </div>
      {action}
    </div>
  );
}

const savedAtFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** Shown when the list came from this browser's saved copy because the database couldn't be reached. */
export function StaleNotice({ shopsState }) {
  const { stale, error, savedAt, reload, reloading } = shopsState;
  if (!stale) return null;
  const when = savedAt ? savedAtFmt.format(new Date(savedAt)) : null;
  return (
    <div
      role="status"
      className="mb-6 flex flex-col gap-3 rounded-lg border border-brass/70 bg-brass-soft px-4 py-3 text-sm sm:flex-row sm:items-center"
    >
      <CloudOff className="hidden h-4 w-4 shrink-0 sm:block" aria-hidden="true" />
      <p className="flex-1 leading-snug">
        <strong className="font-semibold">Showing the last saved copy{when ? ` from ${when}` : ""}.</strong>{" "}
        {error?.message || "The latest shop list couldn't be loaded."} Changes made elsewhere since then won&apos;t
        appear until it reloads.
      </p>
      <button type="button" className="btn btn-sm btn-secondary self-start sm:self-auto" onClick={reload} disabled={reloading}>
        <RotateCw className={`h-4 w-4 ${reloading ? "animate-spin" : ""}`} aria-hidden="true" />
        {reloading ? "Reloading" : "Reload"}
      </button>
    </div>
  );
}

/** Key figures in one panel separated by dividers. `items`: [{ label, value, hint }]. */
export function StatStrip({ items, label, className = "" }) {
  return (
    <section aria-label={label} className={`panel overflow-hidden ${className}`}>
      <dl className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3 xl:grid-flow-col xl:auto-cols-fr xl:grid-cols-none">
        {items.map((item) => (
          <div key={item.label} className="flex flex-col gap-1.5 bg-surface px-5 py-5">
            <dt className="text-sm font-medium text-ink-3">{item.label}</dt>
            <dd className="figure order-first text-[2.4rem] leading-none num">{item.value}</dd>
            {item.hint && <dd className="mt-0.5 text-[0.8125rem] leading-snug text-ink-3">{item.hint}</dd>}
          </div>
        ))}
      </dl>
    </section>
  );
}

export function PageSkeleton({ label = "Loading", rows = 6 }) {
  return (
    <LoadingRegion label={label} className="space-y-6">
      <div className="space-y-3">
        <Skeleton className="h-9 w-64 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Skeleton className="h-24 w-full rounded-lg" />
      <TableSkeleton rows={rows} />
    </LoadingRegion>
  );
}

export function TableSkeleton({ rows = 6 }) {
  return (
    <div className="panel divide-y divide-line" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4">
          <Skeleton className="h-7 w-12" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="hidden h-4 w-24 sm:block" />
        </div>
      ))}
    </div>
  );
}

/**
 * Handles the loading and error states of useShops(); renders children once
 * shops are available.
 */
export function ShopsGate({ shopsState, loadingLabel = "Loading shops", errorTitle = "The shop list couldn't be loaded", children }) {
  if (shopsState.status === "loading") return <PageSkeleton label={loadingLabel} />;
  if (shopsState.status === "error") {
    return (
      <ErrorState
        title={errorTitle}
        error={shopsState.error}
        onRetry={shopsState.retry}
        retrying={shopsState.reloading}
      />
    );
  }
  return (
    <>
      <StaleNotice shopsState={shopsState} />
      {children}
    </>
  );
}

/** Column header with a sort button. `sort` is { key, dir }. */
export function SortableTh({ label, sortKey, sort, onSort, className = "" }) {
  const active = sort.key === sortKey;
  const ariaSort = active ? (sort.dir === "asc" ? "ascending" : "descending") : "none";
  const Icon = active ? (sort.dir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
  return (
    <th scope="col" aria-sort={ariaSort} className={className}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`-mx-2 inline-flex min-h-[32px] items-center gap-1.5 rounded px-2 hover:text-ink ${active ? "text-ink" : ""}`}
      >
        {label}
        <Icon className={`h-3.5 w-3.5 ${active ? "" : "text-ink-4"}`} aria-hidden="true" />
      </button>
    </th>
  );
}

/** Search input with a visible label and a clear button. */
export function SearchField({ id, label, value, onChange, placeholder, className = "" }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
        <input
          id={id}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          className="input pl-9 pr-10 [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="icon-btn absolute right-0.5 top-1/2 h-9 w-9 -translate-y-1/2"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

/** "Not provided" placeholder for empty optional fields. */
export function NotProvided() {
  return <span className="text-ink-4">Not provided</span>;
}
