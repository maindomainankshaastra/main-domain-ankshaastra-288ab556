
// import { attachJsonBody } from "../server/lib/parse-body.js";
// import { applyPartnerCors, isPartnerPublicRoute } from "../server/lib/cors.js";
// import createOrder from "../server/handlers/create-order.js";
// import services from "../server/handlers/services.js";
// import verifyPayment from "../server/handlers/verify-payment.js";
// import syncPayment from "../server/handlers/sync-payment.js";
// import invoicesGenerate from "../server/handlers/invoices-generate.js";
// import invoicesCompleteOrder from "../server/handlers/invoices-complete-order.js";
// import invoicesDownload from "../server/handlers/invoices-download.js";
// import invoicesBulkDownload from "../server/handlers/invoices-bulk-download.js";
// import invoicesBulkManifest from "../server/handlers/invoices-bulk-manifest.js";
// import invoicesFile from "../server/handlers/invoices-file.js";
// import invoicesGenerateAsync from "../server/handlers/invoices-generate-async.js";
// import webhooksRazorpay from "../server/handlers/webhooks-razorpay.js";
// import webhooksShopify from "../server/handlers/webhooks-shopify.js";
// import operationsProcessJobs from "../server/handlers/operations-process-jobs.js";
// import operationsRetryJob from "../server/handlers/operations-retry-job.js";
// import operationsOrderIngest from "../server/handlers/operations-order-ingest.js";
// import operationsBackfillInvoices from "../server/handlers/operations-backfill-invoices.js";
// import servicePages from "../server/handlers/service-pages.js";
// import emailTest from "../server/handlers/email-test.js";
// import adminGstConfig from "../server/handlers/admin-gst-config.js";
// import adminGstrReports from "../server/handlers/admin-gstr-reports.js";
// import adminGstMaintenance from "../server/handlers/admin-gst-maintenance.js";
// import operationsSiteManifest from "../server/handlers/operations-site-manifest.js";
// import invoicesSendEmail from "../server/handlers/invoices-send-email.js";
// import nameCheckReportsSendEmail from "../server/handlers/name-check-reports-send-email.js";
// import nameCorrectionReportsSendEmail from "../server/handlers/name-correction-reports-send-email.js";
// import perfectBabyNameReportsSendEmail from "../server/handlers/perfect-baby-name-reports-send-email.js";
//      import completeBabyBlueprintReportsSendEmail from "../server/handlers/complete-baby-blueprint-reports-send-email.js";
// import invoicesCreateManual from "../server/handlers/invoices-create-manual.js";
// import adminAuditLogs from "../server/handlers/admin-audit-logs.js";
// import operationsTriggerInvoice from "../server/handlers/operations-trigger-invoice.js";
// import abandonedCarts from "../server/handlers/abandoned-carts.js";
// import saveFormProgress from "../server/handlers/save-form-progress.js";
// import paymentCallback from "../server/handlers/payment-callback.js";
// import adminJobAction from "../server/handlers/admin-job-action.js";

// /** Single serverless function for all /api/* routes (Vercel Hobby: max 12 functions). */
// export const config = { api: { bodyParser: false } };

// // FIX: invoice generation (PDF creation + storage upload + QR code +
// // customer email + admin email, all synchronous) can genuinely take
// // 15-25+ seconds. Without this, Vercel's default serverless function
// // timeout (10s on Hobby) could kill the function mid-generation — losing
// // the invoice — regardless of how long the calling site (Empower/Miracle)
// // is willing to wait on its end. This raises the ceiling to 60s so slow
// // but legitimate invoice generation has room to finish.
// export const maxDuration = 60;
 

// type ApiHandler = (req: any, res: any) => any;

// type IncomingReq = {
//   query?: Record<string, string | string[] | undefined>;
//   url?: string;
// };

// const routes: Record<string, ApiHandler> = {
//   "create-order": createOrder,
//   services,
//   "verify-payment": verifyPayment,
//   "sync-payment": syncPayment,
//   "invoices/generate": invoicesGenerate,
//   "invoices/generate-async": invoicesGenerateAsync,
//   "invoices/complete-order": invoicesCompleteOrder,
//   "invoices/download": invoicesDownload,
//   "invoices/bulk-download": invoicesBulkDownload,
//   "invoices/bulk-manifest": invoicesBulkManifest,
//   "invoices/file": invoicesFile,
//   "invoices/send-email": invoicesSendEmail, 
//    "name-check-reports/send-email": nameCheckReportsSendEmail,
//    "name-correction-reports/send-email": nameCorrectionReportsSendEmail,
//    "perfect-baby-name-reports/send-email": perfectBabyNameReportsSendEmail,
//       "complete-baby-blueprint-reports/send-email": completeBabyBlueprintReportsSendEmail,
//   "webhooks/razorpay": webhooksRazorpay,
//    "webhooks/shopify": webhooksShopify,
//   "operations/process-jobs": operationsProcessJobs,
//   "operations/retry-job": operationsRetryJob,
//        "admin/job-action": adminJobAction,
//   "operations/order-ingest": operationsOrderIngest,
//   "operations/trigger-invoice": operationsTriggerInvoice,
//   "operations/site-manifest": operationsSiteManifest,
//   "operations/backfill-invoices": operationsBackfillInvoices,
//   "service-pages": servicePages,
//   "email/test": emailTest,
//   "admin/gst-config": adminGstConfig,
//   "admin/gstr-reports": adminGstrReports,
//   "admin/gst-maintenance": adminGstMaintenance,
//   "invoices/create-manual": invoicesCreateManual,
// "admin/audit-logs": adminAuditLogs,
//  "admin/abandoned-carts": abandonedCarts,
//   "save-form-progress": saveFormProgress,
//    "payment-callback": paymentCallback,
// };

