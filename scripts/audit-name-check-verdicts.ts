/**
 * Audit: which already-created NAME CHECK reports were printed with the wrong "compound is good" verdict?
 *
 * Case: First name + Full name both Friendly and the compound number is Neutral/Moderate (30, 46, 54 ...).
 * The old engine had no rule for it and silently fell back to NR-02 ("your compound number is good").
 * The new engine returns NR-04 for it. This script lists every stored report that now resolves to NR-04
 * (= was affected) and any report that still hits a fallback. Read-only; nothing is written to the DB.
 *
 *   npx tsx scripts/audit-name-check-verdicts.ts      (needs SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)
 * Output: summary in terminal + name-check-audit.csv
 */
import { writeFileSync } from "node:fs";
import { computeFacts, matchRule } from "../src/lib/name-check/rule-engine";

export interface CheckRow {
  id: string; report_id: string; customer_name: string | null; first_name: string | null; middle_name?: string | null;
  last_name?: string | null; is_middle_name_father_husband?: boolean | null; dob: string | null;
  status?: string | null; pdf_url?: string | null; content_overrides?: Record<string, unknown> | null;
  phone?: string | null; email?: string | null;
}

function splitName(full: string) {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { first: parts[0] ?? "", middle: "", last: "" };
  return { first: parts[0], middle: parts.slice(1, -1).join(" "), last: parts[parts.length - 1] };
}

export function auditCheckRow(r: CheckRow) {
  if (!r.dob) return null;
  const [y, m, d] = r.dob.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  const sp = splitName(r.customer_name ?? "");
  const first = r.first_name ?? sp.first;
  const middle = r.middle_name ?? sp.middle;
  const last = r.last_name ?? sp.last;
  const full = [first, r.is_middle_name_father_husband ? "" : middle, last].filter(Boolean).join(" ").trim();
  const warn = console.warn; console.warn = () => {};
  try {
    const facts = computeFacts({ dob: { day: d, month: m, year: y }, firstName: first, fullName: full } as any);
    return { facts, match: matchRule(facts) };
  } finally { console.warn = warn; }
}

async function main() {
  const { createClient } = await import("@supabase/supabase-js");
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.");
  const db = createClient(url, key);
  const rows: CheckRow[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("name_check_reports").select("*").order("created_at").range(from, from + 999);
    if (error) throw error;
    rows.push(...(data as CheckRow[]));
    if (!data || data.length < 1000) break;
  }
  let affected = 0, stillFallback = 0, skipped = 0, failed = 0;
  const lines = ["report_id,customer,status,pdf_generated,has_manual_override,new_rule,compound,first_no,full_no,mulank,bhagyank,phone,email"];
  for (const r of rows) {
    let a; try { a = auditCheckRow(r); } catch { failed++; continue; }
    if (!a) { skipped++; continue; }
    if (a.match.isFallback) stillFallback++;
    if (a.match.ruleId !== "NR-04" && !a.match.isFallback) continue;
    if (a.match.ruleId === "NR-04") affected++;
    const hasOverride = !!r.content_overrides && Object.keys(r.content_overrides).length > 0;
    lines.push([r.report_id, JSON.stringify(r.customer_name ?? ""), r.status ?? "", r.pdf_url ? "yes" : "no", hasOverride ? "yes" : "no",
      a.match.ruleId + (a.match.isFallback ? " (fallback)" : ""), a.facts.fullNameCompoundNumber, a.facts.firstNameNumber, a.facts.fullNameNumber,
      a.facts.mulank, a.facts.bhagyank, r.phone ?? "", r.email ?? ""].join(","));
  }
  writeFileSync("name-check-audit.csv", lines.join("\n"));
  console.log(`Reports checked: ${rows.length} (skipped no DOB: ${skipped}, failed to compute: ${failed})`);
  console.log(`Affected (Friendly+Friendly+Neutral compound, old text said "compound is good"): ${affected}`);
  console.log(`Still hitting a fallback with the new engine: ${stillFallback}`);
  console.log("Details -> name-check-audit.csv (has_manual_override=yes means staff edited the content by hand).");
}
if (process.argv[1]?.includes("audit-name-check-verdicts")) main().catch((e) => { console.error(e); process.exit(1); });
