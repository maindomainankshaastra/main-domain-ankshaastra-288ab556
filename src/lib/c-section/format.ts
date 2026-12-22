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

/** The WhatsApp message sent with a C-Section report. Without a link, a placeholder is left to paste it into. */
export function whatsappMessage(pdfUrl = "[Insert Report Link]"): string {
  return `🙏 *Namaste,*

Your *C-Section Report* is ready!

Please download your personalised report using the link below:

🔗 ${pdfUrl}

📌 *Important:* This download link will remain valid for *5 days only*. Kindly ensure that you download and save your report within this period.

The report includes the *Top 3 recommended dates* along with their respective *Shubh Muhurats* to help you plan your baby's birth at an auspicious time.

Warm Regards,
*Himansshu Agarwal*
*Ankshaastra – Empower Your Name*`;
}
