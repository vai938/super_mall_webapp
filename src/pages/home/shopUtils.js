import { getOfferStatus, getDiscountPercent, getSaving, toAmount } from "../../lib/format";
import { categoryLabel } from "../../data/mall";

/** Flattens every shop's offers into one list with the shop's location attached. */
export const flattenOffers = (shops) =>
  shops.flatMap((shop) =>
    (shop.shopOffer || []).map((offer) => ({
      ...offer,
      key: `${shop.id}:${offer.offerId}`,
      shopId: shop.id,
      shopName: shop.shopName,
      shopNumber: shop.shopNumber,
      shopFloor: shop.shopFloor,
      shopType: shop.shopType,
      status: getOfferStatus(offer),
      percent: getDiscountPercent(offer),
      saving: getSaving(offer),
      price: toAmount(offer.offerDiscountPrice),
    }))
  );

export const matchesShop = (shop, query) => {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    String(shop.shopNumber).includes(q) ||
    shop.shopName?.toLowerCase().includes(q) ||
    shop.shopOwnerName?.toLowerCase().includes(q) ||
    categoryLabel(shop.shopType).toLowerCase().includes(q) ||
    shop.description?.toLowerCase().includes(q) ||
    shop.shopOffer?.some(
      (o) => o.offerName?.toLowerCase().includes(q) || o.offerDiscription?.toLowerCase().includes(q)
    )
  );
};

export const matchesOffer = (offer, query) => {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    offer.offerName?.toLowerCase().includes(q) ||
    offer.offerDiscription?.toLowerCase().includes(q) ||
    offer.shopName?.toLowerCase().includes(q) ||
    String(offer.shopNumber).includes(q)
  );
};

export const currentOffers = (shop) =>
  (shop.shopOffer || []).filter((o) => getOfferStatus(o).key === "active");
