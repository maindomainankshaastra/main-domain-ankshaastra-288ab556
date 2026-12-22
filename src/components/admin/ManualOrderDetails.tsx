import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type ReportType = "" | "swar" | "name_correction" | "c_section";

/** [key saved on the order (same as the website form), label, input type or choices] */
type Field = [string, string, ("text" | "date" | "time" | string[])?];
const YES_NO = ["yes", "no"];
const RELATION = ["good", "neutral", "challenging"];

const FIELDS: Record<Exclude<ReportType, "">, Field[]> = {
  swar: [
    ["childDob", "Child's date of birth", "date"], ["timeOfBirth", "Time of birth", "time"], ["placeOfBirth", "Place of birth"],
    ["gender", "Gender", ["male", "female"]], ["childMiddleName", "Middle name"], ["fatherFirstNameAsMiddleName", "Middle name is father's name?", YES_NO],
    ["childLastName", "Surname"], ["fatherName", "Father's name"], ["motherName", "Mother's name"], ["nameOptions", "Name preferences / notes"],
  ],
  name_correction: [
    ["firstName", "First name"], ["middleName", "Middle name"], ["lastName", "Last name"],
    ["middleIsFatherName", "Middle name is father's name?", YES_NO], ["lastNameChangeOk", "Surname change OK?", YES_NO],
    ["dob", "Date of birth", "date"], ["tob", "Time of birth", "time"], ["pob", "Place of birth"], ["gender", "Gender", ["male", "female"]],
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

export function reportTypeFor(serviceTitle: string): ReportType {
  if (/c[\s-]?section/i.test(serviceTitle)) return "c_section";
  if (/name.?correction/i.test(serviceTitle)) return "name_correction";
  if (/baby.?name|blueprint|swar/i.test(serviceTitle)) return "swar";
  return "";
}

/** What is saved on the order: empty values dropped. */
export function orderDetails(type: ReportType, values: Record<string, string>) {
  if (!type) return undefined;
  const out: Record<string, string> = {};
  for (const [key] of FIELDS[type]) {
    const v = (values[key] ?? "").trim();
    if (v) out[key] = key === "nameOptions" ? `[NOTES: ${v}]` : v;
  }
  return out;
}

const selectClass = "h-10 w-full rounded-md border bg-background px-3 text-sm";

export function ManualOrderDetails({ type, onType, values, onChange }: {
  type: ReportType; onType: (t: ReportType) => void;
  values: Record<string, string>; onChange: (v: Record<string, string>) => void;
}) {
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
          {FIELDS[type].map(([key, label, kind = "text"]) => (
            <div key={key} className="space-y-1.5">
              <Label htmlFor={`inv-d-${key}`}>{label}</Label>
              {Array.isArray(kind) ? (
                <select id={`inv-d-${key}`} className={selectClass} value={values[key] ?? ""} onChange={(e) => onChange({ ...values, [key]: e.target.value })}>
                  <option value="">Select</option>
                  {kind.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              ) : (
                <Input id={`inv-d-${key}`} type={kind} value={values[key] ?? ""} onChange={(e) => onChange({ ...values, [key]: e.target.value })} />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
