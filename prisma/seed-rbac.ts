import "dotenv/config";
import crypto from "node:crypto";
import { db } from "../src/prisma/db.js";

// ============================================================
// CONFIGURATION
// ============================================================

const ADMIN_EMAIL = (process.env.SEED_ADMIN_EMAIL ?? "admin@erp.local")
  .trim()
  .toLowerCase();

const ADMIN_USERNAME = (process.env.SEED_ADMIN_USERNAME ?? "admin")
  .trim()
  .toLowerCase();

const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "password123";

const ADMIN_FULL_NAME =
  process.env.SEED_ADMIN_NAME ?? "ERP System Administrator";

// ============================================================
// PASSWORD HASH
// Compatible with verifyPassword() in app/.server/auth.ts
// Format: scrypt:<salt>:<hex>
// ============================================================

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");

  return `scrypt:${salt}:${derived}`;
}

// ============================================================
// PERMISSION DEFINITIONS
// Permission format: module:action
// ============================================================

type PermissionDefinition = {
  code: string;
  name: string;
  module: string;
  description: string;
};

const moduleDefinitions = [
  {
    code: "dashboard",
    name: "Dashboard",
    actions: ["view"],
  },
  {
    code: "system.users",
    name: "User Management",
    actions: ["view", "create", "update", "delete", "export"],
  },
  {
    code: "system.roles",
    name: "Role Management",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "system.permissions",
    name: "Permission Management",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "master.company",
    name: "Company",
    actions: ["view", "update"],
  },
  {
    code: "master.branches",
    name: "Branches",
    actions: ["view", "create", "update", "delete", "export"],
  },
  {
    code: "master.departments",
    name: "Departments",
    actions: ["view", "create", "update", "delete", "export"],
  },
  {
    code: "master.warehouses",
    name: "Warehouses",
    actions: ["view", "create", "update", "delete", "export"],
  },
  {
    code: "master.items",
    name: "Inventory Items",
    actions: ["view", "create", "update", "delete", "export"],
  },
  {
    code: "master.item_classes",
    name: "Item Classes",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "master.vendors",
    name: "Vendors",
    actions: ["view", "create", "update", "delete", "export"],
  },
  {
    code: "master.customers",
    name: "Customers",
    actions: ["view", "create", "update", "delete", "export"],
  },
  {
    code: "master.accounts",
    name: "Chart of Accounts",
    actions: ["view", "create", "update", "delete", "export"],
  },
  {
    code: "inventory",
    name: "Inventory",
    actions: ["view", "create", "update", "delete", "export", "approve"],
  },
  {
    code: "procurement.purchase_requests",
    name: "Purchase Requests",
    actions: ["view", "create", "update", "delete", "approve", "export", "submit", "cancel"],
  },
  {
    code: "procurement.purchase_requisitions",
    name: "Purchase Requisitions",
    actions: [
      "view", "create", "update", "cancel", "approve", "submit",
      "view_bidding", "manage_bidding", "create_quotation", "edit_quotation", "revise_quotation",
      "view_comparison", "select_award", "submit_award", "cancel_award",
    ],
  },
  {
    code: "procurement.purchase_orders",
    name: "Purchase Orders",
    actions: ["view", "create", "update", "delete", "approve", "export","submit"],
  },
  {
    code: "procurement.purchase_receipts",
    name: "Purchase Receipts",
    actions: ["view", "create", "update", "delete", "approve", "export","submit", "confirm", "post"],
  },
  {
    code: "procurement.purchase_returns",
    name: "Purchase Returns",
    actions: ["view", "create", "update", "delete", "approve", "export","submit", "confirm", "post"],
  },
  {
    code: "ap.bills",
    name: "Accounts Payable Bills",
    actions: [
      "view",
      "create",
      "update",
      "delete",
      "approve",
      "post",
      "export",
    ],
  },
  {
    code: "ap.payments",
    name: "Accounts Payable Payments",
    actions: [
      "view",
      "create",
      "update",
      "delete",
      "approve",
      "post",
      "export",
    ],
  },
  {
    code: "ap.vendor_invoices",
    name: "Accounts Payable Vendor Invoices",
    actions: [
      "view",
      "create",
      "update",
      "delete",
      "approve",
      "post",
      "export",
    ],
  },
  {
    code: "sales.orders",
    name: "Sales Orders",
    actions: ["view", "create", "update", "delete", "approve", "export"],
  },
  {
    code: "sales.shipments",
    name: "Sales Shipments",
    actions: ["view", "create", "update", "delete", "approve", "export"],
  },
  {
    code: "ar.invoices",
    name: "Accounts Receivable Invoices",
    actions: [
      "view",
      "create",
      "update",
      "delete",
      "approve",
      "post",
      "export",
    ],
  },
  {
    code: "ar.receipts",
    name: "Accounts Receivable Receipts",
    actions: [
      "view",
      "create",
      "update",
      "delete",
      "approve",
      "post",
      "export",
    ],
  },
  {
    code: "accounting.journals",
    name: "Journal Entries",
    actions: [
      "view",
      "create",
      "update",
      "delete",
      "approve",
      "post",
      "export",
    ],
  },
  {
    code: "accounting.periods",
    name: "Financial Periods",
    actions: ["view", "create", "update", "close"],
  },
  {
    code: "accounting.reports",
    name: "Financial Reports",
    actions: ["view", "export"],
  },
  {
    code: "manufacturing.bom",
    name: "Bill of Materials",
    actions: ["view", "create", "update", "delete", "export"],
  },
  {
    code: "manufacturing.production",
    name: "Production Orders",
    actions: [
      "view",
      "create",
      "update",
      "delete",
      "approve",
      "post",
      "export",
    ],
  },
  {
    code: "settings",
    name: "System Settings",
    actions: ["view", "update"],
  },
  {
    code: "accounting.fiscal_years",
    name: "Fiscal Years",
    actions: ["view", "create", "update", "close"],
  },
  {
    code: "accounting.periods",
    name: "Accounting Periods",
    actions: ["view", "create", "update", "close"],
  },
  {
    code: "accounting.account_determination",
    name: "Account Determination",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "accounting.journals",
    name: "Journal Entries",
    actions: [
      "view",
      "create",
      "update",
      "delete",
      "post",
      "reverse",
      "export",
    ],
  },
  {
    code: "accounting.reports",
    name: "Financial Reports",
    actions: ["view", "export"],
  },
  {
    code: "accounting.gl",
    name: "General Ledger",
    actions: ["view", "export"],
  },

  {
    code: "master.cost_centers",
    name: "Cost Centers",
    actions: ["view", "create", "update", "delete", "export"],
  },
  {
    code: "master.item_categories",
    name: "Item Categories",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "master.item_account_mapping",
    name: "Item Account Mapping",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "master.uom",
    name: "Units of Measure",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "master.currencies",
    name: "Currencies",
    actions: ["view", "create", "update"],
  },
  {
    code: "master.exchange_rates",
    name: "Exchange Rates",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "master.payment_terms",
    name: "Payment Terms",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "master.tax_categories",
    name: "Tax Categories",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "master.tax_codes",
    name: "Tax Codes",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "master.bank_accounts",
    name: "Bank Accounts",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "master.payment_methods",
    name: "Payment Methods",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "master.shipping_methods",
    name: "Shipping Methods",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "procurement.quotations",
    name: "Request for Quotation",
    actions: ["view", "create", "update", "delete", "approve", "export"],
  },
  {
    code: "procurement.inquiries",
    name: "Procurement Inquiries",
    actions: ["view", "export"],
  },
  {
    code: "sales.invoices",
    name: "Sales Invoices",
    actions: [
      "view",
      "create",
      "update",
      "delete",
      "approve",
      "post",
      "export",
    ],
  },
  {
    code: "sales.inquiries",
    name: "Sales Inquiries",
    actions: ["view", "export"],
  },
  {
    code: "cash.transactions",
    name: "Cash Transactions",
    actions: [
      "view",
      "create",
      "update",
      "delete",
      "approve",
      "post",
      "export",
    ],
  },
  {
    code: "cash.bank_statements",
    name: "Bank Statements",
    actions: ["view", "create", "update", "delete", "import"],
  },
  {
    code: "cash.reconciliation",
    name: "Bank Reconciliation",
    actions: ["view", "create", "update", "approve"],
  },
  {
    code: "accounting.fiscal_years",
    name: "Fiscal Years",
    actions: ["view", "create", "update", "close"],
  },
  {
    code: "accounting.account_determination",
    name: "Account Determination",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "accounting.gl",
    name: "General Ledger",
    actions: ["view", "export"],
  },
  {
    code: "accounting.trial_balance",
    name: "Trial Balance",
    actions: ["view", "export"],
  },
  {
    code: "accounting.period_closing",
    name: "Period Closing",
    actions: ["view", "close"],
  },
  {
    code: "manufacturing.routings",
    name: "Production Routings",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "manufacturing.material_issues",
    name: "Material Issues",
    actions: ["view", "create", "update", "post"],
  },
  {
    code: "manufacturing.completions",
    name: "Production Completions",
    actions: ["view", "create", "update", "post"],
  },
  {
    code: "system.user_roles",
    name: "User Role Assignment",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "system.numbering",
    name: "Document Numbering",
    actions: ["view", "create", "update"],
  },

  {
    code: "inventory.overview",
    name: "Inventory Overview",
    actions: ["view"],
  },
  {
    code: "inventory.receipts",
    name: "Inventory Receipts",
    actions: ["view", "create", "update", "delete", "post", "export"],
  },
  {
    code: "inventory.issues",
    name: "Inventory Issues",
    actions: ["view", "create", "update", "delete", "post", "export"],
  },
  {
    code: "inventory.transfers",
    name: "Inventory Transfers",
    actions: ["view", "create", "update", "delete", "post", "export"],
  },
  {
    code: "inventory.adjustments",
    name: "Inventory Adjustments",
    actions: [
      "view",
      "create",
      "update",
      "delete",
      "post",
      "approve",
      "export",
    ],
  },
  {
    code: "inventory.physical_inventory",
    name: "Physical Inventory",
    actions: ["view", "create", "update", "approve", "post", "export"],
  },
  {
    code: "inventory.inquiries",
    name: "Inventory Inquiries",
    actions: ["view", "export"],
  },
  {
    code: "inventory.on_hand",
    name: "Inventory On Hand",
    actions: ["view", "export"],
  },
  {
    code: "inventory.transaction_history",
    name: "Inventory Transaction History",
    actions: ["view", "export"],
  },
  {
    code: "inventory.stock_card",
    name: "Stock Card",
    actions: ["view", "export"],
  },
  {
    code: "inventory.stock_count",
    name: "Stock Count",
    actions: [
      "view",
      "create",
      "update",
      "delete",
      "approve",
      "post",
      "export",
    ],
  },
  {
    code: "inventory.transactions",
    name: "Inventory Transactions",
    actions: ["view", "export"],
  },
  {
    code: "procurement.order_inquiry",
    name: "Purchase Order Inquiry",
    actions: ["view", "export"],
  },
  {
    code: "procurement.receipt_inquiry",
    name: "Purchase Receipt Inquiry",
    actions: ["view", "export"],
  },
  {
    code: "sales.order_inquiry",
    name: "Sales Order Inquiry",
    actions: ["view", "export"],
  },
  {
    code: "sales.shipment_inquiry",
    name: "Sales Shipment Inquiry",
    actions: ["view", "export"],
  },
  {
    code: "accounting.account_inquiry",
    name: "Account Inquiry",
    actions: ["view", "export"],
  },
  {
    code: "accounting.trial_balance",
    name: "Trial Balance",
    actions: ["view", "export"],
  },
  {
    code: "accounting.period_closing",
    name: "Period Closing",
    actions: ["view", "close"],
  },
  {
    code: "accounting.currency_revaluation",
    name: "Currency Revaluation",
    actions: [
      "view",
      "create",
      "update",
      "approve",
      "post",
      "reverse",
      "export",
    ],
  },
  {
    code: "system.approval_workflows",
    name: "Approval Workflows",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "system.preferences",
    name: "ERP Preferences",
    actions: ["view", "update"],
  },
  {
    code: "system.workgroups",
    name: "Workgroups",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "system.approval_workflows",
    name: "Approval Workflows",
    actions: ["view", "create", "update", "delete"],
  },
  {
    code: "system.approval_settings",
    name: "Approval Settings",
    actions: ["view", "update"],
  },
  {
    code: "workflow.my_approvals",
    name: "My Approvals",
    actions: ["view", "approve", "reject", "return"],
  },
  {
    code: "workflow.approval_history",
    name: "Approval History",
    actions: ["view", "export"],
  },

{
  code: "purchasing.purchase_request_classes",
  name: "Purchase Request Classes",
  actions: [
    "view",
    "create",
    "update",
    "delete",
  ],
},

] as const;

