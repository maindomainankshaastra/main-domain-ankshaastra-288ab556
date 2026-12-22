// import type { PDFDocument, PDFPage } from "pdf-lib";
// import type { DayResult, CSectionResult } from "../engine.ts";
// import { GRADE_LABEL } from "../engine.ts";
// import { dayStatus, avoidReasons, mergedAvoid } from "../insights.ts";
// import { babyLoshu } from "../loshu.ts";
// import { dateNumerology } from "../numerology.ts";
// import { fmtRange, fmtTime, weekdayOf, zonedToUtc } from "../time.ts";
// import { Flow, type Section, type Mark } from "./flow.ts";
// import {
//   drawText, drawTextC, drawTextR, hLine, linkAnnotation, newPage, ornament, pageTitle, rect, roundRect, wrapLines, drawPara, fitSize,
//   type Assets, type Fonts,
// } from "./draw.ts";
// import { C, CONTENT_W, MARGIN_L, MARGIN_R, PAGE_H, PAGE_W, SOCIAL_LINKS } from "./theme.ts";
// import { addStaticPage, type StaticPages } from "./static-pages.ts";
// import { rgb } from "pdf-lib";

// export interface ReportInput {
//   motherName: string;
//   fatherName: string;
//   /** "YYYY-MM-DD" */
//   motherDob: string;
//   fatherDob: string;
//   hospitalName: string;
//   city: string;
//   result: CSectionResult;
//   contact?: { phone: string; email: string; site: string };
//   /** Offer prices for page "Special Offer". Defaults to the client's package prices. */
//   offers?: { perfect: { price: number; original: number }; blueprint: { price: number; original: number } };
// }

// const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
// export const longDate = (ymd: string) => { const [y, m, d] = ymd.split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
// export const slashDate = (ymd: string) => { const [y, m, d] = ymd.split("-"); return `${d}/${m}/${y}`; };
// const TITLES = /^(mr|mrs|ms|miss|dr|shri|smt|shrimati|master)\.?$/i;
// export function cleanName(n: string): string {
//   const parts = n.trim().split(/\s+/).filter(Boolean);
//   while (parts.length > 1 && TITLES.test(parts[0])) parts.shift();
//   return parts.join(" ");
// }
// export const firstName = (n: string) => cleanName(n).split(" ")[0] ?? "";

// /** "Navami until 07:06 AM, then Dashami" from the day's change list (only changes after sunrise). */
// function changeLine(d: DayResult, kind: "Tithi" | "Nakshatra" | "Moon sign", base: string, tz: string): string {
//   const re = new RegExp(`^${kind}: (.+) -> (.+)$`);
//   let cur = base;
//   const parts: string[] = [];
//   for (const c of d.changes) {
//     const m = re.exec(c.what);
//     if (!m || (d.sunrise && c.at <= d.sunrise)) continue;
//     parts.push(`${cur} until ${fmtTime(c.at, tz)}`);
//     cur = m[2];
//   }
//   parts.push(cur);
//   return parts.join(", then ");
// }

// const AVOID_ORDER = ["rahu", "yamaganda", "gulika", "gandmool", "gandanta", "grading", "bhadra", "yoga", "panchak", "lagna-gandanta"];

// /** Avoid periods grouped by name, e.g. "Gandanta Lagna: 09:51 AM to 10:05 AM, 03:46 PM to 03:56 PM". */
// export function avoidGrouped(d: DayResult, tz: string): string[] {
//   const groups = new Map<string, { order: number; times: string[] }>();
//   for (const a of d.avoid) {
//     const root = a.label.replace(/\s*\(.*\)$/, "");
//     const g = groups.get(root) ?? { order: AVOID_ORDER.indexOf(a.kind), times: [] };
//     g.times.push(fmtRange(a.start, a.end, tz));
//     groups.set(root, g);
//   }
//   return [...groups.entries()].sort((x, y) => x[1].order - y[1].order).map(([k, g]) => `${k}: ${g.times.join(", ")}`);
// }

// const shortCaution = (c: string) => c.split(/[:(]/)[0].trim();

// export function windowLines(d: DayResult, tz: string, all = false): string[] {
//   const list = all ? d.windows : d.recommended;
//   return list.map((w) => {
//     const extra = [...w.tags, ...(w.cautions.length ? [`caution: ${[...new Set(w.cautions.map(shortCaution))].join(", ")}`] : [])];
//     return `${fmtRange(w.start, w.end, tz)} (${w.lagna} lagna${extra.length ? ", " + extra.join(", ") : ""})`;
//   });
// }

// const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10 > 3 ? 0 : n % 10]}`;
// /** "07:05 AM" -> "7:05 AM" (the Canva page writes times without a leading zero). */
// const hour12 = (hhmm: string) => { const h = Number(hhmm.slice(0, 2)); return `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`; };
// /** "your hospital's operation theatre hours (8 AM to 6 PM)" or, when no OT hours were given, "the daytime hours (6 AM to 8 PM)" */
// const otPhrase = (r: CSectionResult["input"]) => r.otCustom ? `your hospital's operation theatre hours (${hour12(r.otStart)} to ${hour12(r.otEnd)})` : `the standard daytime hours (${hour12(r.otStart)} to ${hour12(r.otEnd)})`;
// const noZero = (t: string) => t.replace(/\b0(\d:\d\d)/g, "$1");

// /** "Navami upto 7:05 AM" / "Dashami", one per line, as on the Canva page. */
// function changeLines(d: DayResult, kind: "Tithi" | "Nakshatra" | "Moon sign", base: string, tz: string): string {
//   const re = new RegExp(`^${kind}: (.+) -> (.+)$`);
//   let cur = base;
//   const parts: string[] = [];
//   for (const c of d.changes) {
//     const m = re.exec(c.what);
//     if (!m || (d.sunrise && c.at <= d.sunrise)) continue;
//     parts.push(`${cur} upto ${noZero(fmtTime(c.at, tz))}`);
//     cur = m[2];
//   }
//   parts.push(cur);
//   return parts.join("\n");
// }

// /** The ten rows of the Canva "Top 3 Delivery Dates Analysis" table. */
// function dayRows(d: DayResult, tz: string): [string, string][] {
//   const s = d.atSunrise;
//   const rahu = d.avoid.find((a) => a.kind === "rahu");
//   const day = Number(d.date.slice(8));
//   return [
//     ["Date", `${ordinal(day)} ${MONTHS[Number(d.date.slice(5, 7)) - 1]}, ${d.date.slice(0, 4)}`],
//     ["Weekday", d.weekday],
//     ["Paksha", s ? `${s.paksha} Paksha` : "-"],
//     ["Tithi", s ? changeLines(d, "Tithi", s.tithi, tz) : "-"],
//     ["Nakshatra", s ? changeLines(d, "Nakshatra", s.nakshatra, tz) : "-"],
//     ["Moon Sign", s ? changeLines(d, "Moon sign", s.rashi, tz).replace(/\n/g, ", then ") : "-"],
//     ["Rahu Kalam\n(Time to Avoid)", rahu ? noZero(fmtRange(rahu.start, rahu.end, tz)).replace(" to ", " - ") : "Outside OT hours"],
//     ["Mulank", String(d.numerology.mulank)],
//     ["Bhagyank", String(d.numerology.bhagyank)],
//     ["Mulank-Bhagyank\nCompatibility", `${d.numerology.luckPct}%`],
//   ];
// }

// /* ------------------------------------------------------------------ */

// export function drawCover(doc: PDFDocument, f: Fonts, a: Assets, input: ReportInput): PDFPage {
//   const page = newPage(doc, f, a);
//   const lw = 190;
//   page.drawImage(a.logo, { x: PAGE_W / 2 - lw / 2, y: 841.89 - 54 - lw * (a.logo.height / a.logo.width), width: lw, height: lw * (a.logo.height / a.logo.width) });
//   const iw = 205, ih = iw * (a.illustration.height / a.illustration.width);
//   page.drawImage(a.illustration, { x: PAGE_W / 2 - iw / 2, y: 841.89 - 132 - ih, width: iw, height: ih });
//   drawTextC(page, "C-Section Dates", 368, { font: f.heading, size: 38, color: C.navy });
//   drawTextC(page, "Blueprint", 414, { font: f.heading, size: 38, color: C.navy });
//   drawTextC(page, "Sacred Timing for Your Precious Beginning", 468, { font: f.body, size: 13.5, color: C.accent });
//   ornament(page, 504, PAGE_W / 2, 110);
//   drawTextC(page, "P R E P A R E D   F O R", 524, { font: f.bold, size: 8.5, color: C.muted });
//   const names = `${cleanName(input.motherName)} & ${cleanName(input.fatherName)}`;
//   drawTextC(page, names, 542, { font: f.heading, size: fitSize(f.heading, 17, names, 430), color: C.navy });
//   drawTextC(page, "HIMANSSHU AGARWAL", 622, { font: f.heading, size: 20, color: C.navy });
//   drawTextC(page, "Astro-Numerologist", 650, { font: f.body, size: 11, color: C.muted });
//   return page;
// }

// /** Index like the Canva one: a single outlined table, navy number column, thin row lines. Page number at the right. */
// export function drawIndex(pages: PDFPage[], f: Fonts, marks: Mark[]) {
//   const per = Math.ceil(marks.length / pages.length);
//   pages.forEach((page, pi) => {
//     pageTitle(page, f, "INDEX");
//     const rows = marks.slice(pi * per, (pi + 1) * per);
//     const rh = Math.min(40, 566 / Math.max(rows.length, 1)), top0 = 140, numW = 46, H = rh * rows.length;
//     roundRect(page, MARGIN_L, top0, CONTENT_W, H, 7, { fill: C.white, stroke: C.navy, sw: 1.3 });
//     roundRect(page, MARGIN_L, top0, numW, H, 7, { fill: C.navy });
//     rect(page, MARGIN_L + 20, top0, numW - 20, H, C.navy);
//     rows.forEach((m, i) => {
//       const top = top0 + i * rh, n = pi * per + i + 1;
//       if (i > 0) hLine(page, MARGIN_L + numW, MARGIN_R, top, C.navy, 0.8);
//       if (i > 0) hLine(page, MARGIN_L + 6, MARGIN_L + numW, top, C.accent, 0.5);
//       drawTextC(page, String(n).padStart(2, "0"), top + rh / 2 - 5, { font: f.bold, size: 10.5, color: C.white, cx: MARGIN_L + numW / 2 });
//       drawText(page, m.title, MARGIN_L + numW + 16, top + rh / 2 - 5, { font: f.bold, size: fitSize(f.bold, 11, m.title, CONTENT_W - numW - 80), color: C.ink });
//       drawTextR(page, String(m.page), MARGIN_R - 16, top + rh / 2 - 5, { font: f.bold, size: 11, color: C.navy });
//     });
//   });
// }

// export function drawQuote(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[]) {
//   const page = newPage(doc, f, a);
//   drawTextC(page, "\u201C", 230, { font: f.serif, size: 60, color: C.accent });
//   const bottom = drawPara(page, "A child is born on that day and at that hour when the celestial rays are in mathematical harmony with their individual karma", 100, 300, PAGE_W - 200, { font: f.serif, size: 18, color: C.navy, lh: 27, align: "center" });
//   ornament(page, bottom + 18);
//   drawTextC(page, "Swami Sri Yukteswar", bottom + 38, { font: f.bold, size: 12, color: C.muted });
//   void marks;
//   return page;
// }

// function infoTable(page: PDFPage, f: Fonts, top: number, title: string, rows: [string, string][]): number {
//   drawTextC(page, title, top, { font: f.bold, size: 12.5, color: C.navy });
//   const t = top + 24, rh = 33, w = 400, x = (PAGE_W - w) / 2, h = rows.length * rh + 8;
//   roundRect(page, x, t, w, h, 14, { fill: C.navy });
//   rows.forEach(([k, v], i) => {
//     const ry = t + 4 + i * rh;
//     if (i > 0) hLine(page, x + 16, x + w - 16, ry, rgbaLine, 0.6);
//     drawText(page, k, x + 24, ry + 10, { font: f.body, size: 11, color: C.white });
//     const size = fitSize(f.bold, 11, v, w - 150);
//     drawTextR(page, v, x + w - 24, ry + 10, { font: f.bold, size, color: C.white });
//   });
//   return t + h + 22;
// }
// const rgbaLine = C.muted;

// /** Canva panel colour (RGB 47, 65, 87), used to blank out the sample values before writing the client's. */
// const CANVA_NAVY = rgb(47 / 255, 65 / 255, 87 / 255);
// const K = PAGE_W / 930;

