


// import { isPaidLike } from "@/lib/swar/orderCases";

// /**
//  * Name Correction cases (table name_correction_cases): same idea as the Swar cases, with the statuses of this flow.
//  * "new" -> "names_checked" -> "report_created" -> "report_shared" (the PDF was generated).
//  */
// export type NcStatus = "new" | "names_checked" | "report_created" | "report_shared";
// export const NC_STATUS_ORDER: NcStatus[] = ["new", "names_checked", "report_created", "report_shared"];
// export const NC_STATUS_META: Record<NcStatus, { label: string; badge: string; dot: string }> = {
//   new: { label: "New", badge: "bg-gray-100 text-gray-700 border-gray-300", dot: "bg-gray-400" },
//   names_checked: { label: "Names Checked", badge: "bg-blue-100 text-blue-800 border-blue-300", dot: "bg-blue-500" },
//   report_created: { label: "Report Created", badge: "bg-orange-100 text-orange-800 border-orange-300", dot: "bg-orange-500" },
//   report_shared: { label: "Final Report Shared", badge: "bg-green-100 text-green-800 border-green-300", dot: "bg-green-500" },
// };
// export const ncRank = (s: NcStatus) => NC_STATUS_ORDER.indexOf(s);

// export interface NcHistoryEntry { status: NcStatus; at: string; by: "auto" | "manual" }
// export interface NcCaseRow {
//   id: string;
//   created_at: string;
//   updated_at: string;
//   order_id: string | null;
//   customer_name: string | null;
//   phone: string | null;
//   dob: string | null;
//   package_label: string | null;
//   status: NcStatus;
//   status_history: NcHistoryEntry[];
//   data: Record<string, any>;
// }

// const TABLE = "name_correction_cases";

// /** Automatic changes only move forward; a manual change can set any status. */
// export function resolveNcStatus(current: NcStatus, target: NcStatus, by: "auto" | "manual"): NcStatus {
//   if (by === "manual") return target;
//   return ncRank(target) > ncRank(current) ? target : current;
// }

// export interface NcSaveInput {
//   id?: string | null;
//   orderId?: string | null;
//   customerName: string;
//   phone: string;
//   dob: string;
//   packageLabel?: string;
//   /** Status to move to (forward only). */
//   status?: NcStatus;
//   data: Record<string, any>;
// }

// /** Creates the case, or updates it (found by id, else by order id). Returns the saved row. */
// export async function saveNcCase(client: any, input: NcSaveInput): Promise<NcCaseRow> {
//   let row: NcCaseRow | null = null;
//   if (input.id) {
//     const { data } = await client.from(TABLE).select("*").eq("id", input.id).maybeSingle();
//     row = data;
//   }
//   if (!row && input.orderId) {
//     const { data } = await client.from(TABLE).select("*").eq("order_id", String(input.orderId)).maybeSingle();
//     row = data;
//   }
//   const fields = {
//     customer_name: input.customerName || null,
//     phone: input.phone || null,
//     dob: input.dob || null,
//     package_label: input.packageLabel ?? row?.package_label ?? null,
//     data: { ...(row?.data ?? {}), ...input.data },
//   };
//   if (row) {
//     const next = input.status ? resolveNcStatus(row.status, input.status, "auto") : row.status;
//     const history = next !== row.status ? [...(row.status_history ?? []), { status: next, at: new Date().toISOString(), by: "auto" as const }] : row.status_history ?? [];
//     const { data, error } = await client.from(TABLE).update({ ...fields, status: next, status_history: history }).eq("id", row.id).select("*").single();
//     if (error) throw error;
//     return data as NcCaseRow;
//   }
//   const status = input.status ?? "new";
//   const { data, error } = await client.from(TABLE).insert({
//     ...fields,
//     order_id: input.orderId ? String(input.orderId) : null,
//     status,
//     status_history: [{ status, at: new Date().toISOString(), by: "auto" }],
//   }).select("*").single();
//   if (error) throw error;
//   return data as NcCaseRow;
// }

