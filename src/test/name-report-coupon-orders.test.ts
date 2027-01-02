import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ create: vi.fn(), insert: vi.fn(), lookup: vi.fn() }));
vi.mock("razorpay", () => ({ default: class { orders = { create: mocks.create }; } }));
vi.mock("../../server/lib/supabase-admin.js", () => ({ getSupabaseAdmin: () => ({ from: (table: string) => {
  if (table === "services") {
    const q: any = { select: () => q, limit: () => q, eq: () => q, ilike: () => q, maybeSingle: mocks.lookup };
    return q;
  }
  return { insert: (row: unknown) => { mocks.insert(row); return { select: () => ({ single: async () => ({ data: { id: "test-order" }, error: null }) }) }; } };
} }) }));
import handler from "../../server/handlers/create-order";
function response() { const r: any = { code: 0, body: null }; r.status = (n: number) => { r.code = n; return { json: (body: unknown) => { r.body = body; }, end: () => {} }; }; return r; }
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("RAZORPAY_KEY_ID", "test-only");
  vi.stubEnv("RAZORPAY_KEY_SECRET", "test-only");
  mocks.lookup.mockResolvedValue({ data: { id: "service", title: "Name Check", price: 827, is_active: true }, error: null });
  mocks.create.mockImplementation(async (order: any) => ({ id: "test-rzp-order", ...order }));
});
describe("coupon order validation", () => {
  it("charges automatic NEWYEAR10 from the trusted price even if the browser sends ₹1", async () => {
    const res = response(); await handler({ method: "POST", body: { serviceTitle: "Name Check", amount: 1 } }, res);
    expect(res.code).toBe(200); expect(res.body.amount).toBe(74430);
    expect(mocks.insert.mock.calls[0][0].total_amount).toBe(744.3);
    expect(mocks.insert.mock.calls[0][0].metadata.coupon.code).toBe("NEWYEAR10");
  });
  it("charges MAGIC50 once, ignoring a forged browser amount and discount", async () => {
    const res = response(); await handler({ method: "POST", body: { serviceTitle: "Name Check", amount: 0.01, couponCode: "MAGIC50", metadata: { coupon: { discount: 827 } } } }, res);
    expect(res.code).toBe(200); expect(res.body.amount).toBe(41350);
    expect(mocks.insert.mock.calls[0][0].metadata.coupon.discount).toBe(413.5);
  });
  it.each([{ code: ["MAGIC50", "NEWYEAR10"] }, { code: "MAGIC50,NEWYEAR10" }, { code: "INVALID" }])("rejects invalid or combined coupon $code before creating any payment", async ({ code }) => {
    const res = response(); await handler({ method: "POST", body: { serviceTitle: "Name Check", amount: 827, couponCode: code } }, res);
    expect(res.code).toBe(400); expect(res.body.error).toMatch(/coupon/i); expect(mocks.create).not.toHaveBeenCalled(); expect(mocks.insert).not.toHaveBeenCalled();
  });
});
