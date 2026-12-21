import { useEffect, useRef, useState } from "react";
import { redirect, useActionData, useNavigation } from "react-router";
import { z } from "zod";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";
import type { Route } from "./+types/index";
import { db } from "../../../../../src/prisma/db";
import { ItemAccountMappingForm } from "../components/ItemAccountMappingForm";
import { parseItemAccountMappingForm } from "../item-account-mapping.schema";
import { loadItemAccountMappingOptions, validateItemAccountMappingRelations } from "../item-account-mapping.server";
import type { ItemAccountMappingActionData } from "../types/item-account-mapping.types";
const p = db.orm.public;

export async function loader() {
  const company = await p.Company.where({}).first();
  if (!company) return { companyExists: false as const, options: null };
  return { companyExists: true as const, options: await loadItemAccountMappingOptions(company.id) };
}

export async function action({ request }: Route.ActionArgs): Promise<ItemAccountMappingActionData | Response> {
  const formData = await request.formData();
  const parsed = parseItemAccountMappingForm(formData);
  if (!parsed.success) return { success: false, message: "Please fix the highlighted fields.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const company = await p.Company.where({}).first();
  if (!company) return { success: false, message: "Company has not been configured." };
  const data = parsed.data;
  const fieldErrors = await validateItemAccountMappingRelations(company.id, data);
  const duplicate = await p.ItemClassAccountMapping.where({ companyId: company.id, itemClassId: data.itemClassId, accountRole: data.accountRole }).first();
  if (duplicate) fieldErrors.accountRole = ["This Account Role is already mapped for the selected Item Class."];
  if (Object.keys(fieldErrors).length) return { success: false, message: "Please fix the highlighted fields.", fieldErrors };
  await p.ItemClassAccountMapping.create({ companyId: company.id, itemClassId: data.itemClassId, accountRole: data.accountRole, accountId: data.accountId });
  return redirect("/master-data/item-account-mapping");
}
export function meta() { return [{ title: "Create Item Account Mapping | Master Data" }]; }
type ToastMessage = { id: number; text: string };
export default function NewItemAccountMappingRoute({ loaderData }: Route.ComponentProps) {
  const navigation = useNavigation();
  const actionData = useActionData<typeof action>() as ItemAccountMappingActionData | undefined;
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const lastRef = useRef<ItemAccountMappingActionData | undefined>(undefined);
  const isSubmitting = navigation.state === "submitting";
  useEffect(() => { if (!actionData || lastRef.current === actionData) return; lastRef.current = actionData; const id = Date.now(); setToasts((old) => [...old, { id, text: actionData.message }]); const timeout = setTimeout(() => setToasts((old) => old.filter((item) => item.id !== id)), 2400); return () => clearTimeout(timeout); }, [actionData]);
  const breadcrumb = <Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Master Data" }, { label: "Item Class Account Mapping", to: "/master-data/item-account-mapping" }, { label: "Create" }]} />;
  if (!loaderData.companyExists || !loaderData.options) return <div className="hz-root space-y-4">{breadcrumb}<div className="rounded-lg border border-[#e5e8eb] bg-white p-5 text-sm">Company information has not been configured.</div></div>;
  return <div className="hz-root space-y-6"><div>{breadcrumb}<div className="mt-2"><h1 className="text-3xl font-bold">Create Item Class Account Mapping</h1><p className="mt-1 text-[#556b82]">Assign a Chart of Account to an Item Class and Account Role.</p></div></div><ItemAccountMappingForm formId="item-account-mapping-form" options={loaderData.options} isSubmitting={isSubmitting} errors={actionData?.fieldErrors} /><ToastContainer messages={toasts} /></div>;
}