// /**
//  * The Canva "Personal Details" page is embedded as it is; only the value cells are blanked and rewritten,
//  * so the frame, icons and labels stay exactly as designed. Coordinates are in Canva points (930 x 1315.5).
//  */
// export function drawPersonalDetails(doc: PDFDocument, f: Fonts, SP: StaticPages, marks: Mark[], input: ReportInput) {
//   const page = addStaticPage(doc, SP, "personal");
//   marks.push({ title: "Personal Details", page: doc.getPageCount() });
//   const m = dateNumerology(input.motherDob), fa = dateNumerology(input.fatherDob);
//   const r = input.result.input;
//   const CX = 623.5;
//   /** Sample text box on the Canva page: [left, right, top] in Canva points (measured from the original). Only that box is blanked. */
//   type Box = [number, number, number];
//   const put = ([x1, x2, top]: Box, text: string) => {
//     page.drawRectangle({ x: (x1 - 4) * K, y: PAGE_H - (top + 29) * K, width: (x2 - x1 + 8) * K, height: 33 * K, color: CANVA_NAVY });
//     const size = fitSize(f.body, 12.6, text, (781 - 466) * K - 16);
//     page.drawText(text, { x: CX * K - f.body.widthOfTextAtSize(text, size) / 2, y: PAGE_H - (top + 13.6) * K, size, font: f.body, color: C.white });
//   };
//   const mother: Box[] = [[540.8, 707.7, 308.3], [572.9, 675.7, 364.0], [619.1, 629.6, 422.3], [617.3, 628.5, 482.7]];
//   const father: Box[] = [[554.7, 693.9, 667.0], [571.1, 673.6, 722.7], [617.3, 628.5, 781.6], [619.1, 630.1, 841.8]];
//   const vals = (n: { mulank: number; bhagyank: number }, name: string, dob: string) => [name, slashDate(dob), String(n.mulank), String(n.bhagyank)];
//   vals(m, input.motherName.trim(), input.motherDob).forEach((t, i) => put(mother[i], t));
//   vals(fa, input.fatherName.trim(), input.fatherDob).forEach((t, i) => put(father[i], t));
//   put([519.6, 728.9, 1029.7], `${slashDate(r.windowStart)} - ${slashDate(r.windowEnd)}`);
//   put([532.8, 711.2, 1086.7], input.hospitalName.trim() || "-");
// }

// /**
//  * "How Your Dates Were Chosen" in the Canva card style: a white pill heading sitting on the top edge of each card,
//  * cards alternating light grey-blue and navy (like the Canva Welcome page).
//  */
// export function drawChosen(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], sec: Section) {
//   const flow = new Flow(doc, f, a, sec.l1, sec.l2, marks, sec.index);
//   const textOf = (b: Section["blocks"][number]) => ("text" in b ? b.text : "");
//   const steps: { head: string; body: string }[] = [];
//   for (let i = 0; i + 1 < sec.blocks.length; i += 2) steps.push({ head: textOf(sec.blocks[i]), body: textOf(sec.blocks[i + 1]) });
//   const avail = 726 - flow.top - 8, gap = 34, padTop = 28, padBot = 16, W = CONTENT_W - 44;
//   let size = 11.2, lines: string[][] = [], total = Infinity;
//   while (size > 8.5) {
//     lines = steps.map((st) => wrapLines(f.body, size, st.body, W));
//     total = lines.reduce((n, l) => n + padTop + l.length * size * 1.5 + padBot, 0) + gap * (steps.length - 1) + 14;
//     if (total <= avail) break;
//     size -= 0.2;
//   }
//   let top = flow.top + 20;
//   steps.forEach((st, i) => {
//     const dark = i % 2 === 1, h = padTop + lines[i].length * size * 1.5 + padBot;
//     roundRect(flow.page, MARGIN_L + 2, top + 3, CONTENT_W, h, 12, { fill: rgb(0.86, 0.88, 0.91) });
//     roundRect(flow.page, MARGIN_L, top, CONTENT_W, h, 12, { fill: dark ? C.navy : rgb(0.77, 0.81, 0.86) });
//     const pw = Math.min(CONTENT_W - 40, f.bold.widthOfTextAtSize(st.head, 11) + 44);
//     roundRect(flow.page, MARGIN_L + 2 + CONTENT_W / 2 - pw / 2, top - 13 + 3, pw, 28, 14, { fill: rgb(0.86, 0.88, 0.91) });
//     roundRect(flow.page, MARGIN_L + CONTENT_W / 2 - pw / 2, top - 13, pw, 28, 14, { fill: C.white, stroke: C.line, sw: 0.6 });
//     drawTextC(flow.page, st.head, top - 13 + 8, { font: f.bold, size: 11, color: C.navy });
//     lines[i].forEach((l, li) => drawTextC(flow.page, l, top + padTop + li * size * 1.5, { font: f.body, size, color: dark ? rgb(0.89, 0.9, 0.92) : C.navy }));
//     top += h + gap;
//   });
// }

// const WELCOME_PURPOSE =
//   "This report helps you choose the most favorable date and time for your baby's birth within your doctor-approved window. We read every date through Panchang and numerology, so you get clear options to discuss with your doctor.";

// /** Canva "Welcome Message" page; its second card (a copy of the first one's text in the original) gets the right text. */
// export function drawWelcome(doc: PDFDocument, f: Fonts, SP: StaticPages, marks: Mark[]) {
//   const page = addStaticPage(doc, SP, "welcome");
//   marks.push({ title: "Welcome Message", page: doc.getPageCount() });
//   const NAVY7 = rgb(53 / 255, 65 / 255, 80 / 255);
//   page.drawRectangle({ x: 125 * K, y: PAGE_H - 846 * K, width: (806 - 125) * K, height: (846 - 736) * K, color: NAVY7 });
//   const W = (806 - 125 - 40) * K;
//   let size = 12.4, lines = wrapLines(f.body, size, WELCOME_PURPOSE, W);
//   while (lines.length > 3 && size > 10.5) { size -= 0.2; lines = wrapLines(f.body, size, WELCOME_PURPOSE, W); }
//   const lh = size * 1.6, y0 = (736 + 846) / 2 * K - (lines.length * lh) / 2 + lh * 0.72;
//   lines.forEach((l, i) => page.drawText(l, { x: 465 * K - f.body.widthOfTextAtSize(l, size) / 2, y: PAGE_H - (y0 + i * lh), size, font: f.body, color: rgb(0.89, 0.9, 0.92) }));
// }

// /** "Your Medical Window Analysis" page (dynamic text + selection strategy). */
// export function drawMedicalWindow(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
//   const r = input.result;
//   const flow = new Flow(doc, f, a, "YOUR MEDICAL", "WINDOW ANALYSIS", marks, "Your Medical Window Analysis");
//   flow.render([
//     { t: "p", text: `Your doctor has approved delivery between ${longDate(r.input.windowStart)} and ${longDate(r.input.windowEnd)} (${r.days.length} day${r.days.length === 1 ? "" : "s"}). We analyzed every date in this window, and every time of the day inside ${otPhrase(r.input)}, for ${input.city || "your city"}.` },
//     { t: "h", text: "Our Selection Strategy" },
//     { t: "p", text: "From your doctor's window, we selected the 3 dates that offer:" },
//     { t: "ul", items: [
//       "Strong Panchang: favorable tithi, nakshatra and moon sign",
//       "Free of Gand Mool and Gandanta",
//       "Strong Mulank and Bhagyank (date numerology luck)",
//       "Clean shubh times, with no clash with Rahu Kalam, Yamaganda, Gulika or Bhadra",
//       r.input.otCustom ? "Times that fall inside your hospital's operation theatre hours" : "Times that fall in standard daytime hours",
//       "Your baby's Lo Shu Grid shown for every date, so you can compare",
//     ] },
//   ]);
// }

// const STATUS_BG = { green: C.greenBg, yellow: C.amberBg, red: C.redBg };
// const STATUS_FG = { green: C.green, yellow: C.amber, red: C.red };

// export function drawCalendar(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
//   const r = input.result;
//   const flow = new Flow(doc, f, a, "YOUR WINDOW", "AT A GLANCE", marks, "Your Window at a Glance");
//   flow.top += 6;
//   const days = r.days;
//   const lead = weekdayOf(days[0].date);
//   // Only the weekdays that really occur in the window get a column (a 5-day window shows 5 columns, not 7)
//   const present = [...new Set(days.map((d) => weekdayOf(d.date)))].sort((x, y) => x - y);
//   const colOf = (wd: number) => present.indexOf(wd);
//   const nc = present.length;
//   const cw = Math.min(Math.floor(CONTENT_W / nc), 96), ch = 66, x0 = MARGIN_L + (CONTENT_W - cw * nc) / 2;
//   const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
//   const rows = Math.floor((lead + days.length - 1) / 7) + 1;
//   flow.ensure(24 + rows * ch + 40);
//   present.forEach((wd, i) => drawTextC(flow.page, names[wd], flow.top, { font: f.bold, size: 9.5, color: C.ink, cx: x0 + i * cw + cw / 2 }));
//   flow.top += 18;
//   // green = one of the top dates, yellow = other date with a shubh time, red = avoid
//   const statusOf = (d: DayResult): "green" | "yellow" | "red" =>
//     !d.windows.length ? "red" : d.rank != null && d.rank <= r.input.topN ? "green" : "yellow";
//   days.forEach((d, i) => {
//     const wd = weekdayOf(d.date);
//     const x = x0 + colOf(wd) * cw + 2, top = flow.top + Math.floor((lead + i) / 7) * ch + 2;
//     const st = statusOf(d);
//     roundRect(flow.page, x, top, cw - 4, ch - 4, 8, { fill: STATUS_BG[st], stroke: STATUS_FG[st], sw: 0.8 });
//     const dayNo = Number(d.date.slice(8));
//     drawTextC(flow.page, String(dayNo), top + 16, { font: f.heading, size: 20, color: STATUS_FG[st], cx: x + (cw - 4) / 2 });
//     const sub = st === "green" ? `Priority ${d.rank}` : st === "red" ? "Avoid" : "Shubh";
//     drawTextC(flow.page, sub, top + 43, { font: f.body, size: 8.5, color: C.ink, cx: x + (cw - 4) / 2 });
//     if (dayNo === 1 || d === days[0]) drawText(flow.page, MONTHS[Number(d.date.slice(5, 7)) - 1].slice(0, 3), x + 5, top + 5, { font: f.body, size: 7, color: C.ink });
//   });
//   flow.top += rows * ch + 10;
//   // legend: only the colours that appear in this window
//   const used = new Set(days.map(statusOf));
//   const legend = ([["green", "Auspicious Dates"], ["yellow", "Neutral Dates"], ["red", "Dates to Avoid"]] as const).filter(([st]) => used.has(st));
//   const legW = legend.reduce((s, [, label]) => s + 18 + f.body.widthOfTextAtSize(label, 8) , 0) + (legend.length - 1) * 22;
//   let lx = MARGIN_L + (CONTENT_W - legW) / 2;
//   for (const [st, label] of legend) {
//     roundRect(flow.page, lx, flow.top, 12, 12, 3, { fill: STATUS_BG[st], stroke: STATUS_FG[st], sw: 0.8 });
//     drawText(flow.page, label, lx + 18, flow.top + 2, { font: f.body, size: 8, color: C.muted });
//     lx += 18 + f.body.widthOfTextAtSize(label, 8) + 22;
//   }
//   flow.top += 44;
//   // Top dates: navy pill, then one card per priority
//   const tops = r.top.filter((d) => d.windows.length);
//   if (tops.length) {
//     roundRect(flow.page, PAGE_W / 2 - 95, flow.top, 190, 32, 16, { fill: C.navy });
//     drawTextC(flow.page, "YOUR TOP DATES", flow.top + 10, { font: f.bold, size: 11, color: C.white });
//     flow.top += 52;
//     tops.forEach((d) => {
//       const h = 52, lw = 100;
//       roundRect(flow.page, MARGIN_L, flow.top, CONTENT_W, h, 8, { fill: C.white, stroke: C.navy, sw: 0.9 });
//       roundRect(flow.page, MARGIN_L, flow.top, lw, h, 8, { fill: C.navy });
//       rect(flow.page, MARGIN_L + lw - 10, flow.top, 10, h, C.navy);
//       drawTextC(flow.page, "Priority", flow.top + 8, { font: f.bold, size: 10, color: C.white, cx: MARGIN_L + lw / 2 });
//       flow.page.drawCircle({ x: MARGIN_L + lw / 2, y: PAGE_H - flow.top - 35, size: 9.5, color: C.white });
//       drawTextC(flow.page, String(d.rank), flow.top + 29, { font: f.body, size: 10, color: C.navy, cx: MARGIN_L + lw / 2 });
//       drawText(flow.page, `${longDate(d.date)}, ${d.weekday}`, MARGIN_L + lw + 20, flow.top + 12, { font: f.body, size: 10.5, color: C.ink });
//       drawText(flow.page, `Mulank ${d.numerology.mulank} · Bhagyank ${d.numerology.bhagyank} · ${d.numerology.luckPct}%`, MARGIN_L + lw + 20, flow.top + 30, { font: f.body, size: 10.5, color: C.ink });
//       flow.top += h + 14;
//     });
//   }
// }

