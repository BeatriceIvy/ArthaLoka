# 03 — Data Profiling Report: F&B

Dibuat dengan `scripts/profile_dataset.py` + pemeriksaan tambahan. File asli tidak dimodifikasi.

## Ukuran

| File | Baris | Kolom | Duplikat baris penuh |
|------|-------|-------|----------------------|
| Transactions.csv | 53.820 | 11 | 0 |
| Products.csv | 95 | 6 | 0 |

## Missing values

- Transactions: **0 missing** di semua 11 kolom.
- Products: hanya `Variant` kosong (56 dari 95 = 59%; terisi 41,7%). Ini wajar: produk tanpa varian (Add on, Snacks, dll.), bukan data hilang.

## Duplikasi

- `ReceiptNumber` unik semua (0 duplikat) dan selalu diawali kode outlet.
- Pasangan `ProductName + Variant` unik (0 duplikat).

## Format tanggal dan waktu

- `Date`: 0 gagal parse; rentang **2025-01-02 s/d 2025-09-30**, 272 tanggal (tidak ada hari yang hilang; 1 Jan tidak ada transaksi).
- `Time`: 0 gagal parse (format HH:MM:SS).

## Nilai transaksi

| Metrik | Nilai |
|--------|-------|
| Rata-rata TotalAmount | Rp 24.438 |
| Median | Rp 23.000 |
| Maks | Rp 60.000 |
| Min | Rp 0 (1.733 struk) |
| Negatif | 0 |
| Mismatch NetSales + Tax vs TotalAmount | 0 |
| Mismatch TotalItem vs jumlah Items | 0 |
| Total TotalAmount seluruh data | Rp 1.315.276.000 |
| Total NetSales seluruh data | Rp 1.184.933.341 |
| Rata-rata TotalAmount tanpa struk Rp 0 | Rp 25.252 |
| Struk 1 item (berbayar) dengan `Products.Price` = `TotalAmount` | 43.934 dari 43.934 (100%) |

## Distribusi

- **Outlet:** SHOP001 26.250 (48,8%), SHOP003 16.753 (31,1%), SHOP002 10.817 (20,1%)
- **Pembayaran:** BCA 42.805 (79,5%), Cash 10.913 (20,3%), GoFood 102 (0,2%)
- **Loyalty:** 1.733 struk (3,2%) memakai loyalty card
- **Transaksi per bulan:** Jan 5.372 | Feb 6.124 | Mar 6.255 | Apr 4.439 | Mei 5.426 | Jun 7.530 | Jul 7.176 | Agu 5.972 | Sep 5.526
- **Kategori produk:** Coffee 34, Menu Gedhe 19, Other 15, Tea 13, Snacks 9, Add on 6 (jumlah varian)

## Temuan dan risiko untuk pengujian aplikasi

| ID | Temuan | Dampak |
|----|--------|--------|
| F-01 | Pemisah CSV berbeda (`,` vs `;`) | Upload Products.csv bisa terbaca 1 kolom bila delimiter tidak dideteksi |
| F-02 | `Items` multi-nilai dalam 1 sel | Product Performance salah bila tidak di-explode |
| F-03 | Tidak ada kunci `ProductId` di transaksi | Join harus lewat teks nama; rentan salah bila nama berubah |
| F-04 | 1.733 struk bernilai Rp 0 (loyalty redeem) | Bisa membuat rata-rata transaksi turun; perlu keputusan: ikut dihitung atau dikecualikan |
| F-05 | Hanya 2 nilai `TotalItem` (1 atau 2) | Kolom quantity per struk, bukan per produk |
| F-06 | Hanya 9 bulan data | Forecasting musiman tahunan tidak bisa divalidasi |
| F-07 | Typo di data produk ("Ice Houesblend") | Teks mentah dari sumber; jangan dikoreksi di file asli |
| F-08 | Penjualan Apr turun (4.439) lalu Jun naik (7.530) | Kemungkinan efek musiman/libur; cek saat QA forecasting |

## Cara mereproduksi

```bash
pip install pandas
python scripts/profile_dataset.py data/raw/fnb/Transactions.csv --date-col Date --amount-col TotalAmount
python scripts/profile_dataset.py data/raw/fnb/Products.csv --sep ";"
```
