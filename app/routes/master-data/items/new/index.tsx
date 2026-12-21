import { useEffect, useRef, useState } from "react";
import { redirect, useActionData, useNavigation } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";

import type { Route } from "./+types/index";
import { db } from "../../../../../src/prisma/db";
import { ItemForm } from "../components/ItemForm";
import { loadItemOptions } from "../item.server";
import { parseItemForm } from "../item.schema";
import type { ItemActionData, ItemFieldErrors } from "../types/item.types";

const p = db.orm.public;

// ============================================================
// LOADER
// ============================================================

export async function loader() {
  return { options: await loadItemOptions() };
}

// ============================================================
// ACTION
// ============================================================

export async function action({
  request,
}: Route.ActionArgs): Promise<ItemActionData | Response> {
  const formData = await request.formData();
  const parsed = parseItemForm(formData);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const data = parsed.data;
  const fieldErrors: ItemFieldErrors = {};

  // Item Code unik secara global
  const existing = await p.InventoryItem.where({
    itemCode: data.itemCode,
  }).first();

  if (existing) {
    fieldErrors.itemCode = [`Item Code "${data.itemCode}" already exists.`];
  }

  // Validasi relasi
  const [itemClass, uom, category] = await Promise.all([
    p.ItemClass.where({ id: data.itemClassId }).first(),
    p.UnitOfMeasure.where({ id: data.baseUomId }).first(),
    data.categoryId
      ? p.ItemCategory.where({ id: data.categoryId }).first()
      : Promise.resolve(null),
  ]);

  if (!itemClass) fieldErrors.itemClassId = ["Selected item class not found."];
  if (!uom) fieldErrors.baseUomId = ["Selected unit of measure not found."];
  if (data.categoryId && !category) {
    fieldErrors.categoryId = ["Selected category not found."];
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors,
    };
  }

  await p.InventoryItem.create({
    itemCode: data.itemCode,
    itemName: data.itemName,
    description: data.description,
    itemClassId: data.itemClassId,
    categoryId: data.categoryId,
    baseUomId: data.baseUomId,
    itemTypeOverride: data.itemTypeOverride,
    valuationMethodOverride: data.valuationMethodOverride,
    trackingMethodOverride: data.trackingMethodOverride,
    isPurchasableOverride: data.isPurchasableOverride,
    isSellableOverride: data.isSellableOverride,
    manufacturer: data.manufacturer,
    brand: data.brand,
    barcode: data.barcode,
    isActive: data.isActive,
  });

  return redirect("/master-data/items");
}

// ============================================================
// META
// ============================================================

export function meta() {
  return [{ title: "Create Item | Master Data" }];
}

// ============================================================
// COMPONENT
// ============================================================

type ToastMessage = { id: number; text: string };

export default function ItemNewRoute({ loaderData }: Route.ComponentProps) {
  const navigation = useNavigation();
  const actionData = useActionData<typeof action>() as
    | ItemActionData
    | undefined;

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const lastActionDataRef = useRef<ItemActionData | undefined>(undefined);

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
        { label: "Items", to: "/master-data/items" },
        { label: "Create" },
      ]}
    />
  );

  const { options } = loaderData;
  const hasActiveClass = options.classes.some((row) => row.isActive);
  const hasActiveUom = options.uoms.some((row) => row.isActive);

  if (!hasActiveClass || !hasActiveUom) {
    return (
      <div className="hz-root space-y-4">
        {breadcrumb}

        <div className="rounded-lg border border-[#e5e8eb] bg-white p-5 text-sm">
          {!hasActiveClass && !hasActiveUom
            ? "No active Item Class and Unit of Measure available."
            : !hasActiveClass
              ? "No active Item Class available."
              : "No active Unit of Measure available."}{" "}
          Please create them first.
        </div>
      </div>
    );
  }

  return (
    <div className="hz-root space-y-6">
      <div>
        {breadcrumb}

        <div className="mt-2">
          <h1 className="text-3xl font-bold">Create Item</h1>
          <p className="mt-1 text-[#556b82]">Create a new inventory item.</p>
        </div>
      </div>

      <ItemForm
        formId="item-form"
        options={options}
        isSubmitting={isSubmitting}
        errors={actionData?.fieldErrors}
      />

      <ToastContainer messages={toasts} />
    </div>
  );
}