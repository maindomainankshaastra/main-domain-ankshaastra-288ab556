
// import { useState } from "react";
// import { cn } from "@/lib/utils";
// import GstReportsModule from "./GstReportsModule";
// import ShopGstReportsModule from "./ShopGstReportsModule";

// const TABS = [
//   { key: "all", label: "Service" },
//   { key: "shop", label: "Shopify" },
// ];

// export default function GstReportsHub() {
//   const [tab, setTab] = useState("all");
//   return (
//     <div>
//       <div role="tablist" className="mb-4 flex flex-wrap gap-3">
//         {TABS.map((t) => (
//           <button
//             key={t.key}
//             type="button"
//             role="tab"
//             aria-selected={tab === t.key}
//             onClick={() => setTab(t.key)}
//             className={cn(
//               "rounded-lg border px-6 py-2 text-sm font-medium transition-colors",
//               tab === t.key
//                 ? "border-primary bg-background text-primary shadow-sm"
//                 : "border-border bg-muted/40 text-muted-foreground hover:text-foreground",
//             )}
//           >
//             {t.label}
//           </button>
//         ))}
//       </div>
//       {tab === "shop" ? <ShopGstReportsModule key="shop" /> : <GstReportsModule key="all" />}
//     </div>
//   );
// }


import { useState } from "react";
import { cn } from "@/lib/utils";
import GstReportsModule from "./GstReportsModule";
import { SERVICES_SCOPE, SHOP_SOURCE } from "@/lib/connected-sites";

const TABS = [
  { key: "service", label: "Service" },
  { key: "shop", label: "Shopify" },
  { key: "combined", label: "Combined" },
];

/**
 * Admin > GSTR Reports.
 * - Service:  every site except the Shopify shop (review / export only)
 * - Shopify:  shop.ankshaastra.com only (review / export only)
 * - Combined: Service + Shopify together = the one GSTR-1 filed for the GSTIN
 *             (Mark Ready / Mark Filed live here)
 */
export default function GstReportsHub() {
  const [tab, setTab] = useState("service");
  return (
    <div>
      <div role="tablist" className="mb-4 flex flex-wrap gap-3">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "rounded-lg border px-6 py-2 text-sm font-medium transition-colors",
              tab === t.key
                ? "border-primary bg-background text-primary shadow-sm"
                : "border-border bg-muted/40 text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "shop" ? (
        <GstReportsModule key="shop" site={SHOP_SOURCE} title="Shopify GST & GSTR-1 Reports" />
      ) : tab === "combined" ? (
        <GstReportsModule key="combined" title="Combined GST & GSTR-1 Reports (Service + Shopify)" />
      ) : (
        <GstReportsModule key="service" site={SERVICES_SCOPE} title="Service GST & GSTR-1 Reports" />
      )}
    </div>
  );
}
