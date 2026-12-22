# Purchase Requisition

## Routes
- `/procurement/purchase-requisitions` — list
- `/procurement/purchase-requisitions/new` — create standalone or with optional Purchase Request source lines
- `/procurement/purchase-requisitions/:id` — detail, approval and cancellation
- `/procurement/purchase-requisitions/:id/edit` — edit Draft/Rejected requisition

## Document behavior
- Purchase Requisition is an independent document. Purchase Request source is optional.
- Each line can be entered manually or linked to one approved Purchase Request line.
- Source PR lines are selected through an Add from Purchase Request modal. The modal shows request number/date, requester, cost center, item, requested quantity, remaining quantity, Branch and Warehouse.
- When a source PR line is selected, item, UOM, Branch and Warehouse are inherited from the source line. Branch and Warehouse are read-only on source-linked lines; allocation quantity is validated against remaining quantity.
- Manual lines do not create `PurchaseRequisitionRequestLine` records.
- Branch and Warehouse are line-level and are validated against the active company. Cost Center is an optional header field. Currency is taken from the Company's active base currency; Sourcing Method follows the contract enum and defaults to BIDDING.
- Draft/Rejected documents can be edited. Editing is blocked after any line has been referenced by an RFQ or PO.
- Removed source-linked lines are retained as cancelled lines and source links are soft-cancelled to preserve traceability.
- Submit uses the existing Approval Engine with document type `PURCHASE_REQUISITION`.
- No contract or migration change is made by this module implementation.

## Permissions
- `procurement.purchase_requisitions:view`
- `procurement.purchase_requisitions:create`
- `procurement.purchase_requisitions:update`
- `procurement.purchase_requisitions:submit`
- `procurement.purchase_requisitions:cancel`

Permission and dynamic sidebar menu records must be provisioned through the project's existing RBAC/menu provisioning process. This archive does not add seed records.