// export async function setNcStatus(client: any, row: NcCaseRow, target: NcStatus): Promise<NcCaseRow> {
//   const next = resolveNcStatus(row.status, target, "manual");
//   if (next === row.status) return row;
//   const history = [...(row.status_history ?? []), { status: next, at: new Date().toISOString(), by: "manual" as const }];
//   const { data, error } = await client.from(TABLE).update({ status: next, status_history: history }).eq("id", row.id).select("*").single();
//   if (error) throw error;
//   return data as NcCaseRow;
// }

// export async function deleteNcCase(client: any, row: NcCaseRow): Promise<void> {
//   const { error } = await client.from(TABLE).delete().eq("id", row.id);
//   if (error) throw error;
// }

// export async function findNcCaseByOrder(client: any, orderId: string): Promise<NcCaseRow | null> {
//   const { data } = await client.from(TABLE).select("*").eq("order_id", String(orderId)).maybeSingle();
//   return (data as NcCaseRow) ?? null;
// }

// /**
//  * The report PDF was generated: move the linked case to "Final Report Shared". The case is found by the report id the
//  * calculator stored when it created the report. Never throws (the status must not break report generation).
//  */
// export async function markNcCaseReportShared(client: any, link: { reportId?: string | null }): Promise<void> {
//   try {
//     if (!link.reportId) return;
//     const { data: row } = await client.from(TABLE).select("*").filter("data->>reportId", "eq", String(link.reportId)).maybeSingle();
//     if (!row || row.status === "report_shared") return;
//     const history = [...(row.status_history ?? []), { status: "report_shared", at: new Date().toISOString(), by: "auto" }];
//     await client.from(TABLE).update({ status: "report_shared", status_history: history }).eq("id", row.id);
//   } catch (e) {
//     console.warn("[name correction] could not move the case to Final Report Shared:", e);
//   }
// }

// // ---------- reading an order ----------
// const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
// const isoOf = (y: string, m: string | number, d: string | number) => {
//   const mm = Number(m), dd = Number(d);
//   return mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31 ? `${y}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}` : "";
// };
// export const toIsoDate = (v: unknown): string => {
//   if (v && typeof v === "object") {
//     if (Array.isArray(v)) return v.length >= 3 ? (String(v[0]).length === 4 ? isoOf(String(v[0]), v[1], v[2]) : isoOf(String(v[2]), v[1], v[0])) : "";
//     const o = v as Record<string, any>;
//     const pick = (...ks: string[]) => { for (const k of ks) { if (o[k] !== undefined && o[k] !== null && o[k] !== "") return o[k]; } return undefined; };
//     const y = pick("year", "y", "yyyy", "yy"), mo = pick("month", "m", "mm"), d = pick("day", "d", "dd", "date");
//     if (y !== undefined && mo !== undefined && d !== undefined) {
//       const mNum = /^\d+$/.test(String(mo)) ? Number(mo) : MONTHS.indexOf(String(mo).slice(0, 3).toLowerCase()) + 1;
//       return mNum ? isoOf(String(y), mNum, String(d)) : "";
//     }
//     for (const k of ["iso", "value", "date", "dob", "full", "formatted"]) { const r = toIsoDate(o[k]); if (r) return r; }
//     return "";
//   }
//   const s = String(v ?? "").trim();
//   if (!s) return "";
//   let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s);
//   if (m) return isoOf(m[1], m[2], m[3]);
//   m = /^(\d{1,2})[-/.\s](\d{1,2})[-/.\s](\d{4})/.exec(s);
//   if (m) return isoOf(m[3], m[2], m[1]);
//   m = /^(\d{1,2})(?:st|nd|rd|th)?[\s,/-]+([A-Za-z]{3,9})\.?[\s,/-]+(\d{4})/.exec(s);
//   if (m && MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) >= 0) return isoOf(m[3], MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1, m[1]);
//   m = /^([A-Za-z]{3,9})\.?[\s,/-]+(\d{1,2})(?:st|nd|rd|th)?[\s,/-]+(\d{4})/.exec(s);
//   if (m && MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) >= 0) return isoOf(m[3], MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1, m[2]);
//   return "";
// };

