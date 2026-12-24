# Laporan Implementasi Vendor Bidding pada PRQ

## 1. Kondisi existing
- Contract sudah punya model BiddingVendor, VendorQuotation (revisi), QuotationComparison, Award, dan relasi PO → Award.
- Kode PRQ belum mengikuti contract: memakai `purchaseRequisitionId` dan header `branchId` (sudah tidak ada), `currencyId` wajib tidak diisi, form Edit tidak menerima `inventoryItemId`/`uomId`. Semua sudah diperbaiki.

## 2. Perubahan schema (migration `20261222T2344_prq_bidding_award_lifecycle`)
- Enum baru `PurchaseRequisitionAwardStatus`; `PURCHASE_REQUISITION_AWARD` pada ApprovalDocumentType; `INTERESTED`, `NO_RESPONSE` pada status vendor.
- Award: `status`, `activeRequisitionId` (unique), `submittedAt`, `approvedAt`, `cancelledAt`, `cancelledById`, `cancelReason`.
  Unique pada `requisitionId` dan `vendorQuotationId` dilepas agar histori Award batal/ditolak tersimpan.
- `PurchaseRequisition.biddingClosedAt`, `PurchaseOrder.idempotencyKey`.
- Jika sudah ada baris Award lama (kode existing tidak pernah membuatnya), setelah migrate jalankan:
  `UPDATE purchase_requisition_awards SET "activeRequisitionId" = "requisitionId", status = 'APPROVED';`

## 3. File
Baru: `app/.server/procurement/bidding.server.ts`, `purchase-requisitions/bidding.actions.server.ts`,
komponen `BiddingVendors`, `Quotations`, `ComparisonAward`, `Orders`, `bidding-shared`, `tests/prq-bidding.integration.test.ts`, folder migration.
Diubah: lihat daftar `git status` (server/UI PRQ, allocation, downstream, approval types, approval inbox, PrUi, seed-rbac, contract).

## 4. Aturan yang dipilih (mohon dicek)
- Bidding dimulai setelah PRQ APPROVED (mengikuti submit/approval existing).
- Fase bidding dihitung dari data; tidak menambah status PRQ.
- Award hanya setelah bidding ditutup. Selama ada Award aktif, quotation terkunci; revisi dilakukan setelah Award dibatalkan.
- Award tidak bisa dibatalkan jika sudah punya PO aktif.
- Nilai comparison/Award dihitung atas quantity yang diminta; discount dan tax diprorata. PO terakhir mengambil sisa pembulatan.
- Kurs: input manual, atau tabel ExchangeRate per tanggal quotation; disimpan sebagai snapshot.
- Edit quotation hanya saat DRAFT; setelah Submit lewat revisi.

## 5. Integrasi Approval Engine
Memakai `submitForApproval` dan adapter Award. Field untuk rule: requisitionNumber, costCenterId, vendorId, vendorCode,
currencyId, grandTotal, estimatedAmount (nilai dalam currency PRQ), lineCount. Inbox approval menyinkronkan status PRQ dan Award.
Agar wajib approval: buat Approval Map dan Approval Setting untuk document type "Purchase Requisition Award".

## 6. Permission
`procurement.purchase_requisitions:` view_bidding, manage_bidding, create_quotation, edit_quotation, revise_quotation,
view_comparison, select_award, submit_award, cancel_award, update. PO: `procurement.purchase_orders:create`.
Role yang memuat modul tersebut (mis. PURCHASING) mendapat semuanya; pisahkan lewat RBAC bila perlu.

## 7. Hasil pengujian
- `npm test` (PostgreSQL 16, database bersih): 18 test, 17 lulus, 1 gagal. Semua test bidding lulus.
- `npm run build`: sukses. `tsc`: baris error turun dari 60 ke 34 (hitungan per baris "error TS"); tidak ada error di kode bidding.
- Smoke test HTTP: login, buka detail PRQ, Add Vendor.
- Project tidak punya script lint.

## 8. Belum selesai / perlu perhatian
1. Test gagal "tanpa approver tidak auto-approve": Approval Engine melewati step tanpa rule (`skipIfNoMatchingRule`) lalu auto-approve.
   Ini berlaku juga untuk Award. Engine tidak diubah; pastikan setiap map punya approver.
2. Permission (skenario 19) belum punya test otomatis; penegakannya lewat `requirePermission` di action.
3. UI belum diklik langsung di browser (hanya build, SSR, dan request HTTP).
4. Sisa error TypeScript ada di modul lain (user-rbac, fiscal-years, approval-workflows, dll.), `prisma/backfill-pr-lines.ts` (usang), dan input test PR lama.
5. Belum ada: kirim undangan via email/portal, halaman modul PO dan approval PO (PO dibuat sebagai DRAFT), pemilihan metode Direct Purchase.

## Cara pakai
```
npm install
npx prisma contract emit
npx prisma db migrate --db "$DATABASE_URL"
npm run db:seed:rbac
```
Setelah seed, login ulang.
