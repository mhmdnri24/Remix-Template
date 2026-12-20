import { Breadcrumb, UiKitShowcase } from "~/components/horizon-ui-kit";
import { useState } from "react";
import { themeQuartz, type ColDef } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import "~/lib/ag-grid"; // pastikan ModuleRegistry dijalankan
import PurchaseRequisitionsPage from "~/components/manual/PurchaseRequisitionsPage";

export { loader } from "./index.server";
export function meta() {
  return [{ title: "Home" }];
}

export default function Home() {   
  return (
    <div className="hz-root space-y-10">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Components" },
            { label: "UI Kit" },
          ]}
        />
        <h1 className="text-3xl font-bold m-0 mt-2">UI Kit - Horizon Style</h1>
        <p className="text-[#556b82] mt-1">
          Komponen konten standar SAP Fiori Horizon tanpa layout shell/sidebar.
          Primary color <code className="k">#0070F2</code>.
        </p>
      </div>

      <div className="h-[50vh]  overflow-hidden">
        <PurchaseRequisitionsPage />
      </div>
    </div>
  );
}
