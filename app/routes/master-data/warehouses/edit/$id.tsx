import { useEffect, useRef, useState } from "react";
import { useActionData, useNavigation } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";

import { db } from "../../../../../src/prisma/db";
import { WarehouseForm } from "../components/WarehouseForm";
import { parseWarehouseEditForm } from "../warehouse.schema";
import type {
  WarehouseActionData,
  WarehouseType,
} from "../types/warehouse.types";

type RouteLoaderArgs = { params: { id: string } };
type RouteActionArgs = { request: Request; params: { id: string } };

const p = db.orm.public;

// ============================================================
// LOADER
// ============================================================

export async function loader({ params }: RouteLoaderArgs) {
  const company = await p.Company.where({}).first();

  if (!company) {
    throw new Response("Company not found.", { status: 404 });
  }

  const [warehouse, branches] = await Promise.all([
    p.Warehouse.where({ id: params.id }).first(),
    p.Branch.where({ companyId: company.id }).all(),
  ]);

  // Warehouse harus milik branch di company ini
  if (!warehouse || !branches.some((branch) => branch.id === warehouse.branchId)) {
    throw new Response("Warehouse not found.", { status: 404 });
  }

  return {
    warehouse: {
      id: warehouse.id,
      branchId: warehouse.branchId,
      warehouseCode: warehouse.warehouseCode,
      warehouseName: warehouse.warehouseName,
      warehouseType: warehouse.warehouseType as WarehouseType,
      description: warehouse.description ?? null,
      isActive: warehouse.isActive,
    },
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
  params,
}: RouteActionArgs): Promise<WarehouseActionData> {
  const company = await p.Company.where({}).first();

  if (!company) {
    return { success: false, message: "Company configuration not found." };
  }

  const formData = await request.formData();
  const parsed = parseWarehouseEditForm(formData);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const { warehouseCode, warehouseName, warehouseType, description, isActive } =
    parsed.data;

  const [current, branches] = await Promise.all([
    p.Warehouse.where({ id: params.id }).first(),
    p.Branch.where({ companyId: company.id }).all(),
  ]);

  if (!current || !branches.some((branch) => branch.id === current.branchId)) {
    return { success: false, message: "Warehouse not found." };
  }

  // Kode unik per branch (branch tidak berubah)
  const duplicate = await p.Warehouse.where({
    branchId: current.branchId,
    warehouseCode,
  }).first();

  if (duplicate && duplicate.id !== params.id) {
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

  await p.Warehouse.where({ id: params.id }).updateFirst({
    warehouseCode,
    warehouseName,
    warehouseType,
    description,
    isActive,
  });

  return { success: true, message: "Warehouse successfully updated." };
}

// ============================================================
// META
// ============================================================

export function meta() {
  return [{ title: "Edit Warehouse | Master Data" }];
}

// ============================================================
// COMPONENT
// ============================================================

type ToastMessage = { id: number; text: string };

type EditProps = { loaderData: Awaited<ReturnType<typeof loader>> };

export default function EditWarehouseRoute({ loaderData }: EditProps) {
  const { warehouse, branches } = loaderData;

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

  return (
    <div className="hz-root space-y-6">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Master Data" },
            { label: "Warehouses", to: "/master-data/warehouses" },
            { label: "Edit" },
          ]}
        />

        <div className="mt-2">
          <h1 className="text-3xl font-bold">Edit Warehouse</h1>
          <p className="mt-1 text-[#556b82]">Update warehouse information.</p>
        </div>
      </div>

      <WarehouseForm
        formId="warehouse-edit-form"
        mode="edit"
        branches={branches}
        isSubmitting={isSubmitting}
        errors={actionData?.fieldErrors}
        defaultValues={warehouse}
      />

      <ToastContainer messages={toasts} />
    </div>
  );
}