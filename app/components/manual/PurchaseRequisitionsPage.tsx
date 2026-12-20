import { useState } from "react";
import { useLoaderData } from "react-router";
 import { FioriPurchaseRequisitionsGrid, type PurchaseRequisitionRow } from "./FioriPurchaseRequisitionsGrid";
 

type LoaderData = {
  rows: PurchaseRequisitionRow[];
  totalCount: number;
};
 const FALLBACK_ROWS: PurchaseRequisitionRow[] = [
  {
    id: "1",
    prNumber: "10000007",
    itemNumber: 10,
    materialId: "Trial car Punya ASEP",
    materialGroup: "Vehicles (YBFA07)",
    mrpController: "",
    quantity: 1,
    uom: "PC",
    totalValue: 150000.0,
    currency: "USD",
  },
  {
    id: "2",
    prNumber: "10000038",
    itemNumber: 10,
    materialId: "BKR-800 Frame (Aluminum) (TR-RM-R800-01)",
    materialGroup: "Frame Trial (ZTRFRAME)",
    mrpController: "Fiori MRP Contr 3",
    quantity: 20,
    uom: "PC",
    totalValue: 2917.4,
    currency: "USD",
  },
  {
    id: "3",
    prNumber: "10000039",
    itemNumber: 10,
    materialId: "BKR-800 Frame (Aluminum) (TR-RM-R800-01)",
    materialGroup: "Frame Trial (ZTRFRAME)",
    mrpController: "MRP Controller 002",
    quantity: 10,
    uom: "PC",
    totalValue: 1458.7,
    currency: "USD",
  },
  {
    id: "4",
    prNumber: "10000089",
    itemNumber: 10,
    materialId: "Bike Frame Set T (MZ-RM-BF01T)",
    materialGroup: "Raw Materials (L002)",
    mrpController: "MRP Controller 001",
    quantity: 10,
    uom: "PC",
    totalValue: 1300.0,
    currency: "USD",
  },
  {
    id: "5",
    prNumber: "10000091",
    itemNumber: 10,
    materialId: "Forklift Base Combustion Model (SF-FL-COMB)",
    materialGroup: "Semi-Finished Goods (L003)",
    mrpController: "MRP Controller 001",
    quantity: 1,
    uom: "PC",
    totalValue: 3100.0,
    currency: "USD",
  },
];

export async function loader(): Promise<LoaderData> {
  return {
    rows: FALLBACK_ROWS,
    totalCount: 586,
  };
}

export default function PurchaseRequisitionsPage() {
  const loaderData = useLoaderData<typeof loader>() as LoaderData | null | undefined;
  const rows = loaderData?.rows ?? FALLBACK_ROWS;
  const totalCount = loaderData?.totalCount ?? rows.length;

  const [selectedInfo, setSelectedInfo] = useState<string | null>(null);

  return (
    <div className="flex h-[calc(100vh-44px)] w-full flex-col gap-3 p-4">
      {selectedInfo && (
        <div className="flex items-center justify-between rounded-lg border border-[#a5d7fe] bg-[#e1f4ff] px-3 py-2 text-sm text-[#02507a]">
          <span>{selectedInfo}</span>
          <button
            type="button"
            className="font-semibold hover:underline"
            onClick={() => setSelectedInfo(null)}
          >
            Tutup
          </button>
        </div>
      )}

      <div className="min-h-0 flex-1 w-full">
        <FioriPurchaseRequisitionsGrid
          rows={rows}
          totalCount={totalCount}
          variantName="Standard"
          onSelectPr={(row) => setSelectedInfo(`Buka detail PR ${row.prNumber}`)}
          onCreateContract={(selected) =>
            setSelectedInfo(`Create Contract: ${selected.map((r) => r.prNumber).join(", ")}`)
          }
          onCreatePo={(selected) =>
            setSelectedInfo(`Create PO: ${selected.map((r) => r.prNumber).join(", ")}`)
          }
          onCreateRfq={(selected) =>
            setSelectedInfo(`Create RFQ: ${selected.map((r) => r.prNumber).join(", ")}`)
          }
          onRowDrilldown={(row) => setSelectedInfo(`Drilldown: ${row.materialId}`)}
        />
      </div>
    </div>
  );
}