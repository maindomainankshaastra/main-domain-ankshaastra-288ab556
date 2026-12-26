/** Shared report-confirmation policy; hours are in India Standard Time. */
export const reportConfirmationPolicy = {
  channel: "whatsapp",
  whatsappNumber: "919667305577",
  sender: "no-reply@ankshaastra.in",
  checkAfterHours: 1,
  excludedStartHour: 23,
  excludedEndHour: 7,
} as const;

const displayHour = (hour: number) => `${hour % 12 || 12}:00 ${hour >= 12 ? "PM" : "AM"}`;

export const reportMailboxInstruction = `Please check your mailbox and spam folder after ${reportConfirmationPolicy.checkAfterHours} hour of receiving the confirmation email, excluding ${displayHour(reportConfirmationPolicy.excludedStartHour)}–${displayHour(reportConfirmationPolicy.excludedEndHour)} (IST).`;
export function getReportConfirmation(service: string) {
  const normalized = service.trim().toLowerCase();
  if (normalized === "name check") return { channel: "email", heading: "Instant email delivery", message: "Your Name Check report will be received instantly by email.", redirect: false } as const;
  const consultation = /consultation|video call|audio call/.test(normalized);
  return { channel: "whatsapp", heading: consultation ? "Consultation confirmation" : "Report delivery on WhatsApp", message: consultation ? "Please confirm your booking on WhatsApp. Your consultation will be scheduled there; included reports will arrive on WhatsApp within 24–48 hours." : "Your report will be received on WhatsApp within 24–48 hours. Please confirm your order on WhatsApp.", redirect: true } as const;
}

export function reportConfirmationWhatsAppUrl(service: string, paymentId: string) {
  const text = `Hello Ankshaastra, please confirm my ${service} booking.${paymentId ? ` Payment ID: ${paymentId}.` : ""}`;
  return `https://wa.me/${reportConfirmationPolicy.whatsappNumber}?text=${encodeURIComponent(text)}`;
}
