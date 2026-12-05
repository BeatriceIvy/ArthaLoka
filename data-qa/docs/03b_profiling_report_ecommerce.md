# 03b — Data Profiling Report: E-commerce

Dihitung dari `data/raw/ecommerce/all_months_clean.csv` dengan pandas. File asli tidak dimodifikasi.

## Ukuran

| Berkas | Baris | Kolom | Duplikat baris penuh | Duplikat `order_id` |
|--------|-------|-------|----------------------|---------------------|
| all_months_clean.csv | 20.848 | 19 | 0 | 0 |
| Clean_Dataset (24 file xlsx, dijumlah) | 20.848 | 18 | - | - |
| RAW_PUBLIC (24 file xlsx, dijumlah) | 26.258 | 17 | - | - |

## Missing values

| Kolom | Kosong | Penjelasan |
|-------|--------|------------|
| Alasan Pembatalan | 18.018 (86,4%) | Wajar: hanya order Batal yang punya alasan (2.830 + 18.018 = 20.848) |
| Waktu Pesanan Dibuat | 1.980 (9,5%) | **Masalah:** seluruh file DecemberSales2024 (1.214) dan JulySales2025 (766) tidak punya tanggal |
| Kolom lain (17) | 0 | - |

## Format tanggal

- Format `YYYY-MM-DD HH:MM`, 0 gagal parse pada baris yang terisi.
- Rentang: **2023-12-01 s/d 2025-11-30**.
- Bulan yang punya data bertanggal: 22 dari 24. **Desember 2024 dan Juli 2025 tidak muncul.**
- Order per bulan: 2023-12 444 | 2024-01 431 | 02 389 | 03 453 | 04 492 | 05 620 | 06 697 | 07 1.270 | 08 1.293 | 09 1.123 | 10 1.217 | 11 1.037 | 2025-01 1.150 | 02 957 | 03 628 | 04 824 | 05 819 | 06 615 | 08 942 | 09 1.131 | 10 1.205 | 11 1.131
- Lonjakan terlihat mulai Juli 2024 (dari ~700 ke ~1.270 order/bulan).

## Nilai transaksi (Total Pembayaran, Rp)

| Metrik | Nilai |
|--------|-------|
| Total seluruh order | 1.056.651.631 |
| Total order berstatus Selesai | 1.045.550.734 |
| Rata-rata | 50.684 |
| Median | 21.800 |
| Maks | 3.403.591 |
| Nol | 2.892 (2.830 Batal + 62 Selesai) |
| Negatif | 0 |

Order Batal selalu bernilai 0 sehingga total seluruh order sama dengan total tanpa order Batal.

## Distribusi

- **Status:** Selesai 17.768 (85,2%) | Batal 2.830 (13,6%) | Pesanan diterima/masa pengembalian 161 | Sedang Dikirim 59 | Telah Dikirim 30
- **Pembayaran:** COD 11.538 (55,3%) | Saldo ShopeePay 3.692 | Online Payment 3.170 | SPayLater 1.485 | SeaBank Bayar Instan 637 | Kartu Kredit/Debit 222 | Indomaret/i.Saku 43 | Alfamart/Alfamidi/Dan+Dan 36
- **Provinsi teratas:** Jawa Barat 6.664 | Banten 3.617 | DKI Jakarta 2.899 | Jawa Timur 1.599 | Jawa Tengah 1.496 (34 provinsi, 424 kota/kabupaten)
- **Kategori teratas (jumlah order yang memuat kategori itu, setelah di-explode):** Celengan 5.869 | Mangkok Sambal / Saus 3.952 | Aksesoris Pintu 2.962 | Nampan / Tray 1.514 | Other 898. Ada **38 kategori individual** (23.185 baris setelah explode).
- **Kombinasi kategori persis (tanpa explode):** 679 kombinasi unik; teratas Celengan 5.514, Mangkok Sambal / Saus 3.609, Aksesoris Pintu 2.721. Angka ini lebih kecil karena order multi-kategori tidak ikut terhitung.
- **Order multi-kategori:** 1.504 (rata-rata qty 4,52 vs 2,41 untuk satu kategori)
- **Order dengan retur:** 157
- **Pengiriman teratas:** Hemat Kargo-SPX Hemat 12.597 | Reguler (Cashless)-SPX Standard 4.622 | SPX Hemat 543 | Hemat Kargo 460

## Temuan dan risiko untuk pengujian aplikasi

| ID | Temuan | Dampak |
|----|--------|--------|
| E-01 | CSV memakai `;` dan UTF-8 BOM | Header `order_id` bisa terbaca salah; delimiter harus terdeteksi |
| E-02 | 1.980 baris tanpa tanggal (Des 2024, Jul 2025) | Agregasi per bulan dan forecasting kehilangan 2 bulan; aplikasi harus melaporkan baris tanpa tanggal, bukan membuangnya diam-diam |
| E-03 | Status Pesanan 7 variasi teks "Pesanan diterima..." | Status terhitung ganda bila tidak dinormalisasi |
| E-04 | Order Batal bernilai 0 (2.830) | Rata-rata nilai order turun bila ikut dihitung; perlu keputusan: hitung atau kecualikan |
| E-05 | 62 order Selesai bernilai 0 | Perlu dicek apakah gratis atau data tidak lengkap |
| E-06 | `product_categories` multi-nilai dalam 1 sel | Product Performance salah bila tidak di-explode |
| E-07 | Tidak ada nama produk, hanya kategori | Product Performance hanya level kategori (versi clean) |
| E-08 | Opsi Pengiriman beda tulisan untuk layanan yang sama | Agregasi per kurir terpecah |
| E-09 | Data satu toko (perlengkapan rumah tangga) | Hasil tidak mewakili seluruh e-commerce |
| E-10 | Lonjakan volume sejak Jul 2024 | Forecasting dan deteksi anomali perlu diperiksa saat QA |

## Cara mereproduksi

```bash
python scripts/profile_dataset.py data/raw/ecommerce/all_months_clean.csv --sep ";" --date-col "Waktu Pesanan Dibuat" --amount-col "Total Pembayaran"
```
(Header kolom pertama dapat terbaca dengan BOM; baca dengan `encoding="utf-8-sig"` untuk analisis lanjutan.)
