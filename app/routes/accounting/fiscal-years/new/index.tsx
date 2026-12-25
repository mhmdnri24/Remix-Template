import { useEffect, useRef, useState } from "react";
import { redirect, useActionData, useNavigation } from "react-router";
import { z } from "zod";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";
import type { Route } from "./+types/index";
import { db } from "../../../../../src/prisma/db";
import { FiscalYearForm } from "../components/FiscalYearForm";
import { parseFiscalYearForm } from "../fiscal-year.schema";
import { toDateInput, validateFiscalYearRelations } from "../fiscal-year.server";
import type { FiscalYearActionData } from "../types/fiscal-year.types";
const p = db.orm.public;
export async function loader() { const company = await p.Company.where({}).first(); return { companyExists: Boolean(company) }; }
export async function action({ request }: Route.ActionArgs): Promise<FiscalYearActionData | Response> {
  const parsed = parseFiscalYearForm(await request.formData());
  if (!parsed.success) return { success: false, message: "Please fix the highlighted fields.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const company = await p.Company.where({}).first(); if (!company) return { success: false, message: "Company has not been configured." };
  const data = parsed.data; const existing = await p.FiscalYear.where({ companyId: company.id, yearCode: data.yearCode }).first();
  const fieldErrors = await validateFiscalYearRelations(company.id, null);
  if (existing) fieldErrors.yearCode = [`Fiscal Year Code "${data.yearCode}" already exists.`];
  if (Object.keys(fieldErrors).length) return { success: false, message: "Please fix the highlighted fields.", fieldErrors };
  await p.FiscalYear.create({ companyId: company.id, branchId: null, yearCode: data.yearCode, yearName: data.yearName, startDate: toDateInput(data.startDate), endDate: toDateInput(data.endDate), status: data.status, isActive: data.isActive });
  return redirect("/accounting/fiscal-years");
}
export function meta() { return [{ title: "Create Fiscal Year | Accounting" }]; }
type ToastMessage = { id: number; text: string };
export default function FiscalYearNewRoute({ loaderData }: Route.ComponentProps) {
  const navigation = useNavigation(); const actionData = useActionData<typeof action>() as FiscalYearActionData | undefined; const isSubmitting = navigation.state === "submitting";
  const [toasts, setToasts] = useState<ToastMessage[]>([]); const lastRef = useRef<typeof actionData>(undefined);
  useEffect(() => { if (!actionData || lastRef.current === actionData) return; lastRef.current = actionData; const id = Date.now(); setToasts((prev) => [...prev, { id, text: actionData.message }]); const timeout = setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), actionData.success ? 2400 : 5000); return () => clearTimeout(timeout); }, [actionData]);
  return <div className="hz-root space-y-6"><div><Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Accounting" }, { label: "Fiscal Years & Periods", to: "/accounting/fiscal-years" }, { label: "Create" }]}/><h1 className="mt-2 text-3xl font-bold">Create Fiscal Year</h1><p className="mt-1 text-[#556b82]">Define a fiscal year before generating accounting periods.</p></div>{!loaderData.companyExists ? <p className="rounded-lg border p-5 text-sm">Company information has not been configured.</p> : <FiscalYearForm formId="fiscal-year-create-form" isSubmitting={isSubmitting} errors={actionData?.fieldErrors}/>}<ToastContainer messages={toasts}/></div>;
}