// /** Small Lo Shu card at the foot of a Top-3 analysis page: crossed-out missing numbers, repeated numbers in yellow. */
// function drawLoshuCard(page: PDFPage, f: Fonts, d: DayResult, cx: number, top: number) {
//   const l = babyLoshu(d.date), w = 340, x = cx - w / 2, hh = 28, bh = 104;
//   roundRect(page, x, top + hh - 4, w, bh + 4, 12, { fill: C.white, stroke: C.navy, sw: 0.8 });
//   roundRect(page, x, top, w, hh, 12, { fill: C.navy });
//   rect(page, x, top + hh - 12, w, 12, C.navy);
//   drawText(page, `${longDate(d.date)} (${d.weekday.slice(0, 3)})`, x + 14, top + 8.5, { font: f.body, size: 10.5, color: C.white });
//   const tag = `Rank ${d.rank}`, tw = f.body.widthOfTextAtSize(tag, 8.5);
//   roundRect(page, x + w - tw - 26, top + 6, tw + 16, 16, 8, { fill: C.greenBg, stroke: C.green, sw: 0.6 });
//   drawText(page, tag, x + w - tw - 18, top + 10.5, { font: f.body, size: 8.5, color: C.green });
//   const cell = 26, gx = x + 16, gy = top + hh + 10;
//   l.grid.forEach((row, ri) => row.forEach((c, ci) => {
//     const px = gx + ci * (cell + 3), py = gy + ri * (cell + 3);
//     const miss = c.count === 0;
//     roundRect(page, px, py, cell, cell, 5, { fill: miss ? C.panel : c.count >= 2 ? C.amberBg : C.greenBg });
//     if (miss) {
//       drawTextC(page, String(c.digit), py + 7, { font: f.body, size: 12, color: C.ink, cx: px + cell / 2 });
//       const o = 6;
//       page.drawLine({ start: { x: px + o, y: PAGE_H - py - o }, end: { x: px + cell - o, y: PAGE_H - py - cell + o }, thickness: 1.1, color: C.red });
//       page.drawLine({ start: { x: px + cell - o, y: PAGE_H - py - o }, end: { x: px + o, y: PAGE_H - py - cell + o }, thickness: 1.1, color: C.red });
//     } else {
//       const label = String(c.digit).repeat(c.count);
//       drawTextC(page, label, py + 7, { font: f.body, size: fitSize(f.body, 13, label, cell - 4), color: C.ink, cx: px + cell / 2 });
//     }
//   }));
//   const tx = gx + 3 * (cell + 3) + 22, tww = x + w - tx - 10;
//   let ty = top + hh + 16;
//   ty = drawPara(page, `Mulank ${l.mulank}, Bhagyank ${l.bhagyank}${l.mulankInGrid ? "" : " (Mulank not added on this day)"}`, tx, ty, tww, { font: f.bold, size: 9, color: C.ink, lh: 12 }) + 6;
//   ty = drawPara(page, `Missing: ${l.missing.length ? l.missing.join(", ") : "none"}`, tx, ty, tww, { font: f.bold, size: 9, color: C.ink, lh: 12 }) + 6;
//   drawPara(page, `Repeated: ${l.repeated.length ? l.repeated.map((q) => `${q.digit} (x${q.count})`).join(", ") : "none"}`, tx, ty, tww, { font: f.bold, size: 9, color: C.ink, lh: 12 });
// }

// export function drawTopDates(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
//   const r = input.result, tz = r.input.location.tz;
//   r.top.forEach((d, i) => {
//     const flow = new Flow(doc, f, a, "TOP 3 DELIVERY DATES ANALYSIS", `PRIORITY ${i + 1}`, marks, i === 0 ? "Top 3 Delivery Dates Analysis" : undefined);
//     const rows = dayRows(d, tz).map(([k, v], n) => [String(n + 1), k, v]);
//     flow.table([{ w: 56, center: true }, { w: 150, bold: true }, { w: 257 }], ["S NO.", "Topic", "Particulars"], rows, 10, true);
//     if (d.notes.length) flow.render([{ t: "p", text: `Note: ${d.notes.join(" ")}`, muted: true }]);
//     flow.ensure(136);
//     drawLoshuCard(flow.page, f, d, PAGE_W / 2, flow.top + 4);
//   });
// }

// function barBox(x0: number, w: number, s: number, e: number, a: number, b: number): [number, number] {
//   const p = (t: number) => Math.max(0, Math.min(1, (t - s) / (e - s)));
//   return [x0 + p(a) * w, Math.max(1.5, (p(b) - p(a)) * w)];
// }

// export function drawTimelines(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
//   const r = input.result, tz = r.input.location.tz;
//   const flow = new Flow(doc, f, a, "DAY-WISE", "TIMELINE", marks, "Day-wise Timeline");
//   flow.render([{ t: "p", text: r.input.otCustom ? `Each bar runs across your hospital's OT hours (${r.input.otStart} to ${r.input.otEnd}).` : `Each bar runs across the day, from ${hour12(r.input.otStart)} to ${hour12(r.input.otEnd)}.`, center: true }]);
//   const legend = (): void => {
//     let lx = MARGIN_L + 20;
//     for (const [col, label] of [[C.green, "Shubh time"], [C.red, "Time to avoid"], [C.gold, "Abhijit / Vijaya muhurat"]] as const) {
//       roundRect(flow.page, lx, flow.top, 16, 8, 2, { fill: col });
//       drawText(flow.page, label, lx + 22, flow.top - 1, { font: f.body, size: 9.2, color: C.ink });
//       lx += 30 + f.body.widthOfTextAtSize(label, 9.2) + 18;
//     }
//     flow.top += 22;
//   };
//   legend();
//   const startH = Number(r.input.otStart.slice(0, 2)), endH = Number(r.input.otEnd.slice(0, 2));
//   r.ranked.forEach((d) => {
//     const before = flow.pageNo;
//     flow.ensure(66);
//     if (flow.pageNo !== before) legend();
//     const s = zonedToUtc(d.date, r.input.otStart, tz).getTime(), e = zonedToUtc(d.date, r.input.otEnd, tz).getTime();
//     const bx = MARGIN_L + 112, bw = CONTENT_W - 112, top = flow.top;
//     drawText(flow.page, `${longDate(d.date).slice(0, -5)} ${d.weekday.slice(0, 3)}`, MARGIN_L, top, { font: f.bold, size: 10, color: C.navy });
//     drawText(flow.page, d.windows.length ? `Rank ${d.rank}` : "Avoid", MARGIN_L, top + 14, { font: f.body, size: 9, color: d.windows.length ? C.muted : C.red });
//     roundRect(flow.page, bx, top - 2, bw, 38, 6, { fill: C.panelLight, stroke: C.line, sw: 0.5 });
//     const lane = (laneTop: number, hgt: number, items: [number, number][], col: typeof C.green) => items.forEach(([x1, x2]) => {
//       const [bxx, ww] = barBox(bx + 3, bw - 6, s, e, x1, x2);
//       roundRect(flow.page, bxx, laneTop, ww, hgt, 1.5, { fill: col });
//     });
//     lane(top + 1, 6, d.parts ? [d.parts.abhijit, d.parts.vijaya].map((p) => [p.start.getTime(), p.end.getTime()] as [number, number]) : [], C.gold);
//     lane(top + 10, 9, d.windows.map((w) => [w.start.getTime(), w.end.getTime()] as [number, number]), C.green);
//     lane(top + 22, 9, mergedAvoid(d), C.red);
//     for (let h = startH; h <= endH; h++) {
//       if (h % 2) continue;
//       const t = zonedToUtc(d.date, `${String(h).padStart(2, "0")}:00`, tz).getTime();
//       const [tx] = barBox(bx + 3, bw - 6, s, e, t, t);
//       drawTextC(flow.page, `${h % 12 || 12}${h < 12 ? "a" : "p"}`, top + 39, { font: f.body, size: 7.5, color: C.muted, cx: tx });
//     }
//     flow.top += 60;
//   });
//   // Why each date has the rank it has
//   const short = (d: DayResult) => longDate(d.date).slice(0, -5);
//   const items = r.ranked.map((d, i) => {
//     const head = `Rank ${d.rank}, ${short(d)}: `;
//     if (!d.windows.length) return `${head}no clean shubh time (${(d.dateReasons[0] ?? d.noWindowReason ?? "every good period clashes with an inauspicious time").replace(/\.$/, "")}).`;
//     const best = d.recommended[0];
//     if (i === 0) return `${head}${Math.round(d.cleanMinutes)} minutes of clean shubh time, best time graded ${GRADE_LABEL[d.grade]}${d.relaxed ? ", with cautions" : ""}.`;
//     const prev = r.ranked[i - 1];
//     let why: string;
//     if (!prev.windows.length) why = "it has clean shubh time";
//     else if (d.relaxed && !prev.relaxed) why = `its times carry cautions (Bhadra / Ashubh Yoga / Gandanta Lagna), unlike ${short(prev)}`;
//     else if (d.grade < prev.grade) why = `its best time is graded ${GRADE_LABEL[d.grade]}, while ${short(prev)} is ${GRADE_LABEL[prev.grade]}`;
//     else if (d.score < prev.score) why = `its Panchang score is lower than ${short(prev)}`;
//     else if (d.numerology.luckPct < prev.numerology.luckPct) why = `its numerology luck is ${d.numerology.luckPct}%, against ${prev.numerology.luckPct}% on ${short(prev)}`;
//     else why = `it has less clean shubh time (${Math.round(d.cleanMinutes)} minutes, against ${Math.round(prev.cleanMinutes)} on ${short(prev)})`;
//     return `${head}${best ? `best time ${noZero(fmtRange(best.start, best.end, tz)).replace(" to ", " - ")}, ` : ""}ranked below ${short(prev)} because ${why}.`;
//   });
//   flow.top += 4;
//   flow.render([{ t: "h", text: "Why Each Date Has Its Rank" }, { t: "ul", items }]);
// }

// /** Per top date: every auspicious and inauspicious muhurat of the day, then the recommended shubh muhurats (free of all of them). */
// export function drawMuhuratDetails(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
//   const r = input.result, tz = r.input.location.tz;
//   const dayKey = (t: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(t);
//   r.top.forEach((d, i) => {
//     // times that fall on the next calendar day (e.g. a Varjyam at 1:15 AM) say so
//     const rng = (p: { start: Date; end: Date }) => noZero(fmtRange(p.start, p.end, tz)).replace(" to ", " - ") + (dayKey(p.start) > d.date ? "\n(next day)" : "");
//     const flow = new Flow(doc, f, a, `PRIORITY ${i + 1}`, "MUHURAT DETAILS", marks, i === 0 ? "Recommended Shubh Muhurat Details" : undefined);
//     const sun = d.sunrise && d.sunset ? ` | Sunrise ${noZero(fmtTime(d.sunrise, tz))}, Sunset ${noZero(fmtTime(d.sunset, tz))}` : "";
//     flow.top += 4;
//     drawTextC(flow.page, `${longDate(d.date)}, ${d.weekday}${sun} | ${input.city}`, flow.top, { font: f.bold, size: 9.2, color: C.navy });
//     flow.top += 26;
//     const colsHalf = [{ w: 118 }, { w: 107, center: true }];
//     const left = d.muhurats.auspicious.map((p) => [p.label, rng(p)]);
//     const right = d.muhurats.inauspicious.map((p) => [p.label, rng(p)]);
//     flow.ensure(Math.max(left.length, right.length) * 30 + 60);
//     const y0 = flow.top;
//     flow.table(colsHalf, ["Auspicious Muhurat", "Time"], left, 8.6, true, 22, MARGIN_L);
//     const yLeft = flow.top;
//     flow.top = y0;
//     flow.table(colsHalf, ["Inauspicious Muhurat", "Time"], right, 8.6, true, 22, MARGIN_L + CONTENT_W - 225);
//     flow.top = Math.max(yLeft, flow.top) + 10;
//     flow.ensure(190);
//     roundRect(flow.page, PAGE_W / 2 - 125, flow.top, 250, 30, 15, { fill: C.navy });
//     drawTextC(flow.page, "RECOMMENDED SHUBH MUHRATS", flow.top + 9.5, { font: f.bold, size: 10.5, color: C.white });
//     flow.top += 46;
//     if (d.recommended.length) {
//       flow.table([{ w: 80, center: true }, { w: 160, center: true }, { w: 223 }], ["Muhurat", "Time", "Lagna"],
//         d.recommended.map((w, n) => [`Muhurat ${n + 1}`, rng(w), `${w.lagna} Lagna${w.cautions.length ? "\nCaution: " + w.cautions.join(", ") : ""}`]), 9.4, true, 24);
//       flow.render([
//         { t: "p", text: "All inauspicious time periods have been carefully excluded, ensuring that none of the selected timings overlap with any unfavourable period.", muted: true },
//         { t: "p", text: "If you require additional birth-time options, we recommend consulting your local priest or Panditji, as Shubh Muhurats are location-specific and depend on the precise sunrise and sunset timings.", muted: true },
//       ]);
//     } else {
//       flow.render([{ t: "p", text: `No clean shubh time on this date: ${d.noWindowReason ?? "every good period clashes with an inauspicious time"}.`, muted: true }]);
//     }
//   });
// }

