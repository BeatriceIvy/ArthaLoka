# 03c — Data Profiling Report: Farmasi (IRPD, raw)

**Metode:** angka dihitung dari **file lengkap** `sales_raw.csv` dan `stock_raw.csv` dengan `scripts/pharmacy_reference.py`. Keluaran lengkapnya tersimpan di `reports/reference_pharmacy.txt` dan menjadi acuan test case. Jumlah baris cocok dengan yang tertulis di halaman Mendeley (649.656 dan 804.027).

Contoh 1/130 di `data/samples/pharmacy/` dipakai lebih dulu untuk memahami struktur; angka dari contoh dan file lengkap konsisten (rata-rata per baris Rp 19.925 di contoh vs Rp 20.220 di file lengkap).

## Ukuran

| File | Baris | Kolom | Duplikat baris penuh |
|------|-------|-------|----------------------|
| sales_raw.csv | 649.656 | 35 | 0 |
| stock_raw.csv | 804.027 | 15 | tidak dihitung |

SHA-256 file asli (dibaca dari screenshot, **cocokkan ulang** dengan `Get-FileHash` sebelum dikutip):
- sales_raw.csv: `3FA8E5AD4F1B5BEBDF6F3D4534D86AED3B387A8D1D6B2D9E76BE492C72F248A6`
- stock_raw.csv: `951996B4AA357ECAA2E8AC2B74F5483A2E45C96F62F0D15BA053E1E3F68FDA6F`

## Catatan tentang contoh stok (potongan rekaman)

Tiga baris fisik di contoh stok tidak bisa di-parse karena kolom `TransactionDescription` di file asli berisi pindah baris di dalam tanda kutip (valid di CSV) dan pengambilan contoh per baris fisik memotongnya. Ini bukan cacat dataset. File lengkap terbaca utuh oleh parser CSV (804.027 rekaman). Konsekuensi: jumlah baris fisik tidak sama dengan jumlah rekaman, jadi parser upload harus patuh aturan kutip CSV.

## Missing values (penjualan, file lengkap)

| Kolom | Kosong |
|-------|--------|
| PrescriptionNumber, DoctorID, SalesPromo, PromoName | 100% |
| PatientID | 99,97% |
| SalespersonID | 99,99% |
| TaxInvoiceNumber | 99,99% |
| BatchAndExpiryDate | 0,49% |
| Kolom lain | 0%, tetapi `-` dipakai sebagai pengganti kosong: DrugClass 99,7% `-`, Category 16,9% `-` |

## Tanggal

- Format `02 Jan 2023 10:04:29` (bulan Inggris, bukan ISO); 0 gagal parse di kedua file.
- Rentang: **2023-01-02 07:55:43 s/d 2025-12-31 21:01:08** (penjualan dan stok).
- 36 bulan lengkap, tidak ada bulan yang hilang.

| Tahun | Baris penjualan | Pendapatan (TotalPrice) |
|-------|-----------------|--------------------------|
| 2023 | 242.182 | Rp 4.635.277.729 |
| 2024 | 203.505 | Rp 4.167.483.098 |
| 2025 | 203.969 | Rp 4.333.145.250 |
| **Total** | **649.656** | **Rp 13.135.906.077** |

- Baris per bulan terendah 15.619 (2025-10), tertinggi 25.494 (2023-04). Pendapatan per bulan terendah Rp 310.602.950 (2023-11), tertinggi Rp 481.041.633 (2023-04).
- Volume 2023 lebih tinggi dari 2024 dan 2025 (sekitar 18 ribu sampai 25 ribu baris per bulan di 2023 vs 15 ribu sampai 20 ribu di dua tahun berikutnya). Perlu diperhatikan saat QA forecasting.
- Ada pola musiman: puncak di April tiap tahun dan terendah di akhir tahun (Okt-Nov) pada 2023 dan 2025.

## Nilai transaksi (penjualan)

| Metrik | Nilai |
|--------|-------|
| Invoice unik | 359.121 (rata-rata 1,81 baris per invoice) |
| Total TotalPrice | Rp 13.135.906.077 |
| Rata-rata per baris / median | Rp 20.220 / Rp 13.000 |
| Rata-rata per invoice / median | Rp 36.578 / Rp 24.000 |
| Maks per baris | Rp 1.700.000 |
| TotalPrice = 0 | 3 baris |
| Negatif | 0 |
| Subtotal != Quantity x UnitPrice | 12.331 baris (1,9%); 8.131 dijelaskan DiscountAmount, **4.200 (0,65%) belum terjelaskan** |
| TotalPrice != Subtotal | 104 baris |

## Distribusi (penjualan, file lengkap)

