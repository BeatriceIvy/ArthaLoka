import csv
import os
import pandas as pd

def detect_delimiter(file_path: str) -> str:
    """Deteksi delimiter otomatis (koma, titik koma, tab, atau pipe)."""
    with open(file_path, "r", encoding="utf-8", errors="replace") as f:
        sample = f.read(4096)
        try:
            dialect = csv.Sniffer().sniff(sample, delimiters=",;\t|")
            return dialect.delimiter
        except csv.Error:
            return ","

def read_dataset_file(file_path: str, nrows: int | None = None) -> tuple[pd.DataFrame, str | None]:
    """Baca CSV atau XLSX menjadi DataFrame Pandas."""
    ext = os.path.splitext(file_path)[1].lower()
    if ext == ".csv":
        delimiter = detect_delimiter(file_path)
        df = pd.read_csv(file_path, sep=delimiter, nrows=nrows)
        return df, delimiter
    elif ext in [".xlsx", ".xls"]:
        df = pd.read_excel(file_path, nrows=nrows)
        return df, None
    else:
        raise ValueError("Format file tidak didukung. Gunakan CSV atau XLSX.")

def get_file_preview(file_path: str, limit: int = 10) -> dict:
    """Ambil nama kolom, tipe deteksi awal, dan N baris sampel aman untuk JSON."""
    df_sample, delimiter = read_dataset_file(file_path, nrows=limit)

    # Ubah NaN menjadi None agar tidak error saat serialisasi ke JSON
    records = (
        df_sample.astype(object)
        .where(pd.notna(df_sample), None)
        .to_dict(orient="records")
    )

    columns_info = [
        {"name": col, "inferred_type": str(df_sample[col].dtype)}
        for col in df_sample.columns
    ]

    return {
        "detected_delimiter": delimiter,
        "columns": columns_info,
        "sample_rows": records,
    }