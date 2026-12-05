# 05 — Test Cases (F&B, kolom Hasil diisi saat pengujian)

Angka acuan dihitung dari file asli di `data/raw/fnb/`. Status: `-` belum diuji, `PASS`, `FAIL`.

| ID | Fitur | Langkah | Hasil yang diharapkan | Hasil aktual | Status |
|----|-------|---------|----------------------|--------------|--------|
| TC-F&B-01 | Upload | Upload Transactions.csv | Berhasil, 53.820 baris, 11 kolom | | - |
| TC-F&B-02 | Upload | Upload Products.csv (pemisah `;`) | Terbaca 6 kolom, 95 baris (bukan 1 kolom) | | - |
| TC-F&B-03 | Preview | Lihat preview Transactions | Kolom dan contoh nilai sesuai data dictionary | | - |
| TC-F&B-04 | Column mapping | Petakan kolom ke field standar | Date/Time/TotalAmount/ReceiptNumber terdeteksi otomatis atau bisa dipilih | | - |
| TC-F&B-05 | Validasi | Jalankan validasi | Tidak ada error missing; peringatan untuk 1.733 nilai 0 (opsional) | | - |
| TC-F&B-06 | Business Overview | Total revenue (TotalAmount) | `sum(TotalAmount)` = Rp 1.315.276.000 (terverifikasi di pandas); NetSales = Rp 1.184.933.341 | | - |
| TC-F&B-07 | Business Overview | Jumlah transaksi | 53.820 | | - |
| TC-F&B-08 | Business Overview | Rata-rata nilai transaksi | Rp 24.438 (dengan struk Rp 0) atau Rp 25.252 (tanpa 1.733 struk Rp 0); aplikasi harus menyebut mana yang dipakai | | - |
| TC-F&B-09 | Product Performance | Jumlah penjualan per produk | Items di-explode: total 61.973 item | | - |
| TC-F&B-10 | Product Performance | Produk terlaris | Cocokkan dengan `value_counts` hasil explode. Acuan 5 teratas: Friendly Coffee (Ice) 715, Friendly Coffee (Hot) 708, Americano (Hot Arabica) 706, BLACK (Houseblend) 704, Lemons 702 | | - |
| TC-F&B-11 | Agregasi | Penjualan per bulan | Jumlah struk per bulan sesuai laporan profiling (Jan 5.372 ... Sep 5.526) | | - |
| TC-F&B-12 | Agregasi | Penjualan per outlet | SHOP001 26.250, SHOP003 16.753, SHOP002 10.817 struk | | - |
| TC-F&B-13 | Capability detection | Upload F&B | Terdeteksi punya tanggal, nilai, produk, outlet, pembayaran; tidak punya pelanggan | | - |
| TC-F&B-14 | Forecasting | Jalankan forecast | Menolak atau memberi peringatan untuk histori < 12 bulan (9 bulan) | | - |
| TC-F&B-15 | Insight | Baca insight otomatis | Setiap klaim punya angka pendukung yang cocok dengan perhitungan pembanding | | - |

## Format laporan bug

```
ID bug:
Dataset / file:
Langkah reproduksi (1,2,3):
Hasil yang diharapkan:
Hasil aktual:
Bukti (screenshot / angka pembanding):
Tingkat keparahan: rendah / sedang / tinggi
```

Test case untuk e-commerce dan farmasi dibuat dengan template yang sama setelah profiling dataset masing-masing.

---

# Test Cases — E-commerce (all_months_clean.csv)

Angka acuan dari `data/raw/ecommerce/all_months_clean.csv`. Status: `-` belum diuji.