// export function drawLoshuPages(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
//   const r = input.result;
//   const flow = new Flow(doc, f, a, "YOUR BABY'S", "LO SHU GRID", marks, "Your Baby's Lo Shu Grid for Every Date");
//   flow.render([{ t: "p", text: "Built from the digits of the birth date, the Bhagyank, and the Mulank (not added on days 1 to 9, 10, 20, 30). Missing numbers need conscious effort; repeated numbers are expressed strongly.", muted: true }]);
//   const cardW = (CONTENT_W - 14) / 2, cardH = 114;
//   for (let i = 0; i < r.ranked.length; i += 2) {
//     flow.ensure(cardH + 8);
//     [r.ranked[i], r.ranked[i + 1]].forEach((d, k) => {
//       if (!d) return;
//       const x = MARGIN_L + k * (cardW + 14), top = flow.top, l = babyLoshu(d.date), st = dayStatus(d);
//       roundRect(flow.page, x, top, cardW, cardH, 12, { fill: C.navy });
//       drawText(flow.page, `${longDate(d.date)} (${d.weekday.slice(0, 3)})`, x + 12, top + 9, { font: f.bold, size: 10.5, color: C.white });
//       const tag = d.windows.length ? `Rank ${d.rank}` : "Avoid";
//       const tw = f.bold.widthOfTextAtSize(tag, 8.5);
//       roundRect(flow.page, x + cardW - tw - 24, top + 7, tw + 14, 16, 8, { fill: STATUS_BG[st], stroke: STATUS_FG[st], sw: 0.7 });
//       drawText(flow.page, tag, x + cardW - tw - 17, top + 11.5, { font: f.bold, size: 8.5, color: STATUS_FG[st] });
//       const cell = 27, gx = x + 14, gy = top + 32;
//       l.grid.forEach((row, ri) => row.forEach((c, ci) => {
//         const cx = gx + ci * (cell + 3), cy = gy + ri * (cell + 3);
//         const fill = c.count === 0 ? C.white : c.count >= 2 ? C.amberBg : C.greenBg;
//         roundRect(flow.page, cx, cy, cell, cell, 5, { fill, stroke: c.count === 0 ? C.line : c.count >= 2 ? C.amber : C.green, sw: 0.7 });
//         const label = c.count === 0 ? String(c.digit) : String(c.digit).repeat(c.count);
//         drawTextC(flow.page, label, cy + 8.5, { font: c.count === 0 ? f.body : f.bold, size: fitSize(f.bold, 13, label, cell - 4), color: c.count === 0 ? C.muted : C.ink, cx: cx + cell / 2 });
//       }));
//       const tx = gx + 3 * (cell + 3) + 12, tww = x + cardW - tx - 10;
//       let ty = top + 34;
//       ty = drawPara(flow.page, `Mulank ${l.mulank}, Bhagyank ${l.bhagyank}${l.mulankInGrid ? "" : " (Mulank not added on this day)"}`, tx, ty, tww, { font: f.body, size: 8.8, color: C.white, lh: 12 }) + 4;
//       ty = drawPara(flow.page, `Missing: ${l.missing.length ? l.missing.join(", ") : "none"}`, tx, ty, tww, { font: f.body, size: 8.8, color: C.white, lh: 12 }) + 4;
//       drawPara(flow.page, `Repeated: ${l.repeated.length ? l.repeated.map((q) => `${q.digit} (x${q.count})`).join(", ") : "none"}`, tx, ty, tww, { font: f.body, size: 8.8, color: C.white, lh: 12 });
//     });
//     flow.top += cardH + 6;
//   }
// }

// export function drawAvoidDates(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
//   const r = input.result, tz = r.input.location.tz;
//   const flow = new Flow(doc, f, a, "DATES TO", "AVOID", marks, "Dates to Avoid");
//   const bad = r.days.filter((d) => d.windows.length === 0);
//   flow.top += 8;
//   flow.render([{ t: "p", text: "These dates in your window are not recommended.\nThe reason is shown for each, so you can discuss it with your doctor.", center: true }]);
//   if (!bad.length) { flow.render([{ t: "callout", text: "Good news: every date in your window has at least one clean shubh time." }]); return; }
//   const lw = 170, tx = MARGIN_L + lw + 22, tw = CONTENT_W - lw - 40;
//   for (const d of bad) {
//     const reasons = avoidReasons(d, tz);
//     const lines = reasons.map((t) => wrapLines(f.body, 10.5, t, tw));
//     const h = Math.max(88, lines.reduce((n, l) => n + l.length * 17 + 6, 0) + 28);
//     flow.ensure(h + 18);
//     const top = flow.top;
//     roundRect(flow.page, MARGIN_L + lw - 12, top, CONTENT_W - lw + 12, h, 12, { fill: C.white, stroke: C.navy, sw: 0.9 });
//     roundRect(flow.page, MARGIN_L, top, lw, h, 12, { fill: C.redBg, stroke: C.red, sw: 0.9 });
//     const cx = MARGIN_L + lw / 2, cy = top + h / 2 - 18;
//     flow.page.drawCircle({ x: cx, y: PAGE_H - cy, size: 15, color: C.red });
//     drawTextC(flow.page, String(Number(d.date.slice(8))), cy - 6, { font: f.body, size: 12, color: C.white, cx });
//     drawTextC(flow.page, `${MONTHS[Number(d.date.slice(5, 7)) - 1]} ${d.date.slice(0, 4)}`, cy + 24, { font: f.bold, size: 11, color: C.red, cx });
//     drawTextC(flow.page, `(${d.weekday})`, cy + 39, { font: f.bold, size: 11, color: C.red, cx });
//     let y = top + 18;
//     lines.forEach((ls) => {
//       drawText(flow.page, "•", tx - 12, y, { font: f.bold, size: 10.5, color: C.ink });
//       ls.forEach((line) => { drawText(flow.page, line, tx, y, { font: f.body, size: 10.5, color: C.ink }); y += 17; });
//       y += 6;
//     });
//     flow.top = top + h + 18;
//   }
// }

// export function drawMuhurat(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
//   const r = input.result, tz = r.input.location.tz;
//   const flow = new Flow(doc, f, a, "AT-A-GLANCE", "SHUBH MUHURAT", marks, "Shubh Muhurat at a Glance");
//   const short = (d: DayResult, i: number) => (d.recommended[i] ? noZero(fmtRange(d.recommended[i].start, d.recommended[i].end, tz)).replace(" to ", " - ") : "-");
//   const rows = r.top.map((d, i) => [String(i + 1), `${MONTHS[Number(d.date.slice(5, 7)) - 1].slice(0, 3)} ${Number(d.date.slice(8))}, ${d.date.slice(0, 4)}`, short(d, 0), short(d, 1), short(d, 2)]);
//   flow.top += 14;
//   flow.table([{ w: 56, center: true }, { w: 96, center: true, bold: true }, { w: 104, center: true }, { w: 104, center: true }, { w: 103, center: true }], ["Priority", "Date", "Shubh Muhurat 1", "Shubh Muhurat 2", "Shubh Muhurat 3"], rows, 9.4, true);
//   flow.top += 18;
//   const text = "Kindly consult your family Pandit or local priest for additional auspicious Muhurat options, as Muhurat timings are based on sunrise and sunset, which vary from one location to another. While due care has been taken in sharing the above timings considering your place of delivery, it is always advisable to have them reconfirmed locally.";
//   const lines = wrapLines(f.body, 10.5, text, CONTENT_W - 44);
//   const h = 44 + lines.length * 16 + 18;
//   flow.ensure(h + 10);
//   const top = flow.top + 18;
//   roundRect(flow.page, MARGIN_L, top, CONTENT_W, h - 18, 10, { fill: C.navy });
//   roundRect(flow.page, PAGE_W / 2 - 110, top - 18, 220, 36, 18, { fill: C.white, stroke: C.line, sw: 0.8 });
//   drawTextC(flow.page, "SHUBH MUHURAT TIMINGS", top - 5, { font: f.bold, size: 10.5, color: C.navy });
//   lines.forEach((l, i) => drawTextC(flow.page, l, top + 34 + i * 16, { font: f.body, size: 10.5, color: C.white }));
//   flow.top = top + h;
// }

// export function drawOffers(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
//   const page = newPage(doc, f, a);
//   marks.push({ title: "Your Name Decides Your Speed in Life", page: doc.getPageCount() });
//   pageTitle(page, f, "YOUR NAME DECIDES", "YOUR SPEED IN LIFE");
//   const o = input.offers ?? { perfect: { price: 3437, original: 7500 }, blueprint: { price: 5957, original: 15051 } };
//   const money = (n: number) => `\u20B9${n.toLocaleString("en-IN")}`;
//   const off = (p: { price: number; original: number }) => Math.round((1 - p.price / p.original) * 100);
//   const cards = [
//     { name: "Perfect Baby Name Report", ...o.perfect, items: ["10+ Numerologically Aligned Name Options", "Already Have a Name? We'll Correct It Too", "Child's Mulank & Bhagyank Analysis", "First Name & Full Name Analysis", "Compound Number Analysis", "Personal Loshu Grid", "First Alphabet Analysis", "PDF Report (50+ Pages)", "Call Consultation Included"] },
//     { name: "Complete Baby Blueprint", ...o.blueprint, items: ["Everything in Perfect Baby Name Report", "10+ Extra Numerologically Aligned Names", "Nickname Analysis", "Ideal Career Path Analysis", "Lucky Direction (Feng Shui)", "Lucky Colors Analysis", "Lucky Numbers Analysis"] },
//   ];
//   const cw = (CONTENT_W - 14) / 2;
//   cards.forEach((c, i) => {
//     const x = MARGIN_L + i * (cw + 14), top = 158;
//     const itemLines = c.items.map((t) => wrapLines(f.body, 9.6, t, cw - 44));
//     const h = 118 + itemLines.reduce((s, l) => s + l.length * 13 + 4, 0) + 16;
//     roundRect(page, x, top, cw, h, 14, { fill: C.panelLight, stroke: C.line, sw: 0.9 });
//     drawPara(page, c.name, x + 12, top + 14, cw - 24, { font: f.heading, size: 13, color: C.navy, lh: 16, align: "center" });
//     drawTextC(page, money(c.price), top + 52, { font: f.bold, size: 24, color: C.navy, cx: x + cw / 2 });
//     const orig = money(c.original), ow = f.body.widthOfTextAtSize(orig, 11);
//     drawTextC(page, orig, top + 84, { font: f.body, size: 11, color: C.muted, cx: x + cw / 2 });
//     hLine(page, x + cw / 2 - ow / 2, x + cw / 2 + ow / 2, top + 90, C.muted, 0.8);
//     const chip = `GET ${off(c)}% OFF`, chw = f.bold.widthOfTextAtSize(chip, 9) + 20;
//     roundRect(page, x + cw / 2 - chw / 2, top + 102, chw, 18, 9, { fill: C.navy });
//     drawTextC(page, chip, top + 106, { font: f.bold, size: 9, color: C.white, cx: x + cw / 2 });
//     let y = top + 136;
//     itemLines.forEach((ls) => {
//       drawText(page, "+", x + 14, y, { font: f.bold, size: 9.6, color: C.green });
//       ls.forEach((line) => { drawText(page, line, x + 28, y, { font: f.body, size: 9.6 }); y += 13; });
//       y += 4;
//     });
//   });
//   const c = input.contact ?? { phone: "9667305577", email: "social@ankshaastra.com", site: "www.ankshaastra.com" };
//   drawTextC(page, `To book, message us on WhatsApp: ${c.phone}`, 690, { font: f.bold, size: 11, color: C.navy });
// }

// export function drawConnect(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
//   const page = newPage(doc, f, a);
//   marks.push({ title: "Connect With Us", page: doc.getPageCount() });
//   pageTitle(page, f, "CONNECT", "WITH US");
//   const c = input.contact ?? { phone: "9667305577", email: "social@ankshaastra.com", site: "www.ankshaastra.com" };
//   drawTextC(page, "Follow for daily wisdom, tips, and inspiration", 160, { font: f.body, size: 12, color: C.accent });
//   const links: [string, string][] = [["Instagram", SOCIAL_LINKS.instagram], ["LinkedIn", SOCIAL_LINKS.linkedin], ["Facebook", SOCIAL_LINKS.facebook], ["YouTube", SOCIAL_LINKS.youtube]];
//   links.forEach(([label, url], i) => {
//     const x = MARGIN_L + (i % 2) * (CONTENT_W / 2 + 7), top = 196 + Math.floor(i / 2) * 62, w = CONTENT_W / 2 - 7;
//     roundRect(page, x, top, w, 46, 12, { fill: C.navy });
//     drawTextC(page, label, top + 15, { font: f.bold, size: 13, color: C.white, cx: x + w / 2 });
//     linkAnnotation(doc, page, x, top, w, 46, url);
//   });
//   drawTextC(page, "Share your experience", 360, { font: f.heading, size: 18, color: C.navy });
//   drawPara(page, "Your feedback helps others find guidance! If this report has helped you, we would be deeply grateful if you could share your experience. Your review helps others who are seeking authentic guidance find the support they need.", MARGIN_L + 10, 392, CONTENT_W - 20, { font: f.body, size: 11, lh: 16, align: "center" });
//   roundRect(page, PAGE_W / 2 - 110, 500, 220, 46, 12, { fill: C.navy });
//   drawTextC(page, "Leave a Review", 515, { font: f.bold, size: 13, color: C.white });
//   linkAnnotation(doc, page, PAGE_W / 2 - 110, 500, 220, 46, SOCIAL_LINKS.review);
//   drawTextC(page, "Stay connected for ongoing guidance & support", 580, { font: f.body, size: 11, color: C.muted });
//   drawTextC(page, `${c.phone}  |  ${c.email}`, 602, { font: f.bold, size: 11, color: C.navy });
// }

