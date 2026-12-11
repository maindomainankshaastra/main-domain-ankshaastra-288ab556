/**
 * Audit: which already-created Name Correction reports got a WRONG verdict from the old rule engine?
 *
 * Re-runs every row of `name_correction_reports` through the OLD engine (before the fix) and the NEW
 * engine (after the fix) and lists the ones whose verdict changes. Read-only: nothing is written to the DB.
 *
 * Run (needs the same env vars as the server: SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY):
 *   npx tsx scripts/audit-name-correction-verdicts.ts
 * Output: summary in the terminal + name-correction-audit.csv (one row per report whose rule/verdict changed).
 */
import { writeFileSync } from "node:fs";
import * as OLD from "../src/lib/baby-reports/name-correction/legacy-rule-engine";
import * as NEW from "../src/lib/baby-reports/name-correction/rule-engine";

export interface ReportRow {
  id: string;
  report_id: string;
  customer_name: string | null;
  first_name: string | null;
  middle_name: string | null;
  last_name: string | null;
  is_middle_name_father_husband: boolean | null;
  dob: string | null;
  status?: string | null;
  pdf_url?: string | null;
  content_overrides?: Record<string, unknown> | null;
  created_at?: string | null;
  phone?: string | null;
  email?: string | null;
}

function splitName(full: string) {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { first: parts[0] ?? "", middle: "", last: "" };
  return { first: parts[0], middle: parts.slice(1, -1).join(" "), last: parts[parts.length - 1] };
}

export function auditRow(r: ReportRow) {
  if (!r.dob) return null;
  const [y, m, d] = r.dob.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  const sp = splitName(r.customer_name ?? "");
  const first = r.first_name ?? sp.first;
  const middle = r.middle_name ?? sp.middle;
  const last = r.last_name ?? sp.last;
  const full = [first, r.is_middle_name_father_husband ? "" : middle, last].filter(Boolean).join(" ").trim();
  const input = { dob: { day: d, month: m, year: y }, firstName: first, fullName: full, isTwoFavorableForProfile: false };
  const warn = console.warn; console.warn = () => {};
  try {
    const fo = OLD.computeFacts(input), mo = OLD.matchRule(fo);
    const fn = NEW.computeFacts(input), mn = NEW.matchRule(fn);
    return { fo, mo, fn, mn };
  } finally { console.warn = warn; }
}

async function main() {
  const { createClient } = await import("@supabase/supabase-js");
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.");
  const db = createClient(url, key);

  const rows: ReportRow[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("name_correction_reports").select("*").order("created_at").range(from, from + 999);
    if (error) throw error;
    rows.push(...(data as ReportRow[]));
    if (!data || data.length < 1000) break;
  }

  let verdictChanged = 0, ruleChangedOnly = 0, oldFallback = 0, skipped = 0;
  const lines = ["report_id,customer,status,pdf_generated,has_manual_override,old_rule,old_verdict,old_was_fallback,new_rule,new_verdict,mulank,bhagyank,first_no,full_no,compound,first_vs_mulank,first_vs_bhagyank,full_vs_mulank,full_vs_bhagyank,phone,email"];
  for (const r of rows) {
    const a = auditRow(r);
    if (!a) { skipped++; continue; }
    const { fo, mo, fn, mn } = a;
    if (mo.isFallback) oldFallback++;
    if (mo.ruleId === mn.ruleId) continue;
    if (mo.verdict !== mn.verdict) verdictChanged++; else ruleChangedOnly++;
    const hasOverride = !!r.content_overrides && Object.keys(r.content_overrides).length > 0;
    lines.push([
      r.report_id, JSON.stringify(r.customer_name ?? ""), r.status ?? "", r.pdf_url ? "yes" : "no", hasOverride ? "yes" : "no",
      mo.ruleId, mo.verdict, mo.isFallback ? "yes" : "no", mn.ruleId, mn.verdict,
      fn.mulank, fn.bhagyank, fn.firstNameNumber, fn.fullNameNumber, fn.fullNameCompoundNumber,
      fn.firstNameToMulank, fn.firstNameToBhagyank, fn.fullNameToMulank, fn.fullNameToBhagyank, r.phone ?? "", r.email ?? "",
    ].join(","));
  }
  writeFileSync("name-correction-audit.csv", lines.join("\n"));
  console.log(`Reports checked: ${rows.length} (skipped, no DOB: ${skipped})`);
  console.log(`Verdict CHANGES (HR/OA/NR differs): ${verdictChanged}`);
  console.log(`Rule changed but same verdict:      ${ruleChangedOnly}`);
  console.log(`Old engine used silent FALLBACK:     ${oldFallback}`);
  console.log("Details -> name-correction-audit.csv (check has_manual_override: those were hand-edited by staff).");
}

if (process.argv[1]?.includes("audit-name-correction-verdicts")) main().catch((e) => { console.error(e); process.exit(1); });
