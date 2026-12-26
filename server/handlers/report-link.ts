// import { getSupabaseAdmin } from "../lib/supabase-admin.js";

// type Req = { method?: string; query?: Record<string, string | string[] | undefined> };
// type Res = {
//   setHeader?: (name: string, value: string) => void;
//   status: (n: number) => { json: (o: unknown) => void; end: () => void; send?: (body: string) => void };
//   redirect?: (status: number, url: string) => void;
// };

// const TABLES = ["perfect_baby_name_reports", "complete_baby_blueprint_reports", "name_correction_reports", "name_check_reports"] as const;

// /**
//  * GET /r/<report id>  (rewritten to /api/r?id=<report id> in vercel.json)
//  * Short, public link for the customer's report PDF. It looks up the report and redirects to its current pdf_url, so
//  * the WhatsApp message carries a short link instead of the long storage URL. A regenerated PDF is picked up
//  * automatically because the redirect is read fresh each time.
//  */
// export default async function handler(req: Req, res: Res) {
//   if (req.method !== "GET" && req.method !== "HEAD") return res.status(405).end();

//   const raw = req.query?.id;
//   const id = String(Array.isArray(raw) ? raw[0] : raw ?? "").trim();
//   if (!/^[A-Za-z0-9-]{6,60}$/.test(id)) return res.status(400).json({ error: "Invalid report link" });

//   try {
//     const supabase = getSupabaseAdmin();
//     for (const table of TABLES) {
//       const { data } = await supabase.from(table).select("pdf_url").eq("report_id", id).maybeSingle();
//       const url = (data as { pdf_url?: string | null } | null)?.pdf_url;
//       if (url && /^https:\/\//i.test(url)) {
//         res.setHeader?.("Cache-Control", "no-store");
//         res.setHeader?.("Location", url);
//         return res.status(302).end();
//       }
//     }
//     return res.status(404).json({ error: "Report not found or not ready yet" });
//   } catch (e: any) {
//     return res.status(500).json({ error: e?.message ?? "Could not open the report" });
//   }
// }


import { getSupabaseAdmin } from "../lib/supabase-admin.js";

type Req = { method?: string; query?: Record<string, string | string[] | undefined> };
type Res = {
  setHeader: (name: string, value: string) => void;
  status: (n: number) => { json: (o: unknown) => void; end: () => void; send: (body: string) => void };
};

const TABLES = ["perfect_baby_name_reports", "complete_baby_blueprint_reports", "name_correction_reports", "name_check_reports"] as const;

/** Public storage buckets behind the /cs/<file> and /sn/<file> links, with the name the customer's download gets. */
const PUBLIC_STORAGE = "https://iiihikzsewdyhgmpsyaj.supabase.co/storage/v1/object/public";
const FILE_BUCKETS: Record<string, string> = {
  "c-section-reports": "C-Section-Dates",
  "swar-name-reports": "Baby-Names",
};

const one = (v: string | string[] | undefined) => String(Array.isArray(v) ? v[0] : v ?? "").trim();

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Supabase sends "Content-Disposition: attachment" when ?download= is present. iPhone needs this header to save a file. */
function downloadUrl(pdfUrl: string, filename: string): string {
  const url = new URL(pdfUrl);
  url.searchParams.set("download", filename);
  // "+" means a space only to some servers, so send spaces as %20
  url.search = url.search.replace(/\+/g, "%20");
  return url.toString();
}