// export interface NcOrderDetails {
//   first: string; middle: string; last: string; middleIsFather: boolean; fatherName: string;
//   dob: string; dobRaw: string; gender: string; email: string; phone: string;
// }
// const yes = (v: unknown) => /^(y|yes|true|1)/i.test(String(v ?? "").trim());

// /** Name fields differ between order forms: firstName/lastName, childMiddleName/childLastName, or a single fullName. */
// export function orderNames(s: Record<string, any>): { first: string; middle: string; last: string } {
//   const t = (...v: unknown[]) => v.map((x) => String(x ?? "").trim()).find(Boolean) ?? "";
//   let first = t(s.firstName, s.childFirstName);
//   let middle = t(s.middleName, s.childMiddleName);
//   let last = t(s.lastName, s.childLastName);
//   if (!first) {
//     const words = t(s.fullName, s.childName, s.name).split(/\s+/).filter(Boolean);
//     first = words.shift() ?? "";
//     if (!last && words.length) last = words.pop()!;
//     if (!middle) middle = words.join(" ");
//   }
//   return { first, middle, last };
// }

// /** Customer details of an order, read from its saved form (the Name Correction order form). */
// export function ncOrderDetails(o: Record<string, any>): NcOrderDetails {
//   const meta = (o.metadata ?? {}) as Record<string, any>;
//   const snap = (meta.formSnapshot ?? meta) as Record<string, any>;
//   const s = (snap.person1 ?? snap) as Record<string, any>;   // couple orders: the first person
//   const g = String(s.gender ?? "").toLowerCase();
//   let dob = "", raw = "";
//   const keys = ["dob", "dateOfBirth", "birthDate", "person1Dob", "childDob"];
//   outer: for (const obj of [s, snap, meta]) {
//     if (!obj || typeof obj !== "object") continue;
//     for (const k of keys) { const v = (obj as any)[k]; if (v) { raw = raw || JSON.stringify(v); const iso = toIsoDate(v); if (iso) { dob = iso; break outer; } } }
//     for (const [k, v] of Object.entries(obj)) {
//       if (/dob|birth/i.test(k) && !/time|place|tob|pob/i.test(k) && v) { raw = raw || JSON.stringify(v); const iso = toIsoDate(v); if (iso) { dob = iso; break outer; } }
//     }
//   }
//   return {
//     ...orderNames(s),
//     middleIsFather: yes(s.middleIsFatherName), fatherName: String(s.fatherName ?? "").trim(),
//     dob, dobRaw: raw,
//     gender: /^(f|girl|female)/.test(g) ? "Female" : /^(m|boy|male)/.test(g) ? "Male" : "",
//     email: String(snap.email ?? s.email ?? "").trim(),
//     phone: String(snap.whatsapp ?? s.whatsapp ?? snap.mobile ?? o.customer_phone ?? "").trim(),
//   };
// }

// /** Every paid Name Correction order gets a "New" case automatically (same as the Swar page does for baby orders). */
// export async function syncNcOrdersToCases(client: any): Promise<number> {
//   const { data: orders, error } = await client.from("orders").select("*").order("created_at", { ascending: false }).limit(400);
//   if (error) throw error;
//     const wanted = (orders ?? []).filter((o: any) => (/name.?correction/i.test(String(o.service_title ?? "")) || o.metadata?.reportType === "name_correction") && isPaidLike(o));
//   if (!wanted.length) return 0;
//   const { data: existing } = await client.from(TABLE).select("order_id").in("order_id", wanted.map((o: any) => String(o.id)));
//   const have = new Set((existing ?? []).map((r: any) => String(r.order_id)));
//   const fresh = wanted.filter((o: any) => !have.has(String(o.id)));
//   for (const o of fresh) {
//     const d = ncOrderDetails(o);
//     await client.from(TABLE).insert({
//       order_id: String(o.id),
//       customer_name: o.customer_name || [d.first, d.last].filter(Boolean).join(" ") || null,
//       phone: d.phone || null,
//       dob: d.dob || null,
//       package_label: o.service_title ?? null,
//       status: "new",
//       status_history: [{ status: "new", at: new Date().toISOString(), by: "auto" }],
//       data: { details: d },
//     });
//   }
//   return fresh.length;
// }