// export function drawBackCover(doc: PDFDocument, f: Fonts, a: Assets) {
//   const page = newPage(doc, f, a);
//   const lw = 230, lh = lw * (a.logo.height / a.logo.width);
//   page.drawImage(a.logo, { x: PAGE_W / 2 - lw / 2, y: 841.89 - 300 - lh, width: lw, height: lh });
//   ornament(page, 380, PAGE_W / 2, 120);
//   drawTextC(page, "Illuminating Lives Through Ancient Wisdom", 400, { font: f.serif, size: 15, color: C.navy });
// }

import type { PDFDocument, PDFPage } from "pdf-lib";
import type { DayResult, CSectionResult } from "../engine.ts";
import { GRADE_LABEL } from "../engine.ts";
import { dayStatus, avoidReasons, mergedAvoid } from "../insights.ts";
import { babyLoshu } from "../loshu.ts";
import { dateNumerology } from "../numerology.ts";
import { fmtRange, fmtTime, weekdayOf, zonedToUtc } from "../time.ts";
import { Flow, type Section, type Mark } from "./flow.ts";
import {
  drawText, drawTextC, drawTextR, hLine, linkAnnotation, newPage, ornament, pageTitle, rect, roundRect, wrapLines, drawPara, fitSize,
  type Assets, type Fonts,
} from "./draw.ts";
import { C, CONTENT_W, MARGIN_L, MARGIN_R, PAGE_H, PAGE_W, SOCIAL_LINKS } from "./theme.ts";
import { addStaticPage, type StaticPages } from "./static-pages.ts";
import { rgb } from "pdf-lib";

export interface ReportInput {
  motherName: string;
  fatherName: string;
  /** "YYYY-MM-DD" */
  motherDob: string;
  fatherDob: string;
  hospitalName: string;
  city: string;
  result: CSectionResult;
  contact?: { phone: string; email: string; site: string };
  /** Offer prices for page "Special Offer". Defaults to the client's package prices. */
  offers?: { perfect: { price: number; original: number }; blueprint: { price: number; original: number } };
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const longDate = (ymd: string) => { const [y, m, d] = ymd.split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
export const slashDate = (ymd: string) => { const [y, m, d] = ymd.split("-"); return `${d}/${m}/${y}`; };
const TITLES = /^(mr|mrs|ms|miss|dr|shri|smt|shrimati|master)\.?$/i;
export function cleanName(n: string): string {
  const parts = n.trim().split(/\s+/).filter(Boolean);
  while (parts.length > 1 && TITLES.test(parts[0])) parts.shift();
  return parts.join(" ");
}
export const firstName = (n: string) => cleanName(n).split(" ")[0] ?? "";

/** "Navami until 07:06 AM, then Dashami" from the day's change list (only changes after sunrise). */
function changeLine(d: DayResult, kind: "Tithi" | "Nakshatra" | "Moon sign", base: string, tz: string): string {
  const re = new RegExp(`^${kind}: (.+) -> (.+)$`);
  let cur = base;
  const parts: string[] = [];
  for (const c of d.changes) {
    const m = re.exec(c.what);
    if (!m || (d.sunrise && c.at <= d.sunrise)) continue;
    parts.push(`${cur} until ${fmtTime(c.at, tz)}`);
    cur = m[2];
  }
  parts.push(cur);
  return parts.join(", then ");
}

const AVOID_ORDER = ["rahu", "yamaganda", "gulika", "gandmool", "gandanta", "grading", "bhadra", "yoga", "panchak", "lagna-gandanta"];

/** Avoid periods grouped by name, e.g. "Gandanta Lagna: 09:51 AM to 10:05 AM, 03:46 PM to 03:56 PM". */
export function avoidGrouped(d: DayResult, tz: string): string[] {
  const groups = new Map<string, { order: number; times: string[] }>();
  for (const a of d.avoid) {
    const root = a.label.replace(/\s*\(.*\)$/, "");
    const g = groups.get(root) ?? { order: AVOID_ORDER.indexOf(a.kind), times: [] };
    g.times.push(fmtRange(a.start, a.end, tz));
    groups.set(root, g);
  }
  return [...groups.entries()].sort((x, y) => x[1].order - y[1].order).map(([k, g]) => `${k}: ${g.times.join(", ")}`);
}

const shortCaution = (c: string) => c.split(/[:(]/)[0].trim();

export function windowLines(d: DayResult, tz: string, all = false): string[] {
  const list = all ? d.windows : d.recommended;
  return list.map((w) => {
    const extra = [...w.tags, ...(w.cautions.length ? [`caution: ${[...new Set(w.cautions.map(shortCaution))].join(", ")}`] : [])];
    return `${fmtRange(w.start, w.end, tz)} (${w.lagna} lagna${extra.length ? ", " + extra.join(", ") : ""})`;
  });
}

const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10 > 3 ? 0 : n % 10]}`;
/** "07:05 AM" -> "7:05 AM" (the Canva page writes times without a leading zero). */
const hour12 = (hhmm: string) => { const h = Number(hhmm.slice(0, 2)); return `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`; };
/** "your hospital's operation theatre hours (8 AM to 6 PM)" or, when no OT hours were given, "the daytime hours (6 AM to 8 PM)" */
const otPhrase = (r: CSectionResult["input"]) => r.otCustom ? `your hospital's operation theatre hours (${hour12(r.otStart)} to ${hour12(r.otEnd)})` : `the standard daytime hours (${hour12(r.otStart)} to ${hour12(r.otEnd)})`;
const noZero = (t: string) => t.replace(/\b0(\d:\d\d)/g, "$1");

/** "Navami upto 7:05 AM" / "Dashami", one per line, as on the Canva page. */
function changeLines(d: DayResult, kind: "Tithi" | "Nakshatra" | "Moon sign", base: string, tz: string): string {
  const re = new RegExp(`^${kind}: (.+) -> (.+)$`);
  let cur = base;
  const parts: string[] = [];
  for (const c of d.changes) {
    const m = re.exec(c.what);
    if (!m || (d.sunrise && c.at <= d.sunrise)) continue;
    parts.push(`${cur} upto ${noZero(fmtTime(c.at, tz))}`);
    cur = m[2];
  }
  parts.push(cur);
  return parts.join("\n");
}

/** The ten rows of the Canva "Top 3 Delivery Dates Analysis" table. */
function dayRows(d: DayResult, tz: string): [string, string][] {
  const s = d.atSunrise;
  const rahu = d.avoid.find((a) => a.kind === "rahu");
  const day = Number(d.date.slice(8));
  return [
    ["Date", `${ordinal(day)} ${MONTHS[Number(d.date.slice(5, 7)) - 1]}, ${d.date.slice(0, 4)}`],
    ["Weekday", d.weekday],
    ["Paksha", s ? `${s.paksha} Paksha` : "-"],
    ["Tithi", s ? changeLines(d, "Tithi", s.tithi, tz) : "-"],
    ["Nakshatra", s ? changeLines(d, "Nakshatra", s.nakshatra, tz) : "-"],
    ["Moon Sign", s ? changeLines(d, "Moon sign", s.rashi, tz).replace(/\n/g, ", then ") : "-"],
    ["Rahu Kalam\n(Time to Avoid)", rahu ? noZero(fmtRange(rahu.start, rahu.end, tz)).replace(" to ", " - ") : "Outside daytime hours"],
    ["Mulank", String(d.numerology.mulank)],
    ["Bhagyank", String(d.numerology.bhagyank)],
    ["Mulank-Bhagyank\nCompatibility", `${d.numerology.luckPct}%`],
  ];
}

/* ------------------------------------------------------------------ */

export function drawCover(doc: PDFDocument, f: Fonts, a: Assets, input: ReportInput): PDFPage {
  const page = newPage(doc, f, a);
  const lw = 190;
  page.drawImage(a.logo, { x: PAGE_W / 2 - lw / 2, y: 841.89 - 54 - lw * (a.logo.height / a.logo.width), width: lw, height: lw * (a.logo.height / a.logo.width) });
  const iw = 205, ih = iw * (a.illustration.height / a.illustration.width);
  page.drawImage(a.illustration, { x: PAGE_W / 2 - iw / 2, y: 841.89 - 132 - ih, width: iw, height: ih });
  drawTextC(page, "C-Section Dates", 368, { font: f.heading, size: 38, color: C.navy });
  drawTextC(page, "Blueprint", 414, { font: f.heading, size: 38, color: C.navy });
  drawTextC(page, "Sacred Timing for Your Precious Beginning", 468, { font: f.body, size: 13.5, color: C.accent });
  ornament(page, 504, PAGE_W / 2, 110);
  drawTextC(page, "P R E P A R E D   F O R", 524, { font: f.bold, size: 8.5, color: C.muted });
  const names = `${cleanName(input.motherName)} & ${cleanName(input.fatherName)}`;
  drawTextC(page, names, 542, { font: f.heading, size: fitSize(f.heading, 17, names, 430), color: C.navy });
  drawTextC(page, "HIMANSSHU AGARWAL", 622, { font: f.heading, size: 20, color: C.navy });
  drawTextC(page, "Astro-Numerologist", 650, { font: f.body, size: 11, color: C.muted });
  return page;
}

/** Index like the Canva one: a single outlined table, navy number column, thin row lines. Page number at the right. */
export function drawIndex(pages: PDFPage[], f: Fonts, marks: Mark[]) {
  const per = Math.ceil(marks.length / pages.length);
  pages.forEach((page, pi) => {
    pageTitle(page, f, "INDEX");
    const rows = marks.slice(pi * per, (pi + 1) * per);
    const rh = Math.min(40, 566 / Math.max(rows.length, 1)), top0 = 140, numW = 46, H = rh * rows.length;
    roundRect(page, MARGIN_L, top0, CONTENT_W, H, 7, { fill: C.white, stroke: C.navy, sw: 1.3 });
    roundRect(page, MARGIN_L, top0, numW, H, 7, { fill: C.navy });
    rect(page, MARGIN_L + 20, top0, numW - 20, H, C.navy);
    rows.forEach((m, i) => {
      const top = top0 + i * rh, n = pi * per + i + 1;
      if (i > 0) hLine(page, MARGIN_L + numW, MARGIN_R, top, C.navy, 0.8);
      if (i > 0) hLine(page, MARGIN_L + 6, MARGIN_L + numW, top, C.accent, 0.5);
      drawTextC(page, String(n).padStart(2, "0"), top + rh / 2 - 5, { font: f.bold, size: 10.5, color: C.white, cx: MARGIN_L + numW / 2 });
      drawText(page, m.title, MARGIN_L + numW + 16, top + rh / 2 - 5, { font: f.bold, size: fitSize(f.bold, 11, m.title, CONTENT_W - numW - 80), color: C.ink });
      drawTextR(page, String(m.page), MARGIN_R - 16, top + rh / 2 - 5, { font: f.bold, size: 11, color: C.navy });
    });
  });
}

export function drawQuote(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[]) {
  const page = newPage(doc, f, a);
  drawTextC(page, "\u201C", 230, { font: f.serif, size: 60, color: C.accent });
  const bottom = drawPara(page, "A child is born on that day and at that hour when the celestial rays are in mathematical harmony with their individual karma", 100, 300, PAGE_W - 200, { font: f.serif, size: 18, color: C.navy, lh: 27, align: "center" });
  ornament(page, bottom + 18);
  drawTextC(page, "Swami Sri Yukteswar", bottom + 38, { font: f.bold, size: 12, color: C.muted });
  void marks;
  return page;
}

function infoTable(page: PDFPage, f: Fonts, top: number, title: string, rows: [string, string][]): number {
  drawTextC(page, title, top, { font: f.bold, size: 12.5, color: C.navy });
  const t = top + 24, rh = 33, w = 400, x = (PAGE_W - w) / 2, h = rows.length * rh + 8;
  roundRect(page, x, t, w, h, 14, { fill: C.navy });
  rows.forEach(([k, v], i) => {
    const ry = t + 4 + i * rh;
    if (i > 0) hLine(page, x + 16, x + w - 16, ry, rgbaLine, 0.6);
    drawText(page, k, x + 24, ry + 10, { font: f.body, size: 11, color: C.white });
    const size = fitSize(f.bold, 11, v, w - 150);
    drawTextR(page, v, x + w - 24, ry + 10, { font: f.bold, size, color: C.white });
  });
  return t + h + 22;
}
const rgbaLine = C.muted;

/** Canva panel colour (RGB 47, 65, 87), used to blank out the sample values before writing the client's. */
const CANVA_NAVY = rgb(47 / 255, 65 / 255, 87 / 255);
const K = PAGE_W / 930;

/**
 * The Canva "Personal Details" page is embedded as it is; only the value cells are blanked and rewritten,
 * so the frame, icons and labels stay exactly as designed. Coordinates are in Canva points (930 x 1315.5).
 */
export function drawPersonalDetails(doc: PDFDocument, f: Fonts, SP: StaticPages, marks: Mark[], input: ReportInput) {
  const page = addStaticPage(doc, SP, "personal");
  marks.push({ title: "Personal Details", page: doc.getPageCount() });
  const m = dateNumerology(input.motherDob), fa = dateNumerology(input.fatherDob);
  const r = input.result.input;
  const CX = 623.5;
  /** Sample text box on the Canva page: [left, right, top] in Canva points (measured from the original). Only that box is blanked. */
  type Box = [number, number, number];
  const put = ([x1, x2, top]: Box, text: string) => {
    page.drawRectangle({ x: (x1 - 4) * K, y: PAGE_H - (top + 29) * K, width: (x2 - x1 + 8) * K, height: 33 * K, color: CANVA_NAVY });
    const size = fitSize(f.body, 12.6, text, (781 - 466) * K - 16);
    page.drawText(text, { x: CX * K - f.body.widthOfTextAtSize(text, size) / 2, y: PAGE_H - (top + 13.6) * K, size, font: f.body, color: C.white });
  };
  const mother: Box[] = [[540.8, 707.7, 308.3], [572.9, 675.7, 364.0], [619.1, 629.6, 422.3], [617.3, 628.5, 482.7]];
  const father: Box[] = [[554.7, 693.9, 667.0], [571.1, 673.6, 722.7], [617.3, 628.5, 781.6], [619.1, 630.1, 841.8]];
  const vals = (n: { mulank: number; bhagyank: number }, name: string, dob: string) => [name, slashDate(dob), String(n.mulank), String(n.bhagyank)];
  vals(m, input.motherName.trim(), input.motherDob).forEach((t, i) => put(mother[i], t));
  vals(fa, input.fatherName.trim(), input.fatherDob).forEach((t, i) => put(father[i], t));
  put([519.6, 728.9, 1029.7], `${slashDate(r.windowStart)} - ${slashDate(r.windowEnd)}`);
  put([532.8, 711.2, 1086.7], input.hospitalName.trim() || "-");
}

/**
 * "How Your Dates Were Chosen" in the Canva card style: a white pill heading sitting on the top edge of each card,
 * cards alternating light grey-blue and navy (like the Canva Welcome page).
 */
export function drawChosen(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], sec: Section) {
  const flow = new Flow(doc, f, a, sec.l1, sec.l2, marks, sec.index);
  const textOf = (b: Section["blocks"][number]) => ("text" in b ? b.text : "");
  const steps: { head: string; body: string }[] = [];
  for (let i = 0; i + 1 < sec.blocks.length; i += 2) steps.push({ head: textOf(sec.blocks[i]), body: textOf(sec.blocks[i + 1]) });
  const avail = 726 - flow.top - 8, gap = 34, padTop = 28, padBot = 16, W = CONTENT_W - 44;
  let size = 11.2, lines: string[][] = [], total = Infinity;
  while (size > 8.5) {
    lines = steps.map((st) => wrapLines(f.body, size, st.body, W));
    total = lines.reduce((n, l) => n + padTop + l.length * size * 1.5 + padBot, 0) + gap * (steps.length - 1) + 14;
    if (total <= avail) break;
    size -= 0.2;
  }
  let top = flow.top + 20;
  steps.forEach((st, i) => {
    const dark = i % 2 === 1, h = padTop + lines[i].length * size * 1.5 + padBot;
    roundRect(flow.page, MARGIN_L + 2, top + 3, CONTENT_W, h, 12, { fill: rgb(0.86, 0.88, 0.91) });
    roundRect(flow.page, MARGIN_L, top, CONTENT_W, h, 12, { fill: dark ? C.navy : rgb(0.77, 0.81, 0.86) });
    const pw = Math.min(CONTENT_W - 40, f.bold.widthOfTextAtSize(st.head, 11) + 44);
    roundRect(flow.page, MARGIN_L + 2 + CONTENT_W / 2 - pw / 2, top - 13 + 3, pw, 28, 14, { fill: rgb(0.86, 0.88, 0.91) });
    roundRect(flow.page, MARGIN_L + CONTENT_W / 2 - pw / 2, top - 13, pw, 28, 14, { fill: C.white, stroke: C.line, sw: 0.6 });
    drawTextC(flow.page, st.head, top - 13 + 8, { font: f.bold, size: 11, color: C.navy });
    lines[i].forEach((l, li) => drawTextC(flow.page, l, top + padTop + li * size * 1.5, { font: f.body, size, color: dark ? rgb(0.89, 0.9, 0.92) : C.navy }));
    top += h + gap;
  });
}

