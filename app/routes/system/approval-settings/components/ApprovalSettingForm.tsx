import { useState } from "react";
import { Form, Link } from "react-router";
import { FileCog, Save } from "lucide-react";

import { Button, Select } from "~/components/horizon-ui-kit";
import { Panel } from "~/components/horizon-ui-kit/components/Containers";
import { Label } from "~/components/horizon-ui-kit/components/Field";

import { FieldError } from "./FieldError";
import {
  formatDocumentType,
  type ApprovalMapOption,
  type ApprovalSettingFieldErrors,
  type ApprovalSettingFormValues,
} from "../types/approval-setting.types";

type Props = {
  formId: string;
  defaultValues: ApprovalSettingFormValues;
  mapOptions: ApprovalMapOption[];
  isSubmitting: boolean;
  isNew?: boolean;
  errors?: ApprovalSettingFieldErrors;
};

export function ApprovalSettingForm({
  formId,
  defaultValues,
  mapOptions,
  isSubmitting,
  isNew = false,
  errors,
}: Props) {
  const [requireApproval, setRequireApproval] = useState(
    defaultValues.requireApproval,
  );
  const [approvalMapId, setApprovalMapId] = useState(
    defaultValues.approvalMapId ?? "",
  );

  return (
    <Form id={formId} method="post" className="space-y-4" noValidate>
      <Panel>
        <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3">
          <FileCog size={17} className="text-[#0070f2]" />
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            Approval Configuration
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="documentType">Document Type *</Label>
            <Select
              id="documentType"
              value={defaultValues.documentType}
              disabled
              aria-invalid={Boolean(errors?.documentType)}
              aria-describedby={
                errors?.documentType ? "documentType-error" : undefined
              }
            >
              <option value={defaultValues.documentType}>
                {formatDocumentType(defaultValues.documentType)}
              </option>
            </Select>
            <input
              type="hidden"
              name="documentType"
              value={defaultValues.documentType}
            />
            <FieldError
              id="documentType-error"
              errors={errors?.documentType}
            />
            <p className="mt-1 text-xs text-[#667085]">
              Document Type is the unique key for this company configuration.
            </p>
          </div>

          <div>
            <Label htmlFor="requireApproval">Require Approval *</Label>
            <Select
              id="requireApproval"
              name="requireApproval"
              value={String(requireApproval)}
              onChange={(event) =>
                setRequireApproval(event.currentTarget.value === "true")
              }
              aria-invalid={Boolean(errors?.requireApproval)}
              aria-describedby={
                errors?.requireApproval ? "requireApproval-error" : undefined
              }
            >
              <option value="true">Enabled</option>
              <option value="false">Disabled</option>
            </Select>
            <FieldError
              id="requireApproval-error"
              errors={errors?.requireApproval}
            />
          </div>

          {requireApproval ? (
            <div className="md:col-span-2">
              <Label htmlFor="approvalMapId">Approval Map *</Label>
              <Select
                id="approvalMapId"
                name="approvalMapId"
                value={approvalMapId}
                onChange={(event) => setApprovalMapId(event.currentTarget.value)}
                required
                aria-invalid={Boolean(errors?.approvalMapId)}
                aria-describedby={
                  errors?.approvalMapId ? "approvalMapId-error" : undefined
                }
              >
                <option value="">Select Approval Map</option>
                {mapOptions.map((map) => (
                  <option key={map.id} value={map.id}>
                    {map.code} - {map.name}
                  </option>
                ))}
              </Select>
              <FieldError
                id="approvalMapId-error"
                errors={errors?.approvalMapId}
              />
              {mapOptions.length === 0 ? (
                <p className="mt-1 text-xs text-[#aa0808]">
                  No active Approval Map is available for this Document Type.
                  Create or activate a matching map in Approval Workflows first.
                </p>
              ) : (
                <p className="mt-1 text-xs text-[#667085]">
                  Only active Approval Maps for this Document Type and the
                  active company are listed.
                </p>
              )}
            </div>
          ) : (
            <div className="md:col-span-2 rounded-md border border-[#e5e8eb] bg-[#f8fafc] px-3 py-3 text-sm text-[#556b82]">
              Approval is disabled. The Approval Map reference will be cleared
              when this configuration is saved.
            </div>
          )}
        </div>
      </Panel>

      <div className="flex justify-end gap-2">
        <Link to="/system/approval-settings">
          <Button type="button">Cancel</Button>
        </Link>
        <button
          type="submit"
          form={formId}
          disabled={isSubmitting}
          className="rounded-md bg-[#0070f2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0057d2] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save size={15} className="mr-2 inline" />
          {isSubmitting
            ? "Saving..."
            : isNew
              ? "Create Configuration"
              : "Save Changes"}
        </button>
      </div>
    </Form>
  );
}