import { isPaidLike } from "@/lib/swar/orderCases";

/**
 * Name Correction cases (table name_correction_cases): same idea as the Swar cases, with the statuses of this flow.
 * "new" -> "names_checked" -> "report_created" -> "report_shared" (the PDF was generated).
 */
export type NcStatus = "new" | "names_checked" | "report_created" | "report_shared";
export const NC_STATUS_ORDER: NcStatus[] = ["new", "names_checked", "report_created", "report_shared"];
export const NC_STATUS_META: Record<NcStatus, { label: string; badge: string; dot: string }> = {
  new: { label: "New", badge: "bg-gray-100 text-gray-700 border-gray-300", dot: "bg-gray-400" },
  names_checked: { label: "Names Checked", badge: "bg-blue-100 text-blue-800 border-blue-300", dot: "bg-blue-500" },
  report_created: { label: "Report Created", badge: "bg-orange-100 text-orange-800 border-orange-300", dot: "bg-orange-500" },
  report_shared: { label: "Final Report Shared", badge: "bg-green-100 text-green-800 border-green-300", dot: "bg-green-500" },
};
export const ncRank = (s: NcStatus) => NC_STATUS_ORDER.indexOf(s);

export interface NcHistoryEntry { status: NcStatus; at: string; by: "auto" | "manual" }
export interface NcCaseRow {
  id: string;
  created_at: string;
  updated_at: string;
  order_id: string | null;
  customer_name: string | null;
  phone: string | null;
  dob: string | null;
  package_label: string | null;
  status: NcStatus;
  status_history: NcHistoryEntry[];
  data: Record<string, any>;
}

const TABLE = "name_correction_cases";

/** Automatic changes only move forward; a manual change can set any status. */
export function resolveNcStatus(current: NcStatus, target: NcStatus, by: "auto" | "manual"): NcStatus {
  if (by === "manual") return target;
  return ncRank(target) > ncRank(current) ? target : current;
}

export interface NcSaveInput {
  id?: string | null;
  orderId?: string | null;
  customerName: string;
  phone: string;
  dob: string;
  packageLabel?: string;
  /** Status to move to (forward only). */
  status?: NcStatus;
  data: Record<string, any>;
}

/** Creates the case, or updates it (found by id, else by order id). Returns the saved row. */
export async function saveNcCase(client: any, input: NcSaveInput): Promise<NcCaseRow> {
  let row: NcCaseRow | null = null;
  if (input.id) {
    const { data } = await client.from(TABLE).select("*").eq("id", input.id).maybeSingle();
    row = data;
  }
  if (!row && input.orderId) {
    const { data } = await client.from(TABLE).select("*").eq("order_id", String(input.orderId)).maybeSingle();
    row = data;
  }
  const fields = {
    customer_name: input.customerName || null,
    phone: input.phone || null,
    dob: input.dob || null,
    package_label: input.packageLabel ?? row?.package_label ?? null,
    data: { ...(row?.data ?? {}), ...input.data },
  };
  if (row) {
    const next = input.status ? resolveNcStatus(row.status, input.status, "auto") : row.status;
    const history = next !== row.status ? [...(row.status_history ?? []), { status: next, at: new Date().toISOString(), by: "auto" as const }] : row.status_history ?? [];
    const { data, error } = await client.from(TABLE).update({ ...fields, status: next, status_history: history }).eq("id", row.id).select("*").single();
    if (error) throw error;
    return data as NcCaseRow;
  }
  const status = input.status ?? "new";
  const { data, error } = await client.from(TABLE).insert({
    ...fields,
    order_id: input.orderId ? String(input.orderId) : null,
    status,
    status_history: [{ status, at: new Date().toISOString(), by: "auto" }],
  }).select("*").single();
  if (error) throw error;
  return data as NcCaseRow;
}

