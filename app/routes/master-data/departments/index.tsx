import { useEffect, useRef, useState } from "react";
import { useFetcher, useLoaderData, useNavigate } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import { Dialog, ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";
import { db } from "../../../../src/prisma/db";
import { DepartmentGrid } from "./components/DepartmentGrid";
import type { DepartmentRow } from "./types/department.types";

const p = db.orm.public;

// ============================================================
// LOADER
// ============================================================

export async function loader() {
  const company = await p.Company.where({}).first();

  if (!company) {
    return {
      rows: [] as DepartmentRow[],
      totalCount: 0,
      company: null,
    };
  }

  const [departments, branches] = await Promise.all([
    p.Department.where({ companyId: company.id }).all(),
    p.Branch.where({ companyId: company.id }).all(),
  ]);

  const branchNameById = new Map(
    branches.map((branch) => [
      branch.id,
      `${branch.branchCode} - ${branch.branchName}`,
    ]),
  );

  const rows: DepartmentRow[] = departments.map((department) => ({
    id: department.id,
    departmentCode: department.departmentCode,
    departmentName: department.departmentName,
    branchId: department.branchId ?? null,
    branchName: department.branchId
      ? (branchNameById.get(department.branchId) ?? null)
      : null,
    isActive: department.isActive,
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
  ids: z.array(z.string().min(1)).min(1, "No department selected."),
});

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

  for (const id of parsed.data.ids) {
    const department = await p.Department.where({
      id,
      companyId: company.id,
    }).first();

    if (!department) continue;

    await p.Department.where({
      id,
      companyId: company.id,
    }).deleteFirst();

    deleted += 1;
  }

  if (deleted === 0) {
    return { success: false, message: "Department not found." };
  }

  return {
    success: true,
    message:
      deleted === 1
        ? "Department successfully deleted."
        : `${deleted} departments successfully deleted.`,
  };
}

// ============================================================
// META
// ============================================================

export function meta() {
  return [{ title: "Departments | Master Data" }];
}

// ============================================================
// COMPONENT
// ============================================================

type ToastMessage = { id: number; text: string };

export default function DepartmentsRoute() {
  const navigate = useNavigate();
  const { rows, totalCount, company } = useLoaderData<typeof loader>();

  const fetcher = useFetcher<typeof action>();
  const isDeleting = fetcher.state !== "idle";

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingDelete, setPendingDelete] = useState<DepartmentRow[]>([]);
  const [gridKey, setGridKey] = useState(0);

  const dialogOpen = pendingDelete.length > 0;
  const lastDataRef = useRef<typeof fetcher.data>(undefined);

  // Toast + tutup dialog setelah action selesai
  useEffect(() => {
    const data = fetcher.data;

    if (!data || lastDataRef.current === data) return;
    lastDataRef.current = data;

    setPendingDelete([]);

    if (data.success) {
      // remount grid supaya seleksi checkbox ter-reset
      setGridKey((key) => key + 1);
    }

    const id = Date.now();
    setToasts((previous) => [...previous, { id, text: data.message }]);

    const timeout = setTimeout(() => {
      setToasts((previous) => previous.filter((toast) => toast.id !== id));
    }, 2400);

    return () => clearTimeout(timeout);
  }, [fetcher.data]);

  const confirmDelete = () => {
    if (isDeleting || pendingDelete.length === 0) return;

    const formData = new FormData();
    formData.set("intent", "delete");
    pendingDelete.forEach((row) => formData.append("ids", row.id));

    fetcher.submit(formData, { method: "post" });
  };

  const previewNames = pendingDelete.slice(0, 5);
  const remaining = pendingDelete.length - previewNames.length;

  return (
    <div className="hz-root space-y-6">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Master Data" },
            { label: "Departments" },
          ]}
        />

        <h1 className="mt-2 text-3xl font-bold">Departments</h1>

        <p className="mt-1 text-[#556b82]">
          Maintain your company's departments and their branch assignment.
        </p>
      </div>

      {!company ? (
        <div className="rounded-lg border border-[#e5e8eb] bg-white p-5 text-sm text-[#556b82]">
          Company information has not been configured. Please configure Company
          Master first.
        </div>
      ) : (
        <div className="h-[50vh] min-h-[400px]">
          <DepartmentGrid
            key={gridKey}
            rows={rows}
            totalCount={totalCount}
            onCreate={() => navigate("/master-data/departments/new")}
            onEdit={(row) => navigate(`/master-data/departments/${row.id}`)}
            onDelete={(selected) => setPendingDelete(selected)}
            onRefresh={() => navigate(".", { replace: true })}
          />
        </div>
      )}

      <Dialog
        open={dialogOpen}
        title="Delete Department"
        onClose={() => {
          if (!isDeleting) setPendingDelete([]);
        }}
        onConfirm={confirmDelete}
      >
        <div className="space-y-3">
          <p>
            {pendingDelete.length === 1
              ? "Are you sure you want to delete this department?"
              : `Are you sure you want to delete ${pendingDelete.length} departments?`}
          </p>

          <ul className="list-disc space-y-1 pl-5 text-sm text-[#556b82]">
            {previewNames.map((row) => (
              <li key={row.id}>
                <b className="text-[#1d2d3e]">{row.departmentCode}</b> -{" "}
                {row.departmentName}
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