from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, get_owned_dataset
from app.models.dataset import Dataset
from app.models.user import User
from app.services.ai_advisor import ask_business_advisor, generate_ai_executive_summary
from app.services.analytics import (
    get_breakdown_analytics,
    get_overview_analytics,
    get_product_analytics,
    get_sales_forecast,
    get_sales_trend,
)
from app.services.export import build_excel_report
from app.services.insights import generate_business_insights

router = APIRouter(prefix="/api/analytics", tags=["Analytics & Forecasting"])


def _get_ready_dataset(db: Session, dataset_id: str, user: User) -> Dataset:
    # Bukan milik user -> 404 (tidak membocorkan keberadaan dataset)
    dataset = get_owned_dataset(db, dataset_id, user)
    if dataset.status != "ready":
        raise HTTPException(status_code=400, detail="Dataset belum diproses. Jalankan /process terlebih dahulu.")
    return dataset


@router.get("/{dataset_id}/overview")
def analytics_overview(
    dataset_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    dataset = _get_ready_dataset(db, dataset_id, user)
    return get_overview_analytics(db, dataset)


@router.get("/{dataset_id}/trend")
def analytics_trend(
    dataset_id: str,
    granularity: str = Query("daily", pattern="^(daily|weekly|monthly)$"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    dataset = _get_ready_dataset(db, dataset_id, user)
    return get_sales_trend(db, dataset, granularity=granularity)


@router.get("/{dataset_id}/products")
def analytics_products(
    dataset_id: str,
    top_n: int = Query(15, ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    dataset = _get_ready_dataset(db, dataset_id, user)
    try:
        return get_product_analytics(db, dataset, top_n=top_n)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{dataset_id}/breakdown")
def analytics_breakdown(
    dataset_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    dataset = _get_ready_dataset(db, dataset_id, user)
    return get_breakdown_analytics(db, dataset)


@router.get("/{dataset_id}/insights")
def analytics_insights(
    dataset_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    dataset = _get_ready_dataset(db, dataset_id, user)
    return generate_business_insights(db, dataset)


@router.get("/{dataset_id}/forecast")
def analytics_forecast(
    dataset_id: str,
    horizon_days: int = Query(30, ge=1, le=730),
    target_date: Optional[date] = Query(None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    dataset = _get_ready_dataset(db, dataset_id, user)
    try:
        return get_sales_forecast(
            db,
            dataset,
            horizon_days=horizon_days,
            target_date=target_date,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


class AskAdvisorRequest(BaseModel):
    question: str = Field(..., min_length=3, max_length=500, description="Pertanyaan bebas seputar data bisnis")


@router.get("/{dataset_id}/ai-summary")
def analytics_ai_summary(
    dataset_id: str,
    force_refresh: bool = Query(False, description="Set true untuk generate ulang dari 'Gemini'"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    dataset = _get_ready_dataset(db, dataset_id, user)
    return generate_ai_executive_summary(db, dataset, force_refresh=force_refresh)


@router.post("/{dataset_id}/ask")
def analytics_ask_advisor(
    dataset_id: str,
    payload: AskAdvisorRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    dataset = _get_ready_dataset(db, dataset_id, user)
    try:
        return ask_business_advisor(db, dataset, payload.question)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Gagal menghubungi Gemini API: {str(e)}")


@router.get("/{dataset_id}/export-excel")
def analytics_export_excel(
    dataset_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    dataset = _get_ready_dataset(db, dataset_id, user)
    excel_file = build_excel_report(db, dataset)
    filename = f"ArthaLoka_Report_{dataset.id[:8]}.xlsx"
    return StreamingResponse(
        excel_file,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )