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
            { label: "Purchase Requisitions", to: "/purchase-requisitions" },
           
          ]}
        />
        <h1 className="text-3xl font-bold m-0 mt-2">Purchase Requisitions</h1>
        <p className="text-[#556b82] mt-1">
          Halaman ini menampilkan daftar Purchase Requisitions yang dapat diakses oleh pengguna. Anda dapat melakukan tindakan seperti membuat kontrak, purchase order, atau RFQ berdasarkan PR yang dipilih.
        </p>
      </div>

      <div className="h-[50vh]  overflow-hidden">
        <PurchaseRequisitionsPage />
      </div>
    </div>
  );
}
