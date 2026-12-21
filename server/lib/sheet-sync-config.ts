// Single place that decides which Google Sheet (Apps Script Web App) the CRM syncs into.
// After moving to the new sheet: deploy AnkshaastraSync.gs from inside the NEW Google Sheet
// (Extensions > Apps Script > Deploy > Web app) and put its /exec URL in GOOGLE_SHEET_SYNC_URL.
// There is intentionally NO hard-coded fallback, so nothing can silently keep writing to the old sheet.
export function getSheetSyncUrl(): string {
  const url = (process.env.GOOGLE_SHEET_SYNC_URL || '').trim();
  if (!url) throw new Error('GOOGLE_SHEET_SYNC_URL is not set (deploy the Apps Script in the new sheet and add its /exec URL)');
  return url;
}
