# Procurement – Receipt Policy & Purchase Order Closure

## 1. Overview

Dokumentasi ini menjelaskan kebijakan penerimaan barang (*Receipt Policy*) dan mekanisme penutupan Purchase Order (PO).

Pengembangan ini bertujuan memastikan bahwa:

1. Setiap item memiliki aturan yang jelas apakah wajib melalui Purchase Receipt atau tidak.
2. Proses penerimaan barang dapat dibedakan berdasarkan jenis dan konfigurasi item.
3. PO tidak otomatis dianggap selesai hanya karena barang sudah diterima.
4. Penyelesaian kewajiban penerimaan dan penagihan vendor menjadi dasar penutupan PO.
5. Penutupan PO dapat dilakukan secara otomatis maupun manual sesuai kebijakan perusahaan.

Desain mengikuti prinsip ERP seperti Acumatica, dengan pemisahan antara konfigurasi master, proses operasional, dan kontrol status dokumen.

---

## 2. Receipt Policy

### 2.1 Tujuan

Receipt Policy menentukan apakah suatu Purchase Order Line harus melalui proses Purchase Receipt sebelum dapat ditagihkan melalui AP Bill.

Kebijakan ini dikonfigurasi berdasarkan Item Class dan dapat dioverride pada Inventory Item.

### 2.2 Default berdasarkan Item Type

| Item Type | Default Receipt Policy | Keterangan |
|---|---|---|
| STOCK | Required | Wajib melalui Purchase Receipt |
| NON_STOCK | Not Required | Dapat langsung ditagihkan berdasarkan PO |
| SERVICE | Not Required | Dapat langsung ditagihkan berdasarkan PO |

Default tersebut merupakan kebijakan awal. Perusahaan tetap dapat mengubahnya melalui konfigurasi master.

### 2.3 Konfigurasi Item Class

Field:

`ItemClass.requiresReceiptByDefault`

Fungsi:

Menentukan kebijakan Receipt bawaan untuk seluruh Inventory Item dalam Item Class tersebut.

Pilihan:

| Nilai | Perilaku |
|---|---|
| `true` | Wajib menggunakan Purchase Receipt |
| `false` | Tidak wajib menggunakan Purchase Receipt |
| `null` | Mengikuti default berdasarkan Item Type |

### 2.4 Konfigurasi Inventory Item

Field:

`InventoryItem.requiresReceiptOverride`

Fungsi:

Memberikan pengecualian kebijakan Receipt untuk Inventory Item tertentu.

Pilihan:

| Nilai | Perilaku |
|---|---|
| `true` | Wajib menggunakan Purchase Receipt |
| `false` | Tidak wajib menggunakan Purchase Receipt |
| `null` | Mengikuti Item Class |

### 2.5 Prioritas Resolusi Receipt Policy

Sistem harus menentukan Receipt Policy menggunakan urutan berikut:

1. `InventoryItem.requiresReceiptOverride`
2. `ItemClass.requiresReceiptByDefault`
3. Default berdasarkan effective Item Type.
4. Jika item atau klasifikasinya tidak dapat ditentukan, gunakan kebijakan konservatif `true`.

Effective Item Type:

`InventoryItem.itemTypeOverride ?? ItemClass.itemType`

Aturan default:

- STOCK = `true`
- NON_STOCK = `false`
- SERVICE = `false`

### 2.6 Snapshot pada Purchase Order Line

Field:

`PurchaseOrderLine.requiresReceipt`

Receipt Policy yang sudah ditentukan sistem disimpan pada setiap PO Line.

Tujuannya:

- Menjaga konsistensi transaksi.
- Menghindari perubahan historis ketika konfigurasi Item Class berubah.
- Memastikan AP Bill menggunakan kebijakan yang berlaku ketika PO dibuat.

Aturan:

- Pada PO DRAFT, kebijakan dapat dihitung ulang ketika item atau konfigurasi baris berubah.
- Setelah PO APPROVED, nilai `requiresReceipt` menjadi snapshot dan tidak boleh berubah melalui edit biasa.
- Perubahan setelah approval harus melalui mekanisme amendment yang berlaku.

---

## 3. Purchase Order Closure

### 3.1 Tujuan

