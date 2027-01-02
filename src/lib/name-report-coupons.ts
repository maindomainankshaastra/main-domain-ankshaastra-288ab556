import { pricing } from "../config/pricing.js";

export type NameReportCoupon = "NEWYEAR10" | "MAGIC50";
export const DEFAULT_NAME_REPORT_COUPON: NameReportCoupon = "NEWYEAR10";

export function parseNameReportCoupon(value: unknown): NameReportCoupon {
  if (value === undefined || value === null || value === "") return DEFAULT_NAME_REPORT_COUPON;
  if (typeof value !== "string") throw new Error("Only one coupon can be applied per order.");
  const code = value.trim().toUpperCase();
  if (code !== "NEWYEAR10" && code !== "MAGIC50") throw new Error("Enter a valid coupon: MAGIC50 or NEWYEAR10. Coupons cannot be combined.");
  return code;
}

export function nameReportDiscount(price: number, coupon: NameReportCoupon = DEFAULT_NAME_REPORT_COUPON) {
  if (!Number.isFinite(price) || price < 0) throw new Error("Invalid report price.");
  const code = parseNameReportCoupon(coupon);
  const percent = code === "MAGIC50" ? 50 : 10;
  const total = Math.round(price * (100 - percent)) / 100;
  return { code, percent, total, discount: Math.round((price - total) * 100) / 100 };
}

export function nameReportBasePrice(service: string): number | undefined {
  const prices: Record<string, number> = {
    "name check": pricing.nameCorrection.nameCheck,
    "name correction": pricing.nameCorrection.standard,
    "name correction + complete blueprint": pricing.nameCorrection.withBlueprint,
    "complete blueprint": pricing.nameCorrection.withBlueprint,
    "complete blueprint + video consultation": pricing.nameCorrection.withVideoConsultation,
  };
  return prices[service.trim().toLowerCase()];
}
