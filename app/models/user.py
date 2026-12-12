import uuid
from datetime import datetime

from sqlalchemy import Column, DateTime, String

from app.core.database import Base


class User(Base):
    """Satu akun = satu perusahaan/tenant. Seluruh dataset dimiliki oleh satu User."""

    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    company_name = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
