# 02b — Data Dictionary: E-commerce (Indonesia E-Commerce Sales & Shipping 2023-2025)

Sumber: Kaggle (bakitacos). Lokasi lokal: `data/raw/ecommerce/`.

## Isi paket

| Lokasi | Isi | Grain baris |
|--------|-----|-------------|
| `all_months_clean.csv` | Gabungan 24 bulan, **file utama untuk pengujian** | 1 baris = 1 order |
| `Clean_Dataset/CLEAN/*_clean.xlsx` | 24 file bulanan versi bersih (total 20.848 baris, sama dengan CSV gabungan) | 1 baris = 1 order |
| `RAW_PUBLIC_Dataset/RAW_PUBLIC/*_public.xlsx` | 24 file bulanan versi mentah (total 26.258 baris, 17 kolom) | 1 baris = 1 item/produk dalam order |

File Excel sementara `~$all_months_clean.xlsx` (file kunci Excel) sengaja tidak disertakan.

Format `all_months_clean.csv`: pemisah **titik koma `;`**, encoding **UTF-8 dengan BOM** (header kolom pertama bisa terbaca `﻿order_id` bila parser tidak memakai `utf-8-sig`).

## all_months_clean.csv — 20.848 baris x 19 kolom

| Kolom asli | Tipe | Deskripsi | Contoh | Kosong | Kandidat Canonical Schema |
|-----------|------|-----------|--------|--------|---------------------------|
| order_id | string | ID order anonim, format `ORD_0000001`, unik | ORD_0000001 | 0 | `transaction_id` |
| total_qty | int | Total unit dalam order | 2 | 0 | `quantity` |
| total_weight_gr | int | Total berat (gram) | 2000 | 0 | khusus e-commerce: `weight_gram` |
| total_returned_qty | int | Unit yang diretur | 0 | 0 | khusus e-commerce: `returned_quantity` |
| Total Diskon | int (Rp) | Total diskon order | 0 | 0 | `discount_amount` |
| product_categories | string | Daftar kategori produk dalam order, dipisah `, ` | "Keranjang, Other, Tempat Nasi" | 0 | `product_category` (perlu di-explode) |
| num_product_categories | int | Jumlah kategori dalam order | 1 | 0 | turunan, tidak perlu dipetakan |
| Status Pesanan | string | Status order (banyak variasi teks, lihat catatan) | Selesai | 0 | `order_status` (perlu normalisasi) |
| Alasan Pembatalan | string | Alasan pembatalan | "Dibatalkan oleh Pembeli. Alasan: ..." | 18.018 (86,4%), hanya terisi untuk order Batal | khusus e-commerce: `cancel_reason` |
| Opsi Pengiriman | string | Kurir dan layanan | Hemat Kargo-SPX Hemat | 0 | khusus e-commerce: `shipping_method` |
| Metode Pembayaran | string | Cara bayar | COD (Bayar di Tempat) | 0 | `payment_method` |
| Kota/Kabupaten | string | Kota/kabupaten tujuan | KOTA SERANG | 0 | `city` / `region` |
| Provinsi | string | Provinsi tujuan | BANTEN | 0 | `province` / `region` |
| Ongkos Kirim Dibayar oleh Pembeli | int (Rp) | Ongkir yang dibayar pembeli | 0 | 0 | `shipping_fee_buyer` |
| Estimasi Potongan Biaya Pengiriman | int (Rp) | Subsidi/potongan ongkir | 10000 | 0 | `shipping_discount` |
| Total Pembayaran | int (Rp) | Total yang dibayar pembeli | 38300 | 0 | `total_amount` |
| Perkiraan Ongkos Kirim | int (Rp) | Perkiraan ongkir | 10000 | 0 | `shipping_cost_estimate` |
| Waktu Pesanan Dibuat | datetime `YYYY-MM-DD HH:MM` | Waktu order dibuat | 2024-04-01 00:15 | **1.980 (9,5%)** | `transaction_datetime` |
| source_file | string | Nama file bulanan asal baris | AprilSales2024.xlsx | 0 | metadata, tidak dipetakan |

## RAW_PUBLIC (item-level, 17 kolom)

Nama kolom berbeda dari versi clean: `product_category`, `Jumlah`, `Returned quantity`, `Total Berat`, selain kolom lain yang sama. Satu order bisa muncul di beberapa baris (satu per item). Cocok untuk Product Performance yang lebih rinci daripada versi clean.

## Catatan penting

1. **Tanggal hilang:** semua 1.214 baris `DecemberSales2024.xlsx` dan 766 baris `JulySales2025.xlsx` tidak punya `Waktu Pesanan Dibuat`. Akibatnya **Desember 2024 dan Juli 2025 hilang dari deret waktu** (total 22 bulan bertanggal dari 24 file).
2. **Status Pesanan tidak seragam:** selain `Selesai` (17.768), `Batal` (2.830), `Sedang Dikirim` (59), `Telah Dikirim` (30), ada 161 order berstatus "Pesanan diterima, namun Pembeli masih dapat mengajukan pengembalian hingga <tanggal>" dengan tanggal berbeda-beda (7 varian). Perlu dinormalisasi agar tidak dihitung sebagai 7 status.
3. **Opsi Pengiriman tidak seragam:** nama layanan yang sama ditulis berbeda (contoh: `Hemat Kargo-SPX Hemat`, `SPX Hemat`, `Hemat Kargo`).
4. **Total Pembayaran = 0** pada 2.892 order: 2.830 order Batal dan 62 order Selesai (perlu dicek apakah gratis/voucher penuh atau data tidak lengkap).
5. **Grain berbeda dari F&B:** satu baris = satu order (bukan struk berisi daftar produk berupa teks). Tidak ada nama produk, hanya **kategori produk** (38 kategori individual, 679 kombinasi unik karena satu order bisa memuat beberapa kategori), jadi Product Performance hanya bisa di level kategori pada versi clean.
6. **Tidak ada kolom pelanggan** (data anonim); lokasi hanya sampai kota/provinsi (34 provinsi, 424 kota/kabupaten).
7. Kategori produk menunjukkan data satu toko perlengkapan rumah tangga (Celengan, Mangkok Sambal / Saus, Aksesoris Pintu, dll.), bukan seluruh marketplace.
8. Jumlah baris di sini (20.848) berbeda dari angka 22.766 order yang disebut analisis pihak ketiga di GitHub, kemungkinan beda versi dataset. Gunakan angka dari file yang kita punya.
