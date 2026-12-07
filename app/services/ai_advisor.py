import json
from typing import Any, Dict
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

    try:
        client = _get_gemini_client()
        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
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
            "model": settings.GEMINI_MODEL,
            "ai_report": ai_result,
        }

        # 2. Simpan ke MySQL agar request berikutnya instan
        dataset.ai_summary_cache = result_payload
        db.commit()

        return {**result_payload, "cached": False}
    except Exception as e:
        return {
            "dataset_id": dataset.id,
            "mode": "rule_based_fallback",
            "cached": False,
            "warning": f"Gemini tidak dapat diakses ({str(e)}). Menampilkan rekomendasi rule-based.",
            "fallback_recommendations": context["rule_based_recommendations"],
        }


def ask_business_advisor(db: Session, dataset: Dataset, question: str) -> Dict[str, Any]:
    context = _build_business_context(db, dataset)

    prompt = f"""
DATA BISNIS:
{json.dumps(context, ensure_ascii=False)}

PERTANYAAN USER:
{question}
"""

    try:
        client = _get_gemini_client()
        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=BASE_SYSTEM_INSTRUCTION,
                temperature=0.3,
            ),
        )

        return {
            "dataset_id": dataset.id,
            "model": settings.GEMINI_MODEL,
            "question": question,
            "answer": response.text,
        }
    except Exception as e:
        return {
            "dataset_id": dataset.id,
            "model": settings.GEMINI_MODEL,
            "question": question,
            "answer": f"Maaf, AI Advisor sedang tidak dapat memproses pertanyaan saat ini ({str(e)}). Silakan coba lagi beberapa saat.",
        }