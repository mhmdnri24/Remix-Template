# User & RBAC Management

Route: `/system/user-rbac` (protected by the existing protected layout).

## Existing architecture reused

- `AppUser` stores global identity, email, username, profile and `passwordHash`.
- `UserCompany` scopes a user to a company and carries default/active membership.
- `Role` is company-scoped and has `isSystem` / `isActive` flags.
- `Permission` is a global master catalog (`permissionCode`, `moduleCode`); permission catalog is read-only in the UI and is seeded by `prisma/seed-rbac.ts`.
- `RolePermission` is the many-to-many role/permission join.
- `UserRole` assigns roles to a `UserCompany`, with company/branch/warehouse scope and active/expiry fields.
- `UserSession` stores active DB sessions and supports revocation.
- Existing `requirePermission`, `hashPassword`, and `getAuthUserById` are reused. Login/session code is not reimplemented.
- `getAuthUserById` was narrowly corrected to resolve effective permissions from the selected active company only, rather than unioning permissions from every company membership. This closes a cross-company privilege bleed in the existing resolver.

## Features

- Company-scoped user list, create, profile update, multi-role assignment, activate/deactivate, reset password, detail and effective-permission summary.
- Company-scoped role list/create/update/delete, permission assignment and usage counts. System roles are protected from edits/deletion.
- Permission catalog grouped by `moduleCode`, read-only.
- Deactivation and password reset revoke active DB sessions.
- Multi-row changes use the project's `db.transaction` pattern.

## Permissions

Existing `system.users:*`, `system.roles:*`, and `system.permissions:view` permissions are used. Seeder adds `system.users:activate`, `system.users:deactivate`, `system.users:assign_roles`, `system.users:reset_password`, and `system.roles:assign_permissions` idempotently.

## Limitations / follow-up

- Existing `AuthUser` resolution aggregates permissions across active company memberships and the session cookie stores only userId. This module does not change that authentication behavior. User management operations are company-scoped to `AuthUser.companyId`.
- `AppUser` identity is global (email/username unique globally), while role assignment is company membership scoped. User creation creates an active membership in the current company.
- User deletion is intentionally not exposed because users are globally referenced by audit, approval and session records; deactivation is safer.
- System roles are fully protected from editing/deletion by this UI. A future privileged system-role maintenance workflow should be separate.
- Permission master CRUD is intentionally omitted; the catalog is maintained by the existing idempotent seeder.
- No direct user permission assignment exists in the schema and none is introduced.
- The existing Horizon `DataTable` is a demo-specific payment table with fixed columns and row shape. The user list therefore uses a semantic responsive table styled with the existing Horizon classes rather than misusing that incompatible component; buttons, inputs, selects, badges, panels, dialogs, tabs and feedback components are reused from the UI Kit.
- The user list supports server-side search/filtering plus client-side sorting and pagination for the loaded company-scoped result set. Large-scale server pagination can be added if the project establishes a shared pagination query helper.