export async function setNcStatus(client: any, row: NcCaseRow, target: NcStatus): Promise<NcCaseRow> {
  const next = resolveNcStatus(row.status, target, "manual");
  if (next === row.status) return row;
  const history = [...(row.status_history ?? []), { status: next, at: new Date().toISOString(), by: "manual" as const }];
  const { data, error } = await client.from(TABLE).update({ status: next, status_history: history }).eq("id", row.id).select("*").single();
  if (error) throw error;
  return data as NcCaseRow;
}

export async function deleteNcCase(client: any, row: NcCaseRow): Promise<void> {
  const { error } = await client.from(TABLE).delete().eq("id", row.id);
  if (error) throw error;
}

export async function findNcCaseByOrder(client: any, orderId: string): Promise<NcCaseRow | null> {
  const { data } = await client.from(TABLE).select("*").eq("order_id", String(orderId)).maybeSingle();
  return (data as NcCaseRow) ?? null;
}

/**
 * The report PDF was generated: move the linked case to "Final Report Shared". The case is found by the report id the
 * calculator stored when it created the report. Never throws (the status must not break report generation).
 */
export async function markNcCaseReportShared(client: any, link: { reportId?: string | null }): Promise<void> {
  try {
    if (!link.reportId) return;
    const { data: row } = await client.from(TABLE).select("*").filter("data->>reportId", "eq", String(link.reportId)).maybeSingle();
    if (!row || row.status === "report_shared") return;
    const history = [...(row.status_history ?? []), { status: "report_shared", at: new Date().toISOString(), by: "auto" }];
    await client.from(TABLE).update({ status: "report_shared", status_history: history }).eq("id", row.id);
  } catch (e) {
    console.warn("[name correction] could not move the case to Final Report Shared:", e);
  }
}

// ---------- reading an order ----------
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const isoOf = (y: string, m: string | number, d: string | number) => {
  const mm = Number(m), dd = Number(d);
  return mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31 ? `${y}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}` : "";
};
export const toIsoDate = (v: unknown): string => {
  if (v && typeof v === "object") {
    if (Array.isArray(v)) return v.length >= 3 ? (String(v[0]).length === 4 ? isoOf(String(v[0]), v[1], v[2]) : isoOf(String(v[2]), v[1], v[0])) : "";
    const o = v as Record<string, any>;
    const pick = (...ks: string[]) => { for (const k of ks) { if (o[k] !== undefined && o[k] !== null && o[k] !== "") return o[k]; } return undefined; };
    const y = pick("year", "y", "yyyy", "yy"), mo = pick("month", "m", "mm"), d = pick("day", "d", "dd", "date");
    if (y !== undefined && mo !== undefined && d !== undefined) {
      const mNum = /^\d+$/.test(String(mo)) ? Number(mo) : MONTHS.indexOf(String(mo).slice(0, 3).toLowerCase()) + 1;
      return mNum ? isoOf(String(y), mNum, String(d)) : "";
    }
    for (const k of ["iso", "value", "date", "dob", "full", "formatted"]) { const r = toIsoDate(o[k]); if (r) return r; }
    return "";
  }
  const s = String(v ?? "").trim();
  if (!s) return "";
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s);
  if (m) return isoOf(m[1], m[2], m[3]);
  m = /^(\d{1,2})[-/.\s](\d{1,2})[-/.\s](\d{4})/.exec(s);
  if (m) return isoOf(m[3], m[2], m[1]);
  m = /^(\d{1,2})(?:st|nd|rd|th)?[\s,/-]+([A-Za-z]{3,9})\.?[\s,/-]+(\d{4})/.exec(s);
  if (m && MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) >= 0) return isoOf(m[3], MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1, m[1]);
  m = /^([A-Za-z]{3,9})\.?[\s,/-]+(\d{1,2})(?:st|nd|rd|th)?[\s,/-]+(\d{4})/.exec(s);
  if (m && MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) >= 0) return isoOf(m[3], MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1, m[2]);
  return "";
};

