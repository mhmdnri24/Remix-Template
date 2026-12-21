
import { useEffect, useRef, useState } from "react";
import { useFetcher, useLoaderData, useNavigate } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import {
  Dialog,
  ToastContainer,
} from "~/components/horizon-ui-kit/components/Overlay";
import { db } from "../../../../src/prisma/db";
import { ItemClassGrid } from "./components/ItemClassGrid";
import type { ItemClassRow } from "./types/item-class.types";

const p = db.orm.public;

// ============================================================
// LOADER
// ============================================================

export async function loader() {
  const itemClasses = await p.ItemClass.where({}).all();

  const rows: ItemClassRow[] = itemClasses.map((itemClass) => ({
    id: itemClass.id,
    classCode: itemClass.classCode,
    className: itemClass.className,
    itemType: itemClass.itemType as ItemClassRow["itemType"],
    valuationMethod:
      itemClass.valuationMethod as ItemClassRow["valuationMethod"],
    trackingMethod: itemClass.trackingMethod as ItemClassRow["trackingMethod"],
    isPurchasable: itemClass.isPurchasable,
    isSellable: itemClass.isSellable,
    description: itemClass.description ?? null,
    isActive: itemClass.isActive,
  }));

  return {
    rows,
    totalCount: rows.length,
  };
}

// ============================================================
// ACTION (DELETE)
// ============================================================

const deleteSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "No item class selected."),
});

/**
 * Mengembalikan daftar modul yang masih memakai item class ini.
 * Kosong = aman dihapus.
 */
async function findItemClassUsage(itemClassId: string): Promise<string[]> {
  const checks: Array<[string, Promise<unknown>]> = [
    ["Inventory Items", p.InventoryItem.where({ itemClassId }).first()],
    [
      "Account Mappings",
      p.ItemClassAccountMapping.where({ itemClassId }).first(),
    ],
    [
      "Account Determination Rules",
      p.AccountDeterminationRule.where({ itemClassId }).first(),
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

  let deleted = 0;
  const blocked: string[] = [];

  for (const id of parsed.data.ids) {
    const itemClass = await p.ItemClass.where({ id }).first();

    if (!itemClass) continue;

    const usage = await findItemClassUsage(id);

    if (usage.length > 0) {
      blocked.push(`${itemClass.classCode} (used by ${usage.join(", ")})`);
      continue;
    }

    await p.ItemClass.where({ id }).deleteFirst();

    deleted += 1;
  }

  if (deleted === 0 && blocked.length === 0) {
    return { success: false, message: "Item class not found." };
  }

  if (deleted === 0) {
    return {
      success: false,
      message: `Cannot delete: ${blocked.join("; ")}. Set the item class to Inactive instead.`,
    };
  }

  const deletedText =
    deleted === 1
      ? "Item class successfully deleted."
      : `${deleted} item classes successfully deleted.`;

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
  return [{ title: "Item Classes | Master Data" }];
}

// ============================================================
// COMPONENT
// ============================================================

type ToastMessage = { id: number; text: string };

export default function ItemClassesRoute() {
  const navigate = useNavigate();
  const { rows, totalCount } = useLoaderData<typeof loader>();

  const fetcher = useFetcher<typeof action>();
  const isDeleting = fetcher.state !== "idle";

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingDelete, setPendingDelete] = useState<ItemClassRow[]>([]);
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
            { label: "Item Classes" },
          ]}
        />

        <h1 className="mt-2 text-3xl font-bold">Item Classes</h1>

        <p className="mt-1 text-[#556b82]">
          Define item classes with default type, valuation and tracking
          configuration.
        </p>
      </div>

      <div className="h-[50vh] min-h-[400px]">
        <ItemClassGrid
          key={gridKey}
          rows={rows}
          totalCount={totalCount}
          onCreate={() => navigate("/master-data/item-classes/new")}
          onEdit={(row) => navigate(`/master-data/item-classes/${row.id}`)}
          onDelete={(selected) => setPendingDelete(selected)}
          onRefresh={() => navigate(".", { replace: true })}
        />
      </div>

      <Dialog
        open={dialogOpen}
        title="Delete Item Class"
        onClose={() => {
          if (!isDeleting) setPendingDelete([]);
        }}
        onConfirm={confirmDelete}
      >
        <div className="space-y-3">
          <p>
            {pendingDelete.length === 1
              ? "Are you sure you want to delete this item class?"
              : `Are you sure you want to delete ${pendingDelete.length} item classes?`}
          </p>

          <ul className="list-disc space-y-1 pl-5 text-sm text-[#556b82]">
            {previewRows.map((row) => (
              <li key={row.id}>
                <b className="text-[#1d2d3e]">{row.classCode}</b> -{" "}
                {row.className}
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