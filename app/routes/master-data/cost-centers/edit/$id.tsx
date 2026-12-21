import { useEffect, useRef, useState } from "react";
import { useActionData, useNavigation } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";
import { db } from "../../../../../src/prisma/db";
import { CostCenterForm } from "../components/CostCenterForm";
import { parseCostCenterForm } from "../cost-center.schema";
import { loadCostCenterOptions, validateCostCenterRelations } from "../cost-center.server";
import type { CostCenterActionData, CostCenterFormDefaults } from "../types/cost-center.types";

type RouteLoaderArgs = { params: { id: string } };
type RouteActionArgs = { request: Request; params: { id: string } };
const p = db.orm.public;

export async function loader({ params }: RouteLoaderArgs) {
  const company = await p.Company.where({}).first();
  if (!company) throw new Response("Company not found.", { status: 404 });

  const row = await p.CostCenter.where({ id: params.id, companyId: company.id }).first();
  if (!row) throw new Response("Cost center not found.", { status: 404 });

  const defaults: CostCenterFormDefaults = {
    costCenterCode: row.costCenterCode,
    costCenterName: row.costCenterName,
    branchId: row.branchId ?? null,
    description: row.description ?? null,
    isActive: row.isActive,
  };
  return { costCenter: defaults, options: await loadCostCenterOptions(company.id) };
}

export async function action({ request, params }: RouteActionArgs): Promise<CostCenterActionData> {
  const company = await p.Company.where({}).first();
  if (!company) return { success: false, message: "Company configuration not found." };

  const parsed = parseCostCenterForm(await request.formData());
  if (!parsed.success) {
    return { success: false, message: "Please fix the highlighted fields.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const current = await p.CostCenter.where({ id: params.id, companyId: company.id }).first();
  if (!current) return { success: false, message: "Cost center not found." };
  const data = parsed.data;

  const fieldErrors = await validateCostCenterRelations(company.id, data.branchId, current.branchId ?? null);
  const duplicate = await p.CostCenter.where({ companyId: company.id, costCenterCode: data.costCenterCode }).first();
  if (duplicate && duplicate.id !== params.id) {
    fieldErrors.costCenterCode = [`Cost Center Code "${data.costCenterCode}" already exists.`];
  }

  if (Object.keys(fieldErrors).length) {
    return { success: false, message: "Please fix the highlighted fields.", fieldErrors };
  }

  await p.CostCenter.where({ id: params.id, companyId: company.id }).updateFirst({
    costCenterCode: data.costCenterCode,
    costCenterName: data.costCenterName,
    branchId: data.branchId,
    description: data.description,
    isActive: data.isActive,
  });

  return { success: true, message: "Cost center successfully updated." };
}

export function meta() { return [{ title: "Edit Cost Center | Master Data" }]; }

type ToastMessage = { id: number; text: string };
type EditProps = { loaderData: Awaited<ReturnType<typeof loader>> };

export default function EditCostCenterRoute({ loaderData }: EditProps) {
  const { costCenter, options } = loaderData;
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

  return (
    <div className="hz-root space-y-6">
      <div>
        <Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Master Data" }, { label: "Cost Centers", to: "/master-data/cost-centers" }, { label: "Edit" }]} />
        <div className="mt-2"><h1 className="text-3xl font-bold">Edit Cost Center</h1><p className="mt-1 text-[#556b82]">Update cost center information.</p></div>
      </div>
      <CostCenterForm formId="cost-center-edit-form" options={options} isSubmitting={isSubmitting} errors={actionData?.fieldErrors} defaultValues={costCenter} />
      <ToastContainer messages={toasts} />
    </div>
  );
}
