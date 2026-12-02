import { useState } from "react";
import InvoicesModule from "./InvoicesModule";
import ShopHeldOrdersPanel from "@/components/admin/ShopHeldOrdersPanel";
import { SHOP_SOURCE } from "@/lib/connected-sites";

/** Admin > Shop Invoices — same Invoice Manager, pinned to the Shopify store (series S26-27/0001…). */
export default function ShopInvoicesModule() {
  // Remounting the list after held orders get their invoices makes the new rows show up immediately.
  const [refreshKey, setRefreshKey] = useState(0);
  return (
    <>
      <ShopHeldOrdersPanel onDone={() => setRefreshKey((k) => k + 1)} />
      <InvoicesModule key={refreshKey} lockedSite={SHOP_SOURCE} title="Shop Invoices" />
    </>
  );
}
