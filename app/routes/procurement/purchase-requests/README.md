# Purchase Request Module

## Routes
- `/procurement/purchase-requests` — list, search, status filter, pagination, submit/cancel/delete actions
- `/procurement/purchase-requests/new` — create draft
- `/procurement/purchase-requests/:id` — detail and item allocation summary
- `/procurement/purchase-requests/:id/edit` — edit Draft/Rejected

## Contract alignment
Uses existing `PurchaseRequest`, `PurchaseRequestLine`, `PurchaseRequestStatus`,
`ProcurementLineStatus`, `PurchaseRequisitionRequestLine`, `ApprovalEntitySetting`,
`ApprovalCycle`, `InventoryItem`, `UnitOfMeasure`, `Branch`, and `CostCenter`.
No Prisma contract changes were made.

`requestedById` stores the authenticated `AppUser.id`; the schema does not declare
an AppUser relation for that field, so requester display is resolved by ID.
The module does not add Vendor, shipping address, budget, department, priority,
currency, or request-class fields because those are not present in the actual
PurchaseRequest contract.

## Approval integration
Submission delegates to the existing `submitForApproval()` engine with document
type `PURCHASE_REQUEST`. No task/rule evaluator is duplicated.

The current Approval Engine is intentionally generic and does not call an
operational-document callback after `decideApprovalTask()`. To avoid changing
My Approvals or the engine, this module exposes and invokes
`syncPurchaseRequestApprovalOutcome()` during Purchase Request list/detail reads:
- ApprovalCycle APPROVED -> PurchaseRequest APPROVED
- ApprovalCycle REJECTED -> PurchaseRequest REJECTED
- ApprovalCycle RETURNED -> PurchaseRequest DRAFT (there is no RETURNED value in
  the actual PurchaseRequestStatus enum)

This is read-triggered reconciliation, not an immediate event callback. A future
cross-module integration should call this synchronizer immediately after the
existing approval decision service completes, without changing approval decision
ownership.

Cancellation is restricted to DRAFT because the existing engine has no
cancel-cycle operation; cancelling a submitted request with a pending cycle would
leave an active approval cycle orphaned.

## Requisition allocation
Detail calculates allocated quantity from `PurchaseRequisitionRequestLine.quantity`
and remaining quantity from requested minus allocated. It does not infer allocation
from `ProcurementLineStatus`. No Purchase Requisition creation/conversion action is
added; this module only displays existing allocations.

## Decimal handling
Server validation and estimated amount multiplication use fixed-point BigInt
arithmetic at six decimal places. Values are persisted as decimal strings.
The current UI total preview is a convenience display; server-side values are
recomputed and validated before persistence.

## UI reference
Uses Horizon UI Kit `Breadcrumb`, `Button`, `Input`, `Select`, `Panel`, `Badge`,
and `Tabs`. The supplied UI Kit has no Date Picker component, so native
`Input type="date"` is used. The supplied `DataTable` component is a fixed
payments table with incompatible columns, so the module uses a semantic table
inside the Horizon `Panel` rather than misusing that component.

## Permissions
Uses the project convention `procurement.purchase_requests:*`:
`view`, `create`, `update`, `delete`, `submit`, `cancel`.
Run `npm run db:seed:rbac` to seed the permission definitions, then assign them
to the appropriate roles through existing RBAC administration.

## Verification caveats
No database-backed integration tests are included in this module package.
Typecheck/build should be run against the target project's configured Prisma 8
Data Contract environment and a database containing the current contract.