- **Pembayaran:** TUNAI 639.011 (98,36%), KARTU 10.640 (1,64%), KREDIT 5.
- **Kategori:** Patent 261.559 (40,3%), OTC 159.439 (24,5%), `-` 109.565 (16,9%), Generik 85.855 (13,2%), Alkes 20.460 (3,1%), Kosmetik 3.438, Jasa 3.180, Susu 2.570, Baby 1.807, Herbal 1.783.
- **Golongan obat:** `-` 647.756, Obat Keras 1.208, Obat Bebas 582, Obat Bebas Terbatas 110.
- **Satuan:** Tab 274.477 (42,2%), Pcs 139.839 (21,5%), Strip 64.278 (9,9%), Fls 52.379, Tube 35.706, Sachet 20.990, Btl 18.171, Kapsul 17.389, dan seterusnya.
- **Shift:** SORE 311.946, PAGI 206.606, Sore 78.701, Pagi 52.403 (**20,2% baris memakai huruf campur**, 4 kelompok bukan 2).
- **10 obat terbanyak (jumlah baris):** Teamic 500mg 7.423; Dexa 0,5 Harsen 6.983; Triomin E 5.933; Flazen 50 5.751; Zetamol tb 500mg 5.435; Dexteem Plus 5.362; Zelona tb 50mg 5.305; Tolak Angin Cair Dws 5.030; Amoxicillin 500mg HJ 4.681; Voltadex 50mg 4.185.
- **10 obat pendapatan terbesar:** Flazen 50 Rp 202.744.626; Ventolin Inhaler Rp 168.062.263; Triomin E Rp 156.112.640; Teamic 500mg Rp 147.875.399; Bufamoxy 500 Rp 130.112.040; Tolak Angin Cair Dws Rp 111.601.476; Salonpas hijau Super 10x2 Rp 87.457.947; Cataflam 50mg Rp 75.039.264; Diane Tab Rp 72.271.000; Zentamin Rp 72.175.004.
- Daftar obat terlaris berdasarkan jumlah baris **berbeda** dari berdasarkan pendapatan (Flazen 50 dan Ventolin Inhaler naik ke atas karena harga tinggi); QA Product Performance perlu menyebut ukuran yang dipakai.

## Distribusi (stok, file lengkap)

- **Gudang:** Apotek 742.242 (92,3%), Gudang Obat 1 61.785 (7,7%).
- **Konsinyasi:** KONSINYASI 5.242 (0,65%), NON KONSINYASI 798.785.
- **Status:** semua `Aktif` (804.027).
- **Jenis keterangan:** penjualan 656.102 (81,6%), pembelian dari supplier 48.974 (6,1%), mutasi dan variannya (mutasi 45.670, mutasi antar gudang 10.172, mts 7.394, m 5.425) 68.661 (8,5%), stokopname (sop 12.050, sopm 8.254, import stokopname 3.982), import data obat 2.614.
- **Saldo:** InitialStock + StockIn - StockOut = RemainingStock cocok di **semua** 804.027 baris. Stok akhir negatif: **2.180 baris (0,27%)**.

## Temuan dan risiko untuk pengujian aplikasi

| ID | Temuan | Dampak |
|----|--------|--------|
| P-01 | Tanggal berformat `02 Jan 2023 10:04:29` (bulan Inggris, bukan ISO) | Parser tanggal bisa gagal atau salah baca |
| P-02 | Grain: satu baris = satu item invoice (649.656 baris vs 359.121 invoice) | Menghitung transaksi dengan jumlah baris menggandakan hasil hampir dua kali; harus invoice unik |
| P-03 | `TaxAmount` berisi persen (`0%`), bukan nominal | Pemetaan ke `tax_amount` menghasilkan data salah |
| P-04 | Persen berdesimal koma (`6,67%`) dan stok berupa teks `9.690 Tab` | Konversi numerik gagal bila tidak diparse khusus |
| P-05 | Banyak kolom 100% atau hampir 100% kosong | Deteksi kapabilitas tidak boleh menyimpulkan ada data resep/pasien/promo dari adanya kolom |
| P-06 | `-` dipakai sebagai nilai kosong (Category 16,9%, DrugClass 99,7%, Manufacturer) | Kategori `-` terhitung sebagai kategori sendiri di Product Performance |
| P-07 | Shift ditulis PAGI/SORE dan Pagi/Sore (20,2% huruf campur) | Agregasi per shift terpecah jadi 4 kelompok |
| P-08 | 12.331 baris (1,9%) Subtotal != Qty x UnitPrice; 4.200 belum terjelaskan | Total hitung ulang dari Qty x Harga selisih dari TotalPrice |
| P-09 | TotalPrice != Subtotal pada 104 baris | Gunakan TotalPrice, bukan Subtotal, untuk pendapatan |
| P-10 | 2.180 baris stok (0,27%) bersaldo akhir negatif | Validasi stok perlu menandai, bukan membuang |
| P-11 | Saldo stok konsisten di semua baris | Dapat dipakai sebagai aturan validasi |
| P-12 | `TransactionDescription` teks bebas dan tidak seragam (mutasi, mts, m, ...), bisa berisi pindah baris | Perlu normalisasi; parser harus patuh aturan kutip |
| P-13 | PaymentType punya 3 nilai (TUNAI, KARTU, KREDIT 5 baris) | Pemetaan nilai pembayaran harus menangani nilai langka |
| P-14 | Ada kategori `Jasa` (3.180 baris; cek tensi, gula darah) yang bukan obat | Product Performance obat bercampur layanan |
| P-15 | Dua ukuran "terlaris" (jumlah baris vs pendapatan) menghasilkan daftar berbeda | Insight harus menyebut ukuran yang dipakai |
| P-16 | Volume 2023 (242.182 baris) jauh di atas 2024 dan 2025 (sekitar 204 ribu) | Forecasting dan deteksi tren perlu diperiksa; tren turun bukan bug |
| P-17 | File besar (649 ribu dan 804 ribu baris) | Uji performa upload, preview, dan agregasi |
| P-18 | Satu DocumentNumber berawalan `tolakMTS...` di contoh stok | Anomali penomoran dokumen |

## Cara mereproduksi

```bash
pip install pandas
python scripts/pharmacy_reference.py "path/ke/sales_raw.csv" "path/ke/stock_raw.csv" > reports/reference_pharmacy.txt
```
