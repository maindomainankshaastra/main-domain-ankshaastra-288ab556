import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from './supabase-admin.js';

/** Report PDFs older than this are deleted from Supabase Storage. */
export const REPORT_RETENTION_MONTHS = 1;

/** Per-run safety limits (Vercel function has a 60s ceiling; the rest of the cron job also needs time). */
const MAX_FILES_PER_BUCKET = 500;
const TIME_BUDGET_MS = 25_000;
const LIST_CONCURRENCY = 8;
const REMOVE_CHUNK = 100;

/**
 * `table` = the DB table whose `pdf_url` column points at files in that bucket.
 * When set, `pdf_url` is cleared for purged files so the admin panel stops showing a dead link
 * (report data itself stays; the PDF can be generated again from the panel).
 * `null` = no table to update (swar-name-reports files are only shared as links; c-section-reports
 * rows keep their history, `pdf_url` there is NOT NULL so it is left as is).
 */
const REPORT_BUCKETS: { bucket: string; table: string | null }[] = [
  { bucket: 'name-check-reports', table: 'name_check_reports' },
  { bucket: 'perfect-baby-name-reports', table: 'perfect_baby_name_reports' },
  { bucket: 'complete-baby-blueprint-reports', table: 'complete_baby_blueprint_reports' },
  { bucket: 'name-correction-reports', table: 'name_correction_reports' },
  { bucket: 'c-section-reports', table: null },
  { bucket: 'swar-name-reports', table: null },
];

/** Walks a bucket (including sub-folders) and returns paths of files older than the cutoff. */
async function collectOldFiles(
  supabase: SupabaseClient,
  bucket: string,
  cutoffMs: number,
  deadline: number,
): Promise<string[]> {
  const old: string[] = [];
  const queue: string[] = [''];

  const scanFolder = async (prefix: string) => {
    let offset = 0;
    for (;;) {
      if (Date.now() > deadline || old.length >= MAX_FILES_PER_BUCKET) return;
      const { data, error } = await supabase.storage
        .from(bucket)
        .list(prefix, { limit: 100, offset, sortBy: { column: 'created_at', order: 'asc' } });
      if (error || !data || data.length === 0) return;

      let sawNewer = false;
      for (const obj of data) {
        if (obj.name === '.emptyFolderPlaceholder') continue;
        const path = prefix ? `${prefix}/${obj.name}` : obj.name;
        if (!obj.id) {
          queue.push(path); // folder
        } else if (obj.created_at && new Date(obj.created_at).getTime() < cutoffMs) {
          if (old.length < MAX_FILES_PER_BUCKET) old.push(path);
        } else {
          sawNewer = true; // sorted oldest-first: the rest of this folder is newer too
        }
      }
      if (sawNewer || data.length < 100) return;
      offset += 100;
    }
  };

  while (queue.length > 0 && Date.now() < deadline && old.length < MAX_FILES_PER_BUCKET) {
    const batch = queue.splice(0, LIST_CONCURRENCY);
    await Promise.all(batch.map(scanFolder));
  }
  return old;
}

/**
 * Deletes report PDF files older than REPORT_RETENTION_MONTHS from every report bucket.
 * Runs inside the daily cron (operations-process-jobs). Anything not finished in this run
 * (time/size limits) is simply picked up by the next daily run.
 */
export async function purgeOldReportPdfs() {
  const supabase = getSupabaseAdmin();
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - REPORT_RETENTION_MONTHS);
  const cutoffMs = cutoff.getTime();
  const deadline = Date.now() + TIME_BUDGET_MS;

  const summary: Record<string, { found: number; purged: number; failed: number; errors: string[] }> = {};

  for (const { bucket, table } of REPORT_BUCKETS) {
    const stats = { found: 0, purged: 0, failed: 0, errors: [] as string[] };
    summary[bucket] = stats;
    if (Date.now() >= deadline) continue;

    try {
      const paths = await collectOldFiles(supabase, bucket, cutoffMs, deadline);
      stats.found = paths.length;

      for (let i = 0; i < paths.length; i += REMOVE_CHUNK) {
        const chunk = paths.slice(i, i + REMOVE_CHUNK);
        const { error: removeError } = await supabase.storage.from(bucket).remove(chunk);
        if (removeError && !/not.*found/i.test(removeError.message)) {
          stats.failed += chunk.length;
          stats.errors.push(removeError.message);
          continue;
        }
        stats.purged += chunk.length;

        if (table) {
          const urls = chunk
            .map((p) => supabase.storage.from(bucket).getPublicUrl(p).data?.publicUrl)
            .filter((u): u is string => !!u);
          if (urls.length > 0) {
            const { error: updateError } = await supabase.from(table).update({ pdf_url: null }).in('pdf_url', urls);
            if (updateError) stats.errors.push(`${table}: ${updateError.message}`);
          }
        }
      }
    } catch (err: any) {
      stats.errors.push(err?.message || String(err));
    }
  }

  console.log(
    `[report-pdf-retention] cutoff=${cutoff.toISOString()} ` +
      Object.entries(summary)
        .map(([b, s]) => `${b}:found=${s.found},purged=${s.purged},failed=${s.failed}`)
        .join(' '),
  );
  return { cutoff: cutoff.toISOString(), buckets: summary };
}
