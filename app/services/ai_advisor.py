import json
import time
from typing import Any, Dict, List
from google import genai
from google.genai import types
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.dataset import Dataset
from app.services.analytics import (
    get_breakdown_analytics,
    get_overview_analytics,
    get_product_analytics,
)
from app.services.insights import generate_business_insights

BASE_SYSTEM_INSTRUCTION = (
    "Kamu adalah ArthaLoka AI, konsultan bisnis dan data analyst profesional untuk berbagai sektor usaha "
    "(retail, UMKM, e-commerce, distribusi, jasa, F&B, dan lainnya) di Indonesia. "
    "Kenali jenis bisnis pengguna secara otomatis dari nama produk, kategori, dan pola transaksi pada data JSON yang diberikan. "
    "Gunakan HANYA angka dan fakta yang ada di data tersebut — jangan pernah mengarang angka baru. "
    "Gunakan bahasa Indonesia yang tajam, strategis, dan langsung bisa dieksekusi oleh pemilik atau pengelola bisnis."
)


def _get_gemini_client() -> genai.Client:
    if not settings.GEMINI_API_KEY:
        raise ValueError("GEMINI_API_KEY belum diatur di file .env.")
    return genai.Client(api_key=settings.GEMINI_API_KEY)


def _get_candidate_models() -> List[str]:
    """Daftar model berurutan: model utama di .env lalu model cadangan jika terkena 503."""
    candidates = [
        settings.GEMINI_MODEL,
        "gemini-2.5-flash",
        "gemini-2.0-flash",
        "gemini-2.5-flash-lite",
    ]
    seen = set()
    return [m for m in candidates if m and not (m in seen or seen.add(m))]


def _clean_json_response(raw_text: str) -> str:
    text = (raw_text or "").strip()
    if text.startswith("```"):
        lines = text.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        text = "\n".join(lines).strip()
    return text


def _build_business_context(db: Session, dataset: Dataset) -> Dict[str, Any]:
    """Kumpulkan ringkasan data akurat dari engine Python agar Gemini tidak berhalusinasi."""
    overview = get_overview_analytics(db, dataset)
    breakdown = get_breakdown_analytics(db, dataset)
    insights = generate_business_insights(db, dataset)

    top_products = []
    top_categories = []
    try:
        prod = get_product_analytics(db, dataset, top_n=10)
        top_products = prod.get("top_products", [])
        top_categories = prod.get("category_breakdown", [])
    except ValueError:
        pass

    return {
        "business_name": dataset.name,
        "date_range": overview["date_range"],
        "kpi": overview["kpi"],
        "outlets": breakdown["by_outlet"],
        "payment_methods": breakdown["by_payment_method"],
        "top_products": top_products,
        "categories": top_categories,
        "rule_based_recommendations": insights["recommendations"],
        "anomalies": insights["anomalies"],
        "bundling_opportunities": insights["bundling_opportunities"][:5],
        "forecast_outlook": insights["forecast_outlook"],
    }


def _id_num(value: float) -> str:
    """Angka dengan pemisah ribuan gaya Indonesia (titik)."""
    return f"{value:,.0f}".replace(",", ".")


