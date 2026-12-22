# Core Approval Engine (backend runtime)

This module is a generic server-only runtime. It deliberately does not add routes, menus, UI, RBAC permissions, document adapters, schema fields, migrations, or seed data.

## Public service functions

- `submitForApproval({ companyId, actorUserId, documentType, documentId, adapter })`
- `decideApprovalTask({ companyId, actorUserId, taskId, decision, comments })`

The caller must derive `companyId` and `actorUserId` from the authenticated server session, enforce the existing document-specific permission, and supply a trusted `ApprovalDocumentAdapter`. The adapter's `load(tx, ...)` must query the document inside the supplied Prisma ORM 8 transaction, scope it to the supplied company, and return only the safe fields intended to be exposed to approval conditions. No browser-supplied document fields are accepted.

## Runtime behavior

- Rules are evaluated in ascending priority. The first matching active rule is selected.
- Rule conditions use the stored `AND` or `OR` logic. A rule with no conditions matches only when `isDefault` is true.
- `skipIfNoMatchingRule` skips a step with no matching rule; otherwise the cycle submission fails as a configuration error.
- Step `ANY` completes when one target task is approved; remaining pending tasks in that step are cancelled. Step `ALL` requires every target task to be approved.
- Workgroup `ANY_MEMBER` completes its task after one snapshot member approves. `ALL_MEMBERS` requires every member in the task snapshot to approve.
- Reject and return terminate the cycle and cancel remaining pending tasks.
- Return target `SUBMITTER` returns to the submitter. `PREVIOUS_STEP_APPROVER` selects the most recent approving actor from the immediately previous completed step; the schema stores only one `returnedToUserId`, so it cannot represent a set of previous-step approvers.
- Cycle snapshot stores the selected map version, all active step/rule/condition/approver configuration, evaluated rule selection, and resolved approver targets. Task snapshot stores its step and the resolved target, including the workgroup member list. Runtime decisions read task/cycle snapshots, not the live Approval Map.

## Integrity and security

- Submit serializes cycle allocation with a PostgreSQL row lock on the company row. This avoids concurrent active-cycle creation when all cycle creation goes through this service.
- Decisions lock the cycle and task rows in the transaction. Decision, task, cycle, and history writes are atomic.
- A unique `ApprovalDecision(approvalTaskId, actorUserId)` protects duplicate decisions. Repeating the same decision returns the persisted outcome; a different repeat conflicts.
- User and workgroup approvers must be active users with active membership in the cycle company. Workgroup members are frozen into the cycle snapshot at submission.
- Every cycle lookup/mutation is company-scoped.

## Schema/runtime limitations

- There is no request idempotency key. Duplicate submit while a cycle is pending is rejected, but a late retry after a terminal cycle can be interpreted as a deliberate new cycle. The schema cannot distinguish those cases.
- There is no active-cycle partial unique constraint. Company-row locking protects submissions made through this service, but cannot prevent another code path from inserting cycles without taking the same lock.
- If a snapshot member becomes inactive or loses company membership while an `ALL_MEMBERS` task is pending, that person can no longer decide and the schema has no delegation/reassignment or automatic member-substitution mechanism. The task may remain pending until an authorized operational intervention is available.
- The schema stores one `returnedToUserId`; it cannot return to multiple approvers from a previous `ALL` step. The implementation uses the most recent approver as the single return recipient.
- Document lifecycle transitions are intentionally not performed here. A document adapter/caller must enforce that the document is in a submit-eligible state and update its own status within an appropriately coordinated transaction if that lifecycle integration is later designed.

## Prisma ORM 8 transaction API

The project uses `db.transaction(async (tx) => ...)`, with all transaction queries made through `tx.orm`. The contract requires `conn.interactiveTransactions`, `db.forUpdate`, and `db.lockOf`, so `.forUpdate().first()` is available on PostgreSQL ORM collections inside the transaction.
