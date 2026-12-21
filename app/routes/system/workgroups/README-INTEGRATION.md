# Workgroups module integration

Copy this `workgroups` directory into the same route-module parent directory that contains `vendors`.

Register these route modules in the existing React Router route configuration (the provided `vendors.zip` did not include the project route config):
- `/system/workgroups` -> `workgroups/index.tsx`
- `/system/workgroups/new` -> `workgroups/new/index.tsx`
- `/system/workgroups/edit/:id` -> `workgroups/edit/$id.tsx`

The supplied Vendors module does not contain permission checks, a session/company context helper, or a pagination implementation. This module follows the available Vendors company lookup (`Company.where({}).first()`) and UI patterns rather than inventing unavailable project APIs. Before production, wire the four requested permission codes and active-company session resolver using the actual project helpers, and add server-side pagination using the project's established pagination helper if present.

The Prisma schema confirms Workgroup fields `code`, `name`, `description`, `isActive`, companyId, and relations to WorkgroupMember, ApprovalRuleApprover, and ApprovalTask. WorkgroupMember refers to UserCompany (not directly AppUser); membership selection is scoped through active UserCompany rows for the current company. No schema or migration changes are included.

Delete is blocked when membership rows, ApprovalRuleApprover references, or ApprovalTask references exist. This avoids cascading into approval data.