function page(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta property="og:title" content="Your Ankshaastra Report">
<meta property="og:description" content="Tap to download your report (PDF).">
<title>${title}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; min-height: 100dvh; display: flex; align-items: center; justify-content: center;
    padding: 20px; background: #2b1a12; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  .card { width: 100%; max-width: 360px; background: #fffaf2; color: #2b1a12; border-radius: 18px; padding: 28px 22px; text-align: center; }
  .card img { width: 72px; height: 72px; object-fit: contain; }
  h1 { font-size: 20px; margin: 14px 0 8px; }
  p { font-size: 14px; line-height: 1.5; margin: 0 0 16px; color: #6b5548; overflow-wrap: anywhere; }
  .btn { display: block; padding: 14px; border-radius: 12px; font-size: 16px; font-weight: 600; text-decoration: none; margin-top: 10px; }
  .main { background: #b4570f; color: #fff; }
  .alt { border: 1px solid #b4570f; color: #b4570f; }
  .hint { font-size: 12px; margin: 16px 0 0; }
</style>
</head>
<body><main class="card"><img src="/logo.jpg" alt="Ankshaastra">${body}</main></body>
</html>`;
}

function sendPage(res: Res, status: number, html: string) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.status(status).send(html);
}

/** The popup the customer sees: the download starts by itself, the buttons are there if the phone blocks it. */
function sendDownloadPage(res: Res, pdfUrl: string, filename: string) {
  const save = escapeHtml(downloadUrl(pdfUrl, filename));
  return sendPage(res, 200, page("Download your report", `
<h1>Your report is ready</h1>
<p>${escapeHtml(filename)}</p>
<a class="btn main" id="download" href="${save}">Download Report</a>
<a class="btn alt" href="${escapeHtml(pdfUrl)}">View Report</a>
<p class="hint">The download starts automatically. If it does not, tap <b>Download Report</b>.<br>
iPhone: tap <b>Download</b> if asked. The file is saved in the <b>Files</b> app.<br>
Android: the file is saved in <b>Downloads</b>.</p>
<script>
  setTimeout(function () { window.location.href = document.getElementById("download").href; }, 800);
</script>`));
}

function sendMissingPage(res: Res, status: number) {
  return sendPage(res, status, page("Report not available", `
<h1>Report not available</h1>
<p>This report is not ready or the link has expired. Please message us and we will send it again.</p>
<a class="btn main" href="https://wa.me/919667305577">Message us on WhatsApp</a>`));
}

/**
 * GET /r/<report id>                 (rewritten to /api/index?route=r&id=<report id> in vercel.json)
 * GET /cs/<file>.pdf, /sn/<file>.pdf (rewritten to /api/index?route=r&bucket=<bucket>&file=<file>)
 * Public download page for the customer's report PDF. No login, cookies or browser storage are used.
 * pdf_url is read fresh each time, so a regenerated PDF is picked up automatically.
 */
export default async function handler(req: Req, res: Res) {
  if (req.method !== "GET" && req.method !== "HEAD") return res.status(405).end();

  const bucket = one(req.query?.bucket);
  if (bucket) {
    const file = one(req.query?.file);
    if (!Object.prototype.hasOwnProperty.call(FILE_BUCKETS, bucket) || !/^[A-Za-z0-9 ._-]{1,120}\.pdf$/i.test(file)) {
      return sendMissingPage(res, 400);
    }
    const pdfUrl = `${PUBLIC_STORAGE}/${bucket}/${encodeURIComponent(file)}`;
    try {
      const head = await fetch(pdfUrl, { method: "HEAD" });
      if (head.status === 400 || head.status === 404) return sendMissingPage(res, 404);
    } catch {
      // the check itself failed: still show the page, the phone fetches the file directly
    }
    return sendDownloadPage(res, pdfUrl, `${FILE_BUCKETS[bucket]}_${file}`);
  }

  const id = one(req.query?.id);
  if (!/^[A-Za-z0-9-]{6,60}$/.test(id)) return sendMissingPage(res, 400);

  try {
    const supabase = getSupabaseAdmin();
    for (const table of TABLES) {
      const { data } = await supabase.from(table).select("pdf_url").eq("report_id", id).maybeSingle();
      const url = (data as { pdf_url?: string | null } | null)?.pdf_url;
      if (url && /^https:\/\//i.test(url)) {
        const last = new URL(url).pathname.split("/").pop() || `${id}.pdf`;
        let filename = last;
        try { filename = decodeURIComponent(last); } catch { /* keep as is */ }
        return sendDownloadPage(res, url, filename);
      }
    }
    return sendMissingPage(res, 404);
  } catch (e) {
    console.error("report-link", e);
    return sendPage(res, 500, page("Please try again", `<h1>Could not open the report</h1><p>Please try again in a minute.</p>`));
  }
}
