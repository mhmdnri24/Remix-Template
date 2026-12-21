import { useEffect, useRef, useState } from "react";
import { redirect, useActionData, useNavigation } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";

import type { Route } from "./+types/index";
import { db } from "../../../../../src/prisma/db";
import { ItemClassForm } from "../components/ItemClassForm";
import { parseItemClassForm } from "../item-class.schema";
import type { ItemClassActionData } from "../types/item-class.types";

const p = db.orm.public;

// ============================================================
// ACTION
// ============================================================

export async function action({
  request,
}: Route.ActionArgs): Promise<ItemClassActionData | Response> {
  const formData = await request.formData();
  const parsed = parseItemClassForm(formData);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const {
    classCode,
    className,
    itemType,
    valuationMethod,
    trackingMethod,
    isPurchasable,
    isSellable,
    description,
    isActive,
  } = parsed.data;

  // Class Code unik secara global
  const existing = await p.ItemClass.where({ classCode }).first();

  if (existing) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: {
        classCode: [`Class Code "${classCode}" already exists.`],
      },
    };
  }

  await p.ItemClass.create({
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

  return redirect("/master-data/item-classes");
}

// ============================================================
// META
// ============================================================

export function meta() {
  return [{ title: "Create Item Class | Master Data" }];
}

// ============================================================
// COMPONENT
// ============================================================

type ToastMessage = { id: number; text: string };

export default function ItemClassNewRoute() {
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
            { label: "Create" },
          ]}
        />

        <div className="mt-2">
          <h1 className="text-3xl font-bold">Create Item Class</h1>
          <p className="mt-1 text-[#556b82]">Create a new item class.</p>
        </div>
      </div>

      <ItemClassForm
        formId="item-class-form"
        isSubmitting={isSubmitting}
        errors={actionData?.fieldErrors}
      />

      <ToastContainer messages={toasts} />
    </div>
  );
}