| ID | Fitur | Langkah | Hasil yang diharapkan | Hasil aktual | Status |
|----|-------|---------|----------------------|--------------|--------|
| TC-EC-01 | Upload | Upload `all_months_clean.csv` | Terbaca 20.848 baris, 19 kolom (delimiter `;` terdeteksi, BOM tidak merusak nama `order_id`) | | - |
| TC-EC-02 | Preview | Lihat preview | Kolom dan contoh nilai sesuai `02b_data_dictionary_ecommerce.md` | | - |
| TC-EC-03 | Column mapping | Petakan kolom | `Waktu Pesanan Dibuat`, `Total Pembayaran`, `order_id` bisa dipilih; kolom khusus e-commerce tidak memaksa error | | - |
| TC-EC-04 | Validasi | Jalankan validasi | Peringatan 1.980 baris tanpa tanggal (9,5%), bukan dibuang diam-diam | | - |
| TC-EC-05 | Business Overview | Jumlah order | 20.848 (atau 18.868 bila hanya yang bertanggal) | | - |
| TC-EC-06 | Business Overview | Total pendapatan | Rp 1.056.651.631 (semua order); Rp 1.045.550.734 (status Selesai saja). Aplikasi harus menyebut mana yang dipakai | | - |
| TC-EC-07 | Business Overview | Tingkat pembatalan | 2.830 dari 20.848 = 13,6% | | - |
| TC-EC-08 | Agregasi | Order per bulan | Cocok dengan laporan profiling (contoh: 2024-08 = 1.293; 2025-11 = 1.131); Des 2024 dan Jul 2025 tidak muncul atau ditandai | | - |
| TC-EC-09 | Agregasi | Order per metode bayar | COD 11.538 (55,3%), Saldo ShopeePay 3.692, Online Payment 3.170 | | - |
| TC-EC-10 | Agregasi | Order per provinsi | Jawa Barat 6.664, Banten 3.617, DKI Jakarta 2.899 | | - |
| TC-EC-11 | Product Performance | Kategori terlaris | Setelah di-explode (jumlah order yang memuat kategori): Celengan 5.869, Mangkok Sambal / Saus 3.952, Aksesoris Pintu 2.962, Nampan / Tray 1.514. Total 38 kategori. Bila aplikasi tidak meng-explode, angkanya 5.514 / 3.609 / 2.721 (kombinasi persis) dan itu dianggap temuan bug | | - |
| TC-EC-12 | Normalisasi status | Lihat distribusi status | Status "Pesanan diterima..." tidak terpecah jadi 7 kategori | | - |
| TC-EC-13 | Capability detection | Upload e-commerce | Terdeteksi: tanggal, nilai, kategori, pembayaran, lokasi; tidak ada: produk per item, pelanggan | | - |
| TC-EC-14 | Forecasting | Jalankan forecast | Peringatan soal 2 bulan hilang di deret waktu; tidak menghasilkan prakiraan yang menganggap bulan itu bernilai 0 | | - |
| TC-EC-15 | Insight | Baca insight otomatis | Setiap klaim punya angka pendukung yang cocok dengan perhitungan pembanding | | - |

Test case farmasi (IRPD) dibuat setelah file diunduh dan diprofiling.

---

# Test Cases — Farmasi (IRPD raw)

Angka acuan dari file lengkap (`reports/reference_pharmacy.txt`, dihitung dengan `scripts/pharmacy_reference.py`). Status: `-` belum diuji.

