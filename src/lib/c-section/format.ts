import { GRADE_LABEL, type AvoidPeriod, type CSectionResult, type DayResult } from "./engine.ts";
import { fmtDate, fmtRange } from "./time.ts";

const AVOID_ORDER: AvoidPeriod["kind"][] = ["rahu", "yamaganda", "gulika", "gandmool", "gandanta", "grading", "bhadra", "yoga", "panchak", "lagna-gandanta"];

/** Avoid periods, grouped by label, in a stable order. */
export function avoidLines(d: DayResult, tz: string): string[] {
  const sorted = [...d.avoid].sort((a, b) => AVOID_ORDER.indexOf(a.kind) - AVOID_ORDER.indexOf(b.kind) || a.start.getTime() - b.start.getTime());
  return sorted.map((a) => `${a.label}: ${fmtRange(a.start, a.end, tz)}`);
}

/** Plain-text summary (for WhatsApp / email). */
export function summaryText(r: CSectionResult, names?: { mother?: string; father?: string }): string {
  const tz = r.input.location.tz;
  const who = [names?.mother, names?.father].filter(Boolean).join(" & ");
  const out: string[] = [];
  out.push(`*Auspicious C-Section Dates*${who ? ` - ${who}` : ""}`);
  out.push(`Hospital location: ${r.input.location.name ?? ""}`.trim());
  out.push(`Doctor's window: ${fmtDate(r.input.windowStart)} to ${fmtDate(r.input.windowEnd)}${r.input.otCustom ? ` | OT hours ${r.input.otStart}-${r.input.otEnd}` : ""}`);
  r.top.forEach((d) => {
    out.push("");
    out.push(`*Priority ${d.rank}: ${fmtDate(d.date)} (${d.weekday})*`);
    out.push(`Mulank ${d.numerology.mulank}, Bhagyank ${d.numerology.bhagyank}, Luck ${d.numerology.luckPct}% (${d.numerology.classification})`);
    if (!d.windows.length) { out.push(`No clean shubh time: ${d.noWindowReason ?? ""}`); }
    else {
      out.push("Shubh time:");
      for (const w of d.recommended) out.push(`- ${fmtRange(w.start, w.end, tz)} (${GRADE_LABEL[w.grade]}, ${w.lagna} lagna${w.tags.length ? ", " + w.tags.join(" + ") : ""})${w.cautions.length ? " - caution: " + w.cautions.join(", ") : ""}`);
    }
    for (const n of d.notes) out.push(`Note: ${n}`);
    const av = avoidLines(d, tz);
    if (av.length) { out.push("Time to avoid:"); for (const l of av) out.push(`- ${l}`); }
  });
  out.push("");
  out.push("Numerology and Muhurat guidance only. Always confirm the final date and time with the treating obstetrician.");
  return out.join("\n");
}

/** WhatsApp message for the customer: greeting, PDF link, dates at a glance, then the detailed timings. */
export function whatsappMessage(r: CSectionResult, o: { mother?: string; father?: string; pdfUrl?: string }): string {
  const tz = r.input.location.tz;
  const first = (o.mother ?? "").trim().split(/\s+/)[0];
  const out: string[] = [];
  out.push(`Namaste${first ? " " + first : ""} ji 🙏`);
  out.push("");
  out.push("Your *C-Section Dates Report* from *Ankshaastra* is ready.");
  if (o.pdfUrl) {
    out.push("");
    out.push("📄 *Full detailed report (PDF):*");
    out.push(o.pdfUrl);
  }
  out.push("");
  if (r.input.location.name) out.push(`📍 Hospital location: ${r.input.location.name}`);
  out.push(`🗓 Doctor's window: ${fmtDate(r.input.windowStart)} to ${fmtDate(r.input.windowEnd)}`);
  out.push("");
  out.push("✨ *Your top dates at a glance*");
  const medal = ["🥇", "🥈", "🥉"];
  r.top.slice(0, 3).forEach((d) => {
    const best = d.recommended[0];
    out.push("");
    out.push(`${medal[d.rank! - 1] ?? "•"} *${fmtDate(d.date)} (${d.weekday})*`);
    out.push(best ? `Best shubh time: ${fmtRange(best.start, best.end, tz)}` : "No clean shubh time on this date");
  });
  out.push("");
  out.push("━━━━━━━━━━━━━━");
  out.push("*Detailed timings*");
  // the long summary minus its own title / hospital / window lines (already shown above)
  out.push(summaryText(r, { mother: o.mother, father: o.father }).split("\n").slice(3).join("\n").replace(/^\n+/, ""));
  out.push("");
  out.push("Warm regards,");
  out.push("Team Ankshaastra ✨");
  return out.join("\n");
}
