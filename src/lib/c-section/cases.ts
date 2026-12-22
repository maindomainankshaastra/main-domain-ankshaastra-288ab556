import { isPaidLike } from "@/lib/swar/orderCases";
import { toIsoDate } from "@/lib/name-correction/cases";

/** C-Section cases (table c_section_cases): same framework as the Name Correction cases. */
export type CsStatus = "new" | "dates_calculated" | "report_created" | "report_shared";
export const CS_STATUS_ORDER: CsStatus[] = ["new", "dates_calculated", "report_created", "report_shared"];
export const CS_STATUS_META: Record<CsStatus, { label: string; badge: string }> = {
  new: { label: "New", badge: "bg-gray-100 text-gray-700 border-gray-300" },
  dates_calculated: { label: "Dates Calculated", badge: "bg-blue-100 text-blue-800 border-blue-300" },
  report_created: { label: "Report Created", badge: "bg-orange-100 text-orange-800 border-orange-300" },
  report_shared: { label: "Final Report Shared", badge: "bg-green-100 text-green-800 border-green-300" },
};

export interface CsCaseRow {
  id: string;
  updated_at: string;
  order_id: string | null;
  customer_name: string | null;
  phone: string | null;
  status: CsStatus;
  /** Calculator form fields, plus pdfUrl once a report exists. */
  data: Record<string, any>;
}

const TABLE = "c_section_cases";

/** Automatic changes only move forward. */
const forward = (current: CsStatus, target: CsStatus) =>
  CS_STATUS_ORDER.indexOf(target) > CS_STATUS_ORDER.indexOf(current) ? target : current;

export async function saveCsCase(client: any, id: string | null, form: Record<string, any>, status: CsStatus): Promise<CsCaseRow> {
  let row: CsCaseRow | null = null;
  if (id) row = (await client.from(TABLE).select("*").eq("id", id).maybeSingle()).data;
  const fields = {
    customer_name: form.mother || row?.customer_name || null,
    phone: form.phone || row?.phone || null,
    data: { ...(row?.data ?? {}), ...form },
    status: row ? forward(row.status, status) : status,
  };
  const q = row ? client.from(TABLE).update(fields).eq("id", row.id) : client.from(TABLE).insert(fields);
  const { data, error } = await q.select("*").single();
  if (error) throw error;
  return data as CsCaseRow;
}

/** Reports saved before cases existed become cases too, so their PDF can still be opened and sent. */
export async function syncCsReports(client: any) {
  const { data: reports, error } = await client.from("c_section_reports").select("*").order("created_at", { ascending: false }).limit(200);
  if (error) throw error;
  const { data: cases, error: e2 } = await client.from(TABLE).select("data").limit(1000);
  if (e2) throw e2;
  const key = (phone: unknown, mother: unknown, start: unknown, end: unknown) =>
    [String(phone ?? "").replace(/\D/g, "").slice(-10), String(mother ?? "").trim().toLowerCase(), start, end].join("|");
  const have = new Set((cases ?? []).map((c: any) => key(c.data?.phone, c.data?.mother, c.data?.start, c.data?.end)));
  for (const r of reports ?? []) {
    const k = key(r.phone, r.mother_name, r.window_start, r.window_end);
    if (have.has(k)) continue; // newest report of the same customer and window wins
    have.add(k);
    const { error: e3 } = await client.from(TABLE).insert({
      customer_name: r.mother_name, phone: r.phone, status: r.whatsapp_sent_at ? "report_shared" : "report_created",
      data: { mother: r.mother_name, father: r.father_name, phone: r.phone ?? "", hospital: r.hospital ?? "", placeText: r.city ?? "", start: r.window_start, end: r.window_end, pdfUrl: r.pdf_url },
    });
    if (e3) throw e3;
  }
}

/** Every key of the order form, lower-cased, nested objects joined: person1.firstName -> "person1firstname". */
function flatten(obj: any, prefix = "", out: Record<string, unknown> = {}) {
  for (const [k, v] of Object.entries(obj ?? {})) {
    const key = prefix + k.toLowerCase().replace(/[^a-z0-9]/g, "");
    out[key] = v;
    if (v && typeof v === "object" && !Array.isArray(v)) flatten(v, key, out);
  }
  return out;
}

/** Form fields of an order. Anything the order does not have stays empty. */
export function csOrderForm(o: Record<string, any>) {
  const meta = o.metadata ?? {};
  const f = flatten({ ...meta, ...(meta.formSnapshot ?? {}) });
  const text = (...keys: string[]) => keys.map((k) => f[k]).filter((v) => typeof v === "string" || typeof v === "number").map((v) => String(v).trim()).find(Boolean) ?? "";
  const date = (...keys: string[]) => keys.map((k) => toIsoDate(f[k])).find(Boolean) ?? "";
  return {
    mother: text("mothername", "motherfullname", "mothersname"),
    motherDob: date("motherdob", "motherdateofbirth", "mothersdob"),
    father: text("fathername", "fatherfullname", "fathersname"),
    fatherDob: date("fatherdob", "fatherdateofbirth", "fathersdob"),
    phone: text("whatsapp", "whatsappnumber", "mobile", "phone", "contact") || String(o.customer_phone ?? ""),
    hospital: text("hospitalname", "hospital"),
    placeText: text("hospitalcity", "deliverycity", "city"),
    start: date("deliverywindowfrom", "windowstart", "startdate", "deliveryfrom", "fromdate"),
    end: date("deliverywindowto", "windowend", "enddate", "deliveryto", "todate"),
  };
}

/** Every paid C-Section order gets a "New" case. Returns how many were added. */
export async function syncCsOrders(client: any): Promise<number> {
  const { data: orders, error } = await client.from("orders").select("*").order("created_at", { ascending: false }).limit(400);
  if (error) throw error;
    const wanted = (orders ?? []).filter((o: any) => (/c[\s-]?section/i.test(String(o.service_title ?? "")) || o.metadata?.reportType === "c_section") && isPaidLike(o));
  if (!wanted.length) return 0;
  const { data: existing, error: e2 } = await client.from(TABLE).select("order_id").in("order_id", wanted.map((o: any) => String(o.id)));
  if (e2) throw e2;
  const have = new Set((existing ?? []).map((r: any) => String(r.order_id)));
  let added = 0;
  for (const o of wanted.filter((x: any) => !have.has(String(x.id)))) {
    const form = csOrderForm(o);
    const { error: e3 } = await client.from(TABLE).insert({
      order_id: String(o.id), customer_name: form.mother || o.customer_name || null,
      phone: form.phone || null, status: "new", data: form,
    });
    if (!e3) added++;
    else if (e3.code !== "23505") throw e3; // 23505: already added by another tab
  }
  return added;
}
