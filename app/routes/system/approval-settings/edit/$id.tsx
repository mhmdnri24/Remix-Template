import { useEffect, useRef, useState } from "react";
import { redirect, useActionData, useNavigation } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";
import { requirePermission } from "~/.server/session";

import {
  getApprovalSettingByDocumentType,
  getApprovalSettingById,
  getAvailableApprovalMaps,
  saveApprovalSetting,
} from "../approval-setting.server";
import { ApprovalSettingForm } from "../components/ApprovalSettingForm";
import { parseApprovalSettingForm } from "../approval-setting.schema";
import {
  DOCUMENT_TYPES,
  type ApprovalDocumentType,
  type ApprovalSettingActionData,
  type ApprovalSettingFieldErrors,
  type ApprovalSettingFormValues,
} from "../types/approval-setting.types";

const BASE_PATH = "/system/approval-settings";

export async function loader({
  request,
  params,
}: {
  request: Request;
  params: { id?: string };
}) {
  const user = await requirePermission(
    request,
    "system.approval_settings:view",
  );

  if (!user.companyId) {
    throw new Response("Active company is not available.", { status: 400 });
  }

  const id = params.id ?? "";
  const url = new URL(request.url);
  const isNew = id === "new";
  const saved = url.searchParams.get("saved") === "1";

  if (isNew) {
    const documentType = url.searchParams.get("documentType") ?? "";
    if (!(DOCUMENT_TYPES as readonly string[]).includes(documentType)) {
      throw new Response("Invalid Document Type.", { status: 400 });
    }

    const existing = await getApprovalSettingByDocumentType(
      user.companyId,
      documentType,
    );
    if (existing) {
      throw redirect(`${BASE_PATH}/edit/${existing.id}${saved ? "?saved=1" : ""}`);
    }

    const mapOptions = await getAvailableApprovalMaps(
      user.companyId,
      documentType,
    );

    return {
      isNew: true,
      saved,
      settingId: null,
      values: {
        documentType: documentType as ApprovalDocumentType,
        requireApproval: true,
        approvalMapId: null,
        isActive: true,
      } satisfies ApprovalSettingFormValues,
      mapOptions,
    };
  }

  const setting = await getApprovalSettingById(user.companyId, id);
  if (!setting) {
    throw new Response("Approval Setting not found.", { status: 404 });
  }

  const mapOptions = await getAvailableApprovalMaps(
    user.companyId,
    setting.documentType,
  );

  return {
    isNew: false,
    saved,
    settingId: setting.id,
    values: {
      documentType: setting.documentType as ApprovalDocumentType,
      requireApproval: setting.requireApproval,
      approvalMapId: setting.approvalMapId,
      isActive: setting.isActive,
    } satisfies ApprovalSettingFormValues,
    mapOptions,
  };
}

export async function action({
  request,
  params,
}: {
  request: Request;
  params: { id?: string };
}): Promise<ApprovalSettingActionData | Response> {
  const user = await requirePermission(
    request,
    "system.approval_settings:update",
  );

  if (!user.companyId) {
    return {
      success: false,
      message: "Active company is not available in your session.",
    };
  }

  const formData = await request.formData();
  const parsed = parseApprovalSettingForm(formData);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as ApprovalSettingFieldErrors,
    };
  }

  const id = params.id ?? "";
  const result = await saveApprovalSetting(user.companyId, id, parsed.data);

  if (!result.success) {
    return {
      success: false,
      message: result.message,
      fieldErrors: result.fieldErrors,
    };
  }

  return redirect(`${BASE_PATH}/edit/${result.savedId ?? id}?saved=1`);
}

export function meta() {
  return [{ title: "Edit Approval Settings | System" }];
}

type ToastMessage = { id: number; text: string };

type LoaderData = Awaited<ReturnType<typeof loader>>;

export default function EditApprovalSettingRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const navigation = useNavigation();
  const actionData = useActionData<typeof action>() as
    | ApprovalSettingActionData
    | undefined;

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const lastActionDataRef = useRef<ApprovalSettingActionData | undefined>(
    undefined,
  );
  const lastSavedRef = useRef(false);

  const isSubmitting = navigation.state === "submitting";

  useEffect(() => {
    if (!actionData || lastActionDataRef.current === actionData) return;
    lastActionDataRef.current = actionData;

    const id = Date.now();
    setToasts((previous) => [...previous, { id, text: actionData.message }]);
    const timeout = setTimeout(() => {
      setToasts((previous) => previous.filter((toast) => toast.id !== id));
    }, actionData.success ? 2400 : 4000);

    return () => clearTimeout(timeout);
  }, [actionData]);

  useEffect(() => {
    if (!loaderData.saved || lastSavedRef.current) return;
    lastSavedRef.current = true;
    const id = Date.now();
    setToasts((previous) => [
      ...previous,
      { id, text: "Approval Settings saved successfully." },
    ]);
    const timeout = setTimeout(() => {
      setToasts((previous) => previous.filter((toast) => toast.id !== id));
    }, 2400);
    return () => clearTimeout(timeout);
  }, [loaderData.saved]);

  return (
    <div className="hz-root space-y-6">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "System" },
            { label: "Approval Settings", to: BASE_PATH },
            { label: loaderData.isNew ? "Configure" : "Edit" },
          ]}
        />
        <div className="mt-2">
          <h1 className="text-3xl font-bold">
            {loaderData.isNew
              ? "Configure Approval Settings"
              : "Edit Approval Settings"}
          </h1>
          <p className="mt-1 text-[#556b82]">
            Set whether this Document Type requires approval and select its
            Approval Map.
          </p>
        </div>
      </div>

      <ApprovalSettingForm
        key={loaderData.settingId ?? loaderData.values.documentType}
        formId="approval-setting-form"
        defaultValues={loaderData.values}
        mapOptions={loaderData.mapOptions}
        isSubmitting={isSubmitting}
        isNew={loaderData.isNew}
        errors={actionData?.fieldErrors}
      />

      <ToastContainer messages={toasts} />
    </div>
  );
}