const WELCOME_PURPOSE =
  "This report helps you choose the most favorable date and time for your baby's birth within your doctor-approved window. We read every date through Panchang and numerology, so you get clear options to discuss with your doctor.";

/** Canva "Welcome Message" page; its second card (a copy of the first one's text in the original) gets the right text. */
export function drawWelcome(doc: PDFDocument, f: Fonts, SP: StaticPages, marks: Mark[]) {
  const page = addStaticPage(doc, SP, "welcome");
  marks.push({ title: "Welcome Message", page: doc.getPageCount() });
  const NAVY7 = rgb(53 / 255, 65 / 255, 80 / 255);
  page.drawRectangle({ x: 125 * K, y: PAGE_H - 846 * K, width: (806 - 125) * K, height: (846 - 736) * K, color: NAVY7 });
  const W = (806 - 125 - 40) * K;
  let size = 12.4, lines = wrapLines(f.body, size, WELCOME_PURPOSE, W);
  while (lines.length > 3 && size > 10.5) { size -= 0.2; lines = wrapLines(f.body, size, WELCOME_PURPOSE, W); }
  const lh = size * 1.6, y0 = (736 + 846) / 2 * K - (lines.length * lh) / 2 + lh * 0.72;
  lines.forEach((l, i) => page.drawText(l, { x: 465 * K - f.body.widthOfTextAtSize(l, size) / 2, y: PAGE_H - (y0 + i * lh), size, font: f.body, color: rgb(0.89, 0.9, 0.92) }));
}

/** "Your Medical Window Analysis" page (dynamic text + selection strategy). */
export function drawMedicalWindow(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
  const r = input.result;
  const flow = new Flow(doc, f, a, "YOUR MEDICAL", "WINDOW ANALYSIS", marks, "Your Medical Window Analysis");
  flow.render([
    { t: "p", text: `Your doctor has approved delivery between ${longDate(r.input.windowStart)} and ${longDate(r.input.windowEnd)} (${r.days.length} day${r.days.length === 1 ? "" : "s"}). We analyzed every date in this window, and every time of the day inside ${otPhrase(r.input)}, for ${input.city || "your city"}.` },
    { t: "h", text: "Our Selection Strategy" },
    { t: "p", text: "From your doctor's window, we selected the 3 dates that offer:" },
    { t: "ul", items: [
      "Strong Panchang: favorable tithi, nakshatra and moon sign",
      "Free of Gand Mool and Gandanta",
      "Strong Mulank and Bhagyank (date numerology luck)",
      "Clean shubh times, with no clash with Rahu Kalam, Yamaganda, Gulika or Bhadra",
      r.input.otCustom ? "Times that fall inside your hospital's operation theatre hours" : "Times that fall in standard daytime hours",
      "Your baby's Lo Shu Grid shown for every date, so you can compare",
    ] },
  ]);
}

const STATUS_BG = { green: C.greenBg, yellow: C.amberBg, red: C.redBg };
const STATUS_FG = { green: C.green, yellow: C.amber, red: C.red };

export function drawCalendar(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
  const r = input.result;
  const flow = new Flow(doc, f, a, "YOUR WINDOW", "AT A GLANCE", marks, "Your Window at a Glance");
  flow.top += 6;
  const days = r.days;
  const lead = weekdayOf(days[0].date);
  // Only the weekdays that really occur in the window get a column (a 5-day window shows 5 columns, not 7)
  const present = [...new Set(days.map((d) => weekdayOf(d.date)))].sort((x, y) => x - y);
  const colOf = (wd: number) => present.indexOf(wd);
  const nc = present.length;
  const cw = Math.min(Math.floor(CONTENT_W / nc), 96), ch = 66, x0 = MARGIN_L + (CONTENT_W - cw * nc) / 2;
  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const rows = Math.floor((lead + days.length - 1) / 7) + 1;
  flow.ensure(24 + rows * ch + 40);
  present.forEach((wd, i) => drawTextC(flow.page, names[wd], flow.top, { font: f.bold, size: 9.5, color: C.ink, cx: x0 + i * cw + cw / 2 }));
  flow.top += 18;
  // green = one of the top dates, yellow = other date with a shubh time, red = avoid
  const statusOf = (d: DayResult): "green" | "yellow" | "red" =>
    !d.windows.length ? "red" : d.rank != null && d.rank <= r.input.topN ? "green" : "yellow";
  days.forEach((d, i) => {
    const wd = weekdayOf(d.date);
    const x = x0 + colOf(wd) * cw + 2, top = flow.top + Math.floor((lead + i) / 7) * ch + 2;
    const st = statusOf(d);
    roundRect(flow.page, x, top, cw - 4, ch - 4, 8, { fill: STATUS_BG[st], stroke: STATUS_FG[st], sw: 0.8 });
    const dayNo = Number(d.date.slice(8));
    drawTextC(flow.page, String(dayNo), top + 16, { font: f.heading, size: 20, color: STATUS_FG[st], cx: x + (cw - 4) / 2 });
    const sub = st === "green" ? `Priority ${d.rank}` : st === "red" ? "Avoid" : "Shubh";
    drawTextC(flow.page, sub, top + 43, { font: f.body, size: 8.5, color: C.ink, cx: x + (cw - 4) / 2 });
    if (dayNo === 1 || d === days[0]) drawText(flow.page, MONTHS[Number(d.date.slice(5, 7)) - 1].slice(0, 3), x + 5, top + 5, { font: f.body, size: 7, color: C.ink });
  });
  flow.top += rows * ch + 10;
  // legend: only the colours that appear in this window
  const used = new Set(days.map(statusOf));
  const legend = ([["green", "Auspicious Dates"], ["yellow", "Neutral Dates"], ["red", "Dates to Avoid"]] as const).filter(([st]) => used.has(st));
  const legW = legend.reduce((s, [, label]) => s + 18 + f.body.widthOfTextAtSize(label, 8) , 0) + (legend.length - 1) * 22;
  let lx = MARGIN_L + (CONTENT_W - legW) / 2;
  for (const [st, label] of legend) {
    roundRect(flow.page, lx, flow.top, 12, 12, 3, { fill: STATUS_BG[st], stroke: STATUS_FG[st], sw: 0.8 });
    drawText(flow.page, label, lx + 18, flow.top + 2, { font: f.body, size: 8, color: C.muted });
    lx += 18 + f.body.widthOfTextAtSize(label, 8) + 22;
  }
  flow.top += 44;
  // Top dates: navy pill, then one card per priority
  const tops = r.top.filter((d) => d.windows.length);
  if (tops.length) {
    roundRect(flow.page, PAGE_W / 2 - 95, flow.top, 190, 32, 16, { fill: C.navy });
    drawTextC(flow.page, "YOUR TOP DATES", flow.top + 10, { font: f.bold, size: 11, color: C.white });
    flow.top += 52;
    tops.forEach((d) => {
      const h = 52, lw = 100;
      roundRect(flow.page, MARGIN_L, flow.top, CONTENT_W, h, 8, { fill: C.white, stroke: C.navy, sw: 0.9 });
      roundRect(flow.page, MARGIN_L, flow.top, lw, h, 8, { fill: C.navy });
      rect(flow.page, MARGIN_L + lw - 10, flow.top, 10, h, C.navy);
      drawTextC(flow.page, "Priority", flow.top + 8, { font: f.bold, size: 10, color: C.white, cx: MARGIN_L + lw / 2 });
      flow.page.drawCircle({ x: MARGIN_L + lw / 2, y: PAGE_H - flow.top - 35, size: 9.5, color: C.white });
      drawTextC(flow.page, String(d.rank), flow.top + 29, { font: f.body, size: 10, color: C.navy, cx: MARGIN_L + lw / 2 });
      drawText(flow.page, `${longDate(d.date)}, ${d.weekday}`, MARGIN_L + lw + 20, flow.top + 12, { font: f.body, size: 10.5, color: C.ink });
      drawText(flow.page, `Mulank ${d.numerology.mulank} · Bhagyank ${d.numerology.bhagyank} · ${d.numerology.luckPct}%`, MARGIN_L + lw + 20, flow.top + 30, { font: f.body, size: 10.5, color: C.ink });
      flow.top += h + 14;
    });
  }
}

