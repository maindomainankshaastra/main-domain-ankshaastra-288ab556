import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type ReportType = "" | "swar" | "name_correction" | "c_section";
type Kind = "text" | "date" | "time" | "styles" | string[];
/** [key saved on the order (same as the website form), label, kind] */
type Field = [string, string, Kind?];
/** Invoice fields that are also asked by a report form, so they are typed only once. */
export type Billing = { name: string; city: string; state: string; pincode: string };

const YES_NO = ["yes", "no"];
const GENDER = ["male", "female"];
const RELATION = ["good", "neutral", "challenging"];
const STYLES = ["Modern/Contemporary", "Traditional/Classical", "Sanskrit/Vedic", "Mythological/Diety Connected", "International/GenBeta Style", "Regional/Marathi", "Mix of All"];

const FIELDS: Record<Exclude<ReportType, "">, Field[]> = {
  // same order as the Perfect Baby Name form on empower.ankshaastra.com
  swar: [
    ["fatherFullName", "Father's full name"], ["parentsProfession", "Parent's occupation"],
    ["childDob", "Child's date of birth", "date"], ["timeOfBirth", "Exact time of birth", "time"],
    ["placeOfBirth", "Child's city of birth"], ["state", "Child's state of birth"], ["pinCode", "Child's birth pincode"],
    ["gender", "Gender", GENDER], ["childMiddleName", "Child's middle name"],
    ["fatherFirstNameAsMiddleName", "Father's first name used as middle name?", YES_NO],
    ["childLastName", "Child's last name"], ["lastNameSpellingChangeOk", "OK to change last name spelling?", YES_NO],
    ["nameStyles", "Preferred name style (up to 2)", "styles"], ["nameOptions", "Name options / any specific letter"],
    ["additionalNotes", "Additional notes"],
  ],
  name_correction: [
    ["firstName", "First name"], ["middleName", "Middle name"], ["lastName", "Last name"],
    ["middleIsFatherName", "Middle name is father's name?", YES_NO], ["lastNameChangeOk", "Surname change OK?", YES_NO],
    ["dob", "Date of birth", "date"], ["tob", "Time of birth", "time"], ["pob", "Place of birth"], ["gender", "Gender", GENDER],
    ["fatherName", "Father's name"], ["motherName", "Mother's name"], ["spouseName", "Spouse's name"],
    ["relationFather", "Relation with father", RELATION], ["relationMother", "Relation with mother", RELATION],
    ["relationSpouse", "Relation with spouse", [...RELATION, "na"]], ["profession", "Profession"], ["reason", "Reason for correction"],
  ],
  c_section: [
    ["motherName", "Mother's name"], ["motherDob", "Mother's date of birth", "date"],
    ["fatherName", "Father's name"], ["fatherDob", "Father's date of birth", "date"],
    ["hospitalName", "Hospital name"], ["hospitalCity", "Hospital city"],
    ["deliveryFrom", "Delivery window: from", "date"], ["deliveryTo", "Delivery window: to", "date"],
  ],
};

/** report field -> invoice field that holds the same thing */
const SAME: Record<string, keyof Billing> = { placeOfBirth: "city", state: "state", pinCode: "pincode", pob: "city", hospitalCity: "city", fatherFullName: "name" };
/** typing these in the report details also fills the invoice field */
const FILLS: Record<string, "name" | "city"> = { fatherFullName: "name", placeOfBirth: "city", pob: "city", hospitalCity: "city" };

/** "ram singh" -> "Ram Singh" */
export const titleCase = (v: string) => v.replace(/(^|\s)(\p{Ll})/gu, (_, gap, letter) => gap + letter.toUpperCase());
const cap = (v: string) => v.charAt(0).toUpperCase() + v.slice(1);

export function reportTypeFor(serviceTitle: string): ReportType {
  if (/c[\s-]?section/i.test(serviceTitle)) return "c_section";
  if (/name.?correction/i.test(serviceTitle)) return "name_correction";
  if (/baby.?name|blueprint|swar/i.test(serviceTitle)) return "swar";
  return "";
}

