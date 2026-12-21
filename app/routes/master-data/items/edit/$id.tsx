import { useEffect, useRef, useState } from "react";
import { useActionData, useNavigation } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";

import { db } from "../../../../../src/prisma/db";
import { ItemForm } from "../components/ItemForm";
import { hasStockActivity, loadItemOptions } from "../item.server";
import { parseItemForm } from "../item.schema";
import type {
  ItemActionData,
  ItemFieldErrors,
  ItemFormDefaults,
  ItemType,
  TrackingMethod,
  ValuationMethod,
} from "../types/item.types";

type RouteLoaderArgs = { params: { id: string } };
type RouteActionArgs = { request: Request; params: { id: string } };

const p = db.orm.public;

// ============================================================
// LOADER
// ============================================================

export async function loader({ params }: RouteLoaderArgs) {
  const item = await p.InventoryItem.where({ id: params.id }).first();

  if (!item) {
    throw new Response("Item not found.", { status: 404 });
  }

  const [options, lockStructure] = await Promise.all([
    loadItemOptions(),
    hasStockActivity(params.id),
  ]);

  const defaults: ItemFormDefaults = {
    itemCode: item.itemCode,
    itemName: item.itemName,
    description: item.description ?? null,
    itemClassId: item.itemClassId,
    categoryId: item.categoryId ?? null,
    baseUomId: item.baseUomId,
    itemTypeOverride: (item.itemTypeOverride ?? null) as ItemType | null,
    valuationMethodOverride: (item.valuationMethodOverride ??
      null) as ValuationMethod | null,
    trackingMethodOverride: (item.trackingMethodOverride ??
      null) as TrackingMethod | null,
    isPurchasableOverride: item.isPurchasableOverride ?? null,
    isSellableOverride: item.isSellableOverride ?? null,
    manufacturer: item.manufacturer ?? null,
    brand: item.brand ?? null,
    barcode: item.barcode ?? null,
    isActive: item.isActive,
  };

  return { item: defaults, options, lockStructure };
}

// ============================================================
// ACTION
// ============================================================

export async function action({
  request,
  params,
}: RouteActionArgs): Promise<ItemActionData> {
  const formData = await request.formData();
  const parsed = parseItemForm(formData);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const current = await p.InventoryItem.where({ id: params.id }).first();

  if (!current) {
    return { success: false, message: "Item not found." };
  }

  const data = parsed.data;
  const fieldErrors: ItemFieldErrors = {};

  const duplicate = await p.InventoryItem.where({
    itemCode: data.itemCode,
  }).first();

  if (duplicate && duplicate.id !== params.id) {
    fieldErrors.itemCode = [`Item Code "${data.itemCode}" already exists.`];
  }

  // Server-side lock: abaikan nilai kiriman jika item sudah punya stok/transaksi
  const locked = await hasStockActivity(params.id);

  const itemClassId = locked ? current.itemClassId : data.itemClassId;
  const baseUomId = locked ? current.baseUomId : data.baseUomId;
  const itemTypeOverride = locked
    ? (current.itemTypeOverride ?? null)
    : data.itemTypeOverride;
  const valuationMethodOverride = locked
    ? (current.valuationMethodOverride ?? null)
    : data.valuationMethodOverride;
  const trackingMethodOverride = locked
    ? (current.trackingMethodOverride ?? null)
    : data.trackingMethodOverride;

  // Validasi relasi hanya untuk nilai yang benar-benar berubah
  if (!locked) {
    const [itemClass, uom] = await Promise.all([
      p.ItemClass.where({ id: itemClassId }).first(),
      p.UnitOfMeasure.where({ id: baseUomId }).first(),
    ]);

    if (!itemClass) {
      fieldErrors.itemClassId = ["Selected item class not found."];
    }
    if (!uom) {
      fieldErrors.baseUomId = ["Selected unit of measure not found."];
    }
  }

  if (data.categoryId && data.categoryId !== current.categoryId) {
    const category = await p.ItemCategory.where({ id: data.categoryId }).first();

    if (!category) {
      fieldErrors.categoryId = ["Selected category not found."];
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors,
    };
  }

  await p.InventoryItem.where({ id: params.id }).updateFirst({
    itemCode: data.itemCode,
    itemName: data.itemName,
    description: data.description,
    itemClassId,
    categoryId: data.categoryId,
    baseUomId,
    itemTypeOverride,
    valuationMethodOverride,
    trackingMethodOverride,
    isPurchasableOverride: data.isPurchasableOverride,
    isSellableOverride: data.isSellableOverride,
    manufacturer: data.manufacturer,
    brand: data.brand,
    barcode: data.barcode,
    isActive: data.isActive,
  });

  return { success: true, message: "Item successfully updated." };
}

// ============================================================
// META
// ============================================================

export function meta() {
  return [{ title: "Edit Item | Master Data" }];
}

// ============================================================
// COMPONENT
// ============================================================

type ToastMessage = { id: number; text: string };

type EditProps = { loaderData: Awaited<ReturnType<typeof loader>> };

export default function EditItemRoute({ loaderData }: EditProps) {
  const { item, options, lockStructure } = loaderData;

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

  return (
    <div className="hz-root space-y-6">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Master Data" },
            { label: "Items", to: "/master-data/items" },
            { label: "Edit" },
          ]}
        />

        <div className="mt-2">
          <h1 className="text-3xl font-bold">Edit Item</h1>
          <p className="mt-1 text-[#556b82]">Update item information.</p>
        </div>
      </div>

      <ItemForm
        formId="item-edit-form"
        options={options}
        isSubmitting={isSubmitting}
        errors={actionData?.fieldErrors}
        lockStructure={lockStructure}
        defaultValues={item}
      />

      <ToastContainer messages={toasts} />
    </div>
  );
}