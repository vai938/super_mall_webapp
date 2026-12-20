import { z } from "zod";
import { CATEGORIES, getLevel } from "../data/mall";
import { toAmount } from "./format";

/*
 * Form validation for the admin console. The same limits are enforced on the
 * server by firestore.rules; these schemas give people clear messages first.
 */

const text = (max, message) => z.string().trim().max(max, message);
const optionalText = (max, message) => z.string().trim().max(max, message).optional().default("");

const shopSchema = z.object({
  shopFloor: z.coerce
    .number({ message: "Choose the level this shop is on." })
    .int()
    .refine((n) => Boolean(getLevel(n)), "Choose the level this shop is on."),
  shopNumber: z
    .string()
    .trim()
    .min(1, "Enter the unit number.")
    .regex(/^\d{1,3}$/, "Unit numbers are whole numbers from 1 to 999.")
    .transform(Number)
    .refine((n) => n >= 1 && n <= 999, "Unit numbers are whole numbers from 1 to 999."),
  shopName: text(80, "Keep the shop name under 80 characters.").min(1, "Enter the shop name."),
  shopOwnerName: text(80, "Keep the name under 80 characters.").min(1, "Enter the owner's name."),
  ownerOccupation: optionalText(80, "Keep this under 80 characters."),
  shopType: z.string().refine((key) => Object.hasOwn(CATEGORIES, key), "Choose a category."),
  contactPhone: optionalText(20, "Use up to 20 characters.").refine(
    (v) => v === "" || /^\+?[\d\s()-]{7,20}$/.test(v),
    "Use digits, spaces and an optional leading +."
  ),
  email: optionalText(120, "Use up to 120 characters.").refine(
    (v) => v === "" || z.email().safeParse(v).success,
    "Enter a valid email address, like name@example.com."
  ),
  instagramId: optionalText(31, "Use up to 30 characters.")
    .refine((v) => v === "" || /^@?[A-Za-z0-9._]{1,30}$/.test(v), "Use letters, numbers, dots and underscores only.")
    .transform((v) => (v ? `@${v.replace(/^@/, "")}` : "")),
  description: optionalText(400, "Keep the description under 400 characters."),
});

const issuesToErrors = (issues) =>
  issues.reduce((acc, issue) => {
    const key = issue.path[0];
    if (key && !acc[key]) acc[key] = issue.message;
    return acc;
  }, {});

/**
 * Validates the shop form. Returns { errors, data }; `data` is the cleaned
 * payload and is null when there are errors. Unit numbers follow the mall
 * convention (level 3 units are 300 to 399) and must be unique.
 */
export function validateShop(values, { shops = [], editing = null } = {}) {
  const input = Object.fromEntries(
    Object.entries(values).map(([k, v]) => [k, v === null || v === undefined ? "" : String(v)])
  );
  const result = shopSchema.safeParse(input);
  const errors = result.success ? {} : issuesToErrors(result.error.issues);

  const unit = Number(input.shopNumber);
  const level = Number(input.shopFloor);
  if (!errors.shopNumber && !errors.shopFloor) {
    const movedOrNew =
      !editing || Number(editing.shopNumber) !== unit || Number(editing.shopFloor) !== level;
    if (movedOrNew && Math.floor(unit / 100) !== level) {
      errors.shopNumber = `Units on level ${level} are numbered ${level * 100} to ${level * 100 + 99}.`;
    }
    const taken = shops.find((s) => Number(s.shopNumber) === unit && s.id !== editing?.id);
    if (taken) errors.shopNumber = `Unit ${unit} is already assigned to ${taken.shopName}.`;
  }

  return Object.keys(errors).length ? { errors, data: null } : { errors, data: result.data };
}

const isoDate = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Use a valid date.");

const offerSchema = z
  .object({
    offerName: text(100, "Keep the title under 100 characters.").min(1, "Enter the offer title."),
    offerDiscription: optionalText(400, "Keep the description under 400 characters."),
    offerDiscountPrice: z.string().trim().refine((v) => toAmount(v) !== null, "Enter the offer price."),
    offerOriginalPrice: optionalText(12, "Enter a valid price.").refine(
      (v) => v === "" || toAmount(v) !== null,
      "Enter a valid price."
    ),
    offerDiscount: optionalText(20, "Keep the label under 20 characters."),
    stock: optionalText(40, "Keep this under 40 characters."),
    offerReleaseDate: isoDate.optional().default(""),
    offerExpier: isoDate.optional().default(""),
  })
  .superRefine((offer, ctx) => {
    const price = toAmount(offer.offerDiscountPrice);
    const original = toAmount(offer.offerOriginalPrice);
    if (price && original && original <= price) {
      ctx.addIssue({
        code: "custom",
        path: ["offerOriginalPrice"],
        message: "The regular price should be higher than the offer price.",
      });
    }
    if (offer.offerReleaseDate && offer.offerExpier && offer.offerExpier < offer.offerReleaseDate) {
      ctx.addIssue({ code: "custom", path: ["offerExpier"], message: "The end date can't be before the start date." });
    }
  });

/**
 * Validates one offer row. Returns { errors, data }; `data` holds the cleaned
 * offer fields (unknown keys such as offerId are dropped, so merge them back).
 */
export function validateOffer(offer) {
  const input = Object.fromEntries(
    Object.entries(offer).map(([k, v]) => [k, v === null || v === undefined ? "" : String(v)])
  );
  const result = offerSchema.safeParse(input);
  if (result.success) return { errors: {}, data: result.data };
  return { errors: issuesToErrors(result.error.issues), data: null };
}
