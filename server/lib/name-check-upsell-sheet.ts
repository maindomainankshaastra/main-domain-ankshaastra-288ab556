
// // Pushes delivered Name Check reports (table name_check_reports) into the Google Sheet tab
// // "Name Check Upsell". Best-effort: never throws. Only columns A..O are written by the Apps Script;
// // P onward (Follow-up, Note, Offer Pitched, Assigned To ...) belong to the sales team.
// import { getSupabaseAdmin } from './supabase-admin.js';

// import { getSheetSyncUrl } from './sheet-sync-config.js';
// import { splitDateTimeIST } from './abandoned-sheet-format.js';

// const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// /** 14 -> "14/5", 6 -> "6/6" (sum / reduced digit) — same style as the sheet. */
// function sumAndRoot(n: unknown): string {
//   const sum = Number(n);
//   if (!Number.isFinite(sum)) return '';
//   let root = Math.abs(sum);
//   while (root > 9) root = String(root).split('').reduce((a, c) => a + Number(c), 0);
//   return `${sum}/${root}`;
// }

// /** 2026-11-25T16:04:00Z -> "25-Nov-26 9:34 PM" (IST) */
// function emailSentOn(iso: unknown): string {
//   const d = new Date(String(iso ?? ''));
//   if (Number.isNaN(d.getTime())) return '';
//   const ist = new Date(d.getTime() + 5.5 * 3600 * 1000);
//   const h24 = ist.getUTCHours();
//   const h = h24 % 12 === 0 ? 12 : h24 % 12;
//   const mm = String(ist.getUTCMinutes()).padStart(2, '0');
//   return `${String(ist.getUTCDate()).padStart(2, '0')}-${MONTHS[ist.getUTCMonth()]}-${String(ist.getUTCFullYear()).slice(2)} ${h}:${mm} ${h24 >= 12 ? 'PM' : 'AM'}`;
// }

// /** DB tier -> the 4 ratings used in the sheet's dropdown (excellent counts as Good). */
// function rating(tier: unknown): string {
//   const t = String(tier ?? '').toLowerCase();
//   if (t === 'excellent' || t === 'good') return 'Good';
//   if (t === 'neutral') return 'Neutral';
//   if (t === 'conditional') return 'Conditional';
//   if (t === 'avoid') return 'Avoid';
//   return '';
// }

// /** 2026-10-23 (or 2026-10-23T00:00:00Z) -> "23/10/2026". Anything else is passed through untouched. */
// function dobDdMmYyyy(raw: unknown): string {
//   const t = String(raw ?? '').trim();
//   const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
//   return m ? `${m[3]}/${m[2]}/${m[1]}` : t;
// }

// function mobile(raw: unknown): string {
//   const t = String(raw ?? '').trim();
//   const digits = t.replace(/\D/g, '');
//   if (!digits) return '';
//   if (t.startsWith('+') && !digits.startsWith('91')) return `+${digits}`;
//   return digits.length > 10 ? digits.slice(-10) : digits;
// }

// export async function syncNameCheckUpsellSheet(sinceDays = 14): Promise<{ ok: boolean; count: number; error?: string }> {
//   try {
//     const since = new Date(Date.now() - sinceDays * 86400 * 1000).toISOString();
//     const { data, error } = await getSupabaseAdmin()
//       .from('name_check_reports')
//       .select('report_id, customer_name, email, phone, dob, mulank, bhagyank, first_name_total, full_name_total, compound_number, compound_tier, correction_advised, emailed_at, source_website')
//       .not('emailed_at', 'is', null)
//       .gte('emailed_at', since)
//       .order('emailed_at', { ascending: false })
//       .limit(500);
//     if (error) return { ok: false, count: 0, error: error.message };

//     const rows = (data || []).map((r: Record<string, unknown>) => ({
//       customer: String(r.customer_name || ''),
//       email: String(r.email || ''),
//       mobile: mobile(r.phone),
//       dob: dobDdMmYyyy(r.dob),
//       report_id: String(r.report_id || ''),
//       mulank: r.mulank ?? '',
//       bhagyank: r.bhagyank ?? '',
//       first_name_total: sumAndRoot(r.first_name_total),
//       full_name_total: sumAndRoot(r.full_name_total),
//       compound: r.compound_number ?? '',
//       rating: rating(r.compound_tier),
//       correction_advised: r.correction_advised ? 'Yes' : 'No',
//       email_status: 'Sent',
//       email_sent_on: emailSentOn(r.emailed_at),
//       report_date: splitDateTimeIST(r.emailed_at).date, // dd/mm/yyyy (IST) -> sheet column W "Date"
//       report_time: splitDateTimeIST(r.emailed_at).time, // hh:mm AM (IST)   -> sheet column X "Time"
//       email_sent_iso: r.emailed_at ? new Date(String(r.emailed_at)).toISOString() : '', // sheet N/W/X need a real date-time
//       website: String(r.source_website || ''),
//     }));

