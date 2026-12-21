import { useEffect, useRef, useState } from "react";
import { useFetcher, useLoaderData, useNavigate } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import { Dialog, ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";
import { db } from "../../../../src/prisma/db";
import { CostCenterGrid } from "./components/CostCenterGrid";
import type { CostCenterRow } from "./types/cost-center.types";

const p = db.orm.public;

export async function loader() {
  const company = await p.Company.where({}).first();
  if (!company) return { rows: [] as CostCenterRow[], totalCount: 0, company: null };

  const [costCenters, branches] = await Promise.all([
    p.CostCenter.where({ companyId: company.id }).all(),
    p.Branch.where({ companyId: company.id }).all(),
  ]);
  const branchById = new Map(branches.map((row) => [row.id, row]));

  const rows: CostCenterRow[] = costCenters.map((row) => {
    const branch = row.branchId ? branchById.get(row.branchId) : null;
    return {
      id: row.id,
      costCenterCode: row.costCenterCode,
      costCenterName: row.costCenterName,
      branchLabel: branch ? `${branch.branchCode} - ${branch.branchName}` : null,
      description: row.description ?? null,
      isActive: row.isActive,
    };
  });

  return { rows, totalCount: rows.length, company };
}

const deleteSchema = z.object({ ids: z.array(z.string().min(1)).min(1, "No cost center selected.") });

async function findCostCenterUsage(costCenterId: string): Promise<string[]> {
  const line = await p.JournalEntryLine.where({ costCenterId }).first();
  return line ? ["General Ledger Journal Entries"] : [];
}

export async function action({ request }: { request: Request }) {
  const formData = await request.formData();
  if (String(formData.get("intent") ?? "") !== "delete") {
    return { success: false, message: "Unknown action." };
  }

  const parsed = deleteSchema.safeParse({ ids: formData.getAll("ids").map(String) });
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message ?? "Invalid request." };
  }

  const company = await p.Company.where({}).first();
  if (!company) return { success: false, message: "Company has not been configured." };

  let deleted = 0;
  const blocked: string[] = [];

  for (const id of parsed.data.ids) {
    const row = await p.CostCenter.where({ id, companyId: company.id }).first();
    if (!row) continue;

    const usage = await findCostCenterUsage(id);
    if (usage.length) {
      blocked.push(`${row.costCenterCode} (used by ${usage.join(", ")})`);
      continue;
    }

    await p.CostCenter.where({ id, companyId: company.id }).deleteFirst();
    deleted += 1;
  }

  if (deleted === 0 && blocked.length === 0) return { success: false, message: "Cost center not found." };
  if (deleted === 0) {
    return { success: false, message: `Cannot delete: ${blocked.join("; ")}. Set the cost center to Inactive instead.` };
  }

  const deletedText = deleted === 1 ? "Cost center successfully deleted." : `${deleted} cost centers successfully deleted.`;
  return { success: true, message: blocked.length ? `${deletedText} Skipped: ${blocked.join("; ")}.` : deletedText };
}

export function meta() { return [{ title: "Cost Centers | Master Data" }]; }

type ToastMessage = { id: number; text: string };

export default function CostCentersRoute() {
  const navigate = useNavigate();
  const { rows, totalCount, company } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const isDeleting = fetcher.state !== "idle";
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingDelete, setPendingDelete] = useState<CostCenterRow[]>([]);
  const [gridKey, setGridKey] = useState(0);
  const lastDataRef = useRef<typeof fetcher.data>(undefined);
  const dialogOpen = pendingDelete.length > 0;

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
    if (isDeleting || pendingDelete.length === 0) return;
    const data = new FormData();
    data.set("intent", "delete");
    pendingDelete.forEach((row) => data.append("ids", row.id));
    fetcher.submit(data, { method: "post" });
  };

  const previewRows = pendingDelete.slice(0, 5);
  const remaining = pendingDelete.length - previewRows.length;

  return (
    <div className="hz-root space-y-6">
      <div>
        <Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Master Data" }, { label: "Cost Centers" }]} />
        <h1 className="mt-2 text-3xl font-bold">Cost Centers</h1>
        <p className="mt-1 text-[#556b82]">Maintain cost centers used to classify and report company expenses.</p>
      </div>

      {!company ? (
        <div className="rounded-lg border border-[#e5e8eb] bg-white p-5 text-sm text-[#556b82]">Company information has not been configured. Please configure Company Master first.</div>
      ) : (
        <div className="h-[50vh] min-h-[400px]">
          <CostCenterGrid
            key={gridKey}
            rows={rows}
            totalCount={totalCount}
            onCreate={() => navigate("/master-data/cost-centers/new")}
            onEdit={(row) => navigate(`/master-data/cost-centers/${row.id}`)}
            onDelete={setPendingDelete}
            onRefresh={() => navigate(".", { replace: true })}
          />
        </div>
      )}

      <Dialog
        open={dialogOpen}
        title="Delete Cost Center"
        onClose={() => { if (!isDeleting) setPendingDelete([]); }}
        onConfirm={confirmDelete}
      >
        <div className="space-y-3">
          <p>{pendingDelete.length === 1 ? "Are you sure you want to delete this cost center?" : `Are you sure you want to delete ${pendingDelete.length} cost centers?`}</p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-[#556b82]">
            {previewRows.map((row) => <li key={row.id}><b className="text-[#1d2d3e]">{row.costCenterCode}</b> - {row.costCenterName}</li>)}
            {remaining > 0 && <li>and {remaining} more...</li>}
          </ul>
          <p className="text-sm text-[#aa0808]">{isDeleting ? "Deleting..." : "Cost centers referenced by posted journal lines cannot be deleted."}</p>
        </div>
      </Dialog>
      <ToastContainer messages={toasts} />
    </div>
  );
}
