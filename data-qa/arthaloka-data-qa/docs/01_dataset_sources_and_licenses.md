# 01 — Sumber & Lisensi Dataset

Project ArthaLoka — Jobdesk C (Data Analyst, QA & Documentation)
Terakhir diperbarui: 2026-12-05

## Ringkasan

| # | Sektor | Dataset | Sumber | Lisensi | Status |
|---|--------|---------|--------|---------|--------|
| 1 | F&B | Anonymous Transactional Dataset v2 | Mendeley Data | CC BY 4.0 | Terverifikasi, sudah diprofiling |
| 2 | E-commerce | Indonesia E-Commerce Sales (kandidat utama) | Kaggle | **BELUM DICEK** | Perlu unduh + cek kartu dataset |
| 2b | E-commerce | Indonesia E-Commerce Sales & Shipping 2023-2025 (cadangan) | Kaggle | **BELUM DICEK** | Perlu unduh + cek kartu dataset |
| 3 | Farmasi | Pharmacy Transactional Dataset (kandidat utama) | Kaggle | **BELUM DICEK** | Perlu unduh + cek kartu dataset |
| 3b | Farmasi | Pharma sales data (cadangan) | Kaggle | **BELUM DICEK** | Perlu unduh + cek kartu dataset |

> Kolom, jumlah baris, dan lisensi dataset Kaggle belum bisa diverifikasi saat dokumen ini dibuat
> (halaman Kaggle hanya memberi metadata). Jangan isi kolom lisensi dari asumsi: salin dari
> tab *Metadata / License* di halaman dataset masing-masing.

## 1. F&B — Anonymous Transactional Dataset (Version 2)

- **Sumber:** Mendeley Data — https://data.mendeley.com/datasets/kcgf45y24m/2
- **DOI:** 10.17632/kcgf45y24m.2
- **Penulis:** Mychael Maoeretz Engel, Ford Lumban Gaol, Aditya Kurniawan, Widodo Budiharto
- **Dipublikasikan:** 21 Januari 2026
- **Lisensi:** CC BY 4.0 (boleh dipakai dan didistribusikan ulang dengan atribusi)
- **Isi:** transaksi POS asli dari UMKM F&B multi-outlet di Indonesia (Jan-Sep 2025) + metadata produk.
- **File lokal (asli, jangan diubah):** `data/raw/fnb/Transactions.csv`, `data/raw/fnb/Products.csv`
- **Integritas:** lihat `data/raw/fnb/SHA256SUMS.txt`

**Sitasi:**
Engel, M. M., Gaol, F. L., Kurniawan, A., & Budiharto, W. (2026). *Anonymous Transactional Dataset* (Version 2) [Data set]. Mendeley Data. https://doi.org/10.17632/kcgf45y24m.2

## 2. E-commerce — kandidat dari Kaggle

| Kandidat | URL | Yang diketahui dari halaman | Perlu dicek |
|----------|-----|-----------------------------|-------------|
| Indonesia E-Commerce Sales (zkyfauzi) | https://www.kaggle.com/datasets/zkyfauzi/indonesia-ecommerce-sales | Bertag tabular, beginner, economics, **synthetic** | kolom, baris, lisensi, rentang tanggal |
| Indonesia E-Commerce Sales & Shipping 2023-2025 (bakitacos) | https://www.kaggle.com/datasets/bakitacos/indonesia-e-commerce-sales-and-shipping-20232025 | "24 bulan data order, pengiriman, dan pembayaran anonim", 20K+ baris | kolom, lisensi, apakah sintetis |

Catatan: kedua kandidat tampak berkonteks Indonesia. Kalau salah satunya sintetis, tulis itu
secara eksplisit di laporan (data sintetis kurang cocok sebagai bukti performa forecasting nyata).

## 3. Farmasi — kandidat dari Kaggle

**Temuan penting:** pencarian tidak menemukan dataset penjualan apotek **Indonesia** di Kaggle.
Jobdesk menyebut "farmasi Indonesia", jadi ini perlu diputuskan bersama tim.

| Kandidat | URL | Yang diketahui dari halaman | Perlu dicek |
|----------|-----|-----------------------------|-------------|
| Pharmacy Transactional Dataset (goransaman) | https://www.kaggle.com/datasets/goransaman/pharmacy-transactional-dataset | Deskripsi: "disiapkan untuk Federated Learning"; tag healthcare | negara, kolom, baris, lisensi |
| Pharma sales data (milanzdravkovic) | https://www.kaggle.com/datasets/milanzdravkovic/pharma-sales-data | Penjualan obat 2014-2019, 8 kategori ATC | agregasi (harian/mingguan/bulanan), lisensi, bukan Indonesia |

Opsi bila tidak ada data Indonesia: (a) pakai salah satu di atas dan dokumentasikan bahwa bukan
data Indonesia, (b) cari sumber non-Kaggle, (c) bangun data sintetis berlabel jelas.

## Aturan dokumentasi sumber (standar penyelesaian)

Untuk setiap dataset isi: nama, URL, tanggal unduh, penulis/pemilik, lisensi (salin persis),
sintetis atau nyata, checksum SHA-256 file asli, dan sitasi. File asli disimpan di `data/raw/`
dan tidak pernah diedit; hasil olahan masuk ke `data/processed/`.