// function resolveRoute(req: IncomingReq): string {
//   const param = req.query?.route;
//   if (param) {
//     return Array.isArray(param) ? param.join("/") : String(param);
//   }

//   const rawUrl = req.url || "";
//   const pathname = rawUrl.split("?")[0] || "";
//   const match = pathname.match(/^\/api\/?(.*)$/);
//   return match?.[1]?.replace(/^index\/?/, "") || "";
// }

// export default async function handler(req: Parameters<ApiHandler>[0], res: Parameters<ApiHandler>[1]) {
//   const routeKey = resolveRoute(req as IncomingReq);

//   if (isPartnerPublicRoute(routeKey)) {
//     if (applyPartnerCors(req as Parameters<typeof applyPartnerCors>[0], res as Parameters<typeof applyPartnerCors>[1])) {
//       return;
//     }
//   }

//   const routeHandler = routes[routeKey];

//   if (!routeHandler) {
//     return (res as { status: (n: number) => { json: (o: unknown) => void } })
//       .status(404)
//       .json({ error: "Not found", path: routeKey || "(empty)" });
//   }

//   if (
//   routeKey !== "webhooks/razorpay" &&
//   routeKey !== "webhooks/shopify" &&
//   routeKey !== "payment-callback"
// ) {
//     await attachJsonBody(req as Parameters<typeof attachJsonBody>[0]);
//   }

//   return routeHandler(req, res);
// }


import { attachJsonBody } from "../server/lib/parse-body.js";
import { applyPartnerCors, isPartnerPublicRoute } from "../server/lib/cors.js";
import createOrder from "../server/handlers/create-order.js";
import services from "../server/handlers/services.js";
import verifyPayment from "../server/handlers/verify-payment.js";
import syncPayment from "../server/handlers/sync-payment.js";
import invoicesGenerate from "../server/handlers/invoices-generate.js";
import invoicesCompleteOrder from "../server/handlers/invoices-complete-order.js";
import invoicesDownload from "../server/handlers/invoices-download.js";
import invoicesBulkDownload from "../server/handlers/invoices-bulk-download.js";
import invoicesBulkManifest from "../server/handlers/invoices-bulk-manifest.js";
import invoicesFile from "../server/handlers/invoices-file.js";
import invoicesGenerateAsync from "../server/handlers/invoices-generate-async.js";
import webhooksRazorpay from "../server/handlers/webhooks-razorpay.js";
import webhooksShopify from "../server/handlers/webhooks-shopify.js";
import operationsProcessJobs from "../server/handlers/operations-process-jobs.js";
import operationsRetryJob from "../server/handlers/operations-retry-job.js";
import operationsOrderIngest from "../server/handlers/operations-order-ingest.js";
import operationsBackfillInvoices from "../server/handlers/operations-backfill-invoices.js";
import servicePages from "../server/handlers/service-pages.js";
import emailTest from "../server/handlers/email-test.js";
import adminGstConfig from "../server/handlers/admin-gst-config.js";
import adminGstrReports from "../server/handlers/admin-gstr-reports.js";
import adminGstMaintenance from "../server/handlers/admin-gst-maintenance.js";
import adminShopHeldOrders from "../server/handlers/admin-shop-held-orders.js";
import adminPaintingOrders from "../server/handlers/admin-painting-orders.js";
import operationsSiteManifest from "../server/handlers/operations-site-manifest.js";
import invoicesSendEmail from "../server/handlers/invoices-send-email.js";
import nameCheckReportsSendEmail from "../server/handlers/name-check-reports-send-email.js";
import nameCheckReportStatus from "../server/handlers/name-check-report-status.js";
import nameCheckReportsRetry from "../server/handlers/name-check-reports-retry.js";
import nameCorrectionReportsSendEmail from "../server/handlers/name-correction-reports-send-email.js";
import perfectBabyNameReportsSendEmail from "../server/handlers/perfect-baby-name-reports-send-email.js";
     import completeBabyBlueprintReportsSendEmail from "../server/handlers/complete-baby-blueprint-reports-send-email.js";
