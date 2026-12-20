import { AtSign, Mail, MapPin, Phone, User, X } from "lucide-react";
import Dialog from "../../components/ui/Dialog";
import { LevelLabel, OfferStatus, UnitPlate } from "../../components/ui/Signage";
import { categoryLabel } from "../../data/mall";
import { formatDate, formatPrice, getDiscountPercent, instagramUrl, telHref } from "../../lib/format";
import { CompareToggle } from "./OffersView";

function Detail({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-[0.8125rem] font-semibold text-ink-3">{label}</dt>
        <dd className="mt-0.5 break-words text-[0.9375rem] text-ink">{children}</dd>
      </div>
    </div>
  );
}

const NotProvided = () => <span className="text-ink-4">Not provided</span>;

export default function ShopDialog({ shop, onClose, compareIds, onToggleCompare, onShowOnPlan }) {
  const open = Boolean(shop);
  const titleId = "shop-dialog-title";
  const insta = shop ? instagramUrl(shop.instagramId) : null;
  const tel = shop ? telHref(shop.contactPhone) : null;

  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId} size="md"
      footer={
        shop && (
          <>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Close
            </button>
            <button type="button" className="btn btn-primary" onClick={() => onShowOnPlan(shop)}>
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Show on floor guide
            </button>
          </>
        )
      }
    >
      {shop && (
        <article>
          <header className="relative border-b border-line px-5 pb-5 pt-6 sm:px-6">
            <button type="button" onClick={onClose} className="icon-btn absolute right-3 top-3" aria-label="Close">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-4 pr-10">
              <UnitPlate unit={shop.shopNumber} level={shop.shopFloor} size="lg" />
              <div className="min-w-0">
                <LevelLabel level={shop.shopFloor} />
                <h2 id={titleId} className="mt-1 text-2xl font-[720] leading-tight tracking-[-0.015em] sm:text-[2rem]">
                  {shop.shopName}
                </h2>
                <p className="text-sm text-ink-3">{categoryLabel(shop.shopType)}</p>
              </div>
            </div>
            {shop.description && <p className="mt-4 max-w-[62ch] text-ink-2">{shop.description}</p>}
          </header>

          <dl className="grid gap-4 border-b border-line px-5 py-5 sm:grid-cols-2 sm:px-6">
            <Detail icon={User} label="Owner">
              {shop.shopOwnerName || <NotProvided />}
              {shop.ownerOccupation && <span className="block text-sm text-ink-3">{shop.ownerOccupation}</span>}
            </Detail>
            <Detail icon={Phone} label="Phone">
              {shop.contactPhone ? (
                tel ? (
                  <a href={tel} className="link num">
                    {shop.contactPhone}
                  </a>
                ) : (
                  shop.contactPhone
                )
              ) : (
                <NotProvided />
              )}
            </Detail>
            <Detail icon={Mail} label="Email">
              {shop.email ? (
                <a href={`mailto:${encodeURIComponent(shop.email).replace(/%40/g, "@")}`} className="link">
                  {shop.email}
                </a>
              ) : (
                <NotProvided />
              )}
            </Detail>
            <Detail icon={AtSign} label="Instagram">
              {shop.instagramId ? (
                insta ? (
                  <a href={insta} className="link" target="_blank" rel="noreferrer noopener">
                    {shop.instagramId}
                  </a>
                ) : (
                  shop.instagramId
                )
              ) : (
                <NotProvided />
              )}
            </Detail>
          </dl>

          <section aria-labelledby="dialog-offers" className="px-5 py-5 sm:px-6">
            <h3 id="dialog-offers" className="text-lg font-bold">
              Offers
            </h3>
            {shop.shopOffer?.length ? (
              <ul className="mt-3 space-y-3">
                {shop.shopOffer.map((offer) => {
                  const key = `${shop.id}:${offer.offerId}`;
                  const percent = getDiscountPercent(offer);
                  return (
                    <li key={key} className="rounded-[4px] border border-line bg-white p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        {percent ? <span className="tag-offer num">{percent}% off</span> : null}
                        <OfferStatus offer={offer} />
                      </div>
                      <p className="mt-1.5 font-display text-lg font-bold leading-snug">{offer.offerName}</p>
                      {offer.offerDiscription && <p className="mt-1 text-sm text-ink-2">{offer.offerDiscription}</p>}
                      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
                        <p>
                          <span className="figure text-[2rem] num">{formatPrice(offer.offerDiscountPrice)}</span>
                          {offer.offerOriginalPrice && (
                            <s className="ml-2 text-sm text-ink-3 num">
                              <span className="sr-only">Regular price </span>
                              {formatPrice(offer.offerOriginalPrice)}
                            </s>
                          )}
                          {offer.offerExpier && (
                            <span className="block text-[0.8125rem] text-ink-3">Until {formatDate(offer.offerExpier)}</span>
                          )}
                        </p>
                        <CompareToggle
                          offerKey={key}
                          selected={compareIds.includes(key)}
                          full={compareIds.length >= 4}
                          onToggle={onToggleCompare}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-2 text-ink-3">This shop has no offers right now.</p>
            )}
          </section>
        </article>
      )}
    </Dialog>
  );
}
