import { useEffect, useRef, useState } from "react";
import { useActionData, useNavigation } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";

import { db } from "../../../../../src/prisma/db";
import { ItemClassForm } from "../components/ItemClassForm";
import { parseItemClassForm } from "../item-class.schema";
import type {
  ItemClassActionData,
  ItemType,
  TrackingMethod,
  ValuationMethod,
} from "../types/item-class.types";

type RouteLoaderArgs = { params: { id: string } };
type RouteActionArgs = { request: Request; params: { id: string } };

const p = db.orm.public;

// ============================================================
// LOADER
// ============================================================

export async function loader({ params }: RouteLoaderArgs) {
  const itemClass = await p.ItemClass.where({ id: params.id }).first();

  if (!itemClass) {
    throw new Response("Item class not found.", { status: 404 });
  }

  // Jika sudah dipakai item, klasifikasi dikunci
  const usedByItem = await p.InventoryItem.where({
    itemClassId: params.id,
  }).first();

  return {
    lockClassification: Boolean(usedByItem),
    itemClass: {
      id: itemClass.id,
      classCode: itemClass.classCode,
      className: itemClass.className,
      itemType: itemClass.itemType as ItemType,
      valuationMethod: itemClass.valuationMethod as ValuationMethod,
      trackingMethod: itemClass.trackingMethod as TrackingMethod,
      isPurchasable: itemClass.isPurchasable,
      isSellable: itemClass.isSellable,
      description: itemClass.description ?? null,
      isActive: itemClass.isActive,
    },
  };
}

// ============================================================
// ACTION
// ============================================================

export async function action({
  request,
  params,
}: RouteActionArgs): Promise<ItemClassActionData> {
  const formData = await request.formData();
  const parsed = parseItemClassForm(formData);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const current = await p.ItemClass.where({ id: params.id }).first();

  if (!current) {
    return { success: false, message: "Item class not found." };
  }

  const {
    classCode,
    className,
    isPurchasable,
    isSellable,
    description,
    isActive,
  } = parsed.data;

  const duplicate = await p.ItemClass.where({ classCode }).first();

  if (duplicate && duplicate.id !== params.id) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: {
        classCode: [`Class Code "${classCode}" already exists.`],
      },
    };
  }

  // Server-side lock: abaikan nilai kiriman jika class sudah dipakai item
  const usedByItem = await p.InventoryItem.where({
    itemClassId: params.id,
  }).first();

  const itemType = usedByItem ? current.itemType : parsed.data.itemType;
  const valuationMethod = usedByItem
    ? current.valuationMethod
    : parsed.data.valuationMethod;
  const trackingMethod = usedByItem
    ? current.trackingMethod
    : parsed.data.trackingMethod;

  await p.ItemClass.where({ id: params.id }).updateFirst({
    classCode,
    className,
    itemType,
    valuationMethod,
    trackingMethod,
    isPurchasable,
    isSellable,
    description,
    isActive,
  });

  return { success: true, message: "Item class successfully updated." };
}

// ============================================================
// META
// ============================================================

export function meta() {
  return [{ title: "Edit Item Class | Master Data" }];
}

// ============================================================
// COMPONENT
// ============================================================

type ToastMessage = { id: number; text: string };

type EditProps = { loaderData: Awaited<ReturnType<typeof loader>> };

export default function EditItemClassRoute({ loaderData }: EditProps) {
  const { itemClass, lockClassification } = loaderData;

  const navigation = useNavigation();
  const actionData = useActionData<typeof action>() as
    | ItemClassActionData
    | undefined;

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const lastActionDataRef = useRef<ItemClassActionData | undefined>(undefined);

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
            { label: "Item Classes", to: "/master-data/item-classes" },
            { label: "Edit" },
          ]}
        />

        <div className="mt-2">
          <h1 className="text-3xl font-bold">Edit Item Class</h1>
          <p className="mt-1 text-[#556b82]">Update item class information.</p>
        </div>
      </div>

      <ItemClassForm
        formId="item-class-edit-form"
        isSubmitting={isSubmitting}
        errors={actionData?.fieldErrors}
        lockClassification={lockClassification}
        defaultValues={itemClass}
      />

      <ToastContainer messages={toasts} />
    </div>
  );
}