export interface NcOrderDetails {
  first: string; middle: string; last: string; middleIsFather: boolean; fatherName: string;
  dob: string; dobRaw: string; gender: string; email: string; phone: string;
}
const yes = (v: unknown) => /^(y|yes|true|1)/i.test(String(v ?? "").trim());

/** Name fields differ between order forms: firstName/lastName, childMiddleName/childLastName, or a single fullName. */
export function orderNames(s: Record<string, any>): { first: string; middle: string; last: string } {
  const t = (...v: unknown[]) => v.map((x) => String(x ?? "").trim()).find(Boolean) ?? "";
  let first = t(s.firstName, s.childFirstName);
  let middle = t(s.middleName, s.childMiddleName);
  let last = t(s.lastName, s.childLastName);
  if (!first) {
    const words = t(s.fullName, s.childName, s.name).split(/\s+/).filter(Boolean);
    first = words.shift() ?? "";
    if (!last && words.length) last = words.pop()!;
    if (!middle) middle = words.join(" ");
  }
  return { first, middle, last };
}

/** Customer details of an order, read from its saved form (the Name Correction order form). */
export function ncOrderDetails(o: Record<string, any>): NcOrderDetails {
  const meta = (o.metadata ?? {}) as Record<string, any>;
  const snap = (meta.formSnapshot ?? meta) as Record<string, any>;
  const s = (snap.person1 ?? snap) as Record<string, any>;   // couple orders: the first person
  const g = String(s.gender ?? "").toLowerCase();
  let dob = "", raw = "";
  const keys = ["dob", "dateOfBirth", "birthDate", "person1Dob", "childDob"];
  outer: for (const obj of [s, snap, meta]) {
    if (!obj || typeof obj !== "object") continue;
    for (const k of keys) { const v = (obj as any)[k]; if (v) { raw = raw || JSON.stringify(v); const iso = toIsoDate(v); if (iso) { dob = iso; break outer; } } }
    for (const [k, v] of Object.entries(obj)) {
      if (/dob|birth/i.test(k) && !/time|place|tob|pob/i.test(k) && v) { raw = raw || JSON.stringify(v); const iso = toIsoDate(v); if (iso) { dob = iso; break outer; } }
    }
  }
  return {
    ...orderNames(s),
    middleIsFather: yes(s.middleIsFatherName), fatherName: String(s.fatherName ?? s.fatherFullName ?? "").trim(),
    dob, dobRaw: raw,
    gender: /^(f|girl|female)/.test(g) ? "Female" : /^(m|boy|male)/.test(g) ? "Male" : "",
    email: String(snap.email ?? s.email ?? o.customer_email ?? "").trim(),
    phone: String(snap.whatsapp ?? s.whatsapp ?? snap.mobile ?? o.customer_phone ?? "").trim(),
  };
}

/** Every paid Name Correction order gets a "New" case automatically (same as the Swar page does for baby orders). */
export async function syncNcOrdersToCases(client: any): Promise<number> {
  const { data: orders, error } = await client.from("orders").select("*").order("created_at", { ascending: false }).limit(400);
  if (error) throw error;
    const wanted = (orders ?? []).filter((o: any) => (/name.?correction/i.test(String(o.service_title ?? "")) || o.metadata?.reportType === "name_correction") && isPaidLike(o));
  if (!wanted.length) return 0;
  const { data: existing } = await client.from(TABLE).select("order_id").in("order_id", wanted.map((o: any) => String(o.id)));
  const have = new Set((existing ?? []).map((r: any) => String(r.order_id)));
  const fresh = wanted.filter((o: any) => !have.has(String(o.id)));
  for (const o of fresh) {
    const d = ncOrderDetails(o);
    await client.from(TABLE).insert({
      order_id: String(o.id),
      customer_name: o.customer_name || [d.first, d.last].filter(Boolean).join(" ") || null,
      phone: d.phone || null,
      dob: d.dob || null,
      package_label: o.service_title ?? null,
      status: "new",
      status_history: [{ status: "new", at: new Date().toISOString(), by: "auto" }],
      data: { details: d },
    });
  }
  return fresh.length;
}
