# Approval Settings Module

Module ini menghubungkan `ApprovalDocumentType` dengan `ApprovalMap` melalui
model Prisma `ApprovalEntitySetting`.

## Integrasi route

Tambahkan dua route berikut di dalam protected layout pada `app/routes.ts`:

```ts
route(
  "system/approval-settings",
  "routes/system/approval-settings/index.tsx",
),
route(
  "system/approval-settings/edit/:id",
  "routes/system/approval-settings/edit/$id.tsx",
),
```

Route menggunakan permission existing:
- `system.approval_settings:view`
- `system.approval_settings:update`

Tidak ada permission baru atau perubahan seeder yang diperlukan.

## Perilaku konfigurasi

- Daftar menampilkan seluruh nilai enum `ApprovalDocumentType` dari contract Prisma.
- Document Type tanpa row `ApprovalEntitySetting` ditampilkan sebagai `Not Configured`.
- Konfigurasi yang belum ada dibuka melalui `/edit/new?documentType=...`.
- Pembuatan row baru memakai permission `update`, karena permission existing
  untuk Approval Settings hanya menyediakan `view` dan `update`.
- Ketika `Require Approval` dinonaktifkan, `approvalMapId` disimpan sebagai `null`.
- Ketika aktif, server memvalidasi keberadaan map, company, Document Type, dan status aktif.
- `isActive` pada `ApprovalEntitySetting` dipertahankan ketika edit; konfigurasi baru
  dibuat aktif. Field status tidak diedit karena tidak diminta pada form.

## Batasan

Module ini tidak mengubah schema, migration, seeder, Auth/RBAC, Approval Workflows,
atau proses Approval Engine.
