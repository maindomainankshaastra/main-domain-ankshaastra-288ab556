/** Small helpers for the visual sections (calendar colour, why-avoid text). Pure logic, no UI. */
import type { DayResult } from "./engine.ts";
import { fmtRange } from "./time.ts";
import { MOON_SIGN_TIER, NAKSHATRA_TIER, TITHI_TIER } from "./tables.ts";

export type DayStatus = "green" | "yellow" | "red";

/** green = clean shubh time, yellow = shubh time but with cautions (Bhadra / Ashubh Yoga / Gandanta Lagna), red = avoid. */
export function dayStatus(d: DayResult): DayStatus {
  if (d.windows.length === 0) return "red";
  return d.relaxed ? "yellow" : "green";
}

/** Why a date should not be chosen. Empty for dates that have clean shubh time. */
export function avoidReasons(d: DayResult, tz: string): string[] {
  if (d.windows.length > 0) return [];
  const out: string[] = [...d.dateReasons];
  const seen = new Set<string>();
  for (const a of d.avoid) {
    if (a.kind !== "grading" && a.kind !== "gandmool" && a.kind !== "gandanta") continue;
    const text = `${a.label} (${fmtRange(a.start, a.end, tz)})`;
    if (!seen.has(text)) { seen.add(text); out.push(text); }
  }
  if (!out.length && d.excelGrade < 3) out.push("Tithi, nakshatra and moon sign together only grade Neutral");
  if (!out.length && d.noWindowReason) out.push(d.noWindowReason);
  return out;
}

/** Union of avoid periods, as [startMs, endMs] pairs (for the timeline bar). */
export function mergedAvoid(d: DayResult): [number, number][] {
  const iv = d.avoid.map((a) => [a.start.getTime(), a.end.getTime()] as [number, number]).sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  for (const cur of iv) {
    const last = out[out.length - 1];
    if (last && cur[0] <= last[1]) last[1] = Math.max(last[1], cur[1]); else out.push([cur[0], cur[1]]);
  }
  return out;
}

/** " (Highly Auspicious)" etc., from the client's grading tables. */
const category = (tier?: number) => (tier ? ` (${["", "Avoided", "Neutral", "Auspicious", "Highly Auspicious"][tier]})` : "");

/** Why a date is suggested, as short pointers. */
export function goodReasons(d: DayResult, tz: string): string[] {
  const out = [`Mulank ${d.numerology.mulank}, Bhagyank ${d.numerology.bhagyank}: luck ${d.numerology.luckPct}% (${d.numerology.classification})`];
  const p = d.atSunrise;
  if (p) out.push(`Paksha: ${p.paksha}`, `Tithi: ${p.tithi}${category(TITHI_TIER[p.tithi]?.tier)}`, `Nakshatra: ${p.nakshatra}${category(NAKSHATRA_TIER[p.nakshatra])}`, `Moon sign (Rashi): ${p.rashi}${category(MOON_SIGN_TIER[p.rashi])}`, `Yoga: ${p.yoga}`, `Karana: ${p.karana}`);
  const best = d.recommended[0];
  if (best) out.push(`Best shubh time: ${fmtRange(best.start, best.end, tz)} (${best.lagna} lagna)`);
  if (d.relaxed) out.push("Shubh time has cautions, please check them");
  return out;
}
