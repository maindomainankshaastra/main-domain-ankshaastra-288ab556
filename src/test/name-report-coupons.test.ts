import { describe, expect, it } from "vitest";
import { nameReportBasePrice, nameReportDiscount, parseNameReportCoupon } from "../lib/name-report-coupons";

describe("Name Report coupon rules", () => {
  it("automatically applies NEWYEAR10 at 10% off the selling price", () => {
    expect(parseNameReportCoupon(undefined)).toBe("NEWYEAR10");
    expect(nameReportDiscount(5957).total).toBe(5361.3);
    expect(nameReportDiscount(11000).total).toBe(9900);
    expect(nameReportDiscount(21000).total).toBe(18900);
    expect(nameReportDiscount(827)).toEqual({ code: "NEWYEAR10", percent: 10, total: 744.3, discount: 82.7 });
  });
  it("MAGIC50 replaces the automatic discount with exactly 50% off", () => {
    expect(nameReportDiscount(827, parseNameReportCoupon("magic50"))).toEqual({ code: "MAGIC50", percent: 50, total: 413.5, discount: 413.5 });
    expect(nameReportDiscount(5957, "MAGIC50").total).toBe(2978.5);
    expect(nameReportDiscount(11000, "MAGIC50").total).toBe(5500);
    expect(nameReportDiscount(21000, "MAGIC50").total).toBe(10500);
  });
  it("does not allow two coupons or unknown codes", () => {
    for (const code of [["MAGIC50", "NEWYEAR10"], "MAGIC50,NEWYEAR10", "MAGIC50 NEWYEAR10", "SAVE100"]) {
      expect(() => parseNameReportCoupon(code)).toThrow();
    }
  });
  it("uses the four current selling prices rather than MRP", () => {
    expect(nameReportBasePrice("Name Check")).toBe(827);
    expect(nameReportBasePrice("Name Correction")).toBe(5957);
    expect(nameReportBasePrice("Name Correction + Complete Blueprint")).toBe(11000);
    expect(nameReportBasePrice("Complete Blueprint + Video Consultation")).toBe(21000);
    expect(nameReportBasePrice("Varshphal Report 2027")).toBeUndefined();
  });
});
