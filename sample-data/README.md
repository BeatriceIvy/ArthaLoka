# Data contoh (sintetis) untuk demo ArthaLoka

Semua data di folder ini **buatan (sintetis)**, bukan data bisnis nyata. Dipakai hanya untuk demo dan pengujian.

| File | Isi |
|---|---|
| `transaksi_kedai_kopi_2024.csv` | Transaksi kedai kopi/makanan, 3 cabang, 1 Jul – 31 Des 2024 (184 hari). Ada beberapa baris sengaja rusak (tanggal tidak valid, total kosong) agar halaman Validasi punya sesuatu untuk dilaporkan. |
| `master_produk_kedai_kopi.csv` | Master produk (20 item): `kode_produk, product_name, category, price`. Opsional. Nama kolom berbahasa Inggris karena backend saat ini hanya mengenali `product_name`/`category`/`price` pada file produk. |

Cara pakai: halaman **Unggah dataset** → pilih file transaksi (wajib) dan master produk (opsional).
Kolom dipetakan otomatis (`tanggal`, `total`, `no_struk`, `nama_produk`, `kategori`, `cabang`, `metode_pembayaran`, `qty`); kunci gabung: `kode_produk`.