| ID | Fitur | Langkah | Hasil yang diharapkan | Hasil aktual | Status |
|----|-------|---------|----------------------|--------------|--------|
| TC-PH-01 | Upload | Upload `sales_raw.csv` | Terbaca 649.656 baris, 35 kolom; tanpa error memori atau timeout | | - |
| TC-PH-02 | Upload | Upload `stock_raw.csv` | Terbaca 804.027 baris, 15 kolom; kolom keterangan berisi pindah baris tidak memecah baris | | - |
| TC-PH-03 | Upload | Upload `data/samples/pharmacy/sales_raw_sample.csv` | 4.997 baris, 35 kolom | | - |
| TC-PH-04 | Preview | Lihat preview penjualan | Kolom dan contoh nilai sesuai `02c_data_dictionary_pharmacy.md`; BOM tidak merusak nama `RowNumber` | | - |
| TC-PH-05 | Parsing tanggal | Periksa kolom `DateTime` | `02 Jan 2023 10:04:29` terbaca sebagai tanggal; rentang 2023-01-02 07:55:43 s/d 2025-12-31 21:01:08; 0 gagal | | - |
| TC-PH-06 | Column mapping | Petakan kolom | `InvoiceNumber`, `DateTime`, `DrugName`, `Quantity`, `UnitPrice`, `TotalPrice` terdeteksi; `TaxAmount` tidak dipetakan sebagai nominal pajak | | - |
| TC-PH-07 | Validasi | Jalankan validasi | Kolom 100% kosong (`PrescriptionNumber`, `DoctorID`, `SalesPromo`, `PromoName`) ditandai; `-` pada Category/DrugClass/Manufacturer diperlakukan sebagai kosong | | - |
| TC-PH-08 | Capability detection | Upload penjualan | Terdeteksi: tanggal, produk, kuantitas, harga, pembayaran; **tidak** menyimpulkan ada data resep/pasien/promo | | - |
| TC-PH-09 | Business Overview | Jumlah transaksi | **359.121** (invoice unik), bukan 649.656 (baris) | | - |
| TC-PH-10 | Business Overview | Total pendapatan | **Rp 13.135.906.077** (jumlah `TotalPrice`) | | - |
| TC-PH-11 | Business Overview | Rata-rata nilai per transaksi | Per invoice Rp 36.578 (median Rp 24.000). Rata-rata per baris Rp 20.220 hanya bila aplikasi menyebutnya "per item" | | - |
| TC-PH-12 | Agregasi | Pendapatan per tahun | 2023 Rp 4.635.277.729; 2024 Rp 4.167.483.098; 2025 Rp 4.333.145.250 | | - |
| TC-PH-13 | Agregasi | Penjualan per bulan | 36 bulan lengkap. Contoh: 2023-04 25.494 baris / Rp 481.041.633 (tertinggi); 2025-10 15.619 baris (terendah); 2023-11 Rp 310.602.950 (pendapatan terendah). Cocok dengan tabel di `reports/reference_pharmacy.txt` | | - |
| TC-PH-14 | Agregasi | Per metode bayar | TUNAI 639.011; KARTU 10.640; KREDIT 5 | | - |
| TC-PH-15 | Product Performance | Obat terlaris (jumlah baris) | Teamic 500mg 7.423; Dexa 0,5 Harsen 6.983; Triomin E 5.933; Flazen 50 5.751; Zetamol tb 500mg 5.435 | | - |
| TC-PH-16 | Product Performance | Obat pendapatan terbesar | Flazen 50 Rp 202.744.626; Ventolin Inhaler Rp 168.062.263; Triomin E Rp 156.112.640. Aplikasi harus menyebut ukuran yang dipakai | | - |
| TC-PH-17 | Product Performance | Kategori `-` dan `Jasa` | `-` (109.565 baris) tidak tampil sebagai kategori nyata; `Jasa` (3.180 baris) dapat dipisah dari obat | | - |
| TC-PH-18 | Agregasi | Per shift | PAGI+Pagi = 259.009 dan SORE+Sore = 390.647 (digabung, bukan 4 kelompok) | | - |
| TC-PH-19 | Validasi stok | Upload stok | Aturan InitialStock + StockIn - StockOut = RemainingStock lolos di semua 804.027 baris; 2.180 baris stok negatif ditandai, tidak dibuang | | - |
| TC-PH-20 | Parsing angka | Periksa stok | `9.690 Tab` terbaca 9690; satuan terpisah | | - |
| TC-PH-21 | Validasi harga | Hitung ulang Qty x UnitPrice - DiscountAmount | 12.331 baris Subtotal != Qty x UnitPrice; 8.131 dijelaskan diskon; 4.200 sisanya dilaporkan sebagai selisih, bukan dikoreksi diam-diam | | - |
| TC-PH-22 | Forecasting | Jalankan forecast penjualan | Histori 36 bulan diterima; volume 2023 lebih tinggi daripada 2024-2025 (tren turun) dan puncak April terlihat; hasil dibandingkan dengan perhitungan di luar aplikasi | | - |
| TC-PH-23 | Insight | Baca insight otomatis | Setiap klaim punya angka pendukung yang cocok dengan angka di atas | | - |
