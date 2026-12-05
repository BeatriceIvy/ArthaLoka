# 02c — Data Dictionary: Farmasi (IRPD, raw)

Sumber: Mendeley Data, DOI 10.17632/w6zjtdjk9m.3, lisensi CC BY 4.0.
Dasar dokumen ini: **contoh sistematis** (tiap baris fisik ke-130 untuk penjualan, ke-160 untuk stok) untuk memahami struktur, lalu **angka pasti dari file lengkap** (`reports/reference_pharmacy.txt`). Kolom "Terisi" di bawah memakai angka file lengkap.

> **Deskripsi kolom di bawah disimpulkan dari nama kolom dan nilainya.** `README.md` IRPD belum dibaca saat dokumen ini dibuat. Cocokkan dengan kamus kolom resmi di README sebelum dianggap final.

Format umum kedua file: pemisah `,`, UTF-8 dengan BOM, tanggal berformat `02 Jan 2023 10:04:29` (bulan singkatan Inggris, bukan ISO), nilai kosong ditulis `-` pada beberapa kolom kategori.

## sales_raw.csv — 649.656 baris x 35 kolom (1 baris = 1 item dalam 1 invoice)

| Kolom asli | Tipe | Deskripsi (disimpulkan) | Contoh | Terisi di contoh | Kandidat Canonical Schema |
|-----------|------|-------------------------|--------|------------------|---------------------------|
| RowNumber | int | Nomor baris di file asli | 130 | 100% | tidak dipetakan |
| DateTime | string | Waktu transaksi | 02 Jan 2023 10:04:29 | 100% | `transaction_datetime` (perlu parse format khusus) |
| Shift | string | Shift kerja: tanggal-PAGI/SORE-kasir | 20230102-PAGI-Cashier_009 | 100% | khusus farmasi: `shift` |
| CashierID | string | ID kasir (10 kasir) | Cashier_009 | 100% | `staff_id` (opsional) |
| InvoiceNumber | string | Nomor faktur jual, `PJ` + 10 digit | PJ2301020061 | 100% | `transaction_id` |
| Manufacturer | string | Pabrik/produsen, `-` bila tidak ada | Zenith | 100% (67% bernilai `-`) | khusus farmasi: `manufacturer` |
| DrugClass | string | Golongan obat (Obat Keras / Obat Bebas), hampir selalu `-` | - | 100% (99,8% `-`) | khusus farmasi: `drug_class` |
| Category | string | Kategori produk (Patent, OTC, Generik, Alkes, Jasa, Kosmetik, Susu, Herbal, Baby, dll.) | Patent | 100% (16% `-`) | `product_category` |
| DrugCode | string | Kode obat/produk | SW2106000281 | 100% | `product_id` |
| DrugName | string | Nama obat/produk | Fasidol Forte Syr 60ml | 100% | `product_name` |
| BatchAndExpiryDate | string | Nomor batch + tanggal kedaluwarsa, diawali spasi | ` 20229 (ED : 2024-09-01)` | 99,5% | khusus farmasi: `batch_expiry` |
| PrescriptionNumber | string | Nomor resep | (kosong) | 0% | khusus farmasi: `prescription_id` |
| PatientID | string | ID pasien (dianonimkan) | Patient_002 | ~0,03% (99,97% kosong) | khusus farmasi: `patient_id` |
| DoctorID | string | ID dokter | (kosong) | 0% | khusus farmasi: `doctor_id` |
| SalespersonID | string | ID tenaga penjual | (kosong) | ~0,01% (99,99% kosong) | tidak dipetakan |
| Quantity | float (teks) | Jumlah, ditulis `1.0` | 1.0 | 100% | `quantity` |
| Unit | string | Satuan (Tab, Pcs, Strip, Fls, Tube, Sachet, Kapsul, Btl, dll.; 18 jenis) | Fls | 100% | khusus farmasi: `unit` |
| PriceTier | string | Tingkat harga | Harga Jual 1 | 100% (satu nilai) | tidak dipetakan |
| UnitPrice | int (Rp) | Harga satuan | 8000 | 100% | `unit_price` |
| SalesPromo | string | Kode promo | (kosong) | 0% | tidak dipetakan |
| PromoName | string | Nama promo | (kosong) | 0% | tidak dipetakan |
| DiscountPct | string | Diskon baris dalam persen, desimal koma | 0% / 6,67% | 100% | `discount_pct` (perlu parse `%` dan koma) |
| DiscountAmount | int (Rp) | Diskon baris dalam rupiah | 0 | 100% | `discount_amount` |
| ServiceFee | int (Rp) | Biaya layanan | 0 | 100% | khusus farmasi: `service_fee` |
| PackagingFee | int (Rp) | Biaya kemasan | 0 | 100% | khusus farmasi: `packaging_fee` |
| TaxInvoiceNumber | string | Nomor faktur pajak | (kosong) | ~0,01% (99,99% kosong) | tidak dipetakan |
| Subtotal | int (Rp) | Subtotal baris | 8000 | 100% | `line_subtotal` |
| InvoiceDiscountPct | string | Diskon tingkat invoice | 0% | 100% | tidak dipetakan |
| IsMember | string | Status member | Non Member | 100% (satu nilai) | tidak dipetakan |
| PromoDiscountPct | string | Diskon promo | 0% | 100% (satu nilai) | tidak dipetakan |
| TaxAmount | string | **Berisi persen (`0%`), bukan nominal pajak**, meski bernama Amount | 0% | 100% (satu nilai) | `tax_amount` TIDAK bisa dipakai apa adanya |
| AdditionalFee | int | Biaya tambahan | 0 | 100% (selalu 0) | tidak dipetakan |
| PaymentType | string | Cara bayar: TUNAI (98,36%), KARTU (1,64%), KREDIT (5 baris) | TUNAI | 100% | `payment_method` (perlu pemetaan nilai) |
| PrintCount | int | Berapa kali struk dicetak | 0 | 100% | tidak dipetakan |
| TotalPrice | int (Rp) | Total baris | 8000 | 100% | `total_amount` (level baris, bukan level invoice) |

