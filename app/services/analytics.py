import re
from typing import Any, Dict, List, Optional
import numpy as np
import pandas as pd

from sqlalchemy import select
from sqlalchemy.orm import Session

from datetime import date
from typing import Any, Dict, Optional

from app.models.dataset import CanonicalTransaction, Dataset
from app.services.forecasting import MIN_DAYS, predict_forecaster, train_forecaster
from app.services.ingestion import read_dataset_file


def _load_canonical_df(db: Session, dataset_id: str) -> pd.DataFrame:
    stmt = select(
        CanonicalTransaction.transaction_date,
        CanonicalTransaction.transaction_id,
        CanonicalTransaction.total_amount,
        CanonicalTransaction.net_sales,
        CanonicalTransaction.quantity,
        CanonicalTransaction.product_name,
        CanonicalTransaction.category,
        CanonicalTransaction.outlet,
        CanonicalTransaction.payment_method,
    ).where(CanonicalTransaction.dataset_id == dataset_id)

    df = pd.read_sql(stmt, db.get_bind())
    if df.empty:
        raise ValueError("Data transaksi tidak ditemukan. Pastikan dataset sudah diproses (status: ready).")

    df["transaction_date"] = pd.to_datetime(df["transaction_date"])
    return df


def get_overview_analytics(db: Session, dataset: Dataset) -> Dict[str, Any]:
    df = _load_canonical_df(db, dataset.id)

    total_revenue = float(df["total_amount"].sum())
    total_net_sales = float(df["net_sales"].sum()) if df["net_sales"].notna().any() else None
    total_transactions = int(df["transaction_id"].nunique()) if df["transaction_id"].notna().any() else len(df)
    total_items = int(df["quantity"].sum()) if df["quantity"].notna().any() else None
    aov = total_revenue / total_transactions if total_transactions > 0 else 0.0

    daily = df.groupby(df["transaction_date"].dt.date)["total_amount"].sum()
    avg_daily_revenue = float(daily.mean()) if len(daily) > 0 else 0.0

    # Hitung pertumbuhan 30 hari terakhir vs 30 hari sebelumnya (jika data >= 60 hari)
    growth_pct = None
    if len(daily) >= 60:
        daily_sorted = daily.sort_index()
        last_30 = float(daily_sorted.iloc[-30:].sum())
        prev_30 = float(daily_sorted.iloc[-60:-30].sum())
        if prev_30 > 0:
            growth_pct = round(((last_30 - prev_30) / prev_30) * 100, 2)

    return {
        "dataset_id": dataset.id,
        "date_range": {
            "start": df["transaction_date"].min().isoformat(),
            "end": df["transaction_date"].max().isoformat(),
            "active_days": int(len(daily)),
        },
        "kpi": {
            "total_revenue": round(total_revenue, 2),
            "total_net_sales": round(total_net_sales, 2) if total_net_sales is not None else None,
            "total_transactions": total_transactions,
            "total_items": total_items,
            "average_order_value": round(aov, 2),
            "average_daily_revenue": round(avg_daily_revenue, 2),
            "last_30d_growth_pct": growth_pct,
        },
        "capabilities": dataset.capabilities or {},
    }


def get_sales_trend(db: Session, dataset: Dataset, granularity: str = "daily") -> Dict[str, Any]:
    df = _load_canonical_df(db, dataset.id)

    freq_map = {"daily": "D", "weekly": "W-MON", "monthly": "ME"}
    freq = freq_map.get(granularity, "D")

    ts = (
        df.set_index("transaction_date")
        .resample(freq)
        .agg(
            revenue=("total_amount", "sum"),
            transactions=("total_amount", "count"),
            items=("quantity", "sum"),
        )
        .reset_index()
    )

    series = [
        {
            "period": row["transaction_date"].strftime("%Y-%m-%d"),
            "revenue": round(float(row["revenue"]), 2),
            "transactions": int(row["transactions"]),
            "items": int(row["items"]) if pd.notna(row["items"]) else 0,
        }
        for _, row in ts.iterrows()
    ]

    # Peak Hours (0-23)
    hourly = (
        df.groupby(df["transaction_date"].dt.hour)
        .agg(revenue=("total_amount", "sum"), transactions=("total_amount", "count"))
        .reset_index()
        .rename(columns={"transaction_date": "hour"})
    )
    peak_hours = [
        {
            "hour": int(r["hour"]),
            "label": f"{int(r['hour']):02d}:00",
            "revenue": round(float(r["revenue"]), 2),
            "transactions": int(r["transactions"]),
        }
        for _, r in hourly.iterrows()
    ]

    # Day of Week (0=Senin .. 6=Minggu)
    day_names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    dow = (
        df.groupby(df["transaction_date"].dt.dayofweek)
        .agg(revenue=("total_amount", "sum"), transactions=("total_amount", "count"))
        .reindex(range(7), fill_value=0)
        .reset_index()
    )
    by_day_of_week = [
        {
            "day_index": int(r["transaction_date"]),
            "day_name": day_names[int(r["transaction_date"])],
            "revenue": round(float(r["revenue"]), 2),
            "transactions": int(r["transactions"]),
        }
        for _, r in dow.iterrows()
    ]

    return {
        "dataset_id": dataset.id,
        "granularity": granularity,
        "trend": series,
        "peak_hours": peak_hours,
        "by_day_of_week": by_day_of_week,
    }


