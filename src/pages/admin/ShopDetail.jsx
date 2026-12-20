import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Pencil, Plus, SearchX, Tag, Trash2 } from "lucide-react";
import { useFeedback } from "../../components/ui/Feedback";
import { EmptyState, ErrorState, LoadingRegion, Skeleton } from "../../components/ui/States";
import { LevelLabel, OfferStatus, UnitPlate } from "../../components/ui/Signage";
import { deleteShop, updateShop } from "../../services/mallStore";
import { categoryLabel } from "../../data/mall";
import {
  formatDate,
  formatPrice,
  getDiscountPercent,
  instagramUrl,
  pluralize,
  telHref,
  toAmount,
} from "../../lib/format";
import { offerCounts, offersOf, useShop } from "./adminData";
import { NotProvided, PageHeader, SectionTitle } from "./AdminUI";

function DetailSkeleton() {
  return (
    <LoadingRegion label="Loading shop" className="space-y-6">
      <Skeleton className="h-4 w-40" />
      <div className="flex items-center gap-4">
        <Skeleton className="h-14 w-24" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-9 w-72 max-w-full" />
          <Skeleton className="h-4 w-48" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <Skeleton className="h-80 w-full rounded-lg" />
        <Skeleton className="h-80 w-full rounded-lg" />
      </div>
    </LoadingRegion>
  );
}

function ProfileRow({ label, children }) {
  return (
    <div className="grid gap-1 px-5 py-3.5 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4 sm:px-6">
      <dt className="text-sm font-medium text-ink-3">{label}</dt>
      <dd className="min-w-0 break-words text-[0.9375rem] text-ink">{children}</dd>
    </div>
  );
}

function Profile({ shop }) {
  const phoneHref = telHref(shop.contactPhone);
  const igUrl = instagramUrl(shop.instagramId);
  const email = String(shop.email || "").trim();

  return (
    <section aria-labelledby="profile-title" className="panel self-start">
      <SectionTitle id="profile-title" title="Shop profile" />
      <dl className="divide-y divide-line">
        <ProfileRow label="Owner">{shop.shopOwnerName || <NotProvided />}</ProfileRow>
        <ProfileRow label="Occupation">{shop.ownerOccupation || <NotProvided />}</ProfileRow>
        <ProfileRow label="Phone">
          {shop.contactPhone ? (
            phoneHref ? (
              <a href={phoneHref} className="link num">
                {shop.contactPhone}
              </a>
            ) : (
              <span className="num">{shop.contactPhone}</span>
            )
          ) : (
            <NotProvided />
          )}
        </ProfileRow>
        <ProfileRow label="Email">
          {email ? (
            <a href={`mailto:${email}`} className="link">
              {email}
            </a>
          ) : (
            <NotProvided />
          )}
        </ProfileRow>
        <ProfileRow label="Instagram">
          {shop.instagramId ? (
            igUrl ? (
              <a href={igUrl} target="_blank" rel="noreferrer noopener" className="link">
                {shop.instagramId}
                <span className="sr-only"> (opens Instagram in a new tab)</span>
              </a>
            ) : (
              shop.instagramId
            )
          ) : (
            <NotProvided />
          )}
        </ProfileRow>
        <ProfileRow label="Description">
          {shop.description ? <p className="whitespace-pre-line text-ink-2">{shop.description}</p> : <NotProvided />}
        </ProfileRow>
      </dl>
    </section>
  );
}

function OfferItem({ offer, onRemove, removing }) {
  const price = toAmount(offer.offerDiscountPrice);
  const original = toAmount(offer.offerOriginalPrice);
  const discount = getDiscountPercent(offer);
  const start = formatDate(offer.offerReleaseDate);
  const end = formatDate(offer.offerExpier);
  const dates = start && end ? `${start} to ${end}` : start ? `From ${start}` : end ? `Until ${end}` : "No dates set";

  return (
    <li className="px-5 py-4 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 className="text-lg font-bold">{offer.offerName || "Untitled offer"}</h3>
            <OfferStatus offer={offer} />
          </div>
          {offer.offerDiscription && <p className="mt-1 text-[0.9375rem] text-ink-2">{offer.offerDiscription}</p>}
          <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-display text-xl font-bold text-ink num">{price ? formatPrice(price) : "No price"}</span>
            {original && original > (price || 0) && (
              <span className="text-sm text-ink-3 line-through num">
                <span className="sr-only">Regular price </span>
                {formatPrice(original)}
              </span>
            )}
            {discount ? <span className="tag-offer num">{discount}% off</span> : null}
          </div>
          <dl className="mt-2 grid gap-x-6 gap-y-0.5 text-sm sm:grid-cols-2">
            <div className="flex gap-1.5">
              <dt className="text-ink-3">Runs</dt>
              <dd className="text-ink-2">{dates}</dd>
            </div>
            <div className="flex gap-1.5">
              <dt className="text-ink-3">Stock</dt>
              <dd className="text-ink-2">{offer.stock || <NotProvided />}</dd>
            </div>
          </dl>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-danger-quiet self-start"
          onClick={() => onRemove(offer)}
          disabled={removing}
          aria-label={`Remove offer ${offer.offerName || ""}`.trim()}
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          {removing ? "Removing…" : "Remove"}
        </button>
      </div>
    </li>
  );
}