## stock_raw.csv — 804.027 baris x 15 kolom (1 baris = 1 pergerakan stok)

| Kolom asli | Tipe | Deskripsi (disimpulkan) | Contoh | Kandidat Canonical Schema |
|-----------|------|-------------------------|--------|---------------------------|
| RowNumber | int | Nomor baris di file asli | 160 | tidak dipetakan |
| DateTime | string | Waktu pergerakan stok | 02 Jan 2023 10:23:57 | `transaction_datetime` |
| Warehouse | string | Gudang: Apotek / Gudang Obat 1 | Apotek | khusus farmasi: `warehouse` |
| DrugCode | string | Kode obat (1:1 dengan DrugName) | SW2106002218 | `product_id` |
| DrugName | string | Nama obat | Sarung Tangan Disposible L | `product_name` |
| DocumentNumber | string | Nomor dokumen: PJ (penjualan), MTS (mutasi), PIN (pembelian), IMP (impor) | PJ2301020073 | `transaction_id` / referensi |
| TransactionDescription | string | Keterangan transaksi (teks bebas; bisa berisi pindah baris) | Penjualan dengan No Faktur :PJ2301020073 | `stock_movement_type` (perlu normalisasi) |
| InitialStock | string | Stok awal, teks `jumlah satuan`, titik = ribuan | 341 Pcs / 9.690 Tab | `stock_before` (perlu parse) |
| StockIn | string | Stok masuk | 0 Pcs | `stock_in` |
| StockOut | string | Stok keluar | 2 Pcs | `stock_out` |
| RemainingStock | string | Stok akhir | 339 Pcs | `stock_after` |
| DrugClass | string | Golongan obat (`-` pada 99,7%) | - | khusus farmasi |
| Category | string | Kategori produk | Alkes | `product_category` |
| DrugType | string | KONSINYASI / NON KONSINYASI | NON KONSINYASI | khusus farmasi: `consignment` |
| Status | string | Status obat (di contoh selalu Aktif) | Aktif | tidak dipetakan |

## Catatan penting

1. **Grain:** satu baris penjualan = satu item dalam invoice. File lengkap punya 649.656 baris untuk 359.121 invoice unik (rata-rata 1,81 baris per invoice). Nilai per invoice harus dijumlahkan dari baris-barisnya.
2. **Penjualan dan stok terpisah** dan dihubungkan lewat `InvoiceNumber` = `DocumentNumber` (untuk transaksi penjualan). Aplikasi yang hanya menerima satu file akan melihat salah satunya saja.
3. **Banyak kolom kosong atau konstan:** `PrescriptionNumber`, `DoctorID`, `SalesPromo`, `PromoName` 100% kosong; `PatientID` 99,97%, `SalespersonID` 99,99%, `TaxInvoiceNumber` 99,99% kosong; `PriceTier`, `IsMember`, `PromoDiscountPct`, `TaxAmount`, `AdditionalFee` hanya punya satu nilai di contoh. Deteksi kapabilitas tidak boleh menganggap kolom yang ada sebagai kolom yang berisi.
4. **`-` sebagai pengganti kosong** pada `Manufacturer`, `DrugClass`, `Category`. Perlu diperlakukan sebagai missing.
5. **Format angka dan tanggal non-standar:** persen berdesimal koma (`6,67%`), stok berupa teks dengan satuan dan titik ribuan (`9.690 Tab`), tanggal `02 Jan 2023`.
6. **File stok dapat memuat kolom keterangan dengan pindah baris di dalam tanda kutip.** Parser harus mengikuti aturan kutip CSV; membaca per baris fisik akan memecah rekaman.
7. **Versi processed** (`processed_dataset/`) tersedia (penjualan 627.389 baris x 35 kolom, stok 775.560 baris x 21 kolom menurut halaman sumber), tetapi belum diprofiling.
