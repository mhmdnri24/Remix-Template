import { useEffect, useRef, useState } from "react";
import { useActionData, useNavigation } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";

import { db } from "../../../../../src/prisma/db";
import { DepartmentForm } from "../components/DepartmentForm";
import { parseDepartmentForm } from "../department.schema";
import type { DepartmentActionData } from "../types/department.types";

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

  const department = await p.Department.where({
    id: params.id,
    companyId: company.id,
  }).first();

  if (!department) {
    throw new Response("Department not found.", { status: 404 });
  }

  const branches = await p.Branch.where({ companyId: company.id }).all();

  return {
    department: {
      id: department.id,
      departmentCode: department.departmentCode,
      departmentName: department.departmentName,
      branchId: department.branchId ?? null,
      isActive: department.isActive,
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
}: RouteActionArgs): Promise<DepartmentActionData> {
  const company = await p.Company.where({}).first();

  if (!company) {
    return { success: false, message: "Company configuration not found." };
  }

  const formData = await request.formData();
  const parsed = parseDepartmentForm(formData);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const { departmentCode, departmentName, branchId, isActive } = parsed.data;

  const current = await p.Department.where({
    id: params.id,
    companyId: company.id,
  }).first();

  if (!current) {
    return { success: false, message: "Department not found." };
  }

  if (branchId) {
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
  }

  const duplicate = await p.Department.where({
    companyId: company.id,
    departmentCode,
  }).first();

  if (duplicate && duplicate.id !== params.id) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: {
        departmentCode: [`Department Code "${departmentCode}" already exists.`],
      },
    };
  }

  await p.Department.where({
    id: params.id,
    companyId: company.id,
  }).updateFirst({
    departmentCode,
    departmentName,
    branchId,
    isActive,
  });

  return { success: true, message: "Department successfully updated." };
}

// ============================================================
// META
// ============================================================

export function meta() {
  return [{ title: "Edit Department | Master Data" }];
}

// ============================================================
// COMPONENT
// ============================================================

type ToastMessage = { id: number; text: string };

type EditProps = { loaderData: Awaited<ReturnType<typeof loader>> };

export default function EditDepartmentRoute({ loaderData }: EditProps) {
  const { department, branches } = loaderData;

  const navigation = useNavigation();
  const actionData = useActionData<typeof action>() as
    | DepartmentActionData
    | undefined;

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const lastActionDataRef = useRef<DepartmentActionData | undefined>(undefined);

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
            { label: "Departments", to: "/master-data/departments" },
            { label: "Edit" },
          ]}
        />

        <div className="mt-2">
          <h1 className="text-3xl font-bold">Edit Department</h1>
          <p className="mt-1 text-[#556b82]">Update department information.</p>
        </div>
      </div>

      <DepartmentForm
        formId="department-edit-form"
        branches={branches}
        isSubmitting={isSubmitting}
        errors={actionData?.fieldErrors}
        defaultValues={department}
      />

      <ToastContainer messages={toasts} />
    </div>
  );
}