Purchase Order Closure mengontrol kapan suatu PO dapat dianggap selesai.

PO memiliki dua kelompok kewajiban:

1. **Operational Fulfillment:** pemenuhan kuantitas barang atau jasa.
2. **Financial Fulfillment:** penyelesaian penagihan vendor.

Dengan demikian, status RECEIVED tidak selalu berarti PO sudah selesai secara keseluruhan.

### 3.2 Closure Mode

Enum:

`PurchaseOrderClosureMode`

Pilihan:

| Mode | Perilaku |
|---|---|
| AUTOMATIC | Sistem menutup PO ketika seluruh kewajiban terpenuhi |
| MANUAL | Pengguna yang berwenang harus menutup PO secara eksplisit |

### 3.3 Konfigurasi Closure Mode

Closure Mode direkomendasikan sebagai kebijakan tingkat Company melalui Procurement Setup.

Jika diperlukan, sistem dapat menyediakan override pada PO tertentu dengan permission khusus.

Field pada Purchase Order:

- `closureMode`
- `closedAt`
- `closedById`

Keterangan:

| Field | Fungsi |
|---|---|
| `closureMode` | Mode penutupan PO |
| `closedAt` | Waktu penutupan |
| `closedById` | Pengguna yang melakukan penutupan manual |

Untuk penutupan otomatis, `closedById` dapat bernilai null. Detail aktivitas tetap dicatat melalui mekanisme Audit Log.

### 3.4 Kriteria Penutupan PO

PO hanya dapat ditutup apabila:

1. Seluruh kewajiban penerimaan telah selesai atau secara sah tidak memerlukan Receipt.
2. Seluruh kuantitas yang dapat ditagihkan telah ditagihkan secara valid.
3. Tidak terdapat kewajiban transaksi yang masih terbuka.
4. Tidak ada kondisi pembatalan atau pengecualian yang menghalangi penutupan.

Perhitungan harus dilakukan pada tingkat PO Line, bukan hanya berdasarkan status header.

### 3.5 Automatic Closure

Pada mode AUTOMATIC:

- Sistem menghitung ulang pemenuhan PO setelah transaksi terkait berubah.
- Jika seluruh kewajiban terpenuhi, PO dapat berubah menjadi CLOSED.
- Penutupan dicatat melalui `closedAt`.
- Sistem mencatat sumber perubahan pada Audit Log.

### 3.6 Manual Closure

Pada mode MANUAL:

- Sistem tidak menutup PO secara otomatis.
- Pengguna dengan permission yang sesuai dapat menjalankan tindakan Close PO.
- Sistem harus memvalidasi seluruh kewajiban sebelum penutupan.
- Alasan penutupan dapat diwajibkan sesuai kebijakan perusahaan.
- Waktu dan pengguna yang melakukan penutupan harus dicatat.

PO yang ditutup secara manual tidak boleh otomatis dibuka kembali akibat perubahan status AP Bill tanpa proses Reopen yang sah.

---

## 4. Hubungan dengan Modul Procurement

### 4.1 Purchase Order

Purchase Order menjadi sumber utama komitmen pembelian.

Setiap PO Line menyimpan Receipt Policy masing-masing sehingga satu PO dapat berisi kombinasi:

- Item yang wajib Receipt.
- Item yang tidak wajib Receipt.

### 4.2 Purchase Receipt

Untuk PO Line dengan `requiresReceipt = true`:

- Penerimaan harus dicatat melalui Purchase Receipt.
- Hanya penerimaan yang memenuhi ketentuan status transaksi yang dapat dihitung sebagai penerimaan valid.
- Kuantitas yang dapat ditagihkan menggunakan kuantitas diterima dan diterima secara kualitas (`acceptedQuantity`), dengan memperhatikan transaksi return yang valid.

Untuk PO Line dengan `requiresReceipt = false`:

- Purchase Receipt tidak diwajibkan.
- Proses penagihan dapat menggunakan PO sebagai sumber langsung.

### 4.3 Purchase Return

Purchase Return mengurangi pemenuhan kuantitas penerimaan sesuai aturan transaksi yang berlaku.

Namun, jika barang sudah ditagihkan melalui AP Bill, pengembalian tersebut harus memperhatikan proses Vendor Credit Memo atau penyesuaian AP.

