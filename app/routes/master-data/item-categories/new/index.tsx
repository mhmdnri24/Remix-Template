import { useEffect, useRef, useState } from "react";
import { redirect, useActionData, useNavigation } from "react-router";
import { z } from "zod";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";
import type { Route } from "./+types/index";
import { db } from "../../../../../src/prisma/db";
import { ItemCategoryForm } from "../components/ItemCategoryForm";
import { parseItemCategoryForm } from "../item-category.schema";
import { loadItemCategoryOptions, validateItemCategoryRelations } from "../item-category.server";
import type { ItemCategoryActionData } from "../types/item-category.types";
const p = db.orm.public;

export async function loader() { return { options: await loadItemCategoryOptions() }; }
export async function action({ request }: Route.ActionArgs): Promise<ItemCategoryActionData | Response> {
  const parsed = parseItemCategoryForm(await request.formData());
  if (!parsed.success) return { success: false, message: "Please fix the highlighted fields.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const data = parsed.data;
  const fieldErrors = await validateItemCategoryRelations(data.parentId);
  const existing = await p.ItemCategory.where({ categoryCode: data.categoryCode }).first();
  if (existing) fieldErrors.categoryCode = [`Category Code "${data.categoryCode}" already exists.`];
  if (Object.keys(fieldErrors).length) return { success: false, message: "Please fix the highlighted fields.", fieldErrors };
  await p.ItemCategory.create({ categoryCode: data.categoryCode, categoryName: data.categoryName, parentId: data.parentId, description: data.description, isActive: data.isActive });
  return redirect("/master-data/item-categories");
}
export function meta() { return [{ title: "Create Item Category | Master Data" }]; }
type ToastMessage = { id: number; text: string };
export default function ItemCategoryNewRoute({ loaderData }: Route.ComponentProps) {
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
  const breadcrumb = <Breadcrumb items={[{ label: "Home", to: "/" }, { label: "Master Data" }, { label: "Item Categories", to: "/master-data/item-categories" }, { label: "Create" }]} />;
  return <div className="hz-root space-y-6"><div>{breadcrumb}<div className="mt-2"><h1 className="text-3xl font-bold">Create Item Category</h1><p className="mt-1 text-[#556b82]">Create a new inventory item category.</p></div></div><ItemCategoryForm formId="item-category-form" options={loaderData.options} isSubmitting={isSubmitting} errors={actionData?.fieldErrors} /><ToastContainer messages={toasts} /></div>;
}