const actionNames: Record<string, string> = {
  view: "View",
  create: "Create",
  update: "Update",
  delete: "Delete",
  export: "Export",
  approve: "Approve",
  reject: "Reject",
  return: "Return",
  post: "Post",
  close: "Close",
  reverse: "Reverse",
  import: "Import",
  submit: "Submit",
  cancel: "Cancel",
  confirm: "Confirm",  
  view_bidding: "View Bidding",
  manage_bidding: "Manage Bidding Vendors",
  create_quotation: "Create Quotation",
  edit_quotation: "Edit Quotation",
  revise_quotation: "Revise Quotation",
  view_comparison: "View Comparison",
  select_award: "Select Award",
  submit_award: "Submit Award",
  cancel_award: "Cancel Award",
};

const permissions: PermissionDefinition[] = moduleDefinitions.flatMap(
  (module) =>
    module.actions.map((action) => ({
      code: `${module.code}:${action}`,
      name: `${module.name} - ${actionNames[action]}`,
      module: module.code,
      description: `${actionNames[action]} access for ${module.name}`,
    })),
);

// ============================================================
// ROLE DEFINITIONS
// ============================================================

type RoleDefinition = {
  code: string;
  name: string;
  description: string;
  allowedModules: string[];
  excludedPermissions?: string[];
};

