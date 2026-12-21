import { useEffect, useRef, useState } from "react";
import { redirect, useActionData, useNavigation } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";

import type { Route } from "./+types/index";
import { db } from "../../../../../src/prisma/db";
import { DepartmentForm } from "../components/DepartmentForm";
import { parseDepartmentForm } from "../department.schema";
import type { DepartmentActionData } from "../types/department.types";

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
}: Route.ActionArgs): Promise<DepartmentActionData | Response> {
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

  const company = await p.Company.where({}).first();

  if (!company) {
    return {
      success: false,
      message: "Company has not been configured.",
    };
  }

  // Validasi branch milik company yang sama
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

  // Cek duplikat kode dalam company
  const existing = await p.Department.where({
    companyId: company.id,
    departmentCode,
  }).first();

  if (existing) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: {
        departmentCode: [`Department Code "${departmentCode}" already exists.`],
      },
    };
  }

  await p.Department.create({
    companyId: company.id,
    branchId,
    departmentCode,
    departmentName,
    isActive,
  });

  return redirect("/master-data/departments");
}

// ============================================================
// META
// ============================================================

export function meta() {
  return [{ title: "Create Department | Master Data" }];
}

// ============================================================
// COMPONENT
// ============================================================

type ToastMessage = { id: number; text: string };

export default function DepartmentNewRoute({
  loaderData,
}: Route.ComponentProps) {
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

  const breadcrumb = (
    <Breadcrumb
      items={[
        { label: "Home", to: "/" },
        { label: "Master Data" },
        { label: "Departments", to: "/master-data/departments" },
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

  return (
    <div className="hz-root space-y-6">
      <div>
        {breadcrumb}

        <div className="mt-2">
          <h1 className="text-3xl font-bold">Create Department</h1>
          <p className="mt-1 text-[#556b82]">Create a new department.</p>
        </div>
      </div>

      <DepartmentForm
        formId="department-form"
        branches={loaderData.branches}
        isSubmitting={isSubmitting}
        errors={actionData?.fieldErrors}
      />

      <ToastContainer messages={toasts} />
    </div>
  );
}