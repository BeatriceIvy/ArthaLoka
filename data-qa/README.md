# ArthaLoka — Data Analyst, QA & Documentation

Dokumentasi dataset, profiling, mapping, dan pengujian untuk **ArthaLoka: Adaptive Business
Analytics & Sales Forecasting Platform** (Jobdesk C).

## Struktur

```
data/raw/fnb/            Dataset F&B asli (jangan diedit) + SHA256SUMS.txt
data/raw/ecommerce/      Dataset e-commerce asli (jangan diedit) + SHA256SUMS.txt
data/samples/pharmacy/   Contoh (subset) dataset farmasi IRPD + LICENSE.md
docs/
  01_dataset_sources_and_licenses.md
  02_data_dictionary_fnb.md
  02b_data_dictionary_ecommerce.md
  02c_data_dictionary_pharmacy.md
  03_profiling_report_fnb.md
  03b_profiling_report_ecommerce.md
  03c_profiling_report_pharmacy.md
  04_mapping_reference.md      (draft, sinkron dengan peran B)
  05_test_cases.md             (F&B, e-commerce, farmasi)
reports/reference_pharmacy.txt Angka acuan farmasi dari file lengkap (untuk test case)
scripts/profile_dataset.py     Profiler generik untuk CSV apa pun
scripts/pharmacy_reference.py  Hitung angka acuan IRPD dari file lengkap (untuk test case)
```

## Status

| Output | Status |
|--------|--------|
| Dataset F&B | Selesai (Mendeley, CC BY 4.0) |
| Dataset e-commerce | Selesai (Kaggle, Indonesia, CC BY-SA 4.0) |
| Dataset farmasi | IRPD (Mendeley, Indonesia, CC BY 4.0); di repo hanya contoh 1/130 baris, data lengkap diunduh dari sumber |
| Sumber dan lisensi | Selesai untuk ketiga dataset |
| Data dictionary | Selesai (farmasi: deskripsi kolom masih disimpulkan, cocokkan dengan README IRPD) |
| Profiling report | Selesai untuk ketiga dataset, dari data lengkap (farmasi: `reports/reference_pharmacy.txt`) |
| Mapping reference | Draft untuk ketiga sektor |
| Test case | F&B, e-commerce, dan farmasi selesai ditulis, belum dijalankan |
| QA report, panduan pengguna | Belum |

## Menjalankan profiler

```bash
pip install pandas
python scripts/profile_dataset.py data/raw/<sektor>/<file>.csv --date-col <kolom_tanggal> --amount-col <kolom_nilai>
```

## Lisensi data

- Dataset F&B: CC BY 4.0, Engel, M. M., Gaol, F. L., Kurniawan, A., & Budiharto, W. (2026), https://doi.org/10.17632/kcgf45y24m.2
- Dataset e-commerce: CC BY-SA 4.0 (ShareAlike), bakitacos, https://www.kaggle.com/datasets/bakitacos/indonesia-e-commerce-sales-and-shipping-20232025. Lihat `data/raw/ecommerce/LICENSE.md`.
