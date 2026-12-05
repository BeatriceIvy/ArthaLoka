# 02 — Data Dictionary: F&B (Anonymous Transactional Dataset v2)

Pemisah file: `Transactions.csv` memakai koma `,`; `Products.csv` memakai titik koma `;`
(perbedaan ini harus ditangani parser upload).

## Transactions.csv — 53.820 baris x 11 kolom (1 baris = 1 struk)

| Kolom asli | Tipe | Deskripsi | Contoh | Ketersediaan | Kandidat Canonical Schema |
|-----------|------|-----------|--------|--------------|---------------------------|
| Outlet | string | Kode outlet (SHOP001-SHOP003) | SHOP001 | 100% terisi | `outlet_id` |
| Date | date (YYYY-MM-DD) | Tanggal transaksi | 2025-01-02 | 100% | `transaction_date` |
| Time | time (HH:MM:SS) | Jam transaksi | 07:01:05 | 100% | `transaction_time` |
| NetSales | float | Penjualan sebelum pajak (= TotalAmount / 1,11) | 20720.721 | 100% | `net_sales` |
| Tax | float | Pajak 11% dari NetSales | 2279.279 | 100% | `tax_amount` |
| TotalAmount | int | Total bayar termasuk pajak (Rupiah) | 23000 | 100% | `total_amount` |
| ReceiptNumber | string | ID struk unik: Outlet + bulan + tahun + urutan | SHOP001JAN2500001 | 100%, unik | `transaction_id` |
| Items | string (multi-nilai) | Daftar item dipisah `, ` dalam format `Nama (Varian)` | "BLACK (Arabica), Americano (Hot Arabica)" | 100% | `product_name` (perlu di-explode) |
| TotalItem | int | Jumlah item dalam struk (1 atau 2) | 2 | 100% | `quantity` (per struk) |
| PaymentMethod | string | BCA, Cash, GoFood | BCA | 100% | `payment_method` |
| UseLoyaltyCard | int (0/1) | 1 = redeem loyalty card | 0 | 100% | field khusus F&B: `is_loyalty_redeem` |

## Products.csv — 95 baris x 6 kolom (1 baris = 1 produk/varian)

| Kolom asli | Tipe | Deskripsi | Contoh | Ketersediaan | Kandidat Canonical Schema |
|-----------|------|-----------|--------|--------------|---------------------------|
| ProductId | int | ID produk | 4 | 100%, unik | `product_id` |
| ProductName | string | Nama produk | Americano | 100% | `product_name` |
| Variant | string | Varian (suhu/biji) | Hot Houseblend | 41,7% terisi (56 kosong) | field khusus F&B: `variant` |
| Category | string | Coffee, Menu Gedhe, Other, Tea, Snacks, Add on | Coffee | 100% | `product_category` |
| Price | int | Harga (Rupiah); 0 untuk Add on | 20000 | 100% | `unit_price` |
| Description | string | Deskripsi menu (Bahasa Indonesia) | "Minuman kopi hitam..." | 100% | `product_description` (opsional) |

## Relasi antar tabel

- Tidak ada kolom kunci langsung. `Transactions.Items` berisi **teks**, bukan `ProductId`.
- Pencocokan: `"{ProductName} ({Variant})"` bila Variant terisi, selain itu `ProductName`.
- Hasil uji: 61.973 item hasil explode, **100% cocok** dengan Products (94 nama distinct, 0 tidak cocok).
- Transactions tidak menyimpan harga/jumlah per item; revenue per produk harus diturunkan dari
  `Products.Price`. Harga ini terverifikasi: untuk semua 43.934 struk 1 item berbayar,
  `Products.Price` = `TotalAmount`. Harga produk sudah termasuk pajak.

## Aturan bisnis yang ditemukan di data

1. `UseLoyaltyCard = 1` **selalu** berarti `TotalAmount = 0` (1.733 struk, semuanya Cash). Ini redeem gratis, bukan transaksi bernilai nol karena error.
2. `Tax / NetSales = 0,11` konsisten (PPN 11%); `NetSales + Tax = TotalAmount` (selisih < 1 di semua baris).
3. `TotalItem` sama dengan jumlah item hasil split `Items` di semua baris.