/** Small Lo Shu card at the foot of a Top-3 analysis page: crossed-out missing numbers, repeated numbers in yellow. */
function drawLoshuCard(page: PDFPage, f: Fonts, d: DayResult, cx: number, top: number) {
  const l = babyLoshu(d.date), w = 340, x = cx - w / 2, hh = 28, bh = 104;
  roundRect(page, x, top + hh - 4, w, bh + 4, 12, { fill: C.white, stroke: C.navy, sw: 0.8 });
  roundRect(page, x, top, w, hh, 12, { fill: C.navy });
  rect(page, x, top + hh - 12, w, 12, C.navy);
  drawText(page, `${longDate(d.date)} (${d.weekday.slice(0, 3)})`, x + 14, top + 8.5, { font: f.body, size: 10.5, color: C.white });
  const tag = `Rank ${d.rank}`, tw = f.body.widthOfTextAtSize(tag, 8.5);
  roundRect(page, x + w - tw - 26, top + 6, tw + 16, 16, 8, { fill: C.greenBg, stroke: C.green, sw: 0.6 });
  drawText(page, tag, x + w - tw - 18, top + 10.5, { font: f.body, size: 8.5, color: C.green });
  const cell = 26, gx = x + 16, gy = top + hh + 10;
  l.grid.forEach((row, ri) => row.forEach((c, ci) => {
    const px = gx + ci * (cell + 3), py = gy + ri * (cell + 3);
    const miss = c.count === 0;
    roundRect(page, px, py, cell, cell, 5, { fill: miss ? C.panel : c.count >= 2 ? C.amberBg : C.greenBg });
    if (miss) {
      drawTextC(page, String(c.digit), py + 7, { font: f.body, size: 12, color: C.ink, cx: px + cell / 2 });
      const o = 6;
      page.drawLine({ start: { x: px + o, y: PAGE_H - py - o }, end: { x: px + cell - o, y: PAGE_H - py - cell + o }, thickness: 1.1, color: C.red });
      page.drawLine({ start: { x: px + cell - o, y: PAGE_H - py - o }, end: { x: px + o, y: PAGE_H - py - cell + o }, thickness: 1.1, color: C.red });
    } else {
      const label = String(c.digit).repeat(c.count);
      drawTextC(page, label, py + 7, { font: f.body, size: fitSize(f.body, 13, label, cell - 4), color: C.ink, cx: px + cell / 2 });
    }
  }));
  const tx = gx + 3 * (cell + 3) + 22, tww = x + w - tx - 10;
  let ty = top + hh + 16;
  ty = drawPara(page, `Mulank ${l.mulank}, Bhagyank ${l.bhagyank}${l.mulankInGrid ? "" : " (Mulank not added on this day)"}`, tx, ty, tww, { font: f.bold, size: 9, color: C.ink, lh: 12 }) + 6;
  ty = drawPara(page, `Missing: ${l.missing.length ? l.missing.join(", ") : "none"}`, tx, ty, tww, { font: f.bold, size: 9, color: C.ink, lh: 12 }) + 6;
  drawPara(page, `Repeated: ${l.repeated.length ? l.repeated.map((q) => `${q.digit} (x${q.count})`).join(", ") : "none"}`, tx, ty, tww, { font: f.bold, size: 9, color: C.ink, lh: 12 });
}

export function drawTopDates(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
  const r = input.result, tz = r.input.location.tz;
  r.top.forEach((d, i) => {
    const flow = new Flow(doc, f, a, "TOP 3 DELIVERY DATES ANALYSIS", `PRIORITY ${i + 1}`, marks, i === 0 ? "Top 3 Delivery Dates Analysis" : undefined);
    const rows = dayRows(d, tz).map(([k, v], n) => [String(n + 1), k, v]);
    flow.table([{ w: 56, center: true }, { w: 150, bold: true }, { w: 257 }], ["S NO.", "Topic", "Particulars"], rows, 10, true);
    if (d.notes.length) flow.render([{ t: "p", text: `Note: ${d.notes.join(" ")}`, muted: true }]);
    flow.ensure(136);
    drawLoshuCard(flow.page, f, d, PAGE_W / 2, flow.top + 4);
  });
}

function barBox(x0: number, w: number, s: number, e: number, a: number, b: number): [number, number] {
  const p = (t: number) => Math.max(0, Math.min(1, (t - s) / (e - s)));
  return [x0 + p(a) * w, Math.max(1.5, (p(b) - p(a)) * w)];
}

export function drawTimelines(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
  const r = input.result, tz = r.input.location.tz;
  const flow = new Flow(doc, f, a, "DAY-WISE", "TIMELINE", marks, "Day-wise Timeline");
  flow.render([{ t: "p", text: r.input.otCustom ? `Each bar runs across your hospital's OT hours (${r.input.otStart} to ${r.input.otEnd}).` : `Each bar runs across the day, from ${hour12(r.input.otStart)} to ${hour12(r.input.otEnd)}.`, center: true }]);
  const legend = (): void => {
    let lx = MARGIN_L + 20;
    for (const [col, label] of [[C.green, "Shubh time"], [C.red, "Time to avoid"], [C.gold, "Abhijit / Vijaya muhurat"]] as const) {
      roundRect(flow.page, lx, flow.top, 16, 8, 2, { fill: col });
      drawText(flow.page, label, lx + 22, flow.top - 1, { font: f.body, size: 9.2, color: C.ink });
      lx += 30 + f.body.widthOfTextAtSize(label, 9.2) + 18;
    }
    flow.top += 22;
  };
  legend();
  const startH = Number(r.input.otStart.slice(0, 2)), endH = Number(r.input.otEnd.slice(0, 2));
  r.ranked.forEach((d) => {
    const before = flow.pageNo;
    flow.ensure(66);
    if (flow.pageNo !== before) legend();
    const s = zonedToUtc(d.date, r.input.otStart, tz).getTime(), e = zonedToUtc(d.date, r.input.otEnd, tz).getTime();
    const bx = MARGIN_L + 112, bw = CONTENT_W - 112, top = flow.top;
    drawText(flow.page, `${longDate(d.date).slice(0, -5)} ${d.weekday.slice(0, 3)}`, MARGIN_L, top, { font: f.bold, size: 10, color: C.navy });
    drawText(flow.page, d.windows.length ? `Rank ${d.rank}` : "Avoid", MARGIN_L, top + 14, { font: f.body, size: 9, color: d.windows.length ? C.muted : C.red });
    roundRect(flow.page, bx, top - 2, bw, 38, 6, { fill: C.panelLight, stroke: C.line, sw: 0.5 });
    const lane = (laneTop: number, hgt: number, items: [number, number][], col: typeof C.green) => items.forEach(([x1, x2]) => {
      const [bxx, ww] = barBox(bx + 3, bw - 6, s, e, x1, x2);
      roundRect(flow.page, bxx, laneTop, ww, hgt, 1.5, { fill: col });
    });
    lane(top + 1, 6, d.parts ? [d.parts.abhijit, d.parts.vijaya].map((p) => [p.start.getTime(), p.end.getTime()] as [number, number]) : [], C.gold);
    lane(top + 10, 9, d.windows.map((w) => [w.start.getTime(), w.end.getTime()] as [number, number]), C.green);
    lane(top + 22, 9, mergedAvoid(d), C.red);
    for (let h = startH; h <= endH; h++) {
      if (h % 2) continue;
      const t = zonedToUtc(d.date, `${String(h).padStart(2, "0")}:00`, tz).getTime();
      const [tx] = barBox(bx + 3, bw - 6, s, e, t, t);
      drawTextC(flow.page, `${h % 12 || 12}${h < 12 ? "a" : "p"}`, top + 39, { font: f.body, size: 7.5, color: C.muted, cx: tx });
    }
    flow.top += 60;
  });
  // Why each date has the rank it has
  const short = (d: DayResult) => longDate(d.date).slice(0, -5);
  const items = r.ranked.map((d, i) => {
    const head = `Rank ${d.rank}, ${short(d)}: `;
    if (!d.windows.length) return `${head}no clean shubh time (${(d.dateReasons[0] ?? d.noWindowReason ?? "every good period clashes with an inauspicious time").replace(/\.$/, "")}).`;
    const best = d.recommended[0];
    if (i === 0) return `${head}${Math.round(d.cleanMinutes)} minutes of clean shubh time, best time graded ${GRADE_LABEL[d.grade]}${d.relaxed ? ", with cautions" : ""}.`;
    const prev = r.ranked[i - 1];
    let why: string;
    if (!prev.windows.length) why = "it has clean shubh time";
    else if (d.relaxed && !prev.relaxed) why = `its times carry cautions (Bhadra / Ashubh Yoga / Gandanta Lagna), unlike ${short(prev)}`;
    else if (d.grade < prev.grade) why = `its best time is graded ${GRADE_LABEL[d.grade]}, while ${short(prev)} is ${GRADE_LABEL[prev.grade]}`;
    else if (d.score < prev.score) why = `its Panchang score is lower than ${short(prev)}`;
    else if (d.numerology.luckPct < prev.numerology.luckPct) why = `its numerology luck is ${d.numerology.luckPct}%, against ${prev.numerology.luckPct}% on ${short(prev)}`;
    else why = `it has less clean shubh time (${Math.round(d.cleanMinutes)} minutes, against ${Math.round(prev.cleanMinutes)} on ${short(prev)})`;
    return `${head}${best ? `best time ${noZero(fmtRange(best.start, best.end, tz)).replace(" to ", " - ")}, ` : ""}ranked below ${short(prev)} because ${why}.`;
  });
  flow.top += 4;
  flow.render([{ t: "h", text: "Why Each Date Has Its Rank" }, { t: "ul", items }]);
}

