# ArthaLoka — Data Analyst, QA & Documentation

Dokumentasi dataset, profiling, mapping, dan pengujian untuk **ArthaLoka: Adaptive Business
Analytics & Sales Forecasting Platform** (Jobdesk C).

## Struktur

```
data/raw/fnb/            Dataset F&B asli (jangan diedit) + SHA256SUMS.txt
docs/
  01_dataset_sources_and_licenses.md
  02_data_dictionary_fnb.md
  03_profiling_report_fnb.md
  04_mapping_reference.md      (draft, sinkron dengan peran B)
  05_test_cases.md
scripts/profile_dataset.py     Profiler generik untuk CSV apa pun
```

## Status

| Output | Status |
|--------|--------|
| Dataset F&B | Selesai (Mendeley, CC BY 4.0) |
| Dataset e-commerce | Kandidat dari Kaggle, perlu diunduh dan dicek lisensi |
| Dataset farmasi | Kandidat dari Kaggle, perlu diunduh dan dicek lisensi |
| Sumber dan lisensi | F&B selesai; lainnya menunggu |
| Data dictionary | F&B selesai |
| Profiling report | F&B selesai |
| Mapping reference | Draft F&B |
| Test case | F&B selesai ditulis, belum dijalankan |
| QA report, panduan pengguna | Belum |

## Menjalankan profiler

```bash
pip install pandas
python scripts/profile_dataset.py data/raw/<sektor>/<file>.csv --date-col <kolom_tanggal> --amount-col <kolom_nilai>
```

## Lisensi data

Dataset F&B: CC BY 4.0, Engel, M. M., Gaol, F. L., Kurniawan, A., & Budiharto, W. (2026), https://doi.org/10.17632/kcgf45y24m.2
