// // Helpers that make abandoned-cart rows match the Google Sheet ("Abandon Cart" tab).
// // Standard service names = the "Group" names in the sheet's Lists tab.

// export const STANDARD_SERVICES = [
//   'Name Check',
//   'Perfect Baby Name',
//   'Complete Baby Name Blueprint',
//   'Name Correction',
//   'Name Correction + Blueprint',
//   'Kundli 2.0',
//   'Varshphal Report 2027',
//   'Call Consultation',
//   'Lucky Wedding Date',
//   'Lucky Mobile Number',
//   'Miracle Baby Packages',
// ] as const;

// /** Raw service title / package_type -> standard sheet name. Unknown names are returned untouched
//  *  (so they show up as "unmapped" in the dashboard data-check instead of being hidden). */
// export function canonicalServiceName(raw: unknown): string {
//   const original = String(raw ?? '').trim();
//   const s = original.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
//   if (!s) return 'Name Check'; // Empower default when package is missing

//   if (s === 'single') return 'Perfect Baby Name';
//   if (s === 'premium') return 'Complete Baby Name Blueprint';
//   if (s.includes('business')) return original; // not part of the standard list
//     if (s.includes('whatsapp')) return 'WhatsApp Enquiry';

//   if (s.includes('name correction') && s.includes('blueprint')) return 'Name Correction + Blueprint';
//   if (s.includes('name correction')) return 'Name Correction';
//   if (s.includes('blueprint')) return 'Complete Baby Name Blueprint';
//   if (s.includes('perfect baby name')) return 'Perfect Baby Name';
//   if (s.includes('name check') || s.startsWith('namecheck')) return 'Name Check';
//   if (s.includes('kundli')) return 'Kundli 2.0';
//   if (s.includes('varshphal')) return 'Varshphal Report 2027';
//   if (s.includes('consultation')) return 'Call Consultation';
//   if (s.includes('lucky wedding')) return 'Lucky Wedding Date';
//   if (s.includes('lucky mobile')) return 'Lucky Mobile Number';
//   if (s.includes('miracle')) return 'Miracle Baby Packages';
//   return original;
// }

// /** FORM_FILLED / PENDING / FAILED — the dashboard formulas look for these uppercase labels. */
// export function sheetStatus(raw: unknown): string {
//   const s = String(raw ?? '').trim().toUpperCase().replace(/[\s-]+/g, '_');
//   if (!s || s === 'CREATED' || s === 'INITIATED') return 'FORM_FILLED';
//   return s;
// }

// /** Indian numbers -> 10 digits. Foreign numbers keep their +countrycode. */
// export function normalizeMobile(raw: unknown): string {
//   const t = String(raw ?? '').trim();
//   if (!t) return '';
//   const digits = t.replace(/\D/g, '');
//   if (!digits) return '';
//   if (t.startsWith('+') && !digits.startsWith('91')) return `+${digits}`;
//   if (digits.length > 10 && digits.startsWith('91')) return digits.slice(-10);
//   if (digits.length > 10 && digits.startsWith('0')) return digits.slice(-10);
//   return digits;
// }

// /** ISO timestamp -> { date: '24/11/2026', time: '10:47 AM' } in IST. */
// export function splitDateTimeIST(iso: unknown): { date: string; time: string } {
//   const d = new Date(String(iso ?? ''));
//   if (Number.isNaN(d.getTime())) return { date: '', time: '' };
//   const date = new Intl.DateTimeFormat('en-GB', {
//     timeZone: 'Asia/Kolkata', day: '2-digit', month: '2-digit', year: 'numeric',
//   }).format(d); // 24/11/2026
//   const time = new Intl.DateTimeFormat('en-US', {
//     timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true,
//   }).format(d).toUpperCase(); // 10:47 AM
//   return { date, time };
// }


// Helpers that make abandoned-cart rows match the Google Sheet ("Abandon Cart" tab).
// Standard service names = the "Group" names in the sheet's Lists tab.