Sistem tidak boleh sekadar mengurangi billed quantity tanpa mencatat penyesuaian finansial yang sesuai.

### 4.4 AP Bill / Vendor Invoice

AP Bill dapat bersumber dari:

- Purchase Receipt.
- Purchase Order.
- Kombinasi beberapa sumber yang memenuhi validasi.

Aturan penagihan:

| Receipt Policy | Dasar Penagihan |
|---|---|
| Required | Purchase Receipt yang valid |
| Not Required | Purchase Order |

Sistem harus mencegah:

- Penagihan melebihi kuantitas yang dapat ditagihkan.
- Penagihan ganda terhadap sumber yang sama.
- Penagihan atas transaksi yang tidak memenuhi syarat.
- Penghitungan AP Bill VOIDED sebagai penagihan aktif.

AP Bill yang berstatus POSTED, PARTIALLY_PAID, atau PAID diperhitungkan sebagai penagihan aktif sesuai aturan alokasi.

---

## 5. PO Status Lifecycle

Status PO yang digunakan:

- DRAFT
- PENDING_APPROVAL
- APPROVED
- PARTIALLY_RECEIVED
- RECEIVED
- CLOSED
- CANCELLED

Gambaran umum:

| Kondisi | Status |
|---|---|
| PO baru dibuat | DRAFT |
| Menunggu approval | PENDING_APPROVAL |
| Disetujui | APPROVED |
| Penerimaan sebagian | PARTIALLY_RECEIVED |
| Kewajiban penerimaan selesai | RECEIVED |
| Seluruh kewajiban selesai dan ditutup | CLOSED |
| PO dibatalkan secara sah | CANCELLED |

Catatan:

- RECEIVED menunjukkan penyelesaian kewajiban penerimaan, bukan otomatis penyelesaian finansial.
- CLOSED menunjukkan PO telah ditutup.
- AP Bill POSTED tidak boleh secara langsung memaksa PO menjadi CLOSED tanpa evaluasi seluruh kewajiban.
- AP Bill VOIDED harus memicu evaluasi ulang billing progress.
- PO yang ditutup manual tidak boleh otomatis dibuka kembali.

---

## 6. Procurement Setup

Konfigurasi yang disediakan untuk administrator:

### 6.1 Item Class

Pengaturan:

- Default Receipt Policy.

Default berdasarkan Item Type tetap digunakan apabila konfigurasi Item Class bernilai null.

### 6.2 Inventory Item

Pengaturan:

- Receipt Policy Override.

Jika tidak ada override, sistem mengikuti konfigurasi Item Class.

### 6.3 Purchase Order Preferences

Pengaturan:

- PO Closure Mode: AUTOMATIC / MANUAL.

Pengaturan ini direkomendasikan berada pada tingkat Company.

---

## 7. Permission dan Audit

### 7.1 Permission

Permission yang perlu diperiksa atau disediakan:

- Melihat konfigurasi Receipt Policy.
- Mengubah Receipt Policy Item Class.
- Mengubah Receipt Policy Inventory Item.
- Melihat PO Closure Mode.
- Mengubah PO Closure Mode.
- Melakukan Manual Close PO.
- Melakukan Reopen PO.

Gunakan pola permission dan RBAC yang sudah tersedia. Jangan membuat sistem otorisasi baru.

### 7.2 Audit Log

Aktivitas yang perlu dicatat:

- Perubahan Receipt Policy.
- Perubahan Closure Mode.
- Manual Close PO.
- Reopen PO.
- Perubahan Receipt Policy melalui amendment.

Audit harus mencatat pengguna, waktu, dokumen, dan perubahan nilai yang relevan.

---

## 8. Technical Implementation Requirements

Implementasi harus menggunakan service dan mekanisme yang sudah tersedia di project.

### 8.1 Receipt Policy Resolver

Buat atau gunakan resolver terpusat untuk menentukan `requiresReceipt`.

Hindari penghitungan berbeda antara UI, PO Service, dan AP Bill Service.

### 8.2 Fulfillment Calculation

Sediakan perhitungan terpusat pada tingkat PO Line untuk:

- Ordered Quantity.
- Received Quantity.
- Accepted Quantity.
- Returned Quantity.
- Billed Quantity.
- Remaining Receipt Quantity.
- Remaining Billable Quantity.

