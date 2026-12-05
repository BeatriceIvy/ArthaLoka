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
