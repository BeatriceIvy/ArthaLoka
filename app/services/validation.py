import re
from typing import Any, Dict, List, Optional, Tuple
import pandas as pd
from sqlalchemy.orm import Session

from app.models.dataset import CanonicalTransaction, Dataset
from app.schemas.dataset import ColumnMappingPayload
from app.services.ingestion import read_dataset_file

# Kamus heuristik untuk auto-suggest kolom lintas sektor bisnis
COLUMN_SYNONYMS = {
    "transaction_date": ["date", "tanggal", "tgl", "transaction_date", "order_date", "created_at", "timestamp", "waktu"],
    "total_amount": ["total", "total_amount", "amount", "revenue", "gross_sales", "grand_total", "subtotal", "price", "harga", "omzet", "penjualan"],
    "transaction_id": ["transaction_id", "order_id", "invoice", "receipt", "no_struk", "id_transaksi", "bill_no"],
    "net_sales": ["net_sales", "net_amount", "net_total", "pendapatan_bersih"],
    "quantity": ["qty", "quantity", "jumlah", "unit", "units", "items"],
    "product_name": ["product_name", "product", "item_name", "item", "menu", "nama_produk", "produk", "sku_name"],
    "category": ["category", "product_category", "kategori", "type", "group", "product_type"],
    "outlet": ["outlet", "store", "store_location", "branch", "cabang", "lokasi", "shop"],
    "payment_method": ["payment", "payment_method", "metode_pembayaran", "tender", "pembayaran"],
}


def suggest_column_mapping(tx_columns: List[str], prod_columns: List[str]) -> Dict[str, Optional[str]]:
    all_cols = tx_columns + [c for c in prod_columns if c not in tx_columns]
    normalized_map = {c.lower().strip().replace(" ", "_"): c for c in all_cols}
    suggestions: Dict[str, Optional[str]] = {}

    for canonical_field, keywords in COLUMN_SYNONYMS.items():
        matched = None
        # 1. Cek exact match dulu
        for kw in keywords:
            if kw in normalized_map:
                matched = normalized_map[kw]
                break
        # 2. Kalau belum ketemu, cek partial match
        if not matched:
            for norm_col, orig_col in normalized_map.items():
                if any(kw in norm_col for kw in keywords):
                    matched = orig_col
                    break
        suggestions[canonical_field] = matched

    # Auto-detect join key jika ada file produk
    suggestions["tx_join_key"] = None
    suggestions["product_join_key"] = None
    if prod_columns:
        common_cols = set(tx_columns).intersection(set(prod_columns))
        id_candidates = [c for c in common_cols if "id" in c.lower() or "sku" in c.lower() or "code" in c.lower()]
        if id_candidates:
            suggestions["tx_join_key"] = id_candidates[0]
            suggestions["product_join_key"] = id_candidates[0]
        elif common_cols:
            first_common = list(common_cols)[0]
            suggestions["tx_join_key"] = first_common
            suggestions["product_join_key"] = first_common

    return suggestions


def _clean_numeric_series(series: pd.Series) -> pd.Series:
    """Bersihkan format mata uang (Rp, $, koma/titik ribuan) lalu konversi ke float."""
    def parse_val(val):
        if pd.isna(val):
            return None
        if isinstance(val, (int, float)):
            return float(val)
        s = str(val).strip()
        # Hapus simbol mata uang dan spasi
        s = re.sub(r"[^\d,.\-]", "", s)
        if not s:
            return None
        # Jika ada koma & titik: asumsikan format 1.000,50 atau 1,000.50
        if "," in s and "." in s:
            if s.rfind(",") > s.rfind("."):
                s = s.replace(".", "").replace(",", ".")
            else:
                s = s.replace(",", "")
        elif "," in s:
            # Jika koma diikuti 3 digit di akhir (misal 25,000), anggap pemisah ribuan
            if re.search(r",\d{3}$", s):
                s = s.replace(",", "")
            else:
                s = s.replace(",", ".")
        try:
            return float(s)
        except ValueError:
            return None

    return series.apply(parse_val)


