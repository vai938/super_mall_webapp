import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Plus, SearchX, Tag, Trash2 } from "lucide-react";
import { EmptyState, ErrorState } from "../../components/ui/States";
import { useFeedback } from "../../components/ui/Feedback";
import { OfferStatus, UnitPlate } from "../../components/ui/Signage";
import { newOfferId, updateShop } from "../../services/mallStore";
import { validateOffer } from "../../lib/validation";
import { formatPrice, getSaving } from "../../lib/format";
import { PageHeader, PageSkeleton } from "./AdminUI";
import { derivedDiscountLabel, todayIso, useShop, useUnsavedChangesWarning } from "./adminData";

/* Edits a shop's offers array. All changes are saved together. */

const MAX_OFFERS = 20;
const DESCRIPTION_LIMIT = 400;

const OFFER_FIELDS = [
  "offerName",
  "offerDiscription",
  "offerDiscountPrice",
  "offerOriginalPrice",
  "offerDiscount",
  "offerReleaseDate",
  "offerExpier",
  "stock",
];

const FIELD_LABELS = {
  offerName: "Title",
  offerDiscription: "Description",
  offerDiscountPrice: "Offer price",
  offerOriginalPrice: "Regular price",
  offerDiscount: "Discount label",
  offerReleaseDate: "Start date",
  offerExpier: "End date",
  stock: "Stock or availability",
};

// Dates are prefilled, so they don't count when deciding whether a row is blank.
const CONTENT_FIELDS = ["offerName", "offerDiscription", "offerDiscountPrice", "offerOriginalPrice", "offerDiscount", "stock"];

const asText = (value) => (value === null || value === undefined ? "" : String(value));

const toRow = (offer) => {
  const row = { offerId: offer?.offerId || newOfferId() };
  for (const key of OFFER_FIELDS) row[key] = asText(offer?.[key]);
  row.autoLabel = row.offerDiscount !== "" && row.offerDiscount === derivedDiscountLabel(row);
  return row;
};

const blankRow = () => ({ ...toRow({}), offerReleaseDate: todayIso(), autoLabel: false });

const isBlank = (row) => CONTENT_FIELDS.every((key) => !row[key].trim());

const withoutUiState = (rows) => rows.map(({ autoLabel: _autoLabel, ...row }) => row);

/** Validation errors for every non-blank row, keyed by offerId. */
function collectErrors(rows) {
  const all = {};
  for (const row of rows) {
    if (isBlank(row)) continue;
    const { errors } = validateOffer(withoutUiState([row])[0]);
    if (Object.keys(errors).length) all[row.offerId] = errors;
  }
  return all;
}

const fieldId = (offerId, field) => `${offerId}-${field}`;

const focusField = (offerId, field) => {
  const el = document.getElementById(fieldId(offerId, field));
  if (el) {
    el.focus();
    el.scrollIntoView?.({ block: "center" });
  }
};

