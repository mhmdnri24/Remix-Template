import { useEffect, useRef, useState } from "react";
import { redirect, useActionData, useNavigation } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";
import type { Route } from "./+types/index";
import { db } from "../../../../../src/prisma/db";
import { CostCenterForm } from "../components/CostCenterForm";
import { parseCostCenterForm } from "../cost-center.schema";
import { loadCostCenterOptions, validateCostCenterRelations } from "../cost-center.server";
import type { CostCenterActionData } from "../types/cost-center.types";

const p = db.orm.public;

export async function loader() {
  const company = await p.Company.where({}).first();
  if (!company) return { companyExists: false, options: null };
  return { companyExists: true, options: await loadCostCenterOptions(company.id) };
}

export async function action({ request }: Route.ActionArgs): Promise<CostCenterActionData | Response> {
  const parsed = parseCostCenterForm(await request.formData());
  if (!parsed.success) {
    return { success: false, message: "Please fix the highlighted fields.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const company = await p.Company.where({}).first();
  if (!company) return { success: false, message: "Company has not been configured." };
  const data = parsed.data;
  const fieldErrors = await validateCostCenterRelations(company.id, data.branchId);

  const existing = await p.CostCenter.where({ companyId: company.id, costCenterCode: data.costCenterCode }).first();
  if (existing) fieldErrors.costCenterCode = [`Cost Center Code "${data.costCenterCode}" already exists.`];

  if (Object.keys(fieldErrors).length) {
    return { success: false, message: "Please fix the highlighted fields.", fieldErrors };
  }

  await p.CostCenter.create({
    companyId: company.id,
    costCenterCode: data.costCenterCode,
    costCenterName: data.costCenterName,
    branchId: data.branchId,
    description: data.description,
    isActive: data.isActive,
  });

  return redirect("/master-data/cost-centers");
}

export function meta() { return [{ title: "Create Cost Center | Master Data" }]; }

type ToastMessage = { id: number; text: string };

export default function CostCenterNewRoute({ loaderData }: Route.ComponentProps) {
  const navigation = useNavigation();
  const actionData = useActionData<typeof action>() as CostCenterActionData | undefined;
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const lastActionDataRef = useRef<CostCenterActionData | undefined>(undefined);
  const isSubmitting = navigation.state === "submitting";

  useEffect(() => {
    if (!actionData || lastActionDataRef.current === actionData) return;
    lastActionDataRef.current = actionData;
    const id = Date.now();
    setToasts((previous) => [...previous, { id, text: actionData.message }]);
    const timeout = setTimeout(() => setToasts((previous) => previous.filter((toast) => toast.id !== id)), 2400);
    return () => clearTimeout(timeout);
  }, [actionData]);

  const breadcrumb = <Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Master Data" }, { label: "Cost Centers", to: "/master-data/cost-centers" }, { label: "Create" }]} />;

  if (!loaderData.companyExists || !loaderData.options) {
    return <div className="hz-root space-y-4">{breadcrumb}<div className="rounded-lg border border-[#e5e8eb] bg-white p-5 text-sm">Company information has not been configured.</div></div>;
  }

  return (
    <div className="hz-root space-y-6">
      <div>{breadcrumb}<div className="mt-2"><h1 className="text-3xl font-bold">Create Cost Center</h1><p className="mt-1 text-[#556b82]">Create a new cost center.</p></div></div>
      <CostCenterForm formId="cost-center-form" options={loaderData.options} isSubmitting={isSubmitting} errors={actionData?.fieldErrors} />
      <ToastContainer messages={toasts} />
    </div>
  );
}
