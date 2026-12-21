
import "dotenv/config";
import crypto from "node:crypto";
import { db } from "../src/prisma/db.js";

// ============================================================
// CONFIGURATION
// ============================================================

const ADMIN_EMAIL = (
  process.env.SEED_ADMIN_EMAIL ?? "admin@erp.local"
).trim().toLowerCase();

const ADMIN_USERNAME = (
  process.env.SEED_ADMIN_USERNAME ?? "admin"
).trim().toLowerCase();

const ADMIN_PASSWORD =
  process.env.SEED_ADMIN_PASSWORD ?? "password123";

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
    actions: ["view", "create", "update", "delete", "approve", "export"],
  },
  {
    code: "procurement.purchase_orders",
    name: "Purchase Orders",
    actions: ["view", "create", "update", "delete", "approve", "export"],
  },
  {
    code: "procurement.receipts",
    name: "Purchase Receipts",
    actions: ["view", "create", "update", "delete", "approve", "export"],
  },
  {
    code: "ap.bills",
    name: "Accounts Payable Bills",
    actions: ["view", "create", "update", "delete", "approve", "post", "export"],
  },
  {
    code: "ap.payments",
    name: "Accounts Payable Payments",
    actions: ["view", "create", "update", "delete", "approve", "post", "export"],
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
    actions: ["view", "create", "update", "delete", "approve", "post", "export"],
  },
  {
    code: "ar.receipts",
    name: "Accounts Receivable Receipts",
    actions: ["view", "create", "update", "delete", "approve", "post", "export"],
  },
  {
    code: "accounting.journals",
    name: "Journal Entries",
    actions: ["view", "create", "update", "delete", "approve", "post", "export"],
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
    actions: ["view", "create", "update", "delete", "approve", "post", "export"],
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
  actions: ["view", "create", "update", "delete", "post", "reverse", "export"],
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
] as const;

const actionNames: Record<string, string> = {
  view: "View",
  create: "Create",
  update: "Update",
  delete: "Delete",
  export: "Export",
  approve: "Approve",
  post: "Post",
  close: "Close",
};

const permissions: PermissionDefinition[] =
  moduleDefinitions.flatMap((module) =>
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
    excludedPermissions: [
      "system.permissions:delete",
    ],
  },
  {
    code: "FINANCE",
    name: "Finance",
    description: "Finance, accounting, accounts payable and receivable.",
    allowedModules: [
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
    ],
  },
  {
    code: "PURCHASING",
    name: "Purchasing",
    description: "Purchase requests, purchase orders and vendor management.",
    allowedModules: [
      "dashboard",
      "master.vendors",
      "master.items",
      "procurement.purchase_requests",
      "procurement.purchase_orders",
      "procurement.receipts",
    ],
  },
  {
    code: "WAREHOUSE",
    name: "Warehouse",
    description: "Inventory and warehouse operations.",
    allowedModules: [
      "dashboard",
      "master.warehouses",
      "master.items",
      "inventory",
      "procurement.receipts",
      "sales.shipments",
    ],
  },
  {
    code: "SALES",
    name: "Sales",
    description: "Customer and sales order management.",
    allowedModules: [
      "dashboard",
      "master.customers",
      "master.items",
      "sales.orders",
      "sales.shipments",
      "ar.invoices",
      "ar.receipts",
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
      throw new Error(
        "Company not found. Run the master data seeder first.",
      );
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
      let permission = await tx.orm.public.Permission
        .where({ permissionCode: definition.code })
        .first();

      if (!permission) {
        permission = await tx.orm.public.Permission.create({
          permissionCode: definition.code,
          permissionName: definition.name,
          moduleCode: definition.module,
          description: definition.description,
        });
      } else {
        await tx.orm.public.Permission
          .where({ id: permission.id })
          .updateFirst({
            permissionName: definition.name,
            moduleCode: definition.module,
            description: definition.description,
          });
      }

      permissionRecords.set(definition.code, permission);
    }

    // --------------------------------------------------------
    // 3. CREATE / UPDATE ROLES
    // --------------------------------------------------------

    console.log("Seeding roles...");

    const roleRecords = new Map<string, { id: string }>();

    for (const definition of roles) {
      let role = await tx.orm.public.Role
        .where({
          companyId: company.id,
          roleCode: definition.code,
        })
        .first();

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
        await tx.orm.public.Role
          .where({ id: role.id })
          .updateFirst({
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
          return !definition.excludedPermissions?.includes(
            permission.code,
          );
        }

        return definition.allowedModules.includes(permission.module);
      });

      for (const permissionDefinition of allowedPermissions) {
        const permission = permissionRecords.get(
          permissionDefinition.code,
        );

        if (!permission) {
          throw new Error(
            `Permission ${permissionDefinition.code} not found.`,
          );
        }

        const existing = await tx.orm.public.RolePermission
          .where({
            roleId: role.id,
            permissionId: permission.id,
          })
          .first();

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

    let admin = await tx.orm.public.AppUser
      .where({ email: ADMIN_EMAIL })
      .first();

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
      await tx.orm.public.AppUser
        .where({ id: admin.id })
        .updateFirst({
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

    let userCompany = await tx.orm.public.UserCompany
      .where({
        userId: admin.id,
        companyId: company.id,
      })
      .first();

    if (!userCompany) {
      userCompany = await tx.orm.public.UserCompany.create({
        userId: admin.id,
        companyId: company.id,
        isDefault: true,
        isActive: true,
      });
    } else {
      await tx.orm.public.UserCompany
        .where({ id: userCompany.id })
        .updateFirst({
          isDefault: true,
          isActive: true,
        });
    }

    // --------------------------------------------------------
    // 7. ASSIGN SUPER ADMIN ROLE
    // --------------------------------------------------------

    console.log("Assigning SUPER_ADMIN role...");

    const superAdminRole = roleRecords.get("SUPER_ADMIN");

    if (!superAdminRole) {
      throw new Error("SUPER_ADMIN role not found.");
    }

    const existingUserRole = await tx.orm.public.UserRole
      .where({
        userCompanyId: userCompany.id,
        roleId: superAdminRole.id,
        scope: "COMPANY",
      })
      .first();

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
      await tx.orm.public.UserRole
        .where({ id: existingUserRole.id })
        .updateFirst({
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
