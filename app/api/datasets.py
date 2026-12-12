import os
import uuid
from typing import Optional

from fastapi import APIRouter, Body, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user, get_owned_dataset
from app.models.dataset import Dataset
from app.models.user import User
from app.schemas.dataset import (
    ColumnMappingPayload,
    DatasetPreviewResponse,
    DatasetUploadResponse,
    ProcessDatasetResponse,
    SuggestMappingResponse,
)
from app.services.analytics import clear_forecast_cache
from app.services.ingestion import get_file_preview, read_dataset_file
from app.services.validation import process_and_validate_dataset, suggest_column_mapping

router = APIRouter(prefix="/api/datasets", tags=["Datasets & Ingestion"])

ALLOWED_EXTENSIONS = {".csv", ".xlsx", ".xls"}


def _save_upload_file(upload_file: UploadFile, prefix: str, owner_id: str) -> str:
    ext = os.path.splitext(upload_file.filename or "")[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Format file {ext} tidak didukung. Gunakan CSV/XLSX.")

    # Folder terpisah per tenant; nama file acak (aman dari path traversal).
    tenant_dir = os.path.join(settings.STORAGE_DIR, owner_id)
    os.makedirs(tenant_dir, exist_ok=True)
    file_path = os.path.join(tenant_dir, f"{prefix}_{uuid.uuid4().hex}{ext}")

    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    written = 0
    try:
        with open(file_path, "wb") as buffer:
            while chunk := upload_file.file.read(1024 * 1024):
                written += len(chunk)
                if written > max_bytes:
                    raise HTTPException(status_code=413, detail=f"Ukuran file melebihi batas {settings.MAX_UPLOAD_MB} MB.")
                buffer.write(chunk)
    except Exception:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise
    return file_path


def _remove_files(*paths: Optional[str]) -> None:
    for path in paths:
        if path and os.path.exists(path):
            os.remove(path)


@router.post("/upload", response_model=DatasetUploadResponse)
def upload_dataset(
    name: str = Form(..., description="Nama dataset / bisnis, misal: Retail Elektronik 2026"),
    transaction_file: UploadFile = File(..., description="File transaksi utama (CSV/XLSX)"),
    product_file: Optional[UploadFile] = File(None, description="File master produk opsional (CSV/XLSX)"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    tx_path = _save_upload_file(transaction_file, "tx", user.id)
    try:
        prod_path = _save_upload_file(product_file, "prod", user.id) if product_file else None
    except Exception:
        _remove_files(tx_path)
        raise

    try:
        df_tx, delimiter = read_dataset_file(tx_path)
        row_count = len(df_tx)
    except Exception as e:
        _remove_files(tx_path, prod_path)
        raise HTTPException(status_code=400, detail=f"Gagal membaca file transaksi: {str(e)}")

    dataset = Dataset(
        owner_id=user.id,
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
    user: User = Depends(get_current_user),
):
    dataset = get_owned_dataset(db, dataset_id, user)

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
    user: User = Depends(get_current_user),
):
    dataset = get_owned_dataset(db, dataset_id, user)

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
    user: User = Depends(get_current_user),
):
    dataset = get_owned_dataset(db, dataset_id, user)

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

    # Data berubah -> model forecast lama tidak berlaku lagi
    clear_forecast_cache(dataset.id)

    return ProcessDatasetResponse(
        dataset_id=dataset.id,
        status=dataset.status,
        validation_report=validation_report,
        capabilities=capabilities,
    )


@router.get("")
def list_datasets(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Hanya dataset milik akun ini."""
    rows = (
        db.query(Dataset)
        .filter(Dataset.owner_id == user.id)
        .order_by(Dataset.created_at.desc())
        .all()
    )
    return [
        {
            "id": d.id,
            "dataset_id": d.id,  # frontend membaca dataset_id
            "name": d.name,
            "status": d.status,
            "row_count": d.row_count,
            "created_at": d.created_at,
        }
        for d in rows
    ]


@router.delete("/{dataset_id}", status_code=204)
def delete_dataset(dataset_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Hapus permanen dataset, file mentah, dan seluruh transaksi hasil olahannya."""
    dataset = get_owned_dataset(db, dataset_id, user)
    paths = (dataset.file_path, dataset.product_file_path)
    db.delete(dataset)
    db.commit()
    _remove_files(*paths)
    clear_forecast_cache(dataset_id)