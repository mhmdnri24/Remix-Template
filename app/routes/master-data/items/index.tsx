import { useEffect, useRef, useState } from "react";
import { useFetcher, useLoaderData, useNavigate } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import {
  Dialog,
  ToastContainer,
} from "~/components/horizon-ui-kit/components/Overlay";
import { db } from "../../../../src/prisma/db";
import { ItemGrid } from "./components/ItemGrid";
import type {
  ItemRow,
  ItemType,
  TrackingMethod,
  ValuationMethod,
} from "./types/item.types";

const p = db.orm.public;

// ============================================================
// LOADER
// ============================================================

export async function loader() {
  const [items, classes, categories, uoms] = await Promise.all([
    p.InventoryItem.where({}).all(),
    p.ItemClass.where({}).all(),
    p.ItemCategory.where({}).all(),
    p.UnitOfMeasure.where({}).all(),
  ]);

  const classById = new Map(classes.map((row) => [row.id, row]));
  const categoryById = new Map(categories.map((row) => [row.id, row]));
  const uomById = new Map(uoms.map((row) => [row.id, row]));

  const rows: ItemRow[] = items.map((item) => {
    const itemClass = classById.get(item.itemClassId);
    const category = item.categoryId ? categoryById.get(item.categoryId) : null;
    const uom = uomById.get(item.baseUomId);

    return {
      id: item.id,
      itemCode: item.itemCode,
      itemName: item.itemName,
      classLabel: itemClass
        ? `${itemClass.classCode} - ${itemClass.className}`
        : "-",
      categoryLabel: category
        ? `${category.categoryCode} - ${category.categoryName}`
        : null,
      uomCode: uom?.uomCode ?? "-",

      // nilai efektif: override ?? default item class
      itemType: (item.itemTypeOverride ??
        itemClass?.itemType ??
        "STOCK") as ItemType,
      valuationMethod: (item.valuationMethodOverride ??
        itemClass?.valuationMethod ??
        "AVERAGE") as ValuationMethod,
      trackingMethod: (item.trackingMethodOverride ??
        itemClass?.trackingMethod ??
        "NONE") as TrackingMethod,

      hasOverride: [
        item.itemTypeOverride,
        item.valuationMethodOverride,
        item.trackingMethodOverride,
        item.isPurchasableOverride,
        item.isSellableOverride,
      ].some((value) => value !== null && value !== undefined),

      manufacturer: item.manufacturer ?? null,
      brand: item.brand ?? null,
      barcode: item.barcode ?? null,
      isActive: item.isActive,
    };
  });

  return {
    rows,
    totalCount: rows.length,
  };
}

// ============================================================
// ACTION (DELETE)
// ============================================================

const deleteSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "No item selected."),
});

/**
 * Mengembalikan daftar modul yang masih memakai item ini.
 * Kosong = aman dihapus.
 */
async function findItemUsage(inventoryItemId: string): Promise<string[]> {
  const checks: Array<[string, Promise<unknown>]> = [
    ["Item Warehouses", p.ItemWarehouse.where({ inventoryItemId }).first()],
    ["Cost Balances", p.InventoryCostBalance.where({ inventoryItemId }).first()],
    [
      "Cost Transactions",
      p.InventoryCostTransaction.where({ inventoryItemId }).first(),
    ],
    ["UoM Conversions", p.ItemUomConversion.where({ inventoryItemId }).first()],
    [
      "Account Overrides",
      p.ItemAccountOverride.where({ inventoryItemId }).first(),
    ],
    [
      "Account Determination Rules",
      p.AccountDeterminationRule.where({ inventoryItemId }).first(),
    ],
    // ApBillLine dan ArInvoiceLine tidak punya relasi ke item, jadi dicek manual
    ["AP Bill Lines", p.ApBillLine.where({ inventoryItemId }).first()],
    ["AR Invoice Lines", p.ArInvoiceLine.where({ inventoryItemId }).first()],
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

  let deleted = 0;
  const blocked: string[] = [];

  for (const id of parsed.data.ids) {
    const item = await p.InventoryItem.where({ id }).first();

    if (!item) continue;

    const usage = await findItemUsage(id);

    if (usage.length > 0) {
      blocked.push(`${item.itemCode} (used by ${usage.join(", ")})`);
      continue;
    }

    await p.InventoryItem.where({ id }).deleteFirst();

    deleted += 1;
  }

  if (deleted === 0 && blocked.length === 0) {
    return { success: false, message: "Item not found." };
  }

  if (deleted === 0) {
    return {
      success: false,
      message: `Cannot delete: ${blocked.join("; ")}. Set the item to Inactive instead.`,
    };
  }

  const deletedText =
    deleted === 1
      ? "Item successfully deleted."
      : `${deleted} items successfully deleted.`;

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
  return [{ title: "Items | Master Data" }];
}

// ============================================================
// COMPONENT
// ============================================================

type ToastMessage = { id: number; text: string };

export default function ItemsRoute() {
  const navigate = useNavigate();
  const { rows, totalCount } = useLoaderData<typeof loader>();

  const fetcher = useFetcher<typeof action>();
  const isDeleting = fetcher.state !== "idle";

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingDelete, setPendingDelete] = useState<ItemRow[]>([]);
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
            { label: "Items" },
          ]}
        />

        <h1 className="mt-2 text-3xl font-bold">Items</h1>

        <p className="mt-1 text-[#556b82]">
          Maintain inventory items, their class, unit of measure and
          configuration overrides.
        </p>
      </div>

      <div className="h-[50vh] min-h-[400px]">
        <ItemGrid
          key={gridKey}
          rows={rows}
          totalCount={totalCount}
          onCreate={() => navigate("/master-data/items/new")}
          onEdit={(row) => navigate(`/master-data/items/${row.id}`)}
          onDelete={(selected) => setPendingDelete(selected)}
          onRefresh={() => navigate(".", { replace: true })}
        />
      </div>

      <Dialog
        open={dialogOpen}
        title="Delete Item"
        onClose={() => {
          if (!isDeleting) setPendingDelete([]);
        }}
        onConfirm={confirmDelete}
      >
        <div className="space-y-3">
          <p>
            {pendingDelete.length === 1
              ? "Are you sure you want to delete this item?"
              : `Are you sure you want to delete ${pendingDelete.length} items?`}
          </p>

          <ul className="list-disc space-y-1 pl-5 text-sm text-[#556b82]">
            {previewRows.map((row) => (
              <li key={row.id}>
                <b className="text-[#1d2d3e]">{row.itemCode}</b> -{" "}
                {row.itemName}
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