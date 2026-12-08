from collections import Counter
from itertools import combinations
from typing import Any, Dict, List
import numpy as np
import pandas as pd
from sqlalchemy.orm import Session

from app.models.dataset import Dataset
from app.services.analytics import _load_canonical_df, get_sales_forecast


def _fmt_idr(value: float) -> str:
    """Format angka ke format mata uang ringkas (Rp)."""
    if abs(value) >= 1_000_000_000:
        return f"Rp {value / 1_000_000_000:.2f} M"
    if abs(value) >= 1_000_000:
        return f"Rp {value / 1_000_000:.2f} jt"
    return f"Rp {value:,.0f}".replace(",", ".")


def _detect_daily_anomalies(daily: pd.Series, z_threshold: float = 2.0) -> Dict[str, Any]:
    """Deteksi hari dengan omzet melonjak (spike) atau anjlok (drop) memakai Z-Score."""
    if len(daily) < 10:
        return {"mean_daily_revenue": round(float(daily.mean()), 2), "spikes": [], "drops": []}

    mean_val = float(daily.mean())
    std_val = float(daily.std())
    if std_val == 0:
        return {"mean_daily_revenue": round(mean_val, 2), "spikes": [], "drops": []}

    z_scores = (daily - mean_val) / std_val
    spikes = []
    drops = []

    for dt, z in z_scores.items():
        val = float(daily.loc[dt])
        dev_pct = round(((val - mean_val) / mean_val) * 100, 1) if mean_val > 0 else 0.0
        entry = {
            "date": str(dt),
            "revenue": round(val, 2),
            "z_score": round(float(z), 2),
            "deviation_pct": dev_pct,
        }
        if z >= z_threshold:
            spikes.append(entry)
        elif z <= -z_threshold:
            drops.append(entry)

    spikes.sort(key=lambda x: x["z_score"], reverse=True)
    drops.sort(key=lambda x: x["z_score"])

    return {
        "mean_daily_revenue": round(mean_val, 2),
        "spikes": spikes[:5],
        "drops": drops[:5],
    }


def _find_bundling_pairs(df: pd.DataFrame, top_n: int = 10) -> List[Dict[str, Any]]:
    """Cari pasangan menu/produk yang paling sering dibeli bersamaan dalam 1 transaksi."""
    pair_counter: Counter = Counter()
    multi_item_receipts = 0

    comma_rows = df["product_name"].dropna().astype(str)
    if comma_rows.str.contains(",").any():
        for raw_items in comma_rows:
            if "," not in raw_items:
                continue
            items = sorted({item.strip() for item in raw_items.split(",") if item.strip()})
            if len(items) < 2:
                continue
            multi_item_receipts += 1
            for pair in combinations(items[:10], 2):
                pair_counter[pair] += 1
    else:
        group_col = (
            "transaction_id"
            if "transaction_id" in df.columns and df["transaction_id"].notna().any()
            else "transaction_date"
        )
        valid = df.dropna(subset=[group_col, "product_name"])
        for _, grp in valid.groupby(group_col):
            items = sorted({str(x).strip() for x in grp["product_name"] if str(x).strip()})
            if len(items) < 2:
                continue
            multi_item_receipts += 1
            for pair in combinations(items[:10], 2):
                pair_counter[pair] += 1

    if not pair_counter or multi_item_receipts == 0:
        return []

    results = []
    for (item_a, item_b), count in pair_counter.most_common(top_n):
        results.append({
            "item_a": item_a,
            "item_b": item_b,
            "co_occurrence_count": int(count),
            "support_pct": round((count / multi_item_receipts) * 100, 2),
        })
    return results


