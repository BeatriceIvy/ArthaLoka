# 01 — Sumber & Lisensi Dataset

Project ArthaLoka — Jobdesk C (Data Analyst, QA & Documentation)
Terakhir diperbarui: 2026-12-05

## Ringkasan

| # | Sektor | Dataset | Sumber | Negara | Nyata/Sintetis | Lisensi | Status |
|---|--------|---------|--------|--------|----------------|---------|--------|
| 1 | F&B | Anonymous Transactional Dataset v2 | Mendeley Data | Indonesia | Nyata | CC BY 4.0 | Selesai, sudah diprofiling |
| 2 | E-commerce | Indonesia E-Commerce Sales & Shipping 2023-2025 | Kaggle (bakitacos) | Indonesia | Tampak nyata (format ekspor Shopee), **konfirmasi dari deskripsi Kaggle** | CC BY-SA 4.0 | Selesai, sudah diprofiling |
| 3 | Farmasi | IRPD: Indonesian Retail Pharmacy Sales and Stock Transaction Dataset (2023-2025) | Mendeley Data | Indonesia | Nyata | CC BY 4.0 | Sudah diunduh dan diprofiling dari contoh (1/130 baris); angka pasti lewat `scripts/pharmacy_reference.py` |

> Lisensi dataset Kaggle harus disalin persis dari tab *Metadata / License* di halaman dataset.
> Jangan diisi dari asumsi.

## 1. F&B — Anonymous Transactional Dataset (Version 2)

- **Sumber:** Mendeley Data — https://data.mendeley.com/datasets/kcgf45y24m/2
- **DOI:** 10.17632/kcgf45y24m.2
- **Penulis:** Mychael Maoeretz Engel, Ford Lumban Gaol, Aditya Kurniawan, Widodo Budiharto
- **Dipublikasikan:** 21 Januari 2026
- **Lisensi:** CC BY 4.0 (boleh dipakai dan didistribusikan ulang dengan atribusi)
- **Isi:** transaksi POS asli dari UMKM F&B multi-outlet di Indonesia (Jan-Sep 2025) + metadata produk.
- **File lokal (asli, jangan diubah):** `data/raw/fnb/Transactions.csv`, `data/raw/fnb/Products.csv`
- **Integritas:** `data/raw/fnb/SHA256SUMS.txt`

**Sitasi:**
Engel, M. M., Gaol, F. L., Kurniawan, A., & Budiharto, W. (2026). *Anonymous Transactional Dataset* (Version 2) [Data set]. Mendeley Data. https://doi.org/10.17632/kcgf45y24m.2

## 2. E-commerce — Indonesia E-Commerce Sales & Shipping 2023-2025

- **Sumber:** Kaggle — https://www.kaggle.com/datasets/bakitacos/indonesia-e-commerce-sales-and-shipping-20232025
- **Pemilik di Kaggle:** bakitacos
- **Deskripsi di Kaggle:** "24 bulan data order, pengiriman, dan pembayaran e-commerce yang dianonimkan"
- **Tanggal unduh:** 2026-12-05
- **Lisensi:** [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) (disalin dari halaman Kaggle, 2026-12-05)
- **Syarat lisensi:** wajib **atribusi** (nama pembuat, judul, tautan sumber, tautan lisensi, dan keterangan bila ada perubahan) dan **ShareAlike** (dataset turunan/hasil olahan dari data ini harus dibagikan dengan lisensi yang sama, CC BY-SA 4.0). File asli di `data/raw/ecommerce/` tidak diubah dan disertai catatan atribusi `data/raw/ecommerce/LICENSE.md`. Bila nanti dibuat dataset olahan (misalnya di `data/processed/`), beri catatan CC BY-SA 4.0 yang sama. Bagian ini bukan nasihat hukum; konsultasikan ke dosen bila ragu apakah aplikasi ArthaLoka terpengaruh ShareAlike.
- **Nyata atau sintetis:** isi dari deskripsi Kaggle. Struktur kolom mengikuti ekspor Shopee Seller (status, opsi pengiriman, metode pembayaran, kota/provinsi asli), yang menunjukkan data nyata satu toko.
- **File lokal (asli, jangan diubah):** `data/raw/ecommerce/` (CSV gabungan, 24 file Clean, 24 file RAW_PUBLIC)
- **Integritas:** `data/raw/ecommerce/SHA256SUMS.txt`
- **Catatan versi:** analisis pihak ketiga menyebut 22.766 order, sedangkan file ini berisi 20.848 order. Kemungkinan beda versi; patokan kita adalah file yang ada.

