import { useEffect, useRef, useState } from "react";
import { useFetcher, useLoaderData, useNavigate } from "react-router";
import { z } from "zod";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { Dialog, ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";
import { db } from "../../../../src/prisma/db";
import { ItemAccountMappingGrid } from "./components/ItemAccountMappingGrid";
import type { ItemClassAccountMappingRow } from "./types/item-account-mapping.types";

const p = db.orm.public;

export async function loader() {
  const company = await p.Company.where({}).first();
  if (!company) return { rows: [] as ItemClassAccountMappingRow[], totalCount: 0, company: null };
  const [mappings, itemClasses, accounts] = await Promise.all([
    p.ItemClassAccountMapping.where({ companyId: company.id }).all(),
    p.ItemClass.where({}).all(),
    p.ChartOfAccount.where({ companyId: company.id }).all(),
  ]);
  const classById = new Map(itemClasses.map((row) => [row.id, row]));
  const accountById = new Map(accounts.map((row) => [row.id, row]));
  const rows: ItemClassAccountMappingRow[] = mappings.flatMap((mapping) => {
    const itemClass = classById.get(mapping.itemClassId);
    const account = accountById.get(mapping.accountId);
    if (!itemClass || !account) return [];
    return [{ id: mapping.id, itemClassId: mapping.itemClassId, itemClassCode: itemClass.classCode, itemClassName: itemClass.className, accountRole: mapping.accountRole, accountId: mapping.accountId, accountCode: account.accountCode, accountName: account.accountName }];
  });
  return { rows, totalCount: rows.length, company };
}

const deleteSchema = z.object({ ids: z.array(z.string().min(1)).min(1, "No mapping selected.") });
export async function action({ request }: { request: Request }) {
  const formData = await request.formData();
  if (String(formData.get("intent") ?? "") !== "delete") return { success: false, message: "Unknown action." };
  const parsed = deleteSchema.safeParse({ ids: formData.getAll("ids").map(String) });
  if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? "Invalid request." };
  const company = await p.Company.where({}).first();
  if (!company) return { success: false, message: "Company has not been configured." };
  let deleted = 0;
  for (const id of parsed.data.ids) {
    const mapping = await p.ItemClassAccountMapping.where({ id, companyId: company.id }).first();
    if (!mapping) continue;
    await p.ItemClassAccountMapping.where({ id, companyId: company.id }).deleteFirst();
    deleted += 1;
  }
  return deleted ? { success: true, message: `${deleted} mapping(s) successfully deleted.` } : { success: false, message: "Mapping not found." };
}

export function meta() { return [{ title: "Item Class Account Mapping | Master Data" }]; }
type ToastMessage = { id: number; text: string };
export default function ItemAccountMappingRoute() {
  const navigate = useNavigate();
  const { rows, totalCount, company } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const isDeleting = fetcher.state !== "idle";
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingDelete, setPendingDelete] = useState<ItemClassAccountMappingRow[]>([]);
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
    const data = new FormData();
    data.set("intent", "delete");
    pendingDelete.forEach((row) => data.append("ids", row.id));
    fetcher.submit(data, { method: "post" });
  };
  return <div className="hz-root space-y-6">
    <div><Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Master Data" }, { label: "Item Class Account Mapping" }]} /><h1 className="mt-2 text-3xl font-bold">Item Class Account Mapping</h1><p className="mt-1 text-[#556b82]">Configure General Ledger accounts for each Item Class and Account Role.</p></div>
    {!company ? <div className="rounded-lg border border-[#e5e8eb] bg-white p-5 text-sm text-[#556b82]">Company information has not been configured. Please configure Company Master first.</div> : <div className="h-[50vh] min-h-[400px]"><ItemAccountMappingGrid key={gridKey} rows={rows} totalCount={totalCount} onCreate={() => navigate("/master-data/item-account-mapping/new")} onEdit={(row) => navigate(`/master-data/item-account-mapping/${row.id}`)} onDelete={setPendingDelete} onRefresh={() => navigate(".", { replace: true })} /></div>}
    <Dialog open={pendingDelete.length > 0} title="Delete Account Mapping" onClose={() => { if (!isDeleting) setPendingDelete([]); }} onConfirm={confirmDelete}><div className="space-y-3"><p>Are you sure you want to delete {pendingDelete.length} selected mapping(s)?</p><ul className="list-disc space-y-1 pl-5 text-sm text-[#556b82]">{pendingDelete.slice(0, 5).map((row) => <li key={row.id}><b>{row.itemClassCode}</b> / {row.accountRole.replaceAll("_", " ")}</li>)}{pendingDelete.length > 5 ? <li>and {pendingDelete.length - 5} more...</li> : null}</ul><p className="text-sm text-[#aa0808]">{isDeleting ? "Deleting..." : "This action cannot be undone."}</p></div></Dialog>
    <ToastContainer messages={toasts} />
  </div>;
}