def _build_product_lookup(product_file_path: Optional[str]) -> Dict[str, Dict[str, Any]]:
    """Bangun kamus pencocokan nama item -> kategori & harga dari Products.csv jika ada."""
    if not product_file_path:
        return {}
    try:
        df_prod, _ = read_dataset_file(product_file_path)
    except Exception:
        return {}

    cols_lower = {c.lower(): c for c in df_prod.columns}
    name_col = cols_lower.get("productname") or cols_lower.get("product_name") or cols_lower.get("name")
    var_col = cols_lower.get("variant")
    cat_col = cols_lower.get("category")
    price_col = cols_lower.get("price")

    if not name_col:
        return {}

    lookup: Dict[str, Dict[str, Any]] = {}
    for _, row in df_prod.iterrows():
        base_name = str(row[name_col]).strip()
        variant = str(row[var_col]).strip() if var_col and pd.notna(row[var_col]) else ""
        category = str(row[cat_col]).strip() if cat_col and pd.notna(row[cat_col]) else "Uncategorized"
        price = float(row[price_col]) if price_col and pd.notna(row[price_col]) else 0.0

        info = {"category": category, "unit_price": price}
        if variant:
            lookup[f"{base_name} ({variant})".lower()] = info
        if base_name.lower() not in lookup:
            lookup[base_name.lower()] = info

    return lookup


def get_product_analytics(db: Session, dataset: Dataset, top_n: int = 15) -> Dict[str, Any]:
    df = _load_canonical_df(db, dataset.id)
    if df["product_name"].isna().all():
        raise ValueError("Dataset ini tidak memiliki kolom produk.")

    product_lookup = _build_product_lookup(dataset.product_file_path)

    # Pecah item yang dipisahkan koma dalam 1 struk (misal: "Latte, Americano")
    items_series = df["product_name"].dropna().astype(str).str.split(",").explode().str.strip()
    items_series = items_series[items_series != ""]

    item_counts = items_series.value_counts()
    total_mentions = int(item_counts.sum())

    top_products: List[Dict[str, Any]] = []
    category_agg: Dict[str, Dict[str, Any]] = {}

    for item_name, count in item_counts.items():
        key_full = item_name.lower()
        key_base = re.sub(r"\s*\(.*?\)\s*", "", key_full).strip()
        meta = product_lookup.get(key_full) or product_lookup.get(key_base)

        category = meta["category"] if meta else "Uncategorized"
        est_revenue = round(float(meta["unit_price"]) * int(count), 2) if meta and meta["unit_price"] > 0 else None

        if len(top_products) < top_n:
            top_products.append({
                "product_name": item_name,
                "category": category,
                "times_ordered": int(count),
                "share_pct": round((int(count) / total_mentions) * 100, 2) if total_mentions > 0 else 0.0,
                "estimated_revenue": est_revenue,
            })

        if category not in category_agg:
            category_agg[category] = {"category": category, "times_ordered": 0, "estimated_revenue": 0.0}
        category_agg[category]["times_ordered"] += int(count)
        if est_revenue:
            category_agg[category]["estimated_revenue"] += est_revenue

    category_breakdown = sorted(category_agg.values(), key=lambda x: x["times_ordered"], reverse=True)
    for c in category_breakdown:
        c["share_pct"] = round((c["times_ordered"] / total_mentions) * 100, 2) if total_mentions > 0 else 0.0
        c["estimated_revenue"] = round(c["estimated_revenue"], 2)

    return {
        "dataset_id": dataset.id,
        "total_unique_products": int(len(item_counts)),
        "total_item_occurrences": total_mentions,
        "enriched_with_product_master": bool(product_lookup),
        "top_products": top_products,
        "category_breakdown": category_breakdown,
    }


def get_breakdown_analytics(db: Session, dataset: Dataset) -> Dict[str, Any]:
    df = _load_canonical_df(db, dataset.id)
    total_rev = float(df["total_amount"].sum())

    def _agg_dim(col: str) -> List[Dict[str, Any]]:
        if df[col].isna().all():
            return []
        grp = (
            df.groupby(col)
            .agg(
                revenue=("total_amount", "sum"),
                transactions=("total_amount", "count"),
                avg_ticket=("total_amount", "mean"),
            )
            .sort_values("revenue", ascending=False)
            .reset_index()
        )
        return [
            {
                "name": str(r[col]),
                "revenue": round(float(r["revenue"]), 2),
                "revenue_share_pct": round((float(r["revenue"]) / total_rev) * 100, 2) if total_rev > 0 else 0.0,
                "transactions": int(r["transactions"]),
                "average_order_value": round(float(r["avg_ticket"]), 2),
            }
            for _, r in grp.iterrows()
        ]

    return {
        "dataset_id": dataset.id,
        "by_outlet": _agg_dim("outlet"),
        "by_payment_method": _agg_dim("payment_method"),
    }