export const STANDARD_SERVICES = [
  'Name Check',
  'Perfect Baby Name',
  'Complete Baby Name Blueprint',
  'Name Correction',
  'Name Correction + Blueprint',
  'Kundli 2.0',
  'Varshphal Report 2027',
  'Call Consultation',
  'Lucky Wedding Date',
  'Lucky Mobile Number',
  'Miracle Baby Packages',
] as const;

/** Raw service title / package_type -> standard sheet name. Unknown names are returned untouched
 *  (so they show up as "unmapped" in the dashboard data-check instead of being hidden). */
export function canonicalServiceName(raw: unknown): string {
  const original = String(raw ?? '').trim();
  const s = original.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
  if (!s) return 'Name Check'; // Empower default when package is missing

  if (s === 'single') return 'Perfect Baby Name';
  if (s === 'premium') return 'Complete Baby Name Blueprint';
  if (s.includes('business')) return original; // not part of the standard list
    if (s.includes('whatsapp')) return 'WhatsApp Enquiry';

  if (s.includes('name correction') && s.includes('blueprint')) return 'Name Correction + Blueprint';
  if (s.includes('name correction')) return 'Name Correction';
  if (s.includes('blueprint')) return 'Complete Baby Name Blueprint';
  if (s.includes('perfect baby name')) return 'Perfect Baby Name';
  if (s.includes('name check') || s.startsWith('namecheck')) return 'Name Check';
  if (s.includes('kundli')) return 'Kundli 2.0';
  if (s.includes('varshphal')) return 'Varshphal Report 2027';
  if (s.includes('consultation')) return 'Call Consultation';
  if (s.includes('lucky wedding')) return 'Lucky Wedding Date';
  if (s.includes('lucky mobile')) return 'Lucky Mobile Number';
  if (s.includes('miracle')) return 'Miracle Baby Packages';
  return original;
}

/** FORM_FILLED / PENDING / FAILED — the dashboard formulas look for these uppercase labels. */
export function sheetStatus(raw: unknown): string {
  const s = String(raw ?? '').trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (!s || s === 'CREATED' || s === 'INITIATED') return 'FORM_FILLED';
  return s;
}

/** Indian numbers -> 10 digits. Foreign numbers keep their +countrycode. */
export function normalizeMobile(raw: unknown): string {
  const t = String(raw ?? '').trim();
  if (!t) return '';
  const digits = t.replace(/\D/g, '');
  if (!digits) return '';
  if (t.startsWith('+') && !digits.startsWith('91')) return `+${digits}`;
  if (digits.length > 10 && digits.startsWith('91')) return digits.slice(-10);
  if (digits.length > 10 && digits.startsWith('0')) return digits.slice(-10);
  return digits;
}

/** ISO timestamp -> { date: '24/11/2026', time: '10:47 AM' } in IST. */
export function splitDateTimeIST(iso: unknown): { date: string; time: string } {
  const d = new Date(String(iso ?? ''));
  if (Number.isNaN(d.getTime())) return { date: '', time: '' };
  const date = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(d); // 24/11/2026
  const time = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true,
  }).format(d).toUpperCase(); // 10:47 AM
  return { date, time };
}

/** Dedupe key stored in the sheet's "Sync Key" column (K):
 *  website|email|mobile|raw service/package|started_at (ISO, UTC). Same layout the sheet already has. */
export function buildSyncKey(website: unknown, email: unknown, mobile: unknown, rawService: unknown, startedAt: unknown): string {
  const d = new Date(String(startedAt ?? ''));
  const iso = Number.isNaN(d.getTime()) ? String(startedAt ?? '') : d.toISOString();
  return [
    String(website ?? '').trim(),
    String(email ?? '').trim(),
    normalizeMobile(mobile),
    String(rawService ?? '').trim(),
    iso,
  ].join('|');
}
