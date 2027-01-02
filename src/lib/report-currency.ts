// Indicative snapshot from https://open.er-api.com/v6/latest/INR.
// Display only: the catalog, order amount and Razorpay charge remain in INR.
export const reportExchangeDate = "25 December 2026";
export const reportCurrencies = [
  { code: "INR", label: "IN · INR (₹)", rate: 1 },
  { code: "USD", label: "US · USD ($)", rate: 0.010758 },
  { code: "GBP", label: "UK · GBP (£)", rate: 0.008422 },
  { code: "CAD", label: "CA · CAD ($)", rate: 0.015452 },
  { code: "AED", label: "UAE · AED", rate: 0.039508 },
  { code: "AUD", label: "AU · AUD ($)", rate: 0.016508 },
] as const;

export function formatReportCurrency(amountINR: number, code: string): string {
  const currency = reportCurrencies.find(item => item.code === code) ?? reportCurrencies[0];
  return new Intl.NumberFormat(currency.code === "INR" ? "en-IN" : "en-US", {
    style: "currency", currency: currency.code, minimumFractionDigits: currency.code === "INR" ? 0 : 2, maximumFractionDigits: 2,
  }).format(amountINR * currency.rate);
}