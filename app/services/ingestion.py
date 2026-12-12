import csv
import os
import pandas as pd

COLUMN_ALIASES = {
    "date": [
        "transaction_date", "date", "datetime", "timestamp", "order_date",
        "waktu_transaksi", "tanggal", "tgl", "tgl_transaksi", "waktu", "created_at",
    ],
    "transaction_id": [
        "transaction_id", "trx_id", "order_id", "invoice", "receipt_no",
        "kode_pesanan", "no_struk", "nomor_nota", "id_transaksi",
    ],
    "product_name": [
        "product_name", "product", "item", "item_name", "menu", "sku_name",
        "nama_produk", "produk", "barang", "nama_barang", "layanan_atau_produk", "layanan",
    ],
    "category": [
        "category", "product_category", "kategori", "kategori_barang", "kategori_produk", "jenis",
    ],
    "quantity": [
        "quantity", "qty", "units", "jumlah", "kuantitas", "pcs",
    ],
    "unit_price": [
        "unit_price", "price", "harga", "harga_satuan", "harga_unit",
    ],
    "total_amount": [
        "total_amount", "total", "amount", "revenue", "subtotal", "grand_total",
        "total_bayar", "total_transaksi", "total_harga", "omzet", "nilai_transaksi",
    ],
    "outlet": [
        "outlet", "store", "branch", "store_location", "channel",
        "cabang", "toko", "lokasi", "channel_penjualan", "marketplace",
    ],
    "payment_method": [
        "payment_method", "payment", "payment_type",
        "metode_pembayaran", "pembayaran", "cara_bayar",
    ],
}

def detect_delimiter(file_path: str) -> str:
    """Deteksi delimiter otomatis (koma, titik koma, tab, atau pipe)."""
    with open(file_path, "r", encoding="utf-8", errors="replace") as f:
        sample = f.read(4096)
        try:
            dialect = csv.Sniffer().sniff(sample, delimiters=",;\t|")
            return dialect.delimiter
        except csv.Error:
            return ","

def read_dataset_file(file_path: str, nrows: int | None = None, as_text: bool = False):
    ext = os.path.splitext(file_path)[1].lower()
    if ext == ".csv":
        delimiter = detect_delimiter(file_path)          # ← هذا هو السطر الناقص
        df = pd.read_csv(file_path, sep=delimiter, nrows=nrows, dtype=str if as_text else None)
        return df, delimiter
    elif ext in [".xlsx", ".xls"]:
        df = pd.read_excel(file_path, nrows=nrows, dtype=str if as_text else None)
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