def process_and_validate_dataset(
    db: Session,
    dataset: Dataset,
    mapping: ColumnMappingPayload,
) -> Tuple[Dict[str, Any], Dict[str, bool]]:
    df_tx, _ = read_dataset_file(dataset.file_path)
    total_raw_rows = len(df_tx)
    warnings: List[str] = []

    # 1. Join dengan file produk jika tersedia & join key diisi
    joined_with_products = False
    if dataset.product_file_path and mapping.tx_join_key and mapping.product_join_key:
        df_prod, _ = read_dataset_file(dataset.product_file_path)
        if mapping.tx_join_key not in df_tx.columns:
            raise ValueError(f"Kolom join '{mapping.tx_join_key}' tidak ditemukan di file transaksi.")
        if mapping.product_join_key not in df_prod.columns:
            raise ValueError(f"Kolom join '{mapping.product_join_key}' tidak ditemukan di file produk.")

        df_tx[mapping.tx_join_key] = df_tx[mapping.tx_join_key].astype(str).str.strip()
        df_prod[mapping.product_join_key] = df_prod[mapping.product_join_key].astype(str).str.strip()

        df_tx = df_tx.merge(
            df_prod,
            left_on=mapping.tx_join_key,
            right_on=mapping.product_join_key,
            how="left",
            suffixes=("", "_prod"),
        )
        joined_with_products = True

    # 2. Validasi keberadaan kolom wajib
    for req_field in ["transaction_date", "total_amount"]:
        col_name = getattr(mapping, req_field)
        if col_name not in df_tx.columns:
            raise ValueError(f"Kolom wajib '{col_name}' (untuk {req_field}) tidak ditemukan di dataset.")

    # 3. Parsing & cleaning kolom wajib
    work_df = pd.DataFrame()
    if mapping.transaction_time and mapping.transaction_time in df_tx.columns:
        dt_str = df_tx[mapping.transaction_date].astype(str).str.strip() + " " + df_tx[mapping.transaction_time].astype(str).str.strip()
        work_df["transaction_date"] = pd.to_datetime(dt_str, errors="coerce")
    else:
        work_df["transaction_date"] = pd.to_datetime(df_tx[mapping.transaction_date], errors="coerce")

    work_df["total_amount"] = _clean_numeric_series(df_tx[mapping.total_amount])

    # Kolom opsional
    def map_optional(field_name: str, is_numeric: bool = False, is_int: bool = False):
        col = getattr(mapping, field_name)
        if col and col in df_tx.columns:
            if is_numeric:
                return _clean_numeric_series(df_tx[col])
            if is_int:
                return pd.to_numeric(_clean_numeric_series(df_tx[col]), errors="coerce")
            return df_tx[col].astype(str).replace({"nan": None, "None": None, "": None})
        return None

    work_df["transaction_id"] = map_optional("transaction_id")
    work_df["net_sales"] = map_optional("net_sales", is_numeric=True)
    work_df["quantity"] = map_optional("quantity", is_int=True)
    work_df["product_name"] = map_optional("product_name")
    work_df["category"] = map_optional("category")
    work_df["outlet"] = map_optional("outlet")
    work_df["payment_method"] = map_optional("payment_method")

    # 4. Hitung baris invalid (tanggal rusak atau total_amount kosong/NaN)
    invalid_date_count = int(work_df["transaction_date"].isna().sum())
    invalid_amount_count = int(work_df["total_amount"].isna().sum())

    if invalid_date_count > 0:
        warnings.append(f"{invalid_date_count} baris memiliki format tanggal tidak valid dan dilewati.")
    if invalid_amount_count > 0:
        warnings.append(f"{invalid_amount_count} baris memiliki nilai total_amount kosong/tidak valid dan dilewati.")

    clean_df = work_df.dropna(subset=["transaction_date", "total_amount"]).copy()
    valid_rows = len(clean_df)
    dropped_rows = total_raw_rows - valid_rows

    if valid_rows == 0:
        raise ValueError("Tidak ada baris valid yang tersisa setelah pembersihan data. Cek kembali mapping kolommu.")

    # 5. Deteksi rentang tanggal & Capabilities
    min_date = clean_df["transaction_date"].min()
    max_date = clean_df["transaction_date"].max()
    unique_days = int(clean_df["transaction_date"].dt.date.nunique())

    capabilities = {
        "sales_overview": True,
        "sales_trend": unique_days >= 2,
        "forecasting": unique_days >= 14,  # Minimal 14 hari data agar forecast masuk akal
        "product_analytics": bool(mapping.product_name and clean_df["product_name"].notna().any()),
        "category_analytics": bool(mapping.category and clean_df["category"].notna().any()),
        "outlet_comparison": bool(mapping.outlet and clean_df["outlet"].nunique(dropna=True) > 1),
        "payment_analysis": bool(mapping.payment_method and clean_df["payment_method"].notna().any()),
        "quantity_analysis": bool(mapping.quantity and clean_df["quantity"].notna().any()),
    }

    if not capabilities["forecasting"]:
        warnings.append(f"Data hanya mencakup {unique_days} hari unik (minimal 14 hari untuk mengaktifkan forecasting).")

    # 6. Simpan ke tabel canonical_transactions (hapus data lama jika re-process)
    db.query(CanonicalTransaction).filter(CanonicalTransaction.dataset_id == dataset.id).delete()

    records = []
    for row in clean_df.itertuples(index=False):
        records.append({
            "dataset_id": dataset.id,
            "transaction_date": row.transaction_date.to_pydatetime(),
            "transaction_id": row.transaction_id if pd.notna(row.transaction_id) else None,
            "total_amount": round(float(row.total_amount), 2),
            "net_sales": round(float(row.net_sales), 2) if pd.notna(row.net_sales) else None,
            "quantity": int(row.quantity) if pd.notna(row.quantity) else None,
            "product_name": str(row.product_name) if pd.notna(row.product_name) else None,
            "category": str(row.category)[:100] if pd.notna(row.category) else None,
            "outlet": str(row.outlet)[:100] if pd.notna(row.outlet) else None,
            "payment_method": str(row.payment_method)[:100] if pd.notna(row.payment_method) else None,
        })

    # Bulk insert per 1000 baris agar ringan di MySQL
    batch_size = 1000
    for i in range(0, len(records), batch_size):
        db.bulk_insert_mappings(CanonicalTransaction, records[i : i + batch_size])

    validation_report = {
        "total_raw_rows": total_raw_rows,
        "valid_rows": valid_rows,
        "dropped_rows": dropped_rows,
        "invalid_date_rows": invalid_date_count,
        "invalid_amount_rows": invalid_amount_count,
        "joined_with_products": joined_with_products,
        "date_range": {
            "start": min_date.isoformat(),
            "end": max_date.isoformat(),
            "unique_days": unique_days,
        },
        "warnings": warnings,
    }

    # Update metadata dataset
    dataset.status = "ready"
    dataset.row_count = valid_rows
    dataset.column_mapping = mapping.model_dump()
    dataset.validation_report = validation_report
    dataset.capabilities = capabilities
    db.commit()

    return validation_report, capabilities