**Atribusi:** bakitacos, "Indonesia E-Commerce Sales & Shipping 2023-2025", Kaggle, https://www.kaggle.com/datasets/bakitacos/indonesia-e-commerce-sales-and-shipping-20232025, lisensi CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Tahun publikasi: isi dari halaman Kaggle.

## 3. Farmasi — IRPD (Indonesian Retail Pharmacy Dataset)

- **Sumber:** Mendeley Data — https://data.mendeley.com/datasets/w6zjtdjk9m/3
- **DOI:** 10.17632/w6zjtdjk9m.3
- **Penulis:** Davon Perry Nugroho, Esther Regina Sudargo, Elvin Clementius Edison Liong, Rhio Sutoyo (Binus University, Jakarta). Metadata sitasi di halaman hanya mencantumkan Rhio Sutoyo.
- **Dipublikasikan:** 2 Desember 2026 (Versi 3)
- **Lisensi:** CC BY 4.0
- **Isi:** transaksi penjualan dan pergerakan stok dari apotek ritel di Jawa Tengah, 2 Jan 2023 s/d 31 Des 2025. Data nyata dari ekspor POS, informasi pribadi dan pemasok dianonimkan. Ada versi raw dan processed.
- **File dan baris (menurut halaman sumber):** `sales_raw.csv` 649.656 baris x 35 kolom, `stock_raw.csv` 804.027 x 15, `sales_processed.csv` 627.389 x 35, `stock_processed.csv` 775.560 x 21.
- **Perhatian ukuran:** file penjualan sangat besar; GitHub menolak file di atas 100 MB. Data lengkap **tidak disertakan di repo**; yang disertakan hanya contoh di `data/samples/pharmacy/` (lihat `LICENSE.md` di sana untuk atribusi dan keterangan perubahan).
- **Checksum file asli** (dibaca dari screenshot, cocokkan ulang dengan `Get-FileHash`): `sales_raw.csv` 3FA8E5AD4F1B5BEBDF6F3D4534D86AED3B387A8D1D6B2D9E76BE492C72F248A6; `stock_raw.csv` 951996B4AA357ECAA2E8AC2B74F5483A2E45C96F62F0D15BA053E1E3F68FDA6F.
- **Tanggal unduh:** 2026-12-05.

**Sitasi (disusun dari metadata halaman):**
Sutoyo, R. (2026). *IRPD: Indonesian Retail Pharmacy Sales and Stock Transaction Dataset (2023-2025)* (Version 3) [Dataset]. Mendeley Data. https://doi.org/10.17632/w6zjtdjk9m.3

### Cadangan (belum dipakai)

| Dataset | Sumber | Catatan |
|---------|--------|---------|
| Retail sales dataset of a pharmacy in Indonesia (Gustriansyah, 2022) | https://data.mendeley.com/datasets/2ym7v78wtd/1 | CC BY 4.0, nyata, 4 tabel; jumlah baris dan kolom belum diketahui |
| Global Pharmacy Sales Dataset 2020-2025 | https://www.kaggle.com/datasets/annemark/global-pharmacy-sales-dataset-20202025 | Non-Indonesia, **sintetis**; lisensi belum dicek. Opsi bila ketua ingin pembanding non-Indonesia |
| Indonesia E-Commerce Sales (zkyfauzi) | https://www.kaggle.com/datasets/zkyfauzi/indonesia-ecommerce-sales | Bertag synthetic; lisensi belum dicek |

## Aturan dokumentasi sumber (standar penyelesaian)

Untuk setiap dataset isi: nama, URL, tanggal unduh, penulis/pemilik, lisensi (salin persis), nyata atau sintetis, checksum SHA-256 file asli, dan sitasi. File asli disimpan di `data/raw/` dan tidak pernah diedit; hasil olahan masuk ke `data/processed/`.
