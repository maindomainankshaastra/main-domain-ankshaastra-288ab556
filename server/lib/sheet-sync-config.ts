// Apps Script Web App of the Ankshaastra Leads sheet (the new AnkshaastraSync.gs deployment).
// GOOGLE_SHEET_SYNC_URL in env (if set) overrides this value.
const DEFAULT_SYNC_URL =
  'https://script.google.com/macros/s/AKfycbxDnEYxh-qcGOGDaAOoNwdug_jhLmsS5luQza2KBM1ZOE1R7VABRBR7hLIxUmxURI32oA/exec';

export function getSheetSyncUrl(): string {
  return (process.env.GOOGLE_SHEET_SYNC_URL || '').trim() || DEFAULT_SYNC_URL;
}
