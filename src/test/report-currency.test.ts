import { describe, expect, it } from "vitest";
import { formatReportCurrency } from "@/lib/report-currency";

describe("indicative report currency display", () => {
  it("keeps the approved INR Name Check amount", () => {
    expect(formatReportCurrency(827, "INR")).toBe("₹827");
  });
  it("preserves paise in discounted INR prices", () => {
    expect(formatReportCurrency(744.3, "INR")).toBe("₹744.3");
    expect(formatReportCurrency(413.5, "INR")).toBe("₹413.5");
  });
  it("converts display amounts from the dated exchange snapshot", () => {
    expect(formatReportCurrency(827, "USD")).toBe("$8.90");
    expect(formatReportCurrency(21000, "GBP")).toBe("£176.86");
  });
  it("falls back to INR for an unsupported URL currency", () => {
    expect(formatReportCurrency(5957, "INVALID")).toBe("₹5,957");
  });
});