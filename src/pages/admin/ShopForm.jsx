import { useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { SearchX } from "lucide-react";
import { EmptyState, ErrorState } from "../../components/ui/States";
import { useFeedback } from "../../components/ui/Feedback";
import { UnitPlate } from "../../components/ui/Signage";
import { useShops } from "../../hooks/useShops";
import { createShop, updateShop } from "../../services/mallStore";
import { validateShop } from "../../lib/validation";
import { CATEGORIES, LEVELS } from "../../data/mall";
import { PageHeader, PageSkeleton, SectionTitle } from "./AdminUI";
import { parseLevel, useShop, useUnsavedChangesWarning } from "./adminData";

/* Create and edit form for a shop. Field names match the Firestore documents. */

const FIELD_ORDER = [
  "shopFloor",
  "shopNumber",
  "shopName",
  "shopType",
  "description",
  "shopOwnerName",
  "ownerOccupation",
  "contactPhone",
  "email",
  "instagramId",
];

const FIELD_LABELS = {
  shopFloor: "Level",
  shopNumber: "Unit number",
  shopName: "Shop name",
  shopType: "Category",
  description: "Description",
  shopOwnerName: "Owner name",
  ownerOccupation: "Owner occupation",
  contactPhone: "Phone",
  email: "Email",
  instagramId: "Instagram handle",
};

const DESCRIPTION_LIMIT = 400;

const fieldId = (name) => `shop-${name}`;

const toFormValues = (shop) =>
  Object.fromEntries(FIELD_ORDER.map((key) => [key, shop?.[key] === null || shop?.[key] === undefined ? "" : String(shop[key])]));

const levelOptionLabel = (level) =>
  level.name === `Level ${level.number}` ? level.name : `${level.name} (level ${level.number})`;

const focusField = (name) => {
  const el = document.getElementById(fieldId(name));
  if (el) {
    el.focus();
    el.scrollIntoView?.({ block: "center" });
  }
};

/** Label, control, hint and error wired together for assistive tech. */
function Field({ name, optional = false, hint, error, counter, className = "", children }) {
  const id = fieldId(name);
  const hintId = hint || counter ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {FIELD_LABELS[name]}
        {optional && <span className="ml-1 font-normal text-ink-3">(optional)</span>}
      </label>
      {children({ id, name, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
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

function ShopFormBody({ shop = null, initial }) {
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const shopsState = useShops();
  const [values, setValues] = useState(initial);
  const [attempted, setAttempted] = useState(false);
  const [summary, setSummary] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [saved, setSaved] = useState(false);

  const isEdit = Boolean(shop);
  const shopsLoading = shopsState.status === "loading";

  const errors = useMemo(
    () => (attempted ? validateShop(values, { shops: shopsState.shops, editing: shop }).errors : {}),
    [attempted, values, shopsState.shops, shop]
  );

  const dirty = !saved && FIELD_ORDER.some((key) => values[key] !== initial[key]);
  useUnsavedChangesWarning(dirty);

  const update = (name) => (event) => setValues((v) => ({ ...v, [name]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving || shopsLoading) return;
    setSaveError(null);
    const result = validateShop(values, { shops: shopsState.shops, editing: shop });
    setAttempted(true);
    const invalid = FIELD_ORDER.filter((key) => result.errors[key]);
    if (invalid.length) {
      setSummary(invalid.map((key) => ({ key, message: result.errors[key] })));
      requestAnimationFrame(() => focusField(invalid[0]));
      return;
    }
    setSummary([]);
    setSaving(true);
    try {
      let targetId = shop?.id;
      if (isEdit) {
        await updateShop(shop.id, result.data);
      } else {
        const created = await createShop({ ...result.data, shopOffer: [] });
        targetId = created.id;
      }
      setSaved(true);
      toast(isEdit ? "Changes saved." : "Shop created.");
      navigate(`/admin/view/${targetId}`);
    } catch (error) {
      setSaving(false);
      setSaveError(error);
    }
  };

  const level = parseLevel(values.shopFloor);
  const unitHint = level
    ? `Units on level ${level} are numbered ${level * 100} to ${level * 100 + 99}.`
    : "Choose a level first. Unit numbers follow the level, so level 3 units are 300 to 399.";
  const descriptionLength = values.description.trim().length;
  const overLimit = descriptionLength > DESCRIPTION_LIMIT;
  const cancelTo = isEdit ? `/admin/view/${shop.id}` : "/admin/list_of_all_shop";

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-[860px]">
      {summary.length > 0 && (
        <div role="alert" className="mb-6 rounded-lg border border-danger/30 bg-danger-soft px-5 py-4">
          <h2 className="text-lg font-bold">
            {summary.length === 1 ? "Check 1 field before saving" : `Check ${summary.length} fields before saving`}
          </h2>
          <ul className="mt-2 space-y-1 text-sm">
            {summary.map(({ key, message }) => (
              <li key={key}>
                <a
                  href={`#${fieldId(key)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    focusField(key);
                  }}
                  className="font-semibold text-danger underline decoration-danger/40 underline-offset-[3px] hover:decoration-danger"
                >
                  {FIELD_LABELS[key]}: {message}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {saveError && (
        <div role="alert" className="mb-6 rounded-lg border border-danger/30 bg-danger-soft px-5 py-4">
          <h2 className="text-lg font-bold">{isEdit ? "Your changes weren't saved" : "The shop wasn't created"}</h2>
          <p className="mt-1 text-sm text-ink-2">
            {saveError.message || "The request failed."} Your entries are still here, so you can try again.
          </p>
        </div>
      )}

      <div className="space-y-6">
        <section className="panel" aria-labelledby="shop-section-location">
          <SectionTitle
            id="shop-section-location"
            title="Location"
            description="Where the shop sits in the mall. Unit numbers are unique."
          />
          <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
            <Field name="shopFloor" error={errors.shopFloor}>
              {(props) => (
                <select {...props} value={values.shopFloor} onChange={update("shopFloor")} className="input">
                  <option value="">Choose a level</option>
                  {LEVELS.map((l) => (
                    <option key={l.number} value={String(l.number)}>
                      {levelOptionLabel(l)}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field name="shopNumber" hint={errors.shopNumber ? undefined : unitHint} error={errors.shopNumber}>
              {(props) => (
                <input
                  {...props}
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={values.shopNumber}
                  onChange={update("shopNumber")}
                  className="input font-display text-lg font-bold num"
                />
              )}
            </Field>
          </div>
        </section>

        <section className="panel" aria-labelledby="shop-section-shop">
          <SectionTitle id="shop-section-shop" title="Shop" description="How the shop appears in the public directory." />
          <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
            <Field name="shopName" error={errors.shopName}>
              {(props) => (
                <input {...props} type="text" autoComplete="off" value={values.shopName} onChange={update("shopName")} className="input" />
              )}
            </Field>
            <Field name="shopType" error={errors.shopType}>
              {(props) => (
                <select {...props} value={values.shopType} onChange={update("shopType")} className="input">
                  <option value="">Choose a category</option>
                  {Object.entries(CATEGORIES).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field
              name="description"
              optional
              className="sm:col-span-2"
              hint="A sentence or two about what the shop sells."
              error={errors.description}
              counter={
                <span className={`shrink-0 num ${overLimit ? "font-semibold text-danger" : ""}`}>
                  {descriptionLength}/{DESCRIPTION_LIMIT}
                  <span className="sr-only"> characters</span>
                </span>
              }
            >
              {(props) => (
                <textarea {...props} rows={4} value={values.description} onChange={update("description")} className="input" />
              )}
            </Field>
          </div>
        </section>

        <section className="panel" aria-labelledby="shop-section-owner">
          <SectionTitle
            id="shop-section-owner"
            title="Owner and contact"
            description="Used by mall staff. Phone, email and Instagram are shown to visitors when provided."
          />
          <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
            <Field name="shopOwnerName" error={errors.shopOwnerName}>
              {(props) => (
                <input {...props} type="text" autoComplete="off" value={values.shopOwnerName} onChange={update("shopOwnerName")} className="input" />
              )}
            </Field>
            <Field name="ownerOccupation" optional error={errors.ownerOccupation}>
              {(props) => (
                <input {...props} type="text" autoComplete="off" value={values.ownerOccupation} onChange={update("ownerOccupation")} className="input" />
              )}
            </Field>
            <Field name="contactPhone" optional hint="Digits, spaces and an optional leading +." error={errors.contactPhone}>
              {(props) => (
                <input
                  {...props}
                  type="tel"
                  inputMode="tel"
                  autoComplete="off"
                  value={values.contactPhone}
                  onChange={update("contactPhone")}
                  className="input num"
                />
              )}
            </Field>
            <Field name="email" optional error={errors.email}>
              {(props) => (
                <input
                  {...props}
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  spellCheck={false}
                  value={values.email}
                  onChange={update("email")}
                  className="input"
                />
              )}
            </Field>
            <Field name="instagramId" optional hint="The handle only, without the full link." error={errors.instagramId}>
              {(props) => (
                <div className="relative">
                  <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3">
                    @
                  </span>
                  <input
                    {...props}
                    type="text"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={values.instagramId.replace(/^@/, "")}
                    onChange={(e) => setValues((v) => ({ ...v, instagramId: e.target.value.replace(/^@/, "") }))}
                    className="input pl-7"
                  />
                </div>
              )}
            </Field>
          </div>
        </section>
      </div>

      <div className="mt-8 flex flex-col-reverse gap-2 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-end">
        {shopsLoading && (
          <p className="text-sm text-ink-3 sm:mr-auto" role="status">
            Loading the shop list to check unit numbers…
          </p>
        )}
        <Link to={cancelTo} className="btn btn-secondary">
          Cancel
        </Link>
        <button type="submit" className="btn btn-primary" disabled={saving || shopsLoading}>
          {saving ? "Saving…" : isEdit ? "Save changes" : "Create shop"}
        </button>
      </div>
    </form>
  );
}

function CreateShop() {
  const [params] = useSearchParams();
  const floor = parseLevel(params.get("floor"));
  const initial = useMemo(() => ({ ...toFormValues(null), shopFloor: floor ? String(floor) : "" }), [floor]);

  return (
    <>
      <PageHeader
        title="Add a shop"
        description="Register a shop in the directory. Fields marked optional can be filled in later."
        breadcrumb={[{ label: "All shops", to: "/admin/list_of_all_shop" }, { label: "Add a shop" }]}
      />
      <ShopFormBody key={floor || "none"} initial={initial} />
    </>
  );
}

function EditShop() {
  const { id } = useParams();
  const { status, shop, error, retry } = useShop(id);
  const initial = useMemo(() => toFormValues(shop), [shop]);

  if (status === "loading") return <PageSkeleton label="Loading shop details" rows={4} />;

  if (status === "error" || status === "missing") {
    return (
      <>
        <PageHeader title="Edit shop" breadcrumb={[{ label: "All shops", to: "/admin/list_of_all_shop" }, { label: "Edit" }]} />
        {status === "error" ? (
          <ErrorState title="This shop couldn't be loaded" error={error} onRetry={() => retry()} />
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
        title={`Edit ${shop.shopName}`}
        description="Update the details shown for this shop in the directory."
        leading={<UnitPlate unit={shop.shopNumber} level={shop.shopFloor} className="mt-1 hidden sm:inline-flex" />}
        breadcrumb={[
          { label: "All shops", to: "/admin/list_of_all_shop" },
          { label: `Unit ${shop.shopNumber}`, to: `/admin/view/${shop.id}` },
          { label: "Edit" },
        ]}
      />
      <ShopFormBody key={shop.id} shop={shop} initial={initial} />
    </>
  );
}

export default function ShopForm({ isEdit = false }) {
  return isEdit ? <EditShop /> : <CreateShop />;
}