const roles: RoleDefinition[] = [
  {
    code: "SUPER_ADMIN",
    name: "Super Administrator",
    description: "Full access to all ERP modules and functions.",
    allowedModules: ["*"],
  },
  {
    code: "ADMIN",
    name: "Administrator",
    description: "ERP administration and operational management.",
    allowedModules: ["*"],
    excludedPermissions: ["system.permissions:delete"],
  },
  {
    code: "FINANCE",
    name: "Finance",
    description: "Finance, accounting, accounts payable and receivable.",
    allowedModules: [
      "system.preferences",
      "system.approval_workflows",
      "dashboard",
      "master.company",
      "master.accounts",
      "master.vendors",
      "master.customers",
      "accounting.fiscal_years",
      "accounting.periods",
      "accounting.account_determination",
      "accounting.journals",
      "accounting.reports",
      "accounting.gl",
      "ap.bills",
      "ap.payments",
      "ar.invoices",
      "ar.receipts",
      "accounting.account_inquiry",
      "accounting.trial_balance",
      "accounting.period_closing",
      "accounting.currency_revaluation",
      "system.workgroups",
"system.approval_settings",
"workflow.my_approvals",
"workflow.approval_history",
    ],
  },
  {
    code: "PURCHASING",
    name: "Purchasing",
    description: "Purchase requests, purchase orders and vendor management.",
    allowedModules: [
      "system.preferences",
      "system.approval_workflows",
      "dashboard",
      "master.vendors",
      "master.items",
      "procurement.purchase_requests",
      "procurement.purchase_requisitions",
      "procurement.purchase_orders",
      "procurement.purchase_receipts",
      "procurement.purchase_returns",
      "procurement.quotations",
      "procurement.inquiries",
      "procurement.order_inquiry",
      "procurement.receipt_inquiry",
      "system.workgroups",
"system.approval_settings",
"workflow.my_approvals",
"workflow.approval_history",
    ],
  },
  {
    code: "WAREHOUSE",
    name: "Warehouse",
    description: "Inventory and warehouse operations.",
    allowedModules: [
      "system.preferences",
      "system.approval_workflows",
      "dashboard",
      "master.warehouses",
      "master.items",

      "inventory",
      "inventory.overview",
      "inventory.receipts",
      "inventory.issues",
      "inventory.transfers",
      "inventory.adjustments",
      "inventory.stock_count",
      "inventory.on_hand",
      "inventory.transactions",
      "inventory.stock_card",

      "procurement.purchase_receipts",
      "sales.shipments",
      "workflow.my_approvals",
"workflow.approval_history",
    ],
  },
  {
    code: "SALES",
    name: "Sales",
    description: "Customer and sales order management.",
    allowedModules: [
      "system.preferences",
      "system.approval_workflows",
      "dashboard",
      "master.customers",
      "master.items",
      "master.payment_terms",
      "sales.orders",
      "sales.shipments",
      "sales.invoices",
      "sales.inquiries",
      "sales.order_inquiry",
      "sales.shipment_inquiry",
      "ar.invoices",
      "ar.receipts",
      "workflow.my_approvals",
"workflow.approval_history",
    ],
  },
];

