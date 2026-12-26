import { describe, expect, it } from "vitest";
import { nameCorrectionPackages } from "@/data/serviceCatalog";
import { resolveServiceDisplay } from "@/lib/service-display";
import { nameReportOffers } from "@/data/nameReportOffers";
import { inferPersonCountFromServiceTitle } from "@/lib/service-persons";
import { inferPersonCountFromServiceTitle as serverPersonCount } from "../../server/lib/service-persons";

describe("single Name Check offer", () => {
  it("offers exactly one Name Check at the approved price", () => {
    const offers = nameCorrectionPackages.filter((pkg) => pkg.formType === "name-check");
    expect(offers).toHaveLength(1);
    expect(offers[0]).toMatchObject({ name: "Name Check", price: 827, originalPrice: 1999 });
  });
  it("resolves the same checkout price and does not resolve retired packages", () => {
    expect(resolveServiceDisplay("Name Check")?.price).toBe(827);
    expect(resolveServiceDisplay("Name Check 2")).toBeNull();
    expect(resolveServiceDisplay("Name Check 3")).toBeNull();
  });
  it("keeps all four report presentations aligned with catalog offers", () => {
    expect(nameReportOffers).toHaveLength(4);
    for (const report of nameReportOffers) {
      expect(nameCorrectionPackages.find(pkg => pkg.serviceTitle === report.serviceTitle)).toBeDefined();
    }
    expect(nameReportOffers.map(report => report.delivery)).toEqual(["Instant Email", "24–48 Hours", "24–48 Hours", "24–48 Hours + Live Session"]);
  });
  it("aligns the Blueprint price and rating", () => {
    expect(nameCorrectionPackages.find(pkg => pkg.serviceTitle === "Name Correction + Complete Blueprint")).toMatchObject({ name: "Complete Blueprint", formType: "name-correction", price: 11000, originalPrice: 29999 });
    expect(nameReportOffers[2]).toMatchObject({ title: "Complete Blueprint", rating: "5.0", sold: "9.8k sold" });
  });
  it("uses the approved ratings and sold counts for all four Name Report offers", () => {
    expect(nameReportOffers.map(({ title, rating, sold }) => [title, rating, sold])).toEqual([
      ["Name Check", "4.9", "9.7k sold"],
      ["Name Correction", "5.0", "9.3k sold"],
      ["Complete Blueprint", "5.0", "9.8k sold"],
      ["Complete Blueprint + Video Consultation", "5.0", "10k sold"],
    ]);
  });
  it("registers the video consultation package at ₹21,000 against ₹35,000", () => {
    expect(nameCorrectionPackages.find(pkg => pkg.serviceTitle === "Complete Blueprint + Video Consultation")).toMatchObject({ name: "Complete Blueprint + Video Consultation", formType: "name-correction", price: 21000, originalPrice: 35000 });
  });
  it("prices Name Correction at ₹5,957 for the international ad page", () => {
    expect(nameCorrectionPackages.find(pkg => pkg.serviceTitle === "Name Correction")).toMatchObject({ price: 5957, originalPrice: 14999 });
  });
  it("treats all Blueprint title variants as a single-person report", () => {
    for (const title of ["Complete Blueprint", "Complete Name Blueprint", "Name Correction + Complete Blueprint"]) {
      expect(inferPersonCountFromServiceTitle(title)).toEqual({ min: 1, max: 1 });
      expect(serverPersonCount(title)).toEqual({ min: 1, max: 1 });
    }
  });
});