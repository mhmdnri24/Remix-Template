import { useEffect, useRef, useState } from "react";
import { useActionData, useNavigation } from "react-router";
import { z } from "zod";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";
import { db } from "../../../../../src/prisma/db";
import { ItemAccountMappingForm } from "../components/ItemAccountMappingForm";
import { parseItemAccountMappingForm } from "../item-account-mapping.schema";
import { loadItemAccountMappingOptions, validateItemAccountMappingRelations } from "../item-account-mapping.server";
import type { ItemAccountMappingActionData, ItemAccountMappingDefaults } from "../types/item-account-mapping.types";
const p = db.orm.public;
type Args = { params: { id: string } };
type ActionArgs = { request: Request; params: { id: string } };

export async function loader({ params }: Args) {
  const company = await p.Company.where({}).first();
  if (!company) throw new Response("Company not found.", { status: 404 });
  const mapping = await p.ItemClassAccountMapping.where({ id: params.id, companyId: company.id }).first();
  if (!mapping) throw new Response("Item Class Account Mapping not found.", { status: 404 });
  return { mapping: { itemClassId: mapping.itemClassId, accountRole: mapping.accountRole, accountId: mapping.accountId } satisfies ItemAccountMappingDefaults, options: await loadItemAccountMappingOptions(company.id) };
}

export async function action({ request, params }: ActionArgs): Promise<ItemAccountMappingActionData> {
  const company = await p.Company.where({}).first();
  if (!company) return { success: false, message: "Company configuration not found." };
  const current = await p.ItemClassAccountMapping.where({ id: params.id, companyId: company.id }).first();
  if (!current) return { success: false, message: "Mapping not found." };
  const parsed = parseItemAccountMappingForm(await request.formData());
  if (!parsed.success) return { success: false, message: "Please fix the highlighted fields.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const data = parsed.data;
  const fieldErrors = await validateItemAccountMappingRelations(company.id, data, { itemClassId: current.itemClassId, accountId: current.accountId });
  const duplicate = await p.ItemClassAccountMapping.where({ companyId: company.id, itemClassId: data.itemClassId, accountRole: data.accountRole }).first();
  if (duplicate && duplicate.id !== params.id) fieldErrors.accountRole = ["This Account Role is already mapped for the selected Item Class."];
  if (Object.keys(fieldErrors).length) return { success: false, message: "Please fix the highlighted fields.", fieldErrors };
  await p.ItemClassAccountMapping.where({ id: params.id, companyId: company.id }).updateFirst({ itemClassId: data.itemClassId, accountRole: data.accountRole, accountId: data.accountId });
  return { success: true, message: "Item Class Account Mapping successfully updated." };
}
export function meta() { return [{ title: "Edit Item Class Account Mapping | Master Data" }]; }
type ToastMessage = { id: number; text: string };
type Props = { loaderData: Awaited<ReturnType<typeof loader>> };
export default function EditItemAccountMappingRoute({ loaderData }: Props) {
  const navigation = useNavigation();
  const actionData = useActionData<typeof action>() as ItemAccountMappingActionData | undefined;
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const lastRef = useRef<ItemAccountMappingActionData | undefined>(undefined);
  const isSubmitting = navigation.state === "submitting";
  useEffect(() => { if (!actionData || lastRef.current === actionData) return; lastRef.current = actionData; const id = Date.now(); setToasts((old) => [...old, { id, text: actionData.message }]); const timeout = setTimeout(() => setToasts((old) => old.filter((item) => item.id !== id)), 2400); return () => clearTimeout(timeout); }, [actionData]);
  return <div className="hz-root space-y-6"><div><Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Master Data" }, { label: "Item Class Account Mapping", to: "/master-data/item-account-mapping" }, { label: "Edit" }]} /><div className="mt-2"><h1 className="text-3xl font-bold">Edit Item Class Account Mapping</h1><p className="mt-1 text-[#556b82]">Update the account assignment.</p></div></div><ItemAccountMappingForm formId="item-account-mapping-edit-form" options={loaderData.options} isSubmitting={isSubmitting} errors={actionData?.fieldErrors} defaultValues={loaderData.mapping} /><ToastContainer messages={toasts} /></div>;
}