const valueOf = (key: string, values: Record<string, string>, billing: Billing) =>
  values[key] ?? (SAME[key] ? billing[SAME[key]] : "");

/** What is saved on the order, in the website's format. Empty values are dropped. */
export function orderDetails(type: ReportType, values: Record<string, string>, billing: Billing) {
  if (!type) return undefined;
  const out: Record<string, string> = {};
  for (const [key, , kind] of FIELDS[type]) {
    let v = valueOf(key, values, billing).trim();
    if (!v) continue;
    if (kind === "time" && type === "swar") { // website saves "03:59 PM"
      const [h, m] = v.split(":").map(Number);
      v = `${String(h % 12 || 12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
    }
    out[key] = v;
  }
  if (type === "swar") { // the website keeps style and notes inside nameOptions
    const extra = [out.nameStyles && `[NAME STYLE: ${out.nameStyles.split("|").join(", ")}]`, out.additionalNotes && `[NOTES: ${out.additionalNotes}]`];
    const merged = [out.nameOptions, ...extra].filter(Boolean).join(" ");
    if (merged) out.nameOptions = merged;
    delete out.nameStyles; delete out.additionalNotes;
  }
  return out;
}

const selectClass = "h-10 w-full rounded-md border bg-background px-3 text-sm";

export function ManualOrderDetails({ type, onType, values, onChange, billing, onBilling }: {
  type: ReportType; onType: (t: ReportType) => void;
  values: Record<string, string>; onChange: (v: Record<string, string>) => void;
  billing: Billing; onBilling: (field: "name" | "city", value: string) => void;
}) {
  const set = (key: string, v: string) => {
    const field = FILLS[key];
    // copy to the invoice field only while it is empty or still holds our copy
    if (field && (!billing[field] || billing[field] === values[key])) onBilling(field, v);
    onChange({ ...values, [key]: v });
  };
  return (
    <div className="space-y-3 rounded-md border p-3">
      <div className="space-y-1.5">
        <Label htmlFor="inv-report-type">Report details (creates a new case automatically)</Label>
        <select id="inv-report-type" className={selectClass} value={type} onChange={(e) => onType(e.target.value as ReportType)}>
          <option value="">Not a report service</option>
          <option value="swar">Swar &amp; Names</option>
          <option value="name_correction">Name Correction</option>
          <option value="c_section">C-Section</option>
        </select>
      </div>
      {type && (
        <div className="grid grid-cols-2 gap-3">
          {FIELDS[type].map(([key, label, kind = "text"]) => {
            const value = valueOf(key, values, billing);
            const id = `inv-d-${key}`;
            const picked = value ? value.split("|") : [];
            return (
              <div key={key} className={kind === "styles" ? "col-span-2 space-y-1.5" : "space-y-1.5"}>
                <Label htmlFor={id}>{label}</Label>
                {kind === "styles" ? (
                  <div className="grid grid-cols-2 gap-1 text-sm">
                    {STYLES.map((s) => (
                      <label key={s} className="flex items-center gap-2">
                        <input type="checkbox" checked={picked.includes(s)} disabled={!picked.includes(s) && picked.length >= 2}
                          onChange={(e) => set(key, (e.target.checked ? [...picked, s] : picked.filter((p) => p !== s)).join("|"))} />
                        {s}
                      </label>
                    ))}
                  </div>
                ) : Array.isArray(kind) ? (
                  <select id={id} className={selectClass} value={value} onChange={(e) => set(key, e.target.value)}>
                    <option value="">Select</option>
                    {kind.map((o) => <option key={o} value={o}>{o === "na" ? "NA" : cap(o)}</option>)}
                  </select>
                ) : (
                  <Input id={id} type={kind} value={value} onChange={(e) => set(key, kind === "text" ? titleCase(e.target.value) : e.target.value)} />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