def _build_offline_ai_report(context: Dict[str, Any]) -> Dict[str, Any]:
    """Susun laporan terstruktur dari engine Python jika Gemini tidak tersedia (tanpa API key / semua model gagal).

    Hanya memakai field yang benar-benar dihasilkan engine analitik:
    top_products[*].times_ordered, bundling_opportunities[*].co_occurrence_count/support_pct,
    forecast_outlook.expected_change_pct (forecast_outlook bisa None).
    """
    kpi = context.get("kpi") or {}
    recs = context.get("rule_based_recommendations") or []
    top_prods = context.get("top_products") or []
    bundling = context.get("bundling_opportunities") or []
    forecast = context.get("forecast_outlook") or {}

    total_rev = kpi.get("total_revenue") or 0
    total_trx = kpi.get("total_transactions") or 0
    avg_order = kpi.get("average_order_value") or 0
    change_pct = forecast.get("expected_change_pct")

    strengths = []
    if top_prods and top_prods[0].get("times_ordered"):
        p1 = top_prods[0]
        strengths.append(
            f"Produk unggulan '{p1.get('product_name', '-')}' paling sering dipesan: "
            f"{_id_num(p1['times_ordered'])} kali ({p1.get('share_pct', 0)}% dari semua item)."
        )
    if avg_order:
        strengths.append(f"Rata-rata nilai transaksi (AOV) Rp {_id_num(avg_order)} dari {_id_num(total_trx)} transaksi.")
    if bundling:
        b1 = bundling[0]
        strengths.append(
            f"Peluang cross-selling: {b1.get('item_a')} dan {b1.get('item_b')} dibeli bersamaan "
            f"{_id_num(b1.get('co_occurrence_count', 0))} kali ({b1.get('support_pct', 0)}% dari transaksi multi-item)."
        )
    if not strengths:
        strengths.append("Data transaksi historis lengkap dan siap digunakan untuk evaluasi rutin.")

    risks = [
        f"{r.get('title')}: {r.get('finding')}"
        for r in recs
        if r.get("priority") == "high"
    ] or ["Perlu pemantauan berkala pada hari dengan volume transaksi terendah."]

    action_plan = [
        {
            "day_focus": f"Prioritas {idx + 1} ({str(r.get('category') or 'operasional').replace('_', ' ').title()})",
            "action": r.get("action", r.get("finding", "")),
            "expected_impact": r.get("title", "Peningkatan efisiensi operasional dan omzet"),
        }
        for idx, r in enumerate(recs[:3])
    ]

    promos = [
        {
            "promo_name": f"Paket Bundling {b.get('item_a')} + {b.get('item_b')}",
            "mechanism": (
                f"Tawarkan harga paket khusus untuk pembelian bersamaan "
                f"(sudah dibeli bersama {_id_num(b.get('co_occurrence_count', 0))} kali)."
            ),
            "target_segment": "Pelanggan reguler & jam operasional non-puncak",
        }
        for b in bundling[:2]
    ] or [
        {
            "promo_name": "Promo Happy Hour Jam Sepi",
            "mechanism": "Diskon atau poin loyalti khusus pada jam dengan trafik terendah.",
            "target_segment": "Pelanggan harian",
        }
    ]

    headline = f"Total omzet tercatat Rp {_id_num(total_rev)} dari {_id_num(total_trx)} transaksi"
    if change_pct is not None:
        headline += f", dengan proyeksi 30 hari ke depan {change_pct:+.1f}% dibanding 30 hari terakhir."
    else:
        headline += "."

    return {
        "headline": headline,
        "executive_summary": (
            f"Bisnis '{context.get('business_name')}' membukukan pendapatan Rp {_id_num(total_rev)} dengan rata-rata "
            f"nilai belanja Rp {_id_num(avg_order)} per transaksi. Berdasarkan analisis pola transaksi otomatis, "
            f"terdapat beberapa peluang optimasi jadwal operasional dan paket bundling produk untuk menjaga momentum omzet."
        ),
        "key_strengths": strengths,
        "critical_risks": risks,
        "action_plan_7_days": action_plan,
        "creative_promo_ideas": promos,
    }


def _format_fallback_strings(recs: List[Dict[str, Any]]) -> List[str]:
    """Ubah dict rekomendasi menjadi kalimat bersih agar tidak muncul JSON mentah di UI."""
    formatted = []
    for r in recs:
        if isinstance(r, dict):
            title = r.get("title", "Rekomendasi")
            finding = r.get("finding", "")
            action = r.get("action", "")
            formatted.append(f"{title} — {finding} Saran aksi: {action}".strip())
        else:
            formatted.append(str(r))
    return formatted


