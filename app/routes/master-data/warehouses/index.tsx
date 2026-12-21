import { useEffect, useRef, useState } from "react";
import { useFetcher, useLoaderData, useNavigate } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import {
  Dialog,
  ToastContainer,
} from "~/components/horizon-ui-kit/components/Overlay";
import { db } from "../../../../src/prisma/db";
import { WarehouseGrid } from "./components/WarehouseGrid";
import type { WarehouseRow, WarehouseType } from "./types/warehouse.types";

const p = db.orm.public;

// ============================================================
// LOADER
// ============================================================

export async function loader() {
  const company = await p.Company.where({}).first();

  if (!company) {
    return {
      rows: [] as WarehouseRow[],
      totalCount: 0,
      company: null,
    };
  }

  const [branches, warehouses] = await Promise.all([
    p.Branch.where({ companyId: company.id }).all(),
    p.Warehouse.where({}).all(),
  ]);

  // Warehouse tidak punya companyId, jadi scope lewat branch milik company
  const branchNameById = new Map(
    branches.map((branch) => [
      branch.id,
      `${branch.branchCode} - ${branch.branchName}`,
    ]),
  );

  const rows: WarehouseRow[] = warehouses
    .filter((warehouse) => branchNameById.has(warehouse.branchId))
    .map((warehouse) => ({
      id: warehouse.id,
      warehouseCode: warehouse.warehouseCode,
      warehouseName: warehouse.warehouseName,
      warehouseType: warehouse.warehouseType as WarehouseType,
      branchId: warehouse.branchId,
      branchName: branchNameById.get(warehouse.branchId) ?? "-",
      description: warehouse.description ?? null,
      isActive: warehouse.isActive,
    }));

  return {
    rows,
    totalCount: rows.length,
    company,
  };
}

// ============================================================
// ACTION (DELETE)
// ============================================================

const deleteSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "No warehouse selected."),
});

/**
 * Mengembalikan daftar modul yang masih memakai warehouse ini.
 * Kosong = aman dihapus.
 */
async function findWarehouseUsage(warehouseId: string): Promise<string[]> {
  const checks: Array<[string, Promise<unknown>]> = [
    ["Locations", p.WarehouseLocation.where({ warehouseId }).first()],
    ["Item Warehouses", p.ItemWarehouse.where({ warehouseId }).first()],
    ["Cost Balances", p.InventoryCostBalance.where({ warehouseId }).first()],
    [
      "Cost Transactions",
      p.InventoryCostTransaction.where({ warehouseId }).first(),
    ],
    ["User Roles", p.UserRole.where({ warehouseId }).first()],
    [
      "Account Determination Rules",
      p.AccountDeterminationRule.where({ warehouseId }).first(),
    ],
  ];

  const results = await Promise.all(checks.map(([, query]) => query));

  return checks
    .filter((_, index) => Boolean(results[index]))
    .map(([label]) => label);
}

export async function action({ request }: { request: Request }) {
  const formData = await request.formData();
  const intent = String(formData.get("intent") ?? "");

  if (intent !== "delete") {
    return { success: false, message: "Unknown action." };
  }

  const parsed = deleteSchema.safeParse({
    ids: formData.getAll("ids").map(String),
  });

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Invalid request.",
    };
  }

  const company = await p.Company.where({}).first();

  if (!company) {
    return { success: false, message: "Company has not been configured." };
  }

  const branches = await p.Branch.where({ companyId: company.id }).all();
  const companyBranchIds = new Set(branches.map((branch) => branch.id));

  let deleted = 0;
  const blocked: string[] = [];

  for (const id of parsed.data.ids) {
    const warehouse = await p.Warehouse.where({ id }).first();

    // Hanya warehouse milik branch di company ini
    if (!warehouse || !companyBranchIds.has(warehouse.branchId)) continue;

    const usage = await findWarehouseUsage(id);

    if (usage.length > 0) {
      blocked.push(`${warehouse.warehouseCode} (used by ${usage.join(", ")})`);
      continue;
    }

    await p.Warehouse.where({ id }).deleteFirst();

    deleted += 1;
  }

  if (deleted === 0 && blocked.length === 0) {
    return { success: false, message: "Warehouse not found." };
  }

  if (deleted === 0) {
    return {
      success: false,
      message: `Cannot delete: ${blocked.join("; ")}. Set the warehouse to Inactive instead.`,
    };
  }

  const deletedText =
    deleted === 1
      ? "Warehouse successfully deleted."
      : `${deleted} warehouses successfully deleted.`;

  return {
    success: true,
    message:
      blocked.length > 0
        ? `${deletedText} Skipped: ${blocked.join("; ")}.`
        : deletedText,
  };
}

