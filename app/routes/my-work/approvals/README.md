# My Approvals

Route: `/my-work/approvals`

## Runtime behavior

- Loader requires `workflow.my_approvals:view` and derives `companyId` / `userId` from the authenticated session.
- `getMyApprovalInbox` scopes ApprovalCycle records to the session company, then deduplicates by ApprovalTask ID. Direct assignments are matched by `assignedUserId`. Workgroup assignments are matched against the frozen `task.snapshot.target.members` list and current active `WorkgroupMember` + `UserCompany` membership for pending tasks. Historical workgroup tasks use the frozen snapshot membership.
- `processMyApproval` verifies the task and cycle company scope, pending state, snapshot target membership, active Workgroup and active company membership, then delegates all decision state changes to `decideApprovalTask`.
- The action requires the decision-specific existing permission (`approve`, `reject`, or `return`). No document operational status is changed here.

## Snapshot / document display

No operational document adapter is introduced by this module. It displays the document type and document ID from `ApprovalCycle`, and map / step / target information from the existing cycle and task snapshots. A human-readable document number or subject is shown only when such a value is actually present in the snapshot.

## Known constraints

- The existing engine's `ALL_MEMBERS` mode requires every member in the frozen task snapshot to decide. If a snapshot member is later deactivated or removed from the Workgroup, the task can remain pending because delegation / reassignment is outside the current schema and scope.
- Approval progress is derived from the immutable cycle snapshot and `currentStepNumber`; history events and decisions are rendered from `ApprovalHistory` and `ApprovalDecision`.
- The inbox currently reads the ApprovalTask / ApprovalDecision / ApprovalHistory collections and filters by company-linked cycles in service code. For very large production datasets, a query-level join/indexed repository may be needed, subject to the existing Prisma Data Contract query API.
