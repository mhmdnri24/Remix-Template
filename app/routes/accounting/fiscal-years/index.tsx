import { useEffect, useRef, useState } from "react";
import { useFetcher, useLoaderData, useNavigate } from "react-router";
import { z } from "zod";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { Dialog, ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";
import { db } from "../../../../src/prisma/db";
import { FiscalYearGrid } from "./components/FiscalYearGrid";
import type { FiscalYearRow } from "./types/fiscal-year.types";
const p = db.orm.public;

export async function loader() {
  const company = await p.Company.where({}).first();
  if (!company) return { rows: [] as FiscalYearRow[], totalCount: 0, company: null };
  const years = await p.FiscalYear.where({ companyId: company.id }).all();
  const periods = await p.AccountingPeriod.where({}).all();
  const countByYear = new Map<string, number>();
  for (const period of periods) countByYear.set(period.fiscalYearId, (countByYear.get(period.fiscalYearId) ?? 0) + 1);
  const rows: FiscalYearRow[] = years.map((year) => ({ id: year.id, yearCode: year.yearCode, yearName: year.yearName, startDate: String(year.startDate).slice(0, 10), endDate: String(year.endDate).slice(0, 10), numberOfPeriods: countByYear.get(year.id) ?? 0, status: year.status, isActive: year.isActive, createdAt: new Date(year.createdAt).toLocaleString() }));
  return { rows, totalCount: rows.length, company };
}

const deleteSchema = z.object({ ids: z.array(z.string().min(1)).min(1, "No fiscal year selected.") });
export async function action({ request }: { request: Request }) {
  const formData = await request.formData();
  if (String(formData.get("intent") ?? "") !== "delete") return { success: false, message: "Unknown action." };
  const parsed = deleteSchema.safeParse({ ids: formData.getAll("ids").map(String) });
  if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? "Invalid request." };
  const company = await p.Company.where({}).first();
  if (!company) return { success: false, message: "Company has not been configured." };
  let deleted = 0; const blocked: string[] = [];
  for (const id of parsed.data.ids) {
    const year = await p.FiscalYear.where({ id, companyId: company.id }).first();
    if (!year) continue;
    const periods = await p.AccountingPeriod.where({ fiscalYearId: id }).all();
    const journal = await p.JournalEntry.where({ fiscalYearId: id }).first();
    let hasBalance = false;
    for (const period of periods) { const balance = await p.GlAccountPeriodBalance.where({ accountingPeriodId: period.id }).first(); if (balance) { hasBalance = true; break; } }
    if (journal || hasBalance) { blocked.push(`${year.yearCode} (has journal entries or GL balances)`); continue; }
    for (const period of periods) await p.AccountingPeriod.where({ id: period.id }).deleteFirst();
    await p.FiscalYear.where({ id, companyId: company.id }).deleteFirst(); deleted++;
  }
  if (!deleted && !blocked.length) return { success: false, message: "Fiscal Year not found." };
  return { success: deleted > 0, message: `${deleted} fiscal year(s) deleted.${blocked.length ? ` Skipped: ${blocked.join("; ")}.` : ""}` };
}
export function meta() { return [{ title: "Fiscal Years & Periods | Accounting" }]; }
type ToastMessage = { id: number; text: string };
export default function FiscalYearsRoute() {
  const navigate = useNavigate(); const { rows, totalCount, company } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>(); const isDeleting = fetcher.state !== "idle";
  const [toasts, setToasts] = useState<ToastMessage[]>([]); const [pendingDelete, setPendingDelete] = useState<FiscalYearRow[]>([]); const [gridKey, setGridKey] = useState(0);
  const lastDataRef = useRef<typeof fetcher.data>(undefined);
  useEffect(() => { const data = fetcher.data; if (!data || lastDataRef.current === data) return; lastDataRef.current = data; setPendingDelete([]); setGridKey((key) => key + 1); const id = Date.now(); setToasts((prev) => [...prev, { id, text: data.message }]); const timeout = setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), data.success ? 2400 : 5000); return () => clearTimeout(timeout); }, [fetcher.data]);
  const confirmDelete = () => { if (isDeleting || !pendingDelete.length) return; const fd = new FormData(); fd.set("intent", "delete"); pendingDelete.forEach((row) => fd.append("ids", row.id)); fetcher.submit(fd, { method: "post" }); };
  return <div className="hz-root space-y-6"><div><Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Accounting" }, { label: "Fiscal Years & Periods" }]}/><h1 className="mt-2 text-3xl font-bold">Fiscal Years & Periods</h1><p className="mt-1 text-[#556b82]">Maintain fiscal years and their accounting periods.</p></div>{!company ? <div className="rounded-lg border border-[#e5e8eb] bg-white p-5 text-sm text-[#556b82]">Company information has not been configured. Please configure Company Master first.</div> : <div className="h-[50vh] min-h-[400px]"><FiscalYearGrid key={gridKey} rows={rows} totalCount={totalCount} onCreate={() => navigate("/accounting/fiscal-years/new")} onEdit={(row) => navigate(`/accounting/fiscal-years/${row.id}`)} onDelete={setPendingDelete} onRefresh={() => navigate(".", { replace: true })}/></div>}<Dialog open={pendingDelete.length > 0} title="Delete Fiscal Year" onClose={() => { if (!isDeleting) setPendingDelete([]); }} onConfirm={confirmDelete}><div className="space-y-3"><p>Delete selected fiscal year(s) and their accounting periods?</p><ul className="list-disc space-y-1 pl-5 text-sm text-[#556b82]">{pendingDelete.slice(0, 5).map((row) => <li key={row.id}><b className="text-[#1d2d3e]">{row.yearCode}</b> - {row.yearName}</li>)}</ul><p className="text-sm text-[#aa0808]">Fiscal years with journal entries or GL balances cannot be deleted.</p></div></Dialog><ToastContainer messages={toasts}/></div>;
}