function Field({ offerId, name, optional = false, hint, error, counter, className = "", children }) {
  const id = fieldId(offerId, name);
  const hintId = hint || counter ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {FIELD_LABELS[name]}
        {optional && <span className="ml-1 font-normal text-ink-3">(optional)</span>}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {(hint || counter) && (
        <div id={hintId} className="field-hint flex items-start justify-between gap-3">
          <span>{hint}</span>
          {counter}
        </div>
      )}
      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

function PriceInput({ value, onChange, ...props }) {
  return (
    <div className="relative">
      <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3">
        ₹
      </span>
      <input
        {...props}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={onChange}
        className="input pl-7 num"
      />
    </div>
  );
}

function OfferRow({ row, index, errors = {}, onChange, onRemove }) {
  const set = (name) => (event) => onChange(row.offerId, name, event.target.value);
  const saving = getSaving(row);
  const derived = derivedDiscountLabel(row);
  const hasDates = Boolean(row.offerReleaseDate || row.offerExpier);
  const title = row.offerName.trim();
  const descriptionLength = row.offerDiscription.trim().length;
  const headingId = `${row.offerId}-heading`;

  return (
    <fieldset className="panel min-w-0" aria-labelledby={headingId}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5 sm:px-6">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 id={headingId} className="text-lg font-bold">
            Offer {index + 1}
            {title && <span className="sr-only">: {title}</span>}
          </h3>
          {title && (
            <span aria-hidden="true" className="max-w-[28ch] truncate text-sm text-ink-3">
              {title}
            </span>
          )}
          {hasDates && <OfferStatus offer={row} />}
        </div>
        <button
          type="button"
          onClick={() => onRemove(row.offerId)}
          className="btn btn-sm btn-danger-quiet min-h-[40px]"
          aria-label={`Remove offer ${index + 1}${title ? `: ${title}` : ""}`}
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Remove offer
        </button>
      </div>

      <div className="grid gap-5 p-5 sm:grid-cols-6 sm:p-6">
        <Field offerId={row.offerId} name="offerName" error={errors.offerName} className="sm:col-span-6">
          {(props) => <input {...props} type="text" autoComplete="off" value={row.offerName} onChange={set("offerName")} className="input" />}
        </Field>

        <Field
          offerId={row.offerId}
          name="offerDiscription"
          optional
          error={errors.offerDiscription}
          className="sm:col-span-6"
          hint="What's included and any conditions."
          counter={
            <span className={`shrink-0 num ${descriptionLength > DESCRIPTION_LIMIT ? "font-semibold text-danger" : ""}`}>
              {descriptionLength}/{DESCRIPTION_LIMIT}
              <span className="sr-only"> characters</span>
            </span>
          }
        >
          {(props) => <textarea {...props} rows={2} value={row.offerDiscription} onChange={set("offerDiscription")} className="input" />}
        </Field>

        <Field offerId={row.offerId} name="offerDiscountPrice" error={errors.offerDiscountPrice} className="sm:col-span-2">
          {(props) => <PriceInput {...props} value={row.offerDiscountPrice} onChange={set("offerDiscountPrice")} />}
        </Field>
        <Field offerId={row.offerId} name="offerOriginalPrice" optional error={errors.offerOriginalPrice} className="sm:col-span-2">
          {(props) => <PriceInput {...props} value={row.offerOriginalPrice} onChange={set("offerOriginalPrice")} />}
        </Field>
        <Field
          offerId={row.offerId}
          name="offerDiscount"
          optional
          error={errors.offerDiscount}
          className="sm:col-span-2"
          hint={row.autoLabel ? "Calculated from the prices." : "Shown on the offer tag, like 25% or Buy 1 get 1."}
        >
          {(props) => <input {...props} type="text" autoComplete="off" value={row.offerDiscount} onChange={set("offerDiscount")} className="input" />}
        </Field>

        {saving && derived && (
          <p className="-mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-2 sm:col-span-6">
            <span className="tag-offer">{derived} off</span>
            Customers save <strong className="font-semibold text-ink num">{formatPrice(saving)}</strong> on the regular price.
          </p>
        )}

        <Field offerId={row.offerId} name="offerReleaseDate" optional error={errors.offerReleaseDate} className="sm:col-span-2">
          {(props) => <input {...props} type="date" value={row.offerReleaseDate} onChange={set("offerReleaseDate")} className="input num" />}
        </Field>
        <Field
          offerId={row.offerId}
          name="offerExpier"
          optional
          hint="Leave empty if the offer has no end date."
          error={errors.offerExpier}
          className="sm:col-span-2"
        >
          {(props) => (
            <input
              {...props}
              type="date"
              min={row.offerReleaseDate || undefined}
              value={row.offerExpier}
              onChange={set("offerExpier")}
              className="input num"
            />
          )}
        </Field>
        <Field offerId={row.offerId} name="stock" optional hint="For example, 15 units." error={errors.stock} className="sm:col-span-2">
          {(props) => <input {...props} type="text" autoComplete="off" value={row.stock} onChange={set("stock")} className="input" />}
        </Field>
      </div>
    </fieldset>
  );
}

function OfferForm({ shop }) {
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const initialRows = useMemo(() => (shop.shopOffer || []).map(toRow), [shop]);
  const [rows, setRows] = useState(initialRows);
  const [attempted, setAttempted] = useState(false);
  const [summary, setSummary] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [pendingFocus, setPendingFocus] = useState(null);
  const listHeadingRef = useRef(null);

  const errors = useMemo(() => (attempted ? collectErrors(rows) : {}), [attempted, rows]);
  const initialSnapshot = useMemo(() => JSON.stringify(withoutUiState(initialRows)), [initialRows]);
  const dirty = !saved && JSON.stringify(withoutUiState(rows)) !== initialSnapshot;
  useUnsavedChangesWarning(dirty);

  useEffect(() => {
    if (!pendingFocus) return;
    focusField(pendingFocus, "offerName");
    setPendingFocus(null);
  }, [pendingFocus]);

  const atLimit = rows.length >= MAX_OFFERS;
  const detailPath = `/admin/view/${shop.id}`;

  const handleChange = (offerId, name, value) => {
    setRows((current) =>
      current.map((row) => {
        if (row.offerId !== offerId) return row;
        let next = { ...row, [name]: value };
        if (name === "offerDiscount") next.autoLabel = false;
        if ((name === "offerDiscountPrice" || name === "offerOriginalPrice") && (!next.offerDiscount.trim() || next.autoLabel)) {
          const label = derivedDiscountLabel(next);
          next = { ...next, offerDiscount: label, autoLabel: label !== "" };
        }
        return next;
      })
    );
  };

  const handleAdd = () => {
    if (atLimit) return;
    const row = blankRow();
    setRows((current) => [...current, row]);
    setPendingFocus(row.offerId);
  };

  const handleRemove = (offerId) => {
    setRows((current) => current.filter((row) => row.offerId !== offerId));
    listHeadingRef.current?.focus();
    toast("Offer removed from the list. Select Save offers to apply the change.", { tone: "info" });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaveError(null);
    setAttempted(true);
    const found = collectErrors(rows);
    const problems = [];
    rows.forEach((row, index) => {
      const rowErrors = found[row.offerId];
      if (!rowErrors) return;
      for (const field of OFFER_FIELDS) {
        if (rowErrors[field]) problems.push({ offerId: row.offerId, index, field, message: rowErrors[field] });
      }
    });
    if (problems.length) {
      setSummary(problems);
      requestAnimationFrame(() => focusField(problems[0].offerId, problems[0].field));
      return;
    }
    setSummary([]);

    const cleaned = rows
      .filter((row) => !isBlank(row))
      .map((row) => ({ ...validateOffer(withoutUiState([row])[0]).data, offerId: row.offerId }));

    setSaving(true);
    try {
      await updateShop(shop.id, { shopOffer: cleaned });
      setSaved(true);
      toast("Offers saved.");
      navigate(detailPath);
    } catch (error) {
      setSaving(false);
      setSaveError(error);
    }
  };

  const offersInSummary = new Set(summary.map((p) => p.offerId)).size;

  return (
    <form onSubmit={handleSubmit} noValidate>
      {summary.length > 0 && (
        <div role="alert" className="mb-6 rounded-lg border border-danger/30 bg-danger-soft px-5 py-4">
          <h2 className="text-lg font-bold">
            Fix {summary.length === 1 ? "1 problem" : `${summary.length} problems`} in{" "}
            {offersInSummary === 1 ? "1 offer" : `${offersInSummary} offers`} before saving
          </h2>
          <ul className="mt-2 space-y-1 text-sm">
            {summary.map((p) => (
              <li key={`${p.offerId}-${p.field}`}>
                <a
                  href={`#${fieldId(p.offerId, p.field)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    focusField(p.offerId, p.field);
                  }}
                  className="font-semibold text-danger underline decoration-danger/40 underline-offset-[3px] hover:decoration-danger"
                >
                  Offer {p.index + 1}, {FIELD_LABELS[p.field].toLowerCase()}: {p.message}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {saveError && (
        <div role="alert" className="mb-6 rounded-lg border border-danger/30 bg-danger-soft px-5 py-4">
          <h2 className="text-lg font-bold">The offers weren&apos;t saved</h2>
          <p className="mt-1 text-sm text-ink-2">
            {saveError.message || "The request failed."} Your edits are still here, so you can try again.
          </p>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 ref={listHeadingRef} tabIndex={-1} className="text-xl font-bold">
          {rows.length === 1 ? "1 offer" : `${rows.length} offers`}
        </h2>
        <p className="text-sm text-ink-3">Blank offers are skipped when you save.</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={Tag}
          title="No offers for this shop yet"
          action={
            <button type="button" className="btn btn-secondary" onClick={handleAdd}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add an offer
            </button>
          }
        >
          {initialRows.length
            ? "You've removed every offer. Save offers to clear them from the directory, or add a new one."
            : "Offers show on the shop's directory listing with their dates and status."}
        </EmptyState>
      ) : (
        <div className="space-y-5">
          {rows.map((row, index) => (
            <OfferRow
              key={row.offerId}
              row={row}
              index={index}
              errors={errors[row.offerId]}
              onChange={handleChange}
              onRemove={handleRemove}
            />
          ))}
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-secondary" onClick={handleAdd} disabled={atLimit}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add an offer
            </button>
            <p className="text-sm text-ink-3">
              {atLimit
                ? `A shop can have up to ${MAX_OFFERS} offers. Remove one to add another.`
                : `${rows.length} of ${MAX_OFFERS} offers used.`}
            </p>
          </div>
        </div>
      )}

      <div className="sticky bottom-0 z-10 -mx-4 mt-8 border-t border-line bg-surface px-4 py-3 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
          <p className="text-sm text-ink-3 sm:mr-auto" aria-live="polite">
            {dirty ? "You have unsaved changes." : "No changes yet."}
          </p>
          <Link to={detailPath} className="btn btn-secondary">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving…" : "Save offers"}
          </button>
        </div>
      </div>
    </form>
  );
}

export default function OfferEditor() {
  const { id } = useParams();
  const { status, shop, error, retry } = useShop(id);

  if (status === "loading") return <PageSkeleton label="Loading offers" rows={3} />;

  if (status === "error" || status === "missing") {
    return (
      <>
        <PageHeader title="Offers" breadcrumb={[{ label: "All shops", to: "/admin/list_of_all_shop" }, { label: "Offers" }]} />
        {status === "error" ? (
          <ErrorState title="This shop's offers couldn't be loaded" error={error} onRetry={() => retry()} />
        ) : (
          <EmptyState
            icon={SearchX}
            title="This shop doesn't exist"
            action={
              <Link to="/admin/list_of_all_shop" className="btn btn-secondary">
                Back to all shops
              </Link>
            }
          >
            It may have been deleted, or the link is out of date.
          </EmptyState>
        )}
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={`Offers for ${shop.shopName}`}
        description="Add, change or remove this shop's offers. Changes are saved together when you select Save offers."
        leading={<UnitPlate unit={shop.shopNumber} level={shop.shopFloor} className="mt-1 hidden sm:inline-flex" />}
        breadcrumb={[
          { label: "All shops", to: "/admin/list_of_all_shop" },
          { label: `Unit ${shop.shopNumber}`, to: `/admin/view/${shop.id}` },
          { label: "Offers" },
        ]}
      />
      <OfferForm key={shop.id} shop={shop} />
    </>
  );
}