//     const res = await fetch(getSheetSyncUrl(), {
//       method: 'POST',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify({ action: 'upsell', secret: process.env.SHEET_SYNC_SECRET || '', rows }),
//     });
//     const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
//     if (!res.ok || body.ok === false) return { ok: false, count: rows.length, error: body.error || String(res.status) };
//     return { ok: true, count: rows.length };
//   } catch (e: unknown) {
//     console.warn('[name-check-upsell-sheet] failed (non-fatal):', e);
//     return { ok: false, count: 0, error: e instanceof Error ? e.message : String(e) };
//   }
// }



// Pushes delivered Name Check reports (table name_check_reports) into the Google Sheet tab
// "Name Check Upsell". Best-effort: never throws. Only columns A..O (+ W Date, X Time) are written by the Apps Script;
// P onward (Follow-up, Note, Offer Pitched, Assigned To ...) belong to the sales team.
import { getSupabaseAdmin } from './supabase-admin.js';
import { getSheetSyncUrl } from './sheet-sync-config.js';
import { splitDateTimeIST } from './abandoned-sheet-format.js';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

/** 14 -> "14/5", 6 -> "6/6" (sum / reduced digit) — same style as the sheet. */
function sumAndRoot(n: unknown): string {
  const sum = Number(n);
  if (!Number.isFinite(sum)) return '';
  let root = Math.abs(sum);
  while (root > 9) root = String(root).split('').reduce((a, c) => a + Number(c), 0);
  return `${sum}/${root}`;
}

/** 2026-11-25T16:04:00Z -> "25-Nov-26 9:34 PM" (IST) */
function emailSentOn(iso: unknown): string {
  const d = new Date(String(iso ?? ''));
  if (Number.isNaN(d.getTime())) return '';
  const ist = new Date(d.getTime() + 5.5 * 3600 * 1000);
  const h24 = ist.getUTCHours();
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  const mm = String(ist.getUTCMinutes()).padStart(2, '0');
  return `${String(ist.getUTCDate()).padStart(2, '0')}-${MONTHS[ist.getUTCMonth()]}-${String(ist.getUTCFullYear()).slice(2)} ${h}:${mm} ${h24 >= 12 ? 'PM' : 'AM'}`;
}

/** DB tier -> the 4 ratings used in the sheet's dropdown (excellent counts as Good). */
function rating(tier: unknown): string {
  const t = String(tier ?? '').toLowerCase();
  if (t === 'excellent' || t === 'good') return 'Good';
  if (t === 'neutral') return 'Neutral';
  if (t === 'conditional') return 'Conditional';
  if (t === 'avoid') return 'Avoid';
  return '';
}

/** 2026-10-23 (or 2026-10-23T00:00:00Z) -> "23/10/2026". Anything else is passed through untouched. */
function dobDdMmYyyy(raw: unknown): string {
  const t = String(raw ?? '').trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : t;
}

function mobile(raw: unknown): string {
  const t = String(raw ?? '').trim();
  const digits = t.replace(/\D/g, '');
  if (!digits) return '';
  if (t.startsWith('+') && !digits.startsWith('91')) return `+${digits}`;
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export async function syncNameCheckUpsellSheet(sinceDays = 14): Promise<{ ok: boolean; count: number; error?: string }> {
  try {
    const since = new Date(Date.now() - sinceDays * 86400 * 1000).toISOString();
    const { data, error } = await getSupabaseAdmin()
      .from('name_check_reports')
      .select('report_id, customer_name, email, phone, dob, mulank, bhagyank, first_name_total, full_name_total, compound_number, compound_tier, correction_advised, emailed_at, source_website')
      .not('emailed_at', 'is', null)
      .gte('emailed_at', since)
      .order('emailed_at', { ascending: false })
      .limit(500);
    if (error) return { ok: false, count: 0, error: error.message };

    const rows = (data || []).map((r: Record<string, unknown>) => ({
      customer: String(r.customer_name || ''),
      email: String(r.email || ''),
      mobile: mobile(r.phone),
      dob: dobDdMmYyyy(r.dob),
      report_id: String(r.report_id || ''),
      mulank: r.mulank ?? '',
      bhagyank: r.bhagyank ?? '',
      first_name_total: sumAndRoot(r.first_name_total),
      full_name_total: sumAndRoot(r.full_name_total),
      compound: r.compound_number ?? '',
      rating: rating(r.compound_tier),
      correction_advised: r.correction_advised ? 'Yes' : 'No',
      email_status: 'Sent',
      email_sent_on: emailSentOn(r.emailed_at),
      report_date: splitDateTimeIST(r.emailed_at).date, // dd/mm/yyyy (IST) -> sheet column W "Date"
      report_time: splitDateTimeIST(r.emailed_at).time, // hh:mm AM (IST)   -> sheet column X "Time"
      email_sent_iso: r.emailed_at ? new Date(String(r.emailed_at)).toISOString() : '', // sheet N/W/X need a real date-time
      website: String(r.source_website || ''),
    }));

    const res = await fetch(getSheetSyncUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'upsell', secret: process.env.SHEET_SYNC_SECRET || '', rows }),
    });
    const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (!res.ok || body.ok === false) return { ok: false, count: rows.length, error: body.error || String(res.status) };
    return { ok: true, count: rows.length };
  } catch (e: unknown) {
    console.warn('[name-check-upsell-sheet] failed (non-fatal):', e);
    return { ok: false, count: 0, error: e instanceof Error ? e.message : String(e) };
  }
}
