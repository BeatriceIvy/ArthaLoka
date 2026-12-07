import os
import shutil
import uuid
from typing import Optional

from fastapi import APIRouter, Body, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.models.dataset import Dataset
from app.schemas.dataset import (
    ColumnMappingPayload,
    DatasetPreviewResponse,
    DatasetUploadResponse,
    ProcessDatasetResponse,
    SuggestMappingResponse,
)
from app.services.ingestion import get_file_preview, read_dataset_file
from app.services.validation import process_and_validate_dataset, suggest_column_mapping

router = APIRouter(prefix="/api/datasets", tags=["Datasets & Ingestion"])

ALLOWED_EXTENSIONS = {".csv", ".xlsx", ".xls"}


def _save_upload_file(upload_file: UploadFile, prefix: str) -> str:
    ext = os.path.splitext(upload_file.filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Format file {ext} tidak didukung. Gunakan CSV/XLSX.")

    os.makedirs(settings.STORAGE_DIR, exist_ok=True)
    unique_name = f"{prefix}_{uuid.uuid4().hex}{ext}"
    file_path = os.path.join(settings.STORAGE_DIR, unique_name)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(upload_file.file, buffer)
    return file_path


@router.post("/upload", response_model=DatasetUploadResponse)
def upload_dataset(
    name: str = Form(..., description="Nama dataset / bisnis, misal: Retail Elektronik 2026"),
    transaction_file: UploadFile = File(..., description="File transaksi utama (CSV/XLSX)"),
    product_file: Optional[UploadFile] = File(None, description="File master produk opsional (CSV/XLSX)"),
    db: Session = Depends(get_db),
):
    tx_path = _save_upload_file(transaction_file, "tx")
    prod_path = _save_upload_file(product_file, "prod") if product_file else None

    try:
        df_tx, delimiter = read_dataset_file(tx_path)
        row_count = len(df_tx)
    except Exception as e:
        if os.path.exists(tx_path):
            os.remove(tx_path)
        if prod_path and os.path.exists(prod_path):
            os.remove(prod_path)
        raise HTTPException(status_code=400, detail=f"Gagal membaca file transaksi: {str(e)}")

    dataset = Dataset(
        name=name,
        file_path=tx_path,
        product_file_path=prod_path,
        status="uploaded",
        row_count=row_count,
        detected_delimiter=delimiter,
    )
    db.add(dataset)
    db.commit()
    db.refresh(dataset)

    return DatasetUploadResponse(
        dataset_id=dataset.id,
        name=dataset.name,
        status=dataset.status,
        row_count=dataset.row_count,
        detected_delimiter=dataset.detected_delimiter,
        has_product_file=bool(dataset.product_file_path),
        created_at=dataset.created_at,
    )


@router.get("/{dataset_id}/preview", response_model=DatasetPreviewResponse)
def preview_dataset(
    dataset_id: str,
    limit: int = 10,
    db: Session = Depends(get_db),
):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset tidak ditemukan.")

    tx_preview = get_file_preview(dataset.file_path, limit=limit)
    prod_preview = (
        get_file_preview(dataset.product_file_path, limit=limit)
        if dataset.product_file_path
        else None
    )

    return DatasetPreviewResponse(
        dataset_id=dataset.id,
        name=dataset.name,
        status=dataset.status,
        row_count=dataset.row_count,
        transactions_preview=tx_preview,
        products_preview=prod_preview,
    )


@router.get("/{dataset_id}/suggest-mapping", response_model=SuggestMappingResponse)
def get_suggested_mapping(
    dataset_id: str,
    db: Session = Depends(get_db),
):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset tidak ditemukan.")

    df_tx, _ = read_dataset_file(dataset.file_path)
    tx_cols = list(df_tx.columns)

    prod_cols = []
    if dataset.product_file_path:
        df_prod, _ = read_dataset_file(dataset.product_file_path)
        prod_cols = list(df_prod.columns)

    suggested = suggest_column_mapping(tx_cols, prod_cols)

    return SuggestMappingResponse(
        dataset_id=dataset.id,
        available_tx_columns=tx_cols,
        available_product_columns=prod_cols,
        suggested_mapping=suggested,
    )


@router.post("/{dataset_id}/process", response_model=ProcessDatasetResponse)
def process_dataset(
    dataset_id: str,
    payload: Optional[ColumnMappingPayload] = Body(default=None),
    db: Session = Depends(get_db),
):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset tidak ditemukan.")

    # 1. Auto-detect mapping dari header file
    df_tx, _ = read_dataset_file(dataset.file_path)
    tx_cols = list(df_tx.columns)

    prod_cols = []
    if dataset.product_file_path:
        df_prod, _ = read_dataset_file(dataset.product_file_path)
        prod_cols = list(df_prod.columns)

    merged = dict(suggest_column_mapping(tx_cols, prod_cols) or {})

    # 2. Override dengan input manual (abaikan None, kosong, dan "string" dari Swagger)
    if payload:
        for key, val in payload.model_dump(exclude_none=True).items():
            cleaned = val.strip() if isinstance(val, str) else val
            if cleaned and str(cleaned).lower() != "string":
                merged[key] = cleaned

    # 3. Pastikan kolom minimum terdeteksi
    if not merged.get("transaction_date"):
        raise HTTPException(
            status_code=400,
            detail="Kolom tanggal tidak terdeteksi otomatis. Isi 'transaction_date' secara manual.",
        )
    if not merged.get("total_amount"):
        raise HTTPException(
            status_code=400,
            detail="Kolom total nilai transaksi tidak terdeteksi otomatis. Isi 'total_amount' secara manual.",
        )

    final_payload = ColumnMappingPayload(**merged)

    try:
        validation_report, capabilities = process_and_validate_dataset(db, dataset, final_payload)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Gagal memproses dataset: {str(e)}")

    return ProcessDatasetResponse(
        dataset_id=dataset.id,
        status=dataset.status,
        validation_report=validation_report,
        capabilities=capabilities,
    )


@router.get("")
def list_datasets(db: Session = Depends(get_db)):
    rows = db.query(Dataset).order_by(Dataset.created_at.desc()).all()
    return [
        {
            "id": d.id,
            "name": d.name,
            "status": d.status,
            "row_count": d.row_count,
            "created_at": d.created_at,
        }
        for d in rows
    ]