// ============================================================
// MAIN SEED
// ============================================================

async function main() {
  if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 10) {
    throw new Error("Admin password must be at least 10 characters.");
  }

  console.log("Starting ERP User & RBAC seeder...");

  await db.transaction(async (tx) => {
    // --------------------------------------------------------
    // 1. FIND COMPANY
    // --------------------------------------------------------

    console.log("Finding ERP company...");

    const companies = await tx.orm.public.Company.all();

    if (companies.length === 0) {
      throw new Error("Company not found. Run the master data seeder first.");
    }

    if (companies.length > 1) {
      throw new Error(
        "Multiple companies found. This ERP is configured as Single Company.",
      );
    }

    const company = companies[0];

    if (!company) {
      throw new Error("Company record could not be resolved.");
    }

    console.log(`Company: ${company.companyName}`);

    // --------------------------------------------------------
    // 2. CREATE / UPDATE PERMISSIONS
    // --------------------------------------------------------

    console.log("Seeding permissions...");

    const permissionRecords = new Map<string, { id: string }>();

    for (const definition of permissions) {
      let permission = await tx.orm.public.Permission.where({
        permissionCode: definition.code,
      }).first();

      if (!permission) {
        permission = await tx.orm.public.Permission.create({
          permissionCode: definition.code,
          permissionName: definition.name,
          moduleCode: definition.module,
          description: definition.description,
        });
      } else {
        await tx.orm.public.Permission.where({ id: permission.id }).updateFirst(
          {
            permissionName: definition.name,
            moduleCode: definition.module,
            description: definition.description,
          },
        );
      }

      permissionRecords.set(definition.code, permission);
    }

    // --------------------------------------------------------
    // 3. CREATE / UPDATE ROLES
    // --------------------------------------------------------

    console.log("Seeding roles...");

    const roleRecords = new Map<string, { id: string }>();

    for (const definition of roles) {
      let role = await tx.orm.public.Role.where({
        companyId: company.id,
        roleCode: definition.code,
      }).first();

      if (!role) {
        role = await tx.orm.public.Role.create({
          companyId: company.id,
          roleCode: definition.code,
          roleName: definition.name,
          description: definition.description,
          isSystem: true,
          isActive: true,
        });
      } else {
        await tx.orm.public.Role.where({ id: role.id }).updateFirst({
          roleName: definition.name,
          description: definition.description,
          isSystem: true,
          isActive: true,
        });
      }

      roleRecords.set(definition.code, role);
    }

    // --------------------------------------------------------
    // 4. ASSIGN PERMISSIONS TO ROLES
    // --------------------------------------------------------

    console.log("Assigning role permissions...");

    for (const definition of roles) {
      const role = roleRecords.get(definition.code);

      if (!role) {
        throw new Error(`Role ${definition.code} not found.`);
      }

      const allowedPermissions = permissions.filter((permission) => {
        if (definition.allowedModules.includes("*")) {
          return !definition.excludedPermissions?.includes(permission.code);
        }

        return definition.allowedModules.includes(permission.module);
      });

      for (const permissionDefinition of allowedPermissions) {
        const permission = permissionRecords.get(permissionDefinition.code);

        if (!permission) {
          throw new Error(`Permission ${permissionDefinition.code} not found.`);
        }

        const existing = await tx.orm.public.RolePermission.where({
          roleId: role.id,
          permissionId: permission.id,
        }).first();

        if (!existing) {
          await tx.orm.public.RolePermission.create({
            roleId: role.id,
            permissionId: permission.id,
          });
        }
      }
    }

    // --------------------------------------------------------
    // 5. CREATE / UPDATE ADMIN USER
    // --------------------------------------------------------

    console.log("Seeding administrator...");

    let admin = await tx.orm.public.AppUser.where({
      email: ADMIN_EMAIL,
    }).first();

    if (!admin) {
      admin = await tx.orm.public.AppUser.create({
        email: ADMIN_EMAIL,
        username: ADMIN_USERNAME,
        passwordHash: hashPassword(ADMIN_PASSWORD),
        fullName: ADMIN_FULL_NAME,
        status: "ACTIVE",
        emailVerifiedAt: new Date(),
        failedLoginCount: 0,
        mustChangePassword: true,
        passwordChangedAt: null,
      });
    } else {
      await tx.orm.public.AppUser.where({ id: admin.id }).updateFirst({
        username: ADMIN_USERNAME,
        fullName: ADMIN_FULL_NAME,
        status: "ACTIVE",
        failedLoginCount: 0,
        lockedUntil: null,
      });
    }

    // --------------------------------------------------------
    // 6. ASSIGN USER TO COMPANY
    // --------------------------------------------------------

    console.log("Assigning administrator to company...");

    let userCompany = await tx.orm.public.UserCompany.where({
      userId: admin.id,
      companyId: company.id,
    }).first();

    if (!userCompany) {
      userCompany = await tx.orm.public.UserCompany.create({
        userId: admin.id,
        companyId: company.id,
        isDefault: true,
        isActive: true,
      });
    } else {
      await tx.orm.public.UserCompany.where({ id: userCompany.id }).updateFirst(
        {
          isDefault: true,
          isActive: true,
        },
      );
    }

    // --------------------------------------------------------
    // 7. ASSIGN SUPER ADMIN ROLE
    // --------------------------------------------------------

    console.log("Assigning SUPER_ADMIN role...");

    const superAdminRole = roleRecords.get("SUPER_ADMIN");

    if (!superAdminRole) {
      throw new Error("SUPER_ADMIN role not found.");
    }

    const existingUserRole = await tx.orm.public.UserRole.where({
      userCompanyId: userCompany.id,
      roleId: superAdminRole.id,
      scope: "COMPANY",
    }).first();

    if (!existingUserRole) {
      await tx.orm.public.UserRole.create({
        userCompanyId: userCompany.id,
        roleId: superAdminRole.id,
        scope: "COMPANY",
        branchId: null,
        warehouseId: null,
        isActive: true,
      });
    } else {
      await tx.orm.public.UserRole.where({
        id: existingUserRole.id,
      }).updateFirst({
        isActive: true,
        expiresAt: null,
      });
    }

    console.log("User & RBAC seed completed.");
  });

  console.log("----------------------------------------");
  console.log("ERP RBAC seeder completed successfully.");
  console.log(`Admin email: ${ADMIN_EMAIL}`);
  console.log(`Admin username: ${ADMIN_USERNAME}`);
  console.log("Admin role: SUPER_ADMIN");
  console.log("Scope: COMPANY");
  console.log("----------------------------------------");
}

main()
  .catch((error) => {
    console.error("ERP RBAC seeder failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.close();
  });