// ============================================================
// META
// ============================================================

export function meta() {
  return [{ title: "Warehouses | Master Data" }];
}

// ============================================================
// COMPONENT
// ============================================================

type ToastMessage = { id: number; text: string };

export default function WarehousesRoute() {
  const navigate = useNavigate();
  const { rows, totalCount, company } = useLoaderData<typeof loader>();

  const fetcher = useFetcher<typeof action>();
  const isDeleting = fetcher.state !== "idle";

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingDelete, setPendingDelete] = useState<WarehouseRow[]>([]);
  const [gridKey, setGridKey] = useState(0);

  const dialogOpen = pendingDelete.length > 0;
  const lastDataRef = useRef<typeof fetcher.data>(undefined);

  useEffect(() => {
    const data = fetcher.data;

    if (!data || lastDataRef.current === data) return;
    lastDataRef.current = data;

    setPendingDelete([]);

    // remount grid supaya seleksi checkbox ter-reset
    setGridKey((key) => key + 1);

    const id = Date.now();
    setToasts((previous) => [...previous, { id, text: data.message }]);

    // pesan "blocked" lebih panjang, beri waktu baca lebih lama
    const timeout = setTimeout(
      () => {
        setToasts((previous) => previous.filter((toast) => toast.id !== id));
      },
      data.success ? 2400 : 5000,
    );

    return () => clearTimeout(timeout);
  }, [fetcher.data]);

  const confirmDelete = () => {
    if (isDeleting || pendingDelete.length === 0) return;

    const formData = new FormData();
    formData.set("intent", "delete");
    pendingDelete.forEach((row) => formData.append("ids", row.id));

    fetcher.submit(formData, { method: "post" });
  };

  const previewRows = pendingDelete.slice(0, 5);
  const remaining = pendingDelete.length - previewRows.length;

  return (
    <div className="hz-root space-y-6">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Master Data" },
            { label: "Warehouses" },
          ]}
        />

        <h1 className="mt-2 text-3xl font-bold">Warehouses</h1>

        <p className="mt-1 text-[#556b82]">
          Maintain warehouses for each branch.
        </p>
      </div>

      {!company ? (
        <div className="rounded-lg border border-[#e5e8eb] bg-white p-5 text-sm text-[#556b82]">
          Company information has not been configured. Please configure Company
          Master first.
        </div>
      ) : (
        <div className="h-[50vh] min-h-[400px]">
          <WarehouseGrid
            key={gridKey}
            rows={rows}
            totalCount={totalCount}
            onCreate={() => navigate("/master-data/warehouses/new")}
            onEdit={(row) => navigate(`/master-data/warehouses/${row.id}`)}
            onDelete={(selected) => setPendingDelete(selected)}
            onRefresh={() => navigate(".", { replace: true })}
          />
        </div>
      )}

      <Dialog
        open={dialogOpen}
        title="Delete Warehouse"
        onClose={() => {
          if (!isDeleting) setPendingDelete([]);
        }}
        onConfirm={confirmDelete}
      >
        <div className="space-y-3">
          <p>
            {pendingDelete.length === 1
              ? "Are you sure you want to delete this warehouse?"
              : `Are you sure you want to delete ${pendingDelete.length} warehouses?`}
          </p>

          <ul className="list-disc space-y-1 pl-5 text-sm text-[#556b82]">
            {previewRows.map((row) => (
              <li key={row.id}>
                <b className="text-[#1d2d3e]">{row.warehouseCode}</b> -{" "}
                {row.warehouseName}
              </li>
            ))}
            {remaining > 0 && <li>and {remaining} more...</li>}
          </ul>

          <p className="text-sm text-[#aa0808]">
            {isDeleting ? "Deleting..." : "This action cannot be undone."}
          </p>
        </div>
      </Dialog>

      <ToastContainer messages={toasts} />
    </div>
  );
}