/** Per top date: every auspicious and inauspicious muhurat of the day, then the recommended shubh muhurats (free of all of them). */
export function drawMuhuratDetails(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
  const r = input.result, tz = r.input.location.tz;
  const dayKey = (t: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(t);
  r.top.forEach((d, i) => {
    // times that fall on the next calendar day (e.g. a Varjyam at 1:15 AM) say so
    const rng = (p: { start: Date; end: Date }) => noZero(fmtRange(p.start, p.end, tz)).replace(" to ", " - ") + (dayKey(p.start) > d.date ? "\n(next day)" : "");
    const flow = new Flow(doc, f, a, `PRIORITY ${i + 1}`, "MUHURAT DETAILS", marks, i === 0 ? "Recommended Shubh Muhurat Details" : undefined);
    const sun = d.sunrise && d.sunset ? ` | Sunrise ${noZero(fmtTime(d.sunrise, tz))}, Sunset ${noZero(fmtTime(d.sunset, tz))}` : "";
    flow.top += 4;
    drawTextC(flow.page, `${longDate(d.date)}, ${d.weekday}${sun} | ${input.city}`, flow.top, { font: f.bold, size: 9.2, color: C.navy });
    flow.top += 26;
    const colsHalf = [{ w: 118 }, { w: 107, center: true }];
    const left = d.muhurats.auspicious.map((p) => [p.label, rng(p)]);
    const right = d.muhurats.inauspicious.map((p) => [p.label, rng(p)]);
    flow.ensure(Math.max(left.length, right.length) * 30 + 60);
    const y0 = flow.top;
    flow.table(colsHalf, ["Auspicious Muhurat", "Time"], left, 8.6, true, 22, MARGIN_L);
    const yLeft = flow.top;
    flow.top = y0;
    flow.table(colsHalf, ["Inauspicious Muhurat", "Time"], right, 8.6, true, 22, MARGIN_L + CONTENT_W - 225);
    flow.top = Math.max(yLeft, flow.top) + 10;
    flow.ensure(190);
    roundRect(flow.page, PAGE_W / 2 - 125, flow.top, 250, 30, 15, { fill: C.navy });
    drawTextC(flow.page, "RECOMMENDED SHUBH MUHRATS", flow.top + 9.5, { font: f.bold, size: 10.5, color: C.white });
    flow.top += 46;
    if (d.recommended.length) {
      flow.table([{ w: 80, center: true }, { w: 160, center: true }, { w: 223 }], ["Muhurat", "Time", "Lagna"],
        d.recommended.map((w, n) => [`Muhurat ${n + 1}`, rng(w), `${w.lagna} Lagna${w.cautions.length ? "\nCaution: " + w.cautions.join(", ") : ""}`]), 9.4, true, 24);
      flow.render([
        { t: "p", text: "All inauspicious time periods have been carefully excluded, ensuring that none of the selected timings overlap with any unfavourable period.", muted: true },
        { t: "p", text: "If you require additional birth-time options, we recommend consulting your local priest or Panditji, as Shubh Muhurats are location-specific and depend on the precise sunrise and sunset timings.", muted: true },
      ]);
    } else {
      flow.render([{ t: "p", text: `No clean shubh time on this date: ${d.noWindowReason ?? "every good period clashes with an inauspicious time"}.`, muted: true }]);
    }
  });
}

export function drawLoshuPages(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
  const r = input.result;
  const flow = new Flow(doc, f, a, "YOUR BABY'S", "LO SHU GRID", marks, "Your Baby's Lo Shu Grid for Every Date");
  flow.render([{ t: "p", text: "Built from the digits of the birth date, the Bhagyank, and the Mulank (not added on days 1 to 9, 10, 20, 30). Missing numbers need conscious effort; repeated numbers are expressed strongly.", muted: true }]);
  const cardW = (CONTENT_W - 14) / 2, cardH = 114;
  for (let i = 0; i < r.ranked.length; i += 2) {
    flow.ensure(cardH + 8);
    [r.ranked[i], r.ranked[i + 1]].forEach((d, k) => {
      if (!d) return;
      const x = MARGIN_L + k * (cardW + 14), top = flow.top, l = babyLoshu(d.date), st = dayStatus(d);
      roundRect(flow.page, x, top, cardW, cardH, 12, { fill: C.navy });
      drawText(flow.page, `${longDate(d.date)} (${d.weekday.slice(0, 3)})`, x + 12, top + 9, { font: f.bold, size: 10.5, color: C.white });
      const tag = d.windows.length ? `Rank ${d.rank}` : "Avoid";
      const tw = f.bold.widthOfTextAtSize(tag, 8.5);
      roundRect(flow.page, x + cardW - tw - 24, top + 7, tw + 14, 16, 8, { fill: STATUS_BG[st], stroke: STATUS_FG[st], sw: 0.7 });
      drawText(flow.page, tag, x + cardW - tw - 17, top + 11.5, { font: f.bold, size: 8.5, color: STATUS_FG[st] });
      const cell = 27, gx = x + 14, gy = top + 32;
      l.grid.forEach((row, ri) => row.forEach((c, ci) => {
        const cx = gx + ci * (cell + 3), cy = gy + ri * (cell + 3);
        const fill = c.count === 0 ? C.white : c.count >= 2 ? C.amberBg : C.greenBg;
        roundRect(flow.page, cx, cy, cell, cell, 5, { fill, stroke: c.count === 0 ? C.line : c.count >= 2 ? C.amber : C.green, sw: 0.7 });
        const label = c.count === 0 ? String(c.digit) : String(c.digit).repeat(c.count);
        drawTextC(flow.page, label, cy + 8.5, { font: c.count === 0 ? f.body : f.bold, size: fitSize(f.bold, 13, label, cell - 4), color: c.count === 0 ? C.muted : C.ink, cx: cx + cell / 2 });
      }));
      const tx = gx + 3 * (cell + 3) + 12, tww = x + cardW - tx - 10;
      let ty = top + 34;
      ty = drawPara(flow.page, `Mulank ${l.mulank}, Bhagyank ${l.bhagyank}${l.mulankInGrid ? "" : " (Mulank not added on this day)"}`, tx, ty, tww, { font: f.body, size: 8.8, color: C.white, lh: 12 }) + 4;
      ty = drawPara(flow.page, `Missing: ${l.missing.length ? l.missing.join(", ") : "none"}`, tx, ty, tww, { font: f.body, size: 8.8, color: C.white, lh: 12 }) + 4;
      drawPara(flow.page, `Repeated: ${l.repeated.length ? l.repeated.map((q) => `${q.digit} (x${q.count})`).join(", ") : "none"}`, tx, ty, tww, { font: f.body, size: 8.8, color: C.white, lh: 12 });
    });
    flow.top += cardH + 6;
  }
}

export function drawAvoidDates(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
  const r = input.result, tz = r.input.location.tz;
  const flow = new Flow(doc, f, a, "DATES TO", "AVOID", marks, "Dates to Avoid");
  const bad = r.days.filter((d) => d.windows.length === 0);
  flow.top += 8;
  flow.render([{ t: "p", text: "These dates in your window are not recommended.\nThe reason is shown for each, so you can discuss it with your doctor.", center: true }]);
  if (!bad.length) { flow.render([{ t: "callout", text: "Good news: every date in your window has at least one clean shubh time." }]); return; }
  const lw = 170, tx = MARGIN_L + lw + 22, tw = CONTENT_W - lw - 40;
  for (const d of bad) {
    const reasons = avoidReasons(d, tz);
    const lines = reasons.map((t) => wrapLines(f.body, 10.5, t, tw));
    const h = Math.max(88, lines.reduce((n, l) => n + l.length * 17 + 6, 0) + 28);
    flow.ensure(h + 18);
    const top = flow.top;
    roundRect(flow.page, MARGIN_L + lw - 12, top, CONTENT_W - lw + 12, h, 12, { fill: C.white, stroke: C.navy, sw: 0.9 });
    roundRect(flow.page, MARGIN_L, top, lw, h, 12, { fill: C.redBg, stroke: C.red, sw: 0.9 });
    const cx = MARGIN_L + lw / 2, cy = top + h / 2 - 18;
    flow.page.drawCircle({ x: cx, y: PAGE_H - cy, size: 15, color: C.red });
    drawTextC(flow.page, String(Number(d.date.slice(8))), cy - 6, { font: f.body, size: 12, color: C.white, cx });
    drawTextC(flow.page, `${MONTHS[Number(d.date.slice(5, 7)) - 1]} ${d.date.slice(0, 4)}`, cy + 24, { font: f.bold, size: 11, color: C.red, cx });
    drawTextC(flow.page, `(${d.weekday})`, cy + 39, { font: f.bold, size: 11, color: C.red, cx });
    let y = top + 18;
    lines.forEach((ls) => {
      drawText(flow.page, "•", tx - 12, y, { font: f.bold, size: 10.5, color: C.ink });
      ls.forEach((line) => { drawText(flow.page, line, tx, y, { font: f.body, size: 10.5, color: C.ink }); y += 17; });
      y += 6;
    });
    flow.top = top + h + 18;
  }
}

export function drawMuhurat(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
  const r = input.result, tz = r.input.location.tz;
  const flow = new Flow(doc, f, a, "AT-A-GLANCE", "SHUBH MUHURAT", marks, "Shubh Muhurat at a Glance");
  const short = (d: DayResult, i: number) => (d.recommended[i] ? noZero(fmtRange(d.recommended[i].start, d.recommended[i].end, tz)).replace(" to ", " - ") : "-");
  const rows = r.top.map((d, i) => [String(i + 1), `${MONTHS[Number(d.date.slice(5, 7)) - 1].slice(0, 3)} ${Number(d.date.slice(8))}, ${d.date.slice(0, 4)}`, short(d, 0), short(d, 1), short(d, 2)]);
  flow.top += 14;
  flow.table([{ w: 56, center: true }, { w: 96, center: true, bold: true }, { w: 104, center: true }, { w: 104, center: true }, { w: 103, center: true }], ["Priority", "Date", "Shubh Muhurat 1", "Shubh Muhurat 2", "Shubh Muhurat 3"], rows, 9.4, true);
  flow.top += 18;
  const text = "Kindly consult your family Pandit or local priest for additional auspicious Muhurat options, as Muhurat timings are based on sunrise and sunset, which vary from one location to another. While due care has been taken in sharing the above timings considering your place of delivery, it is always advisable to have them reconfirmed locally.";
  const lines = wrapLines(f.body, 10.5, text, CONTENT_W - 44);
  const h = 44 + lines.length * 16 + 18;
  flow.ensure(h + 10);
  const top = flow.top + 18;
  roundRect(flow.page, MARGIN_L, top, CONTENT_W, h - 18, 10, { fill: C.navy });
  roundRect(flow.page, PAGE_W / 2 - 110, top - 18, 220, 36, 18, { fill: C.white, stroke: C.line, sw: 0.8 });
  drawTextC(flow.page, "SHUBH MUHURAT TIMINGS", top - 5, { font: f.bold, size: 10.5, color: C.navy });
  lines.forEach((l, i) => drawTextC(flow.page, l, top + 34 + i * 16, { font: f.body, size: 10.5, color: C.white }));
  flow.top = top + h;
}

export function drawOffers(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
  const page = newPage(doc, f, a);
  marks.push({ title: "Your Name Decides Your Speed in Life", page: doc.getPageCount() });
  pageTitle(page, f, "YOUR NAME DECIDES", "YOUR SPEED IN LIFE");
  const o = input.offers ?? { perfect: { price: 3437, original: 7500 }, blueprint: { price: 5957, original: 15051 } };
  const money = (n: number) => `\u20B9${n.toLocaleString("en-IN")}`;
  const off = (p: { price: number; original: number }) => Math.round((1 - p.price / p.original) * 100);
  const cards = [
    { name: "Perfect Baby Name Report", ...o.perfect, items: ["10+ Numerologically Aligned Name Options", "Already Have a Name? We'll Correct It Too", "Child's Mulank & Bhagyank Analysis", "First Name & Full Name Analysis", "Compound Number Analysis", "Personal Loshu Grid", "First Alphabet Analysis", "PDF Report (50+ Pages)", "Call Consultation Included"] },
    { name: "Complete Baby Blueprint", ...o.blueprint, items: ["Everything in Perfect Baby Name Report", "10+ Extra Numerologically Aligned Names", "Nickname Analysis", "Ideal Career Path Analysis", "Lucky Direction (Feng Shui)", "Lucky Colors Analysis", "Lucky Numbers Analysis"] },
  ];
  const cw = (CONTENT_W - 14) / 2;
  cards.forEach((c, i) => {
    const x = MARGIN_L + i * (cw + 14), top = 158;
    const itemLines = c.items.map((t) => wrapLines(f.body, 9.6, t, cw - 44));
    const h = 118 + itemLines.reduce((s, l) => s + l.length * 13 + 4, 0) + 16;
    roundRect(page, x, top, cw, h, 14, { fill: C.panelLight, stroke: C.line, sw: 0.9 });
    drawPara(page, c.name, x + 12, top + 14, cw - 24, { font: f.heading, size: 13, color: C.navy, lh: 16, align: "center" });
    drawTextC(page, money(c.price), top + 52, { font: f.bold, size: 24, color: C.navy, cx: x + cw / 2 });
    const orig = money(c.original), ow = f.body.widthOfTextAtSize(orig, 11);
    drawTextC(page, orig, top + 84, { font: f.body, size: 11, color: C.muted, cx: x + cw / 2 });
    hLine(page, x + cw / 2 - ow / 2, x + cw / 2 + ow / 2, top + 90, C.muted, 0.8);
    const chip = `GET ${off(c)}% OFF`, chw = f.bold.widthOfTextAtSize(chip, 9) + 20;
    roundRect(page, x + cw / 2 - chw / 2, top + 102, chw, 18, 9, { fill: C.navy });
    drawTextC(page, chip, top + 106, { font: f.bold, size: 9, color: C.white, cx: x + cw / 2 });
    let y = top + 136;
    itemLines.forEach((ls) => {
      drawText(page, "+", x + 14, y, { font: f.bold, size: 9.6, color: C.green });
      ls.forEach((line) => { drawText(page, line, x + 28, y, { font: f.body, size: 9.6 }); y += 13; });
      y += 4;
    });
  });
  const c = input.contact ?? { phone: "9667305577", email: "social@ankshaastra.com", site: "www.ankshaastra.com" };
  drawTextC(page, `To book, message us on WhatsApp: ${c.phone}`, 690, { font: f.bold, size: 11, color: C.navy });
}

export function drawConnect(doc: PDFDocument, f: Fonts, a: Assets, marks: Mark[], input: ReportInput) {
  const page = newPage(doc, f, a);
  marks.push({ title: "Connect With Us", page: doc.getPageCount() });
  pageTitle(page, f, "CONNECT", "WITH US");
  const c = input.contact ?? { phone: "9667305577", email: "social@ankshaastra.com", site: "www.ankshaastra.com" };
  drawTextC(page, "Follow for daily wisdom, tips, and inspiration", 160, { font: f.body, size: 12, color: C.accent });
  const links: [string, string][] = [["Instagram", SOCIAL_LINKS.instagram], ["LinkedIn", SOCIAL_LINKS.linkedin], ["Facebook", SOCIAL_LINKS.facebook], ["YouTube", SOCIAL_LINKS.youtube]];
  links.forEach(([label, url], i) => {
    const x = MARGIN_L + (i % 2) * (CONTENT_W / 2 + 7), top = 196 + Math.floor(i / 2) * 62, w = CONTENT_W / 2 - 7;
    roundRect(page, x, top, w, 46, 12, { fill: C.navy });
    drawTextC(page, label, top + 15, { font: f.bold, size: 13, color: C.white, cx: x + w / 2 });
    linkAnnotation(doc, page, x, top, w, 46, url);
  });
  drawTextC(page, "Share your experience", 360, { font: f.heading, size: 18, color: C.navy });
  drawPara(page, "Your feedback helps others find guidance! If this report has helped you, we would be deeply grateful if you could share your experience. Your review helps others who are seeking authentic guidance find the support they need.", MARGIN_L + 10, 392, CONTENT_W - 20, { font: f.body, size: 11, lh: 16, align: "center" });
  roundRect(page, PAGE_W / 2 - 110, 500, 220, 46, 12, { fill: C.navy });
  drawTextC(page, "Leave a Review", 515, { font: f.bold, size: 13, color: C.white });
  linkAnnotation(doc, page, PAGE_W / 2 - 110, 500, 220, 46, SOCIAL_LINKS.review);
  drawTextC(page, "Stay connected for ongoing guidance & support", 580, { font: f.body, size: 11, color: C.muted });
  drawTextC(page, `${c.phone}  |  ${c.email}`, 602, { font: f.bold, size: 11, color: C.navy });
}

export function drawBackCover(doc: PDFDocument, f: Fonts, a: Assets) {
  const page = newPage(doc, f, a);
  const lw = 230, lh = lw * (a.logo.height / a.logo.width);
  page.drawImage(a.logo, { x: PAGE_W / 2 - lw / 2, y: 841.89 - 300 - lh, width: lw, height: lh });
  ornament(page, 380, PAGE_W / 2, 120);
  drawTextC(page, "Illuminating Lives Through Ancient Wisdom", 400, { font: f.serif, size: 15, color: C.navy });
}

