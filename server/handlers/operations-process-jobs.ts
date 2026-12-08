


// import { verifyApiKey } from "../lib/webhook-utils.js";
// import { processPendingJobs } from "../lib/job-processor.js";
// import { purgeOldInvoicePdfs } from "../lib/invoice-pdf-retention.js";

// export default async function handler(req: any, res: any) {
//   const cronSecret = process.env.CRON_SECRET;
//   const apiKey = req.headers["x-api-key"] as string | undefined;
//   const authHeader = req.headers?.authorization || req.headers?.Authorization;

//   const authorized =
//     (cronSecret && authHeader === `Bearer ${cronSecret}`) ||
//     verifyApiKey(apiKey) ||
//     (process.env.VERCEL === "1" && req.headers?.["x-vercel-cron"] === "1" && cronSecret);

//   if (!authorized) return res.status(401).json({ error: "Unauthorized" });

//   const results = await processPendingJobs(20);

//   // Piggyback on this same daily cron run for Storage housekeeping — no
//   // separate Vercel cron entry needed. Only deletes old invoice PDF *files*
//   // from Storage; the invoices table row (GSTR/CRM data) is never touched.
//   let pdfRetention: Awaited<ReturnType<typeof purgeOldInvoicePdfs>> | { error: string };
//   try {
//     pdfRetention = await purgeOldInvoicePdfs();
//   } catch (err: any) {
//     console.error('[operations-process-jobs] invoice PDF retention failed:', err?.message || err);
//     pdfRetention = { error: err?.message || String(err) };
//   }

//   return res.status(200).json({ processed: results.length, results, pdfRetention });
// }




import { verifyApiKey } from "../lib/webhook-utils.js";
import { processPendingJobs } from "../lib/job-processor.js";
import { purgeOldInvoicePdfs } from "../lib/invoice-pdf-retention.js";
import { purgeOldReportPdfs } from "../lib/report-pdf-retention.js";

export default async function handler(req: any, res: any) {
  const cronSecret = process.env.CRON_SECRET;
  const apiKey = req.headers["x-api-key"] as string | undefined;
  const authHeader = req.headers?.authorization || req.headers?.Authorization;

  const authorized =
    (cronSecret && authHeader === `Bearer ${cronSecret}`) ||
    verifyApiKey(apiKey) ||
    (process.env.VERCEL === "1" && req.headers?.["x-vercel-cron"] === "1" && cronSecret);

  if (!authorized) return res.status(401).json({ error: "Unauthorized" });

  const results = await processPendingJobs(20);

  // Piggyback on this same daily cron run for Storage housekeeping — no
  // separate Vercel cron entry needed. Only deletes old invoice PDF *files*
  // from Storage; the invoices table row (GSTR/CRM data) is never touched.
  let pdfRetention: Awaited<ReturnType<typeof purgeOldInvoicePdfs>> | { error: string };
  try {
    pdfRetention = await purgeOldInvoicePdfs();
  } catch (err: any) {
    console.error('[operations-process-jobs] invoice PDF retention failed:', err?.message || err);
    pdfRetention = { error: err?.message || String(err) };
  }

  // Same idea for the report buckets (name-check, baby-name, blueprint, name-correction,
  // c-section, swar): PDF files older than 1 month are removed from Storage.
  let reportRetention: Awaited<ReturnType<typeof purgeOldReportPdfs>> | { error: string };
  try {
    reportRetention = await purgeOldReportPdfs();
  } catch (err: any) {
    console.error('[operations-process-jobs] report PDF retention failed:', err?.message || err);
    reportRetention = { error: err?.message || String(err) };
  }

  return res.status(200).json({ processed: results.length, results, pdfRetention, reportRetention });
}
