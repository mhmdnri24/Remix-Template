import { useEffect, useRef, useState } from "react";
import { useFetcher, useLoaderData, useNavigate } from "react-router";
import { z } from "zod";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { Dialog, ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";
import { db } from "../../../../src/prisma/db";
import { ItemCategoryGrid } from "./components/ItemCategoryGrid";
import type { ItemCategoryRow } from "./types/item-category.types";
const p = db.orm.public;

export async function loader() {
  const categories = await p.ItemCategory.where({}).all();
  const byId = new Map(categories.map((row) => [row.id, row]));
  const rows: ItemCategoryRow[] = categories.map((row) => {
    const parent = row.parentId ? byId.get(row.parentId) : null;
    return { id: row.id, categoryCode: row.categoryCode, categoryName: row.categoryName, parentId: row.parentId ?? null, parentLabel: parent ? `${parent.categoryCode} - ${parent.categoryName}` : null, description: row.description ?? null, isActive: row.isActive };
  });
  rows.sort((a, b) => a.categoryCode.localeCompare(b.categoryCode));
  return { rows, totalCount: rows.length };
}

const deleteSchema = z.object({ ids: z.array(z.string().min(1)).min(1, "No item category selected.") });
export async function action({ request }: { request: Request }) {
  const formData = await request.formData();
  if (String(formData.get("intent") ?? "") !== "delete") return { success: false, message: "Unknown action." };
  const parsed = deleteSchema.safeParse({ ids: formData.getAll("ids").map(String) });
  if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? "Invalid request." };
  let deleted = 0;
  const blocked: string[] = [];
  for (const id of parsed.data.ids) {
    const row = await p.ItemCategory.where({ id }).first();
    if (!row) continue;
    const [child, item] = await Promise.all([
      p.ItemCategory.where({ parentId: id }).first(),
      p.InventoryItem.where({ categoryId: id }).first(),
    ]);
    if (child || item) {
      blocked.push(`${row.categoryCode} (${[child ? "has child categories" : "", item ? "used by inventory items" : ""].filter(Boolean).join(" and ")})`);
      continue;
    }
    await p.ItemCategory.where({ id }).deleteFirst();
    deleted += 1;
  }
  if (!deleted && !blocked.length) return { success: false, message: "Item category not found." };
  if (!deleted) return { success: false, message: `Cannot delete: ${blocked.join("; ")}. Set the category to Inactive instead.` };
  const message = deleted === 1 ? "Item category successfully deleted." : `${deleted} item categories successfully deleted.`;
  return { success: true, message: blocked.length ? `${message} Skipped: ${blocked.join("; ")}.` : message };
}

export function meta() { return [{ title: "Item Categories | Master Data" }]; }
type ToastMessage = { id: number; text: string };
export default function ItemCategoriesRoute() {
  const navigate = useNavigate();
  const { rows, totalCount } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const isDeleting = fetcher.state !== "idle";
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingDelete, setPendingDelete] = useState<ItemCategoryRow[]>([]);
  const [gridKey, setGridKey] = useState(0);
  const lastDataRef = useRef<typeof fetcher.data>(undefined);
  useEffect(() => {
    const data = fetcher.data;
    if (!data || lastDataRef.current === data) return;
    lastDataRef.current = data;
    setPendingDelete([]);
    setGridKey((key) => key + 1);
    const id = Date.now();
    setToasts((previous) => [...previous, { id, text: data.message }]);
    const timeout = setTimeout(() => setToasts((previous) => previous.filter((toast) => toast.id !== id)), data.success ? 2400 : 5000);
    return () => clearTimeout(timeout);
  }, [fetcher.data]);
  const confirmDelete = () => {
    if (isDeleting || !pendingDelete.length) return;
    const data = new FormData(); data.set("intent", "delete"); pendingDelete.forEach((row) => data.append("ids", row.id));
    fetcher.submit(data, { method: "post" });
  };
  const previewRows = pendingDelete.slice(0, 5);
  const remaining = pendingDelete.length - previewRows.length;
  return <div className="hz-root space-y-6">
    <div><Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Master Data" }, { label: "Item Categories" }]} /><h1 className="mt-2 text-3xl font-bold">Item Categories</h1><p className="mt-1 text-[#556b82]">Maintain hierarchical categories used to classify inventory items.</p></div>
    <div className="h-[50vh] min-h-[400px]"><ItemCategoryGrid key={gridKey} rows={rows} totalCount={totalCount} onCreate={() => navigate("/master-data/item-categories/new")} onEdit={(row) => navigate(`/master-data/item-categories/${row.id}`)} onDelete={setPendingDelete} onRefresh={() => navigate(".", { replace: true })} /></div>
    <Dialog open={pendingDelete.length > 0} title="Delete Item Category" onClose={() => { if (!isDeleting) setPendingDelete([]); }} onConfirm={confirmDelete}>
      <div className="space-y-3"><p>{pendingDelete.length === 1 ? "Are you sure you want to delete this item category?" : `Are you sure you want to delete ${pendingDelete.length} item categories?`}</p><ul className="list-disc space-y-1 pl-5 text-sm text-[#556b82]">{previewRows.map((row) => <li key={row.id}><b className="text-[#1d2d3e]">{row.categoryCode}</b> - {row.categoryName}</li>)}{remaining > 0 && <li>and {remaining} more...</li>}</ul><p className="text-sm text-[#aa0808]">{isDeleting ? "Deleting..." : "Categories with child categories or assigned inventory items cannot be deleted."}</p></div>
    </Dialog>
    <ToastContainer messages={toasts} />
  </div>;
}