def generate_business_insights(db: Session, dataset: Dataset) -> Dict[str, Any]:
    df = _load_canonical_df(db, dataset.id)
    recommendations: List[Dict[str, Any]] = []

    # 1. Tren Pertumbuhan (30 hari terakhir vs 30 hari sebelumnya)
    daily = df.groupby(df["transaction_date"].dt.date)["total_amount"].sum().sort_index()
    anomalies = _detect_daily_anomalies(daily)

    growth_pct = None
    if len(daily) >= 60:
        last_30 = float(daily.iloc[-30:].sum())
        prev_30 = float(daily.iloc[-60:-30].sum())
        if prev_30 > 0:
            growth_pct = round(((last_30 - prev_30) / prev_30) * 100, 2)
            if growth_pct >= 5:
                recommendations.append({
                    "category": "growth",
                    "priority": "info",
                    "title": f"Momentum Penjualan Naik +{growth_pct}%",
                    "finding": f"Omzet 30 hari terakhir ({_fmt_idr(last_30)}) tumbuh dibanding 30 hari sebelumnya ({_fmt_idr(prev_30)}).",
                    "action": "Pertahankan stok produk terlaris dan kunci pelanggan baru dengan program loyalty/repeat order.",
                })
            elif growth_pct <= -5:
                recommendations.append({
                    "category": "growth",
                    "priority": "high",
                    "title": f"Peringatan: Omzet Turun {growth_pct}%",
                    "finding": f"Omzet 30 hari terakhir ({_fmt_idr(last_30)}) lebih rendah dibanding 30 hari sebelumnya ({_fmt_idr(prev_30)}).",
                    "action": "Evaluasi hari dan cabang dengan penurunan terdalam, lalu luncurkan promo retensi untuk pelanggan lama.",
                })

    # 2. Insight Anomali (Lonjakan / Penurunan Ekstrem)
    if anomalies["drops"]:
        worst = anomalies["drops"][0]
        recommendations.append({
            "category": "anomaly",
            "priority": "high",
            "title": f"Penurunan Ekstrem Terdeteksi ({worst['date']})",
            "finding": f"Omzet pada {worst['date']} hanya {_fmt_idr(worst['revenue'])} ({worst['deviation_pct']}% di bawah rata-rata harian).",
            "action": "Cek catatan operasional di tanggal tersebut (stok habis, kendala mesin/POS, cuaca, atau tutup lebih awal) untuk mencegah terulang.",
        })

    if anomalies["spikes"]:
        best = anomalies["spikes"][0]
        recommendations.append({
            "category": "anomaly",
            "priority": "info",
            "title": f"Rekor Lonjakan Omzet ({best['date']})",
            "finding": f"Omzet pada {best['date']} mencapai {_fmt_idr(best['revenue'])} (+{best['deviation_pct']}% di atas rata-rata harian).",
            "action": "Identifikasi pemicu lonjakan di tanggal tersebut (event lokal, promo, atau tanggal gajian) untuk direplikasi di bulan depan.",
        })

    # 3. Jam Sibuk (Peak) vs Jam Sepi (Off-Peak) & Hari Terbaik
    hourly = df.groupby(df["transaction_date"].dt.hour)["total_amount"].agg(["sum", "count"])
    active_hours = hourly[hourly["count"] >= max(5, hourly["count"].mean() * 0.1)]
    if len(active_hours) >= 4:
        peak_hour = int(active_hours["count"].idxmax())
        quiet_hour = int(active_hours["count"].idxmin())
        peak_tx = int(active_hours.loc[peak_hour, "count"])
        quiet_tx = int(active_hours.loc[quiet_hour, "count"])

        recommendations.append({
            "category": "operations",
            "priority": "medium",
            "title": f"Optimasi Jam Sibuk ({peak_hour:02d}:00) & Jam Sepi ({quiet_hour:02d}:00)",
            "finding": f"Puncak transaksi terjadi pukul {peak_hour:02d}:00 ({peak_tx:,} transaksi), sedangkan jam operasional tersepi pukul {quiet_hour:02d}:00 ({quiet_tx:,} transaksi).",
            "action": f"Pastikan shift operasional penuh sebelum jam {peak_hour:02d}:00, dan buat promo 'Happy Hour' khusus di jam {quiet_hour:02d}:00–{min(23, quiet_hour+2):02d}:00.",
        })

    day_names = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]
    dow = df.groupby(df["transaction_date"].dt.dayofweek)["total_amount"].sum()
    if len(dow) >= 2:
        best_day_idx = int(dow.idxmax())
        slow_day_idx = int(dow.idxmin())
        recommendations.append({
            "category": "operations",
            "priority": "medium",
            "title": f"Hari Paling Ramai: {day_names[best_day_idx]} vs Tersepi: {day_names[slow_day_idx]}",
            "finding": f"Total omzet tertinggi terkumpul di hari {day_names[best_day_idx]} ({_fmt_idr(float(dow.loc[best_day_idx]))}), sedangkan terendah di hari {day_names[slow_day_idx]} ({_fmt_idr(float(dow.loc[slow_day_idx]))}).",
            "action": f"Jadwalkan promo spesial hari {day_names[slow_day_idx]} (misal diskon bundling atau bonus loyalty point) untuk meratakan trafik mingguan.",
        })

    # 4. Market Basket / Peluang Bundling Produk
    bundling_pairs = []
    if df["product_name"].notna().any():
        bundling_pairs = _find_bundling_pairs(df, top_n=10)
        if bundling_pairs:
            top_pair = bundling_pairs[0]
            recommendations.append({
                "category": "product_bundling",
                "priority": "medium",
                "title": f"Peluang Paket Bundling: {top_pair['item_a']} + {top_pair['item_b']}",
                "finding": f"Kedua produk ini paling sering dibeli bersamaan dalam 1 transaksi ({top_pair['co_occurrence_count']:,} kali, {top_pair['support_pct']}% dari transaksi multi-item).",
                "action": f"Buat paket hemat '{top_pair['item_a']} + {top_pair['item_b']}' atau jadikan rekomendasi upselling kasir untuk menaikkan Average Order Value (AOV).",
            })

    # 5. Perbandingan Outlet
    if df["outlet"].notna().any() and df["outlet"].nunique() > 1:
        outlet_rev = df.groupby("outlet")["total_amount"].sum().sort_values(ascending=False)
        top_outlet = str(outlet_rev.index[0])
        low_outlet = str(outlet_rev.index[-1])
        gap_pct = round(((float(outlet_rev.iloc[0]) - float(outlet_rev.iloc[-1])) / float(outlet_rev.iloc[0])) * 100, 1)

        if gap_pct >= 20:
            recommendations.append({
                "category": "outlet",
                "priority": "medium",
                "title": f"Kesenjangan Performa Cabang ({top_outlet} vs {low_outlet})",
                "finding": f"Cabang {top_outlet} memimpin dengan {_fmt_idr(float(outlet_rev.iloc[0]))}, terpaut {gap_pct}% di atas {low_outlet} ({_fmt_idr(float(outlet_rev.iloc[-1]))}).",
                "action": f"Bandingkan jam ramai dan produk terlaris di {top_outlet} untuk diterapkan sebagai strategi promosi lokal di {low_outlet}.",
            })

    # 6. Metode Pembayaran (Cash vs Cashless)
    if df["payment_method"].notna().any():
        pay_counts = df["payment_method"].value_counts()
        top_pay = str(pay_counts.index[0])
        top_pay_pct = round((int(pay_counts.iloc[0]) / len(df)) * 100, 1)
        cash_mask = df["payment_method"].astype(str).str.lower().str.contains("cash|tunai", na=False)
        cashless_pct = round((1 - cash_mask.mean()) * 100, 1)

        recommendations.append({
            "category": "payment",
            "priority": "info",
            "title": f"Dominasi Pembayaran: {top_pay} ({top_pay_pct}%)",
            "finding": f"Sebesar {cashless_pct}% transaksi sudah menggunakan pembayaran non-tunai (cashless), dengan {top_pay} sebagai metode favorit.",
            "action": "Pastikan koneksi EDC/QRIS selalu stabil di jam sibuk dan pertimbangkan kerja sama cashback dengan kanal pembayaran terpopuler.",
        })

    # 7. Proyeksi Forecast 30 Hari ke Depan
    forecast_outlook = None
    if len(daily) >= 30:
        try:
            fc = get_sales_forecast(db, dataset, horizon_days=30)
            proj_30d = float(fc["projected_total_revenue"])
            last_30d = float(daily.iloc[-30:].sum())
            diff_pct = round(((proj_30d - last_30d) / last_30d) * 100, 1) if last_30d > 0 else 0.0
            forecast_outlook = {
                "projected_next_30d_revenue": round(proj_30d, 2),
                "last_30d_actual_revenue": round(last_30d, 2),
                "expected_change_pct": diff_pct,
                "model_mape_pct": fc["model_info"]["validation_mape_pct"],
            }
            recommendations.append({
                "category": "forecast",
                "priority": "high" if diff_pct < -5 else "info",
                "title": f"Proyeksi 30 Hari Ke Depan: {_fmt_idr(proj_30d)} ({'+' if diff_pct >= 0 else ''}{diff_pct}%)",
                "finding": f"Model memprediksi omzet 30 hari mendatang sebesar {_fmt_idr(proj_30d)} dibandingkan realisasi 30 hari terakhir ({_fmt_idr(last_30d)}).",
                "action": "Gunakan angka proyeksi ini sebagai patokan belanja stok dan target penjualan harian tim operasional.",
            })
        except Exception:
            pass

    priority_order = {"high": 0, "medium": 1, "info": 2}
    recommendations.sort(key=lambda r: priority_order.get(r["priority"], 3))

    return {
        "dataset_id": dataset.id,
        "summary": {
            "total_recommendations": len(recommendations),
            "high_priority_count": sum(1 for r in recommendations if r["priority"] == "high"),
            "last_30d_growth_pct": growth_pct,
            "anomalies_detected": len(anomalies["spikes"]) + len(anomalies["drops"]),
        },
        "recommendations": recommendations,
        "anomalies": anomalies,
        "bundling_opportunities": bundling_pairs,
        "forecast_outlook": forecast_outlook,
    }
