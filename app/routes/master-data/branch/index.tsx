import { useEffect, useRef, useState } from "react";
import { useFetcher, useLoaderData, useNavigate } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import {
  Dialog,
  ToastContainer,
} from "~/components/horizon-ui-kit/components/Overlay";
import { db } from "../../../../src/prisma/db";
import { BranchGrid } from "./components/BranchGrid";
import type { BranchRow } from "./types/branch.types";

const p = db.orm.public;

// ============================================================
// LOADER
// ============================================================

export async function loader() {
  const company = await p.Company.where({}).first();

  if (!company) {
    return {
      rows: [],
      totalCount: 0,
      company: null,
    };
  }

  const branches = await p.Branch.where({
    companyId: company.id,
  }).all();

  return {
    rows: branches,
    totalCount: branches.length,
    company,
  };
}

// ============================================================
// ACTION (DELETE)
// ============================================================

const deleteSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "No branch selected."),
});

/**
 * Mengembalikan daftar nama modul yang masih memakai branch ini.
 * Kosong = aman dihapus.
 */
async function findBranchUsage(branchId: string): Promise<string[]> {
  const checks: Array<[string, Promise<unknown>]> = [
    ["Departments", p.Department.where({ branchId }).first()],
    ["Warehouses", p.Warehouse.where({ branchId }).first()],
    ["Cost Centers", p.CostCenter.where({ branchId }).first()],
    ["User Roles", p.UserRole.where({ branchId }).first()],
    ["Fiscal Years", p.FiscalYear.where({ branchId }).first()],
    [
      "Account Determination Rules",
      p.AccountDeterminationRule.where({ branchId }).first(),
    ],
    ["Journal Entries", p.JournalEntry.where({ branchId }).first()],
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

  let deleted = 0;
  const blocked: string[] = [];

  for (const id of parsed.data.ids) {
    const branch = await p.Branch.where({
      id,
      companyId: company.id,
    }).first();

    if (!branch) continue;

    const usage = await findBranchUsage(id);

    if (usage.length > 0) {
      blocked.push(`${branch.branchCode} (used by ${usage.join(", ")})`);
      continue;
    }

    await p.Branch.where({
      id,
      companyId: company.id,
    }).deleteFirst();

    deleted += 1;
  }

  if (deleted === 0 && blocked.length === 0) {
    return { success: false, message: "Branch not found." };
  }

  if (deleted === 0) {
    return {
      success: false,
      message: `Cannot delete: ${blocked.join("; ")}. Set the branch to Inactive instead.`,
    };
  }

  const deletedText =
    deleted === 1
      ? "Branch successfully deleted."
      : `${deleted} branches successfully deleted.`;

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
  return [{ title: "Branch | Master Data" }];
}

// ============================================================
// COMPONENT
// ============================================================

type ToastMessage = {
  id: number;
  text: string;
};

export default function BranchRoute() {
  const navigate = useNavigate();
  const { rows, totalCount, company } = useLoaderData<typeof loader>();

  const fetcher = useFetcher<typeof action>();
  const isDeleting = fetcher.state !== "idle";

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingDelete, setPendingDelete] = useState<BranchRow[]>([]);
  const [gridKey, setGridKey] = useState(0);

  const dialogOpen = pendingDelete.length > 0;
  const lastDataRef = useRef<typeof fetcher.data>(undefined);

  // Toast + tutup dialog setelah action selesai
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
            { label: "Branch" },
          ]}
        />

        <h1 className="mt-2 text-3xl font-bold">Branch</h1>

        <p className="mt-1 text-[#556b82]">
          Maintain your company's branches and operational locations.
        </p>
      </div>

      {!company ? (
        <div className="rounded-lg border border-[#e5e8eb] bg-white p-5 text-sm text-[#556b82]">
          Company information has not been configured. Please configure Company
          Master first.
        </div>
      ) : (
        <div className="h-[50vh] min-h-[400px]">
          <BranchGrid
            key={gridKey}
            rows={rows}
            totalCount={totalCount}
            onCreate={() => navigate("/master-data/branch/new")}
            onEdit={(row) => navigate(`/master-data/branch/${row.id}`)}
            onDelete={(selected) => setPendingDelete(selected)}
            onRefresh={() => navigate(".", { replace: true })}
          />
        </div>
      )}

      <Dialog
        open={dialogOpen}
        title="Delete Branch"
        onClose={() => {
          if (!isDeleting) setPendingDelete([]);
        }}
        onConfirm={confirmDelete}
      >
        <div className="space-y-3">
          <p>
            {pendingDelete.length === 1
              ? "Are you sure you want to delete this branch?"
              : `Are you sure you want to delete ${pendingDelete.length} branches?`}
          </p>

          <ul className="list-disc space-y-1 pl-5 text-sm text-[#556b82]">
            {previewRows.map((row) => (
              <li key={row.id}>
                <b className="text-[#1d2d3e]">{row.branchCode}</b> -{" "}
                {row.branchName}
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