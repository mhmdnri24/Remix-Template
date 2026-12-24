import { db } from "../../../../src/prisma/db";
import {
  DOCUMENT_TYPES,
  isApprovalDocumentType,
  type ApprovalDocumentType,
  type ApprovalMapOption,
  type ApprovalSettingFieldErrors,
  type ApprovalSettingRow,
} from "./types/approval-setting.types";

const p = db.orm.public;

function documentTypeLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/** Include every Prisma ApprovalDocumentType, even when not configured yet. */
export async function getApprovalSettings(
  companyId: string,
  search = "",
  requireFilter = "all",
): Promise<ApprovalSettingRow[]> {
  const [settings, maps] = await Promise.all([
    p.ApprovalEntitySetting.where({ companyId }).all(),
    p.ApprovalMap.where({ companyId }).all(),
  ]);

  const settingByType = new Map(settings.map((row) => [row.documentType, row]));
  const mapById = new Map(maps.map((row) => [row.id, row]));
  const query = search.trim().toLowerCase();

  const rows: ApprovalSettingRow[] = DOCUMENT_TYPES.map((documentType) => {
    const setting = settingByType.get(documentType);
    const map = setting?.approvalMapId
      ? mapById.get(setting.approvalMapId)
      : undefined;

    return {
      id: setting?.id ?? `new:${documentType}`,
      settingId: setting?.id ?? null,
      documentType,
      documentTypeLabel: documentTypeLabel(documentType),
      configured: Boolean(setting),
      requireApproval: setting?.requireApproval ?? null,
      approvalMapId: setting?.approvalMapId ?? null,
      approvalMapCode: map?.code ?? null,
      approvalMapName: map?.name ?? null,
      isActive: setting?.isActive ?? null,
      updatedAt: setting?.updatedAt
        ? new Date(setting.updatedAt).toISOString()
        : null,
    };
  });

  return rows.filter((row) => {
    const matchesSearch =
      !query ||
      row.documentType.toLowerCase().includes(query) ||
      row.documentTypeLabel.toLowerCase().includes(query) ||
      `${row.approvalMapCode ?? ""} ${row.approvalMapName ?? ""}`
        .toLowerCase()
        .includes(query);

    const matchesRequire =
      requireFilter === "all" ||
      (requireFilter === "enabled" && row.requireApproval === true) ||
      (requireFilter === "disabled" && row.requireApproval === false) ||
      (requireFilter === "unconfigured" && !row.configured);

    return matchesSearch && matchesRequire;
  });
}

export async function getApprovalSettingById(companyId: string, id: string) {
  return p.ApprovalEntitySetting.where({ id, companyId }).first();
}

export async function getApprovalSettingByDocumentType(
  companyId: string,
  documentType: string,
) {
  if (!isApprovalDocumentType(documentType)) return null;
  return p.ApprovalEntitySetting.where({ companyId, documentType }).first();
}

export async function getAvailableApprovalMaps(
  companyId: string,
  documentType: string,
): Promise<ApprovalMapOption[]> {
  if (!isApprovalDocumentType(documentType)) return [];

  const maps = await p.ApprovalMap.where({
    companyId,
    documentType,
    isActive: true,
  }).all();

  return maps
    .filter((row) => row.isActive)
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      documentType: row.documentType as ApprovalDocumentType,
      isActive: row.isActive,
    }));
}

export async function saveApprovalSetting(
  companyId: string,
  id: string,
  input: {
    documentType: string;
    requireApproval: boolean;
    approvalMapId: string | null;
  },
): Promise<{
  success: boolean;
  message: string;
  fieldErrors: ApprovalSettingFieldErrors;
  savedId?: string;
}> {
  const fieldErrors: ApprovalSettingFieldErrors = {};

  if (!isApprovalDocumentType(input.documentType)) {
    fieldErrors.documentType = ["Please select a valid Document Type."];
    return { success: false, message: "Please fix the highlighted fields.", fieldErrors };
  }

  const current = id === "new" ? null : await getApprovalSettingById(companyId, id);
  if (id !== "new" && !current) {
    return {
      success: false,
      message: "Approval Setting not found in the active company.",
      fieldErrors,
    };
  }

  // Document Type is immutable after a setting has been created.
  const documentType = current?.documentType ?? input.documentType;
  if (current && input.documentType !== current.documentType) {
    fieldErrors.documentType = [
      "Document Type cannot be changed after the configuration is created.",
    ];
  }

  if (input.requireApproval) {
    if (!input.approvalMapId) {
      fieldErrors.approvalMapId = [
        "Approval Map is required when approval is enabled.",
      ];
    } else {
      const map = await p.ApprovalMap.where({
        id: input.approvalMapId,
        companyId,
      }).first();

      if (!map) {
        fieldErrors.approvalMapId = [
          "Selected Approval Map was not found in the active company.",
        ];
      } else if (map.documentType !== documentType) {
        fieldErrors.approvalMapId = [
          "The selected Approval Map does not match the selected Document Type.",
        ];
      } else if (!map.isActive) {
        fieldErrors.approvalMapId = [
          "The selected Approval Map is inactive. Select an active Approval Map.",
        ];
      }
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { success: false, message: "Please fix the highlighted fields.", fieldErrors };
  }

  const approvalMapId = input.requireApproval ? input.approvalMapId : null;

  if (current) {
    await p.ApprovalEntitySetting.where({ id: current.id, companyId }).updateFirst({
      requireApproval: input.requireApproval,
      approvalMapId,
    });
    return {
      success: true,
      message: "Approval Settings updated successfully.",
      fieldErrors,
      savedId: current.id,
    };
  }

  const duplicate = await p.ApprovalEntitySetting.where({
    companyId,
    documentType,
  }).first();
  if (duplicate) {
    return {
      success: false,
      message: "An Approval Setting already exists for this Document Type.",
      fieldErrors: {
        documentType: [
          "An Approval Setting already exists for this Document Type.",
        ],
      },
    };
  }

  try {
    await p.ApprovalEntitySetting.create({
      companyId,
      documentType,
      requireApproval: input.requireApproval,
      approvalMapId,
      isActive: true,
    });
  } catch {
    // The unique constraint (companyId, documentType) remains the final guard
    // if two requests attempt to create the same configuration concurrently.
    const duplicateAfterConflict = await p.ApprovalEntitySetting.where({
      companyId,
      documentType,
    }).first();
    if (duplicateAfterConflict) {
      return {
        success: false,
        message: "An Approval Setting already exists for this Document Type.",
        fieldErrors: {
          documentType: [
            "An Approval Setting already exists for this Document Type.",
          ],
        },
      };
    }
    return {
      success: false,
      message: "Approval Setting could not be created. Please try again.",
      fieldErrors,
    };
  }

  const created = await p.ApprovalEntitySetting.where({
    companyId,
    documentType,
  }).first();

  return {
    success: true,
    message: "Approval Settings created successfully.",
    fieldErrors,
    savedId: created?.id,
  };
}