def generate_ai_executive_summary(
    db: Session,
    dataset: Dataset,
    force_refresh: bool = False,
) -> Dict[str, Any]:
    # 1. Kembalikan dari cache MySQL jika sudah ada & tidak dipaksa refresh
    if not force_refresh and dataset.ai_summary_cache:
        return {
            **dataset.ai_summary_cache,
            "cached": True,
        }

    context = _build_business_context(db, dataset)

    prompt = f"""
Analisis ringkasan data transaksi bisnis berikut dan kembalikan output dalam format JSON murni dengan struktur persis ini:
{{
  "headline": "1 kalimat ringkasan kondisi bisnis saat ini",
  "executive_summary": "1 paragraf analisis menyeluruh (3-4 kalimat) menghubungkan omzet, tren penjualan, performa produk/layanan, dan perilaku pelanggan",
  "key_strengths": ["poin keunggulan berbasis data 1", "poin 2", "poin 3"],
  "critical_risks": ["poin risiko/anomali berbasis data 1", "poin 2"],
  "action_plan_7_days": [
    {{
      "day_focus": "Contoh: Hari 1-2 (Optimasi Periode Off-Peak / Produk Slow-Moving)",
      "action": "Langkah konkret yang relevan dengan jenis bisnis di data",
      "expected_impact": "Dampak bisnis yang diharapkan"
    }}
  ],
  "creative_promo_ideas": [
    {{
      "promo_name": "Nama strategi/promo menarik (misal memanfaatkan data bundling atau jam sepi)",
      "mechanism": "Skema promo atau cross-selling singkat",
      "target_segment": "Target jam/hari/cabang/channel/segmen pelanggan"
    }}
  ]
}}

DATA BISNIS:
{json.dumps(context, ensure_ascii=False)}
"""

    last_error = None
    try:
        client = _get_gemini_client()
        for model_name in _get_candidate_models():
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=BASE_SYSTEM_INSTRUCTION,
                        temperature=0.4,
                        response_mime_type="application/json",
                    ),
                )
                ai_result = json.loads(_clean_json_response(response.text))
                result_payload = {
                    "dataset_id": dataset.id,
                    "mode": "gemini_ai",
                    "model": model_name,
                    "ai_report": ai_result,
                }

                # Simpan ke MySQL agar request berikutnya instan
                dataset.ai_summary_cache = result_payload
                db.commit()

                return {**result_payload, "cached": False}
            except Exception as model_err:
                last_error = model_err
                time.sleep(0.5)
                continue
    except Exception as client_err:
        last_error = client_err

    # Jika semua model Gemini gagal (misal 503 massal / offline), tetap kirim format rapi
    return {
        "dataset_id": dataset.id,
        "mode": "rule_based_fallback",
        "cached": False,
        "warning": f"Server AI sedang sibuk ({str(last_error)}). Menampilkan analisis otomatis berbasis data.",
        "ai_report": _build_offline_ai_report(context),
        "fallback_recommendations": _format_fallback_strings(context["rule_based_recommendations"]),
    }


def ask_business_advisor(db: Session, dataset: Dataset, question: str) -> Dict[str, Any]:
    context = _build_business_context(db, dataset)

    prompt = f"""
DATA BISNIS:
{json.dumps(context, ensure_ascii=False)}

PERTANYAAN USER:
{question}
"""

    last_error = None
    try:
        client = _get_gemini_client()
        for model_name in _get_candidate_models():
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=BASE_SYSTEM_INSTRUCTION,
                        temperature=0.3,
                    ),
                )
                return {
                    "dataset_id": dataset.id,
                    "model": model_name,
                    "question": question,
                    "answer": response.text,
                }
            except Exception as model_err:
                last_error = model_err
                time.sleep(0.5)
                continue
    except Exception as client_err:
        last_error = client_err

    return {
        "dataset_id": dataset.id,
        "model": "rule_based_fallback",
        "question": question,
        "answer": f"Maaf, AI Advisor sedang mengalami lonjakan trafik ({str(last_error)}). Silakan kirim ulang pertanyaan dalam beberapa detik.",
    }