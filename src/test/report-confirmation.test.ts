import { describe, expect, it } from "vitest";
import { reportConfirmationPolicy, getReportConfirmation, reportConfirmationWhatsAppUrl } from "@/data/reportConfirmation";

describe("Report confirmation policy", () => {
  it("uses WhatsApp as the default report channel", () => {
    expect(reportConfirmationPolicy.channel).toBe("whatsapp");
  });
  it("identifies the requested confirmation sender", () => {
    expect(reportConfirmationPolicy.sender).toBe("no-reply@ankshaastra.in");
  });
  it("asks customers to check after one hour", () => {
    expect(reportConfirmationPolicy.checkAfterHours).toBe(1);
  });
  it("excludes 11 PM through 7 AM", () => {
    expect([reportConfirmationPolicy.excludedStartHour, reportConfirmationPolicy.excludedEndHour]).toEqual([23, 7]);
  });
});
describe("service-specific delivery", () => {
  it("keeps Name Check on instant email without redirect", () => {
    expect(getReportConfirmation("Name Check")).toMatchObject({ channel: "email", redirect: false });
  });
  it.each(["Name Correction", "Complete Blueprint", "Varshphal Report 2027", "Personalised Premium Kundli 2.0"])("delivers %s through WhatsApp in 24–48 hours", service => {
    expect(getReportConfirmation(service)).toMatchObject({ channel: "whatsapp", redirect: true });
    expect(getReportConfirmation(service).message).toContain("24–48 hours");
  });
  it("schedules video consultation rather than calling it report delivery", () => {
    expect(getReportConfirmation("Video Consultation").heading).toBe("Consultation confirmation");
  });
  it("uses the owner's confirmed WhatsApp number", () => {
    expect(reportConfirmationWhatsAppUrl("Name Correction", "pay_test")).toContain("https://wa.me/919667305577?text=");
  });
});