import invoicesCreateManual from "../server/handlers/invoices-create-manual.js";
import adminAuditLogs from "../server/handlers/admin-audit-logs.js";
import operationsTriggerInvoice from "../server/handlers/operations-trigger-invoice.js";
import abandonedCarts from "../server/handlers/abandoned-carts.js";
import nameCheckUpsellSync from "../server/handlers/name-check-upsell-sync.js";
import saveFormProgress from "../server/handlers/save-form-progress.js";
import paymentCallback from "../server/handlers/payment-callback.js";
import generateNames from "../server/handlers/generate-names.js";

import generateNicknames from "../server/handlers/generate-nicknames.js";
import reportLink from "../server/handlers/report-link.js";

/** Single serverless function for all /api/* routes (Vercel Hobby: max 12 functions). */
export const config = { api: { bodyParser: false } };

// FIX: invoice generation (PDF creation + storage upload + QR code +
// customer email + admin email, all synchronous) can genuinely take
// 15-25+ seconds. Without this, Vercel's default serverless function
// timeout (10s on Hobby) could kill the function mid-generation — losing
// the invoice — regardless of how long the calling site (Empower/Miracle)
// is willing to wait on its end. This raises the ceiling to 60s so slow
// but legitimate invoice generation has room to finish.
export const maxDuration = 60;
 

type ApiHandler = (req: any, res: any) => any;

type IncomingReq = {
  query?: Record<string, string | string[] | undefined>;
  url?: string;
};

const routes: Record<string, ApiHandler> = {
  "create-order": createOrder,
  services,
  "verify-payment": verifyPayment,
  "sync-payment": syncPayment,
  "invoices/generate": invoicesGenerate,
  "invoices/generate-async": invoicesGenerateAsync,
  "invoices/complete-order": invoicesCompleteOrder,
  "invoices/download": invoicesDownload,
  "invoices/bulk-download": invoicesBulkDownload,
  "invoices/bulk-manifest": invoicesBulkManifest,
  "invoices/file": invoicesFile,
  "invoices/send-email": invoicesSendEmail, 
   "name-check-reports/send-email": nameCheckReportsSendEmail,
   "name-check-reports/status": nameCheckReportStatus,
   "name-check-reports/retry": nameCheckReportsRetry,
   "name-correction-reports/send-email": nameCorrectionReportsSendEmail,
   "perfect-baby-name-reports/send-email": perfectBabyNameReportsSendEmail,
      "complete-baby-blueprint-reports/send-email": completeBabyBlueprintReportsSendEmail,
  "webhooks/razorpay": webhooksRazorpay,
   "webhooks/shopify": webhooksShopify,
  "operations/process-jobs": operationsProcessJobs,
  "operations/retry-job": operationsRetryJob,
  "operations/order-ingest": operationsOrderIngest,
  "operations/trigger-invoice": operationsTriggerInvoice,
  "operations/site-manifest": operationsSiteManifest,
  "operations/backfill-invoices": operationsBackfillInvoices,
  "service-pages": servicePages,
  "email/test": emailTest,
  "admin/gst-config": adminGstConfig,
  "admin/gstr-reports": adminGstrReports,
  "admin/gst-maintenance": adminGstMaintenance,
 "admin/shop-held-orders": adminShopHeldOrders,
  "admin/painting-orders": adminPaintingOrders,
  "invoices/create-manual": invoicesCreateManual,
"admin/audit-logs": adminAuditLogs,
 "admin/abandoned-carts": abandonedCarts,
  "admin/name-check-upsell-sync": nameCheckUpsellSync,
  "save-form-progress": saveFormProgress,
   "payment-callback": paymentCallback,
   "admin/generate-names": generateNames,
    "admin/generate-nicknames": generateNicknames,
    r: reportLink,
};

function resolveRoute(req: IncomingReq): string {
  const param = req.query?.route;
  if (param) {
    return Array.isArray(param) ? param.join("/") : String(param);
  }

  const rawUrl = req.url || "";
  const pathname = rawUrl.split("?")[0] || "";
  const match = pathname.match(/^\/api\/?(.*)$/);
  return match?.[1]?.replace(/^index\/?/, "") || "";
}

export default async function handler(req: Parameters<ApiHandler>[0], res: Parameters<ApiHandler>[1]) {
  const routeKey = resolveRoute(req as IncomingReq);

  if (isPartnerPublicRoute(routeKey)) {
    if (applyPartnerCors(req as Parameters<typeof applyPartnerCors>[0], res as Parameters<typeof applyPartnerCors>[1])) {
      return;
    }
  }

  const routeHandler = routes[routeKey];

  if (!routeHandler) {
    return (res as { status: (n: number) => { json: (o: unknown) => void } })
      .status(404)
      .json({ error: "Not found", path: routeKey || "(empty)" });
  }

  if (
  routeKey !== "webhooks/razorpay" &&
  routeKey !== "webhooks/shopify" &&
  routeKey !== "payment-callback"
) {
    await attachJsonBody(req as Parameters<typeof attachJsonBody>[0]);
  }

  return routeHandler(req, res);
}
