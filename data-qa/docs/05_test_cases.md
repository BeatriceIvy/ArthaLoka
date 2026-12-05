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
