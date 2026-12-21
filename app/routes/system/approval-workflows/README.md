# Approval Workflows

Implemented in the existing React Router route structure and Prisma 8 Data Contract style.

## Routes
- `/system/approval-workflows`
- `/system/approval-workflows/new`
- `/system/approval-workflows/edit/:id`
- `/system/approval-workflows/:id`

## Scope
- Approval Map CRUD.
- Multi-level Approval Steps (stepNumber defines order).
- Rules with unique priority per Step; conditionLogic is always `AND`.
- Condition CRUD using schema-supported `fieldCode`, `operator`, `value`, and `valueTo`.
- User and Workgroup approvers, including Workgroup approval mode.
- Company scope from authenticated session and existing approval_workflows permissions.

## Schema boundaries
- No Prisma schema, migration, RBAC seed, menu seed, or approval runtime changes.
- `ApprovalRuleCondition.fieldCode` is free text in the supplied schema; no field whitelist exists there, so the UI does not invent one.
- Multi-operation deletes follow the existing project's Data Contract query style. The inspected project did not expose a transaction usage pattern.
- Approval Map deletion is blocked when referenced by `ApprovalCycle` or `ApprovalEntitySetting`.
