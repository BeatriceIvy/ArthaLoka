# 04 — Mapping Reference (DRAFT)

> Nama field kanonik di bawah adalah **usulan** dari sisi data. Canonical Business Schema final
> dipegang peran B: samakan nama field dengan B sebelum dipakai backend.

## F&B → Canonical Business Schema (kandidat)

| Kolom sumber | Field standar (usulan) | Catatan transformasi |
|--------------|------------------------|----------------------|
| Transactions.ReceiptNumber | transaction_id | langsung |
| Transactions.Date + Time | transaction_datetime | gabung jadi timestamp |
| Transactions.Outlet | outlet_id | langsung |
| Transactions.TotalAmount | total_amount | termasuk pajak |
| Transactions.NetSales | net_sales | sebelum pajak |
| Transactions.Tax | tax_amount | langsung |
| Transactions.PaymentMethod | payment_method | langsung |
| Transactions.Items | product_name | split `, ` lalu explode (1 baris per item) |
| Transactions.TotalItem | quantity | per struk, bukan per produk |
| Products.ProductId | product_id | langsung |
| Products.ProductName (+Variant) | product_name | gabung `Nama (Varian)` untuk join |
| Products.Category | product_category | langsung |
| Products.Price | unit_price | sumber harga per item |

**Tanpa pasangan di standar:** Products.Description (opsional), Products.Variant.
**Khusus sektor F&B:** UseLoyaltyCard (`is_loyalty_redeem`), Variant, kategori "Add on" (harga 0).
**Field standar yang tidak ada di F&B:** customer_id (data anonim, tidak ada pelanggan), discount, cost/margin.

## E-commerce (all_months_clean.csv) → Canonical Business Schema (kandidat)

| Kolom sumber | Field standar (usulan) | Catatan transformasi |
|--------------|------------------------|----------------------|
| order_id | transaction_id | langsung |
| Waktu Pesanan Dibuat | transaction_datetime | parse `YYYY-MM-DD HH:MM`; **9,5% kosong** (Des 2024, Jul 2025) |
| Total Pembayaran | total_amount | order Batal = 0 |
| total_qty | quantity | per order |
| product_categories | product_category | split `, ` lalu explode; hanya level kategori |
| Metode Pembayaran | payment_method | langsung |
| Status Pesanan | order_status | normalisasi 7 variasi "Pesanan diterima..." jadi 1 status |
| Total Diskon | discount_amount | langsung |
| Kota/Kabupaten, Provinsi | city, province / region | langsung |

**Tanpa pasangan di standar (khusus e-commerce):** total_weight_gr, total_returned_qty, Alasan Pembatalan, Opsi Pengiriman, Ongkos Kirim Dibayar oleh Pembeli, Estimasi Potongan Biaya Pengiriman, Perkiraan Ongkos Kirim, num_product_categories, source_file.
**Field standar yang tidak ada:** product_id, product_name (hanya kategori), customer_id, unit_price, net_sales dan tax_amount terpisah.

## Farmasi (IRPD)

Diisi setelah file IRPD diunduh dan diprofiling (nama kolom lengkap ada di README dataset). Format sama dengan tabel di atas.

| Kolom sumber | Field standar (usulan) | Catatan |
|--------------|------------------------|---------|
| _isi_ | _isi_ | _isi_ |

## Perbedaan struktur antar sektor

| Aspek | F&B | E-commerce | Farmasi |
|-------|-----|------------|---------|
| Grain baris | 1 struk | 1 order (versi clean), 1 item (versi raw) | _isi_ (transaksi dan stok terpisah) |
| Item per baris | multi-nilai dalam 1 sel (nama produk) | multi-nilai dalam 1 sel (kategori) | _isi_ |
| Identitas produk | nama + tabel produk terpisah | hanya kategori | _isi_ |
| Kolom pelanggan | tidak ada | tidak ada (hanya kota/provinsi) | PatientID/DoctorID dihapus di versi processed |
| Delimiter file | `,` (transaksi), `;` (produk) | `;` + UTF-8 BOM | _isi_ |
| Format tanggal | tanggal dan jam di 2 kolom | 1 kolom datetime, ada yang kosong | _isi_ |
| Kolom khusus sektor | loyalty, varian | retur, ongkir, kurir, alasan batal | _isi_ |
