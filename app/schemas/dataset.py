from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class DatasetUploadResponse(BaseModel):
    dataset_id: UUID
    name: str
    status: str
    row_count: int
    detected_delimiter: Optional[str] = None
    has_product_file: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ColumnInfo(BaseModel):
    name: str
    inferred_type: str


class FilePreview(BaseModel):
    detected_delimiter: Optional[str] = None
    columns: List[ColumnInfo]
    sample_rows: List[dict[str, Any]]


class DatasetPreviewResponse(BaseModel):
    dataset_id: UUID
    name: str
    status: str
    row_count: int
    transactions_preview: FilePreview
    products_preview: Optional[FilePreview] = None


class ColumnMappingPayload(BaseModel):
    # Semua field dibuat Optional agar bisa auto-mapping saat body dikirim {}
    transaction_date: Optional[str] = Field(None, description="Nama kolom tanggal transaksi (otomatis jika kosong)")
    transaction_time: Optional[str] = Field(None, description="Kolom jam transaksi opsional untuk digabung dengan tanggal")
    total_amount: Optional[str] = Field(None, description="Nama kolom total nilai transaksi / revenue (otomatis jika kosong)")

    # Opsional (Memperkaya kapabilitas analitik)
    transaction_id: Optional[str] = None
    net_sales: Optional[str] = None
    quantity: Optional[str] = None
    product_name: Optional[str] = None
    category: Optional[str] = None
    outlet: Optional[str] = None
    payment_method: Optional[str] = None

    # Opsional: Join dengan file produk jika di-upload
    tx_join_key: Optional[str] = Field(None, description="Kolom kunci join di file transaksi, misal: product_id")
    product_join_key: Optional[str] = Field(None, description="Kolom kunci join di file produk, misal: product_id")

    # Supaya di Swagger langsung tampil {} dan tidak terisi "string" semua
    model_config = ConfigDict(
        json_schema_extra={
            "example": {}
        }
    )


class SuggestMappingResponse(BaseModel):
    dataset_id: str
    available_tx_columns: List[str]
    available_product_columns: List[str] = []
    suggested_mapping: Dict[str, Optional[str]]


class ProcessDatasetResponse(BaseModel):
    dataset_id: str
    status: str
    validation_report: Dict[str, Any]
    capabilities: Dict[str, bool]