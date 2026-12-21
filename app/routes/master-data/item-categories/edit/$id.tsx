import { useEffect, useRef, useState } from "react";
import { useActionData, useNavigation } from "react-router";
import { z } from "zod";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";
import { db } from "../../../../../src/prisma/db";
import { ItemCategoryForm } from "../components/ItemCategoryForm";
import { parseItemCategoryForm } from "../item-category.schema";
import { loadItemCategoryOptions, validateItemCategoryRelations } from "../item-category.server";
import type { ItemCategoryActionData, ItemCategoryFormDefaults } from "../types/item-category.types";
type RouteLoaderArgs = { params: { id: string } };
type RouteActionArgs = { request: Request; params: { id: string } };
const p = db.orm.public;

export async function loader({ params }: RouteLoaderArgs) {
  const row = await p.ItemCategory.where({ id: params.id }).first();
  if (!row) throw new Response("Item category not found.", { status: 404 });
  const defaults: ItemCategoryFormDefaults = { categoryCode: row.categoryCode, categoryName: row.categoryName, parentId: row.parentId ?? null, description: row.description ?? null, isActive: row.isActive };
  return { itemCategory: defaults, options: await loadItemCategoryOptions(row.id) };
}
export async function action({ request, params }: RouteActionArgs): Promise<ItemCategoryActionData> {
  const current = await p.ItemCategory.where({ id: params.id }).first();
  if (!current) return { success: false, message: "Item category not found." };
  const parsed = parseItemCategoryForm(await request.formData());
  if (!parsed.success) return { success: false, message: "Please fix the highlighted fields.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const data = parsed.data;
  const fieldErrors = await validateItemCategoryRelations(data.parentId, params.id);
  const duplicate = await p.ItemCategory.where({ categoryCode: data.categoryCode }).first();
  if (duplicate && duplicate.id !== params.id) fieldErrors.categoryCode = [`Category Code "${data.categoryCode}" already exists.`];
  if (Object.keys(fieldErrors).length) return { success: false, message: "Please fix the highlighted fields.", fieldErrors };
  await p.ItemCategory.where({ id: params.id }).updateFirst({ categoryCode: data.categoryCode, categoryName: data.categoryName, parentId: data.parentId, description: data.description, isActive: data.isActive });
  return { success: true, message: "Item category successfully updated." };
}
export function meta() { return [{ title: "Edit Item Category | Master Data" }]; }
type ToastMessage = { id: number; text: string };
type EditProps = { loaderData: Awaited<ReturnType<typeof loader>> };
export default function EditItemCategoryRoute({ loaderData }: EditProps) {
  const { itemCategory, options } = loaderData;
  const navigation = useNavigation();
  const actionData = useActionData<typeof action>() as ItemCategoryActionData | undefined;
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const lastActionDataRef = useRef<ItemCategoryActionData | undefined>(undefined);
  const isSubmitting = navigation.state === "submitting";
  useEffect(() => {
    if (!actionData || lastActionDataRef.current === actionData) return;
    lastActionDataRef.current = actionData;
    const id = Date.now(); setToasts((previous) => [...previous, { id, text: actionData.message }]);
    const timeout = setTimeout(() => setToasts((previous) => previous.filter((toast) => toast.id !== id)), 2400);
    return () => clearTimeout(timeout);
  }, [actionData]);
  return <div className="hz-root space-y-6"><div><Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Master Data" }, { label: "Item Categories", to: "/master-data/item-categories" }, { label: "Edit" }]} /><div className="mt-2"><h1 className="text-3xl font-bold">Edit Item Category</h1><p className="mt-1 text-[#556b82]">Update item category information and hierarchy.</p></div></div><ItemCategoryForm formId="item-category-edit-form" options={options} isSubmitting={isSubmitting} errors={actionData?.fieldErrors} defaultValues={itemCategory} /><ToastContainer messages={toasts} /></div>;
}
