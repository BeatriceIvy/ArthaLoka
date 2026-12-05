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

## E-commerce dan farmasi

Diisi setelah dataset Kaggle diunduh dan diprofiling (tabel kosong dengan format yang sama):

| Kolom sumber | Field standar (usulan) | Catatan |
|--------------|------------------------|---------|
| _isi_ | _isi_ | _isi_ |

## Perbedaan struktur antar sektor (diisi saat 3 dataset siap)

| Aspek | F&B | E-commerce | Farmasi |
|-------|-----|------------|---------|
| Grain baris | 1 struk | _isi_ | _isi_ |
| Item per baris | multi-nilai dalam 1 sel | _isi_ | _isi_ |
| Kolom pelanggan | tidak ada | _isi_ | _isi_ |
| Kolom khusus sektor | loyalty, varian | _isi_ | _isi_ |
