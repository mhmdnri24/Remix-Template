# Purchase Request Module

## Routes
- `/procurement/purchase-requests` — list, search, status filter, pagination, submit/cancel/delete actions
- `/procurement/purchase-requests/new` — create draft
- `/procurement/purchase-requests/:id` — detail and item allocation summary
- `/procurement/purchase-requests/:id/edit` — edit Draft/Rejected

## Lokasi dan fulfillment
- Setiap line wajib punya Branch dan Warehouse (divalidasi server, dan FK komposit di database).
- `fulfillmentStatus` (OPEN, PARTIALLY_ALLOCATED, CLOSED, CANCELLED) terpisah dari status approval.
  Status header diturunkan dari status line. Kolom `status` lama tidak dipakai untuk fulfillment.
- Alokasi: `app/.server/procurement/allocation.server.ts`. Pembatalan bersifat soft (riwayat disimpan).
- Membuat/membatalkan Draft Requisition tersedia dari tab Allocations pada detail PR.

## Approval
Keputusan di My Approvals langsung menyinkronkan status PR; halaman detail memulihkan bila gagal.
PR memakai `requireApprover`: approval wajib tanpa approver ditolak. Bila setting approval
tidak mewajibkan approval, PR langsung APPROVED. RETURNED menjadi DRAFT.

## Permission
`procurement.purchase_requests:{view,create,update,delete,submit,cancel}` dan
`procurement.purchase_requisitions:{create,cancel}`.

## Deploy
`npx prisma db migrate`, lalu `npm run db:backfill:pr` dan `npm run db:seed:rbac`.
Line lama belum punya Warehouse dan harus dilengkapi sebelum submit/alokasi.

## Belum ada
Project belum memiliki modul Requisition (list/detail), RFQ, Quotation, PO, Receipt, dan Return.
Service modul tersebut nantinya wajib memakai `app/.server/procurement/downstream.server.ts`.

## Test
`npm test`; test database memakai `TEST_DATABASE=1` pada database khusus test.


## Estimated Extended Cost (Approval)
- `PurchaseRequest.estimatedTotalCost` menyimpan snapshot total estimasi seluruh line.
- Backend menghitung ulang dengan decimal fixed-point dari `quantity × estimatedUnitCost` pada create/update; nilai dari browser tidak dipercaya.
- Approval adapter mengekspos `estimatedTotalCost` (dan alias kompatibilitas `estimatedAmount`) sebagai field dokumen untuk condition mapping. Gunakan field `estimatedTotalCost` pada Approval Rule.
- Pastikan field `estimatedTotalCost Decimal(as: bigNumber) @default(0)` sudah ditambahkan ke contract/schema dan database sudah dimigrasikan sebelum deploy kode ini.
