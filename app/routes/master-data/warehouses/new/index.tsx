import { useEffect, useRef, useState } from "react";
import { redirect, useActionData, useNavigation } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";

import type { Route } from "./+types/index";
import { db } from "../../../../../src/prisma/db";
import { WarehouseForm } from "../components/WarehouseForm";
import { parseWarehouseCreateForm } from "../warehouse.schema";
import type { WarehouseActionData } from "../types/warehouse.types";

const p = db.orm.public;

// ============================================================
// LOADER
// ============================================================

export async function loader() {
  const company = await p.Company.where({}).first();

  if (!company) {
    return { companyExists: false, branches: [] };
  }

  const branches = await p.Branch.where({
    companyId: company.id,
    isActive: true,
  }).all();

  return {
    companyExists: true,
    branches: branches.map((branch) => ({
      id: branch.id,
      branchCode: branch.branchCode,
      branchName: branch.branchName,
    })),
  };
}

// ============================================================
// ACTION
// ============================================================

export async function action({
  request,
}: Route.ActionArgs): Promise<WarehouseActionData | Response> {
  const formData = await request.formData();
  const parsed = parseWarehouseCreateForm(formData);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const {
    branchId,
    warehouseCode,
    warehouseName,
    warehouseType,
    description,
    isActive,
  } = parsed.data;

  const company = await p.Company.where({}).first();

  if (!company) {
    return { success: false, message: "Company has not been configured." };
  }

  // Branch harus milik company ini
  const branch = await p.Branch.where({
    id: branchId,
    companyId: company.id,
  }).first();

  if (!branch) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: { branchId: ["Selected branch was not found."] },
    };
  }

  // Kode unik per branch
  const existing = await p.Warehouse.where({
    branchId,
    warehouseCode,
  }).first();

  if (existing) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: {
        warehouseCode: [
          `Warehouse Code "${warehouseCode}" already exists in this branch.`,
        ],
      },
    };
  }

  await p.Warehouse.create({
    branchId,
    warehouseCode,
    warehouseName,
    warehouseType,
    description,
    isActive,
  });

  return redirect("/master-data/warehouses");
}

// ============================================================
// META
// ============================================================

export function meta() {
  return [{ title: "Create Warehouse | Master Data" }];
}

// ============================================================
// COMPONENT
// ============================================================

type ToastMessage = { id: number; text: string };

export default function WarehouseNewRoute({
  loaderData,
}: Route.ComponentProps) {
  const navigation = useNavigation();
  const actionData = useActionData<typeof action>() as
    | WarehouseActionData
    | undefined;

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const lastActionDataRef = useRef<WarehouseActionData | undefined>(undefined);

  const isSubmitting = navigation.state === "submitting";

  useEffect(() => {
    if (!actionData || lastActionDataRef.current === actionData) return;

    lastActionDataRef.current = actionData;

    const id = Date.now();
    setToasts((previous) => [...previous, { id, text: actionData.message }]);

    const timeout = setTimeout(() => {
      setToasts((previous) => previous.filter((toast) => toast.id !== id));
    }, 2400);

    return () => clearTimeout(timeout);
  }, [actionData]);

  const breadcrumb = (
    <Breadcrumb
      items={[
        { label: "Home", to: "/" },
        { label: "Master Data" },
        { label: "Warehouses", to: "/master-data/warehouses" },
        { label: "Create" },
      ]}
    />
  );

  if (!loaderData.companyExists) {
    return (
      <div className="hz-root space-y-4">
        {breadcrumb}

        <div className="rounded-lg border border-[#e5e8eb] bg-white p-5 text-sm">
          Company information has not been configured.
        </div>
      </div>
    );
  }

  if (loaderData.branches.length === 0) {
    return (
      <div className="hz-root space-y-4">
        {breadcrumb}

        <div className="rounded-lg border border-[#e5e8eb] bg-white p-5 text-sm">
          No active branch available. Please create a Branch first.
        </div>
      </div>
    );
  }

  return (
    <div className="hz-root space-y-6">
      <div>
        {breadcrumb}

        <div className="mt-2">
          <h1 className="text-3xl font-bold">Create Warehouse</h1>
          <p className="mt-1 text-[#556b82]">Create a new warehouse.</p>
        </div>
      </div>

      <WarehouseForm
        formId="warehouse-form"
        mode="create"
        branches={loaderData.branches}
        isSubmitting={isSubmitting}
        errors={actionData?.fieldErrors}
      />

      <ToastContainer messages={toasts} />
    </div>
  );
}