# Cache model terlatih per dataset agar GridSearchCV tidak diulang di tiap request
# (insights, AI advisor, dan export juga memanggil forecast). Kunci memuat sidik jari data
# -> otomatis tidak berlaku jika dataset diproses ulang.
_FORECAST_CACHE: Dict[str, Any] = {}
_FORECAST_CACHE_MAX = 64


def clear_forecast_cache(dataset_id: str) -> None:
    _FORECAST_CACHE.pop(dataset_id, None)


def _get_trained_forecaster(dataset: Dataset, daily: pd.Series):
    fingerprint = (len(daily), str(daily.index.max().date()), round(float(daily.sum()), 2))
    cached = _FORECAST_CACHE.get(dataset.id)
    if cached and cached[0] == fingerprint:
        return cached[1]

    forecaster = train_forecaster(daily)
    if len(_FORECAST_CACHE) >= _FORECAST_CACHE_MAX:
        _FORECAST_CACHE.pop(next(iter(_FORECAST_CACHE)))
    _FORECAST_CACHE[dataset.id] = (fingerprint, forecaster)
    return forecaster


def get_sales_forecast(
    db: Session,
    dataset: Dataset,
    horizon_days: int = 30,
    target_date: Optional[date] = None,
) -> Dict[str, Any]:
    df = _load_canonical_df(db, dataset.id)

    daily = (
        df.set_index("transaction_date")["total_amount"]
        .astype(float)
        .resample("D")
        .sum()
        .asfreq("D", fill_value=0.0)
    )

    if len(daily) < MIN_DAYS:
        raise ValueError(f"Minimal dibutuhkan {MIN_DAYS} hari data historis untuk menjalankan forecasting.")

    last_historical_date = daily.index.max().date()

    # Hitung horizon otomatis jika user memilih tanggal spesifik dari kalender
    if target_date is not None:
        if target_date <= last_historical_date:
            raise ValueError(
                f"Tanggal prediksi harus setelah data terakhir ({last_historical_date.strftime('%Y-%m-%d')})."
            )
        horizon_days = (target_date - last_historical_date).days

    if horizon_days < 1 or horizon_days > 730:
        raise ValueError("Durasi prediksi harus antara 1 hari hingga 730 hari (2 tahun).")

    forecaster = _get_trained_forecaster(dataset, daily)
    points = predict_forecaster(forecaster, horizon_days)

    future_dates = pd.DatetimeIndex([p["date"] for p in points])
    forecast_df = pd.DataFrame(
        {
            "predicted_revenue": [p["predicted_revenue"] for p in points],
            "lower_bound": [p["lower_bound"] for p in points],
            "upper_bound": [p["upper_bound"] for p in points],
        },
        index=future_dates,
    )

    # Auto-agregasi titik grafik jika horizon panjang agar chart tetap mulus
    if horizon_days <= 60:
        granularity = "daily"
        hist_days = min(30, len(daily))
        agg_forecast = forecast_df
        agg_history = daily.iloc[-hist_days:]
    elif horizon_days <= 180:
        granularity = "weekly"
        hist_days = min(90, len(daily))
        agg_forecast = forecast_df.resample("W-MON").sum()
        agg_history = daily.iloc[-hist_days:].resample("W-MON").sum()
    else:
        granularity = "monthly"
        hist_days = min(365, len(daily))
        agg_forecast = forecast_df.resample("MS").sum()
        agg_history = daily.iloc[-hist_days:].resample("MS").sum()

    forecast_points = [
        {
            "date": dt.strftime("%Y-%m-%d"),
            "predicted_revenue": round(float(row["predicted_revenue"]), 2),
            "lower_bound": round(float(row["lower_bound"]), 2),
            "upper_bound": round(float(row["upper_bound"]), 2),
        }
        for dt, row in agg_forecast.iterrows()
    ]

    recent_history = [
        {"date": dt.strftime("%Y-%m-%d"), "actual_revenue": round(float(val), 2)}
        for dt, val in agg_history.items()
    ]

    return {
        "dataset_id": dataset.id,
        "horizon_days": horizon_days,
        "granularity": granularity,
        "last_historical_date": last_historical_date.strftime("%Y-%m-%d"),
        "target_end_date": future_dates[-1].strftime("%Y-%m-%d"),
        "model_info": forecaster.model_info,
        "projected_total_revenue": round(float(forecast_df["predicted_revenue"].sum()), 2),
        "recent_history": recent_history,
        "forecast": forecast_points,
    }