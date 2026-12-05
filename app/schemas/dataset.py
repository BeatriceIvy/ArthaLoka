from datetime import datetime
from typing import Any, List, Optional
from uuid import UUID
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field
from pydantic import BaseModel

class DatasetUploadResponse(BaseModel):
    dataset_id: UUID
    name: str
    status: str
    row_count: int
    detected_delimiter: Optional[str] = None
    has_product_file: bool
    created_at: datetime

    class Config:
        from_attributes = True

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

# --- TAMBAHKAN DI BAWAH SCHEMA YANG SUDAH ADA ---

class ColumnMappingPayload(BaseModel):
    # Wajib ada (Minimum Canonical Schema)
    transaction_date: str = Field(..., description="Nama kolom tanggal transaksi")
    transaction_time: Optional[str] = Field(None, description="Kolom jam transaksi opsional untuk digabung dengan tanggal")
    total_amount: str = Field(..., description="Nama kolom total nilai transaksi / revenue")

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