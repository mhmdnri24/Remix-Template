# Approval History

Read-only audit module at `/my-work/approval-history`.

- Requires `workflow.approval_history:view`.
- Company scope is always derived from the authenticated session and applied to `ApprovalCycle`.
- Cycles are visible when the user is the requester, an assigned user, a frozen Workgroup member on a task, a decision actor, or an activity actor.
- Filters include status, document type, requester, approver, submitted date range, and free-text search.
- Detail view displays the cycle snapshot steps, task assignments and Workgroups, all decisions/comments, and all activity history.
- No mutations or approval actions are exposed by this route.

The implementation follows the existing Horizon UI Kit primitives and styling conventions. It does not modify My Approvals or the Approval Engine.