Gunakan Decimal/BigNumber sesuai standar project.

### 8.3 PO Status Recalculation

Perhitungan ulang status harus dipanggil setelah transaksi relevan berubah:

- Purchase Receipt POSTED atau pembatalannya.
- Purchase Return POSTED.
- AP Bill POSTED.
- AP Bill VOIDED.
- Perubahan alokasi yang memengaruhi billing progress.

Pastikan proses transaksional, konsisten, aman terhadap concurrent updates, dan idempotent.

### 8.4 Existing Architecture

Ketentuan implementasi:

- Gunakan Prisma contract yang sudah tersedia.
- Gunakan Approval Engine yang sudah tersedia.
- Gunakan RBAC yang sudah tersedia.
- Gunakan Audit Log yang sudah tersedia.
- Gunakan pola service dan UI Procurement yang sudah ada.
- Jangan membuat model alokasi baru apabila relasi alokasi yang tersedia sudah memenuhi kebutuhan.
- Jangan membuat enum status PO baru.
- Jangan menduplikasi perhitungan fulfillment pada beberapa modul.

---

## 9. Testing Requirements

Sebelum implementasi dinyatakan selesai, lakukan pengujian berikut:

| Skenario | Hasil yang diharapkan |
|---|---|
| STOCK tanpa override | Receipt wajib |
| NON_STOCK tanpa override | Receipt opsional |
| SERVICE tanpa override | Receipt opsional |
| Item Class override Required | Receipt wajib |
| Item Class override Not Required | Receipt tidak wajib |
| Inventory Item override Required | Receipt wajib |
| Inventory Item override Not Required | Receipt tidak wajib |
| PO dengan item campuran | Kebijakan dihitung per line |
| Partial Receipt | PO PARTIALLY_RECEIVED |
| Seluruh Receipt selesai | PO RECEIVED |
| AP Bill belum selesai | PO belum CLOSED |
| Seluruh kewajiban selesai, Automatic | PO CLOSED |
| Seluruh kewajiban selesai, Manual | Menunggu tindakan Close PO |
| AP Bill VOIDED | Billing progress dihitung ulang |
| Manual Close | Dicatat di Audit Log |
| Reopen PO | Memerlukan validasi dan permission |

---

## 10. Implementation Checklist

- [ ] Database migration telah diterapkan.
- [ ] Contract artifacts telah digenerate ulang.
- [ ] Seed Item Class telah diperiksa.
- [ ] Seed Inventory Item telah diperiksa.
- [ ] Receipt Policy Resolver tersedia.
- [ ] PO Line menyimpan snapshot `requiresReceipt`.
- [ ] PO Closure Mode telah dikonfigurasi.
- [ ] PO Fulfillment Calculation tersedia.
- [ ] PO Status Recalculation tersedia.
- [ ] Integrasi Purchase Receipt selesai.
- [ ] Integrasi Purchase Return selesai.
- [ ] Integrasi AP Bill selesai.
- [ ] Manual Close PO tersedia.
- [ ] Reopen PO memiliki kontrol yang sesuai.
- [ ] Permission dan Audit Log tersedia.
- [ ] Automated tests berhasil.

---

## 11. Final Design Principles

Prinsip utama desain ini:

1. Receipt Policy merupakan konfigurasi master yang menentukan kewajiban penerimaan.
2. Receipt Policy disimpan sebagai snapshot pada Purchase Order Line.
3. Receipt dan Billing merupakan dua dimensi fulfillment yang berbeda.
4. Status RECEIVED tidak sama dengan CLOSED.
5. PO Closure harus mempertimbangkan seluruh kewajiban operasional dan finansial.
6. Automatic dan Manual Closure mengikuti kebijakan perusahaan.
7. Setiap perubahan penting harus dapat ditelusuri melalui Audit Log.
8. Seluruh implementasi harus mengikuti arsitektur ERP yang sudah tersedia.

**Hasil akhir yang diharapkan:** Purchase Order memiliki kontrol penerimaan, penagihan, dan penutupan yang konsisten, dapat diaudit, serta terintegrasi dengan Purchase Receipt, Purchase Return, dan Accounts Payable.