import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Numeric, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base

class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(255), nullable=False)
    file_path = Column(Text, nullable=False)
    product_file_path = Column(Text, nullable=True)
    status = Column(String(50), default="uploaded")
    row_count = Column(Integer, default=0)
    detected_delimiter = Column(String(10), nullable=True)

    column_mapping = Column(JSON, nullable=True)
    validation_report = Column(JSON, nullable=True)
    capabilities = Column(JSON, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)

    transactions = relationship("CanonicalTransaction", back_populates="dataset", cascade="all, delete-orphan")
    ai_summary_cache = Column(JSON, nullable=True)
    owner_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=True)


class CanonicalTransaction(Base):
    __tablename__ = "canonical_transactions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    dataset_id = Column(String(36), ForeignKey("datasets.id", ondelete="CASCADE"), index=True, nullable=False)

    transaction_date = Column(DateTime, index=True, nullable=False)
    transaction_id = Column(String(100), nullable=True)
    total_amount = Column(Numeric(15, 2), nullable=False)
    net_sales = Column(Numeric(15, 2), nullable=True)
    quantity = Column(Integer, nullable=True)
    product_name = Column(Text, nullable=True)
    category = Column(String(100), nullable=True)
    outlet = Column(String(100), nullable=True)
    payment_method = Column(String(100), nullable=True)

    dataset = relationship("Dataset", back_populates="transactions")