function Offers({ shop, onRemove, removingId }) {
  const offers = offersOf(shop);
  const counts = offerCounts(shop);
  const summary = offers.length
    ? [
        counts.active && `${counts.active} current`,
        counts.upcoming && `${counts.upcoming} upcoming`,
        counts.ended && `${counts.ended} ended`,
      ]
        .filter(Boolean)
        .join(", ")
    : null;

  return (
    <section aria-labelledby="offers-title" className="panel self-start">
      <SectionTitle
        id="offers-title"
        title={offers.length ? pluralize(offers.length, "offer") : "Offers"}
        description={summary}
        action={
          <Link to={`/admin/view/offer/${shop.id}`} className="btn btn-sm btn-secondary">
            <Tag className="h-4 w-4" aria-hidden="true" />
            Manage offers
          </Link>
        }
      />
      {offers.length === 0 ? (
        <div className="p-5 sm:p-6">
          <EmptyState
            compact
            title="No offers for this shop yet"
            action={
              <Link to={`/admin/view/offer/${shop.id}`} className="btn btn-primary">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add an offer
              </Link>
            }
          >
            Offers show in the public directory with their dates and a current, upcoming or ended status.
          </EmptyState>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {offers.map((offer) => (
            <OfferItem
              key={offer.offerId}
              offer={offer}
              onRemove={onRemove}
              removing={removingId === offer.offerId}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

export default function ShopDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { confirm, toast } = useFeedback();
  const { status, shop, error, retry } = useShop(id, { live: true });
  const [removingId, setRemovingId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const breadcrumbBase = [{ label: "All shops", to: "/admin/list_of_all_shop" }];

  if (status === "loading") return <DetailSkeleton />;

  if (status === "error") {
    return (
      <>
        <PageHeader title="Shop details" breadcrumb={[...breadcrumbBase, { label: "Shop" }]} />
        <ErrorState title="This shop couldn't be loaded" error={error} onRetry={() => retry()} />
      </>
    );
  }

  if (status === "missing") {
    return (
      <>
        <PageHeader title="Shop not found" breadcrumb={[...breadcrumbBase, { label: "Not found" }]} />
        <EmptyState
          icon={SearchX}
          title="This shop isn't in the directory"
          action={
            <Link to="/admin/list_of_all_shop" className="btn btn-secondary">
              Back to all shops
            </Link>
          }
        >
          It may have been deleted, or the link is out of date.
        </EmptyState>
      </>
    );
  }

  const handleRemoveOffer = async (offer) => {
    const ok = await confirm({
      title: "Remove this offer?",
      message: `"${offer.offerName || "Untitled offer"}" will be removed from ${shop.shopName}. This can't be undone.`,
      confirmLabel: "Remove offer",
      tone: "danger",
    });
    if (!ok) return;
    setRemovingId(offer.offerId);
    try {
      const remaining = offersOf(shop).filter((o) => o.offerId !== offer.offerId);
      await updateShop(shop.id, { shopOffer: remaining });
      toast("Offer removed.");
    } catch (err) {
      toast(err?.message || "The offer couldn't be removed. Try again.", { tone: "error" });
    } finally {
      setRemovingId(null);
    }
  };

  const handleDelete = async () => {
    const ok = await confirm({
      title: `Delete ${shop.shopName}?`,
      message: `Unit ${shop.shopNumber} and all of its offers will be removed from the directory. This can't be undone.`,
      confirmLabel: "Delete shop",
      tone: "danger",
    });
    if (!ok) return;
    setDeleting(true);
    try {
      await deleteShop(shop.id);
      toast(`Deleted ${shop.shopName}.`);
      navigate("/admin/list_of_all_shop", { replace: true });
    } catch (err) {
      setDeleting(false);
      toast(err?.message || `${shop.shopName} couldn't be deleted. Try again.`, { tone: "error" });
    }
  };

  return (
    <>
      <PageHeader
        breadcrumb={[...breadcrumbBase, { label: `Unit ${shop.shopNumber}` }]}
        leading={<UnitPlate unit={shop.shopNumber} level={shop.shopFloor} size="lg" className="mt-0.5 shrink-0" />}
        title={shop.shopName}
        description={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <LevelLabel level={shop.shopFloor} />
            <span className="text-sm font-semibold text-ink-2">{categoryLabel(shop.shopType)}</span>
          </span>
        }
        actions={
          <>
            <Link to={`/admin/edit/${shop.id}`} className="btn btn-primary">
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Edit details
            </Link>
            <Link to={`/admin/view/offer/${shop.id}`} className="btn btn-secondary">
              <Tag className="h-4 w-4" aria-hidden="true" />
              Manage offers
            </Link>
            <button type="button" className="btn btn-danger-quiet" onClick={handleDelete} disabled={deleting}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {deleting ? "Deleting…" : "Delete shop"}
            </button>
          </>
        }
      />

      {error && (
        <p role="status" className="mb-6 rounded-md border border-signal/70 bg-signal-soft px-4 py-3 text-sm">
          The latest version of this shop couldn&apos;t be loaded: {error.message} The details below may be out of date.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <Profile shop={shop} />
        <Offers shop={shop} onRemove={handleRemoveOffer} removingId={removingId} />
      </div>
    </>
  );
}
