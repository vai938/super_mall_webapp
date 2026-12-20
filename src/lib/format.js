const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** Parses prices stored as numbers or strings like "2,999" or "₹2999". */
export const toAmount = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(String(value).replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
};

export const formatPrice = (value) => {
  const n = toAmount(value);
  return n === null ? "—" : inr.format(n);
};

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });
const shortDateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });

const parseDate = (value) => {
  if (!value) return null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatDate = (value, { short = false } = {}) => {
  const date = parseDate(value);
  if (!date) return null;
  return (short ? shortDateFmt : dateFmt).format(date);
};

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const DAY = 24 * 60 * 60 * 1000;

/**
 * Offer status from its start and end dates.
 * Returns { key: "active" | "upcoming" | "ended", label, daysLeft }.
 */
export const getOfferStatus = (offer) => {
  const today = startOfToday();
  const start = parseDate(offer?.offerReleaseDate);
  const end = parseDate(offer?.offerExpier);

  if (start && start > today) {
    const days = Math.round((start - today) / DAY);
    return { key: "upcoming", label: days === 1 ? "Starts tomorrow" : `Starts in ${days} days`, daysLeft: null };
  }
  if (end && end < today) {
    return { key: "ended", label: `Ended ${formatDate(offer.offerExpier, { short: true })}`, daysLeft: 0 };
  }
  if (end) {
    const days = Math.round((end - today) / DAY);
    const label = days === 0 ? "Ends today" : days === 1 ? "Ends tomorrow" : `${days} days left`;
    return { key: "active", label, daysLeft: days };
  }
  return { key: "active", label: "No end date", daysLeft: null };
};

/** Discount percentage: uses the stored label, else derives it from prices. */
export const getDiscountPercent = (offer) => {
  const original = toAmount(offer?.offerOriginalPrice);
  const price = toAmount(offer?.offerDiscountPrice);
  if (original && price && original > price) {
    return Math.round(((original - price) / original) * 100);
  }
  const match = String(offer?.offerDiscount || "").match(/(\d{1,2})\s*%/);
  return match ? Number(match[1]) : null;
};

export const getSaving = (offer) => {
  const original = toAmount(offer?.offerOriginalPrice);
  const price = toAmount(offer?.offerDiscountPrice);
  return original && price && original > price ? original - price : null;
};

/** Only allow plain Instagram handles; returns null for anything else. */
export const instagramUrl = (handle) => {
  const clean = String(handle || "").trim().replace(/^@/, "");
  return /^[A-Za-z0-9._]{1,30}$/.test(clean) ? `https://www.instagram.com/${clean}/` : null;
};

export const telHref = (phone) => {
  const digits = String(phone || "").replace(/[^\d+]/g, "");
  return digits.length >= 6 ? `tel:${digits}` : null;
};

export const pluralize = (count, singular, plural = `${singular}s`) =>
  `${count} ${count === 1 ? singular : plural}`;
