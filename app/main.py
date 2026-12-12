from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text

from app.api import analytics, auth, datasets
from app.core.config import settings
from app.core.database import Base, engine
from app.models import dataset as _dataset_model  # noqa: F401
from app.models import user as _user_model  # noqa: F401

Base.metadata.create_all(bind=engine)


def _ensure_columns() -> None:
    """Migrasi ringan untuk database lama (create_all tidak mengubah tabel yang sudah ada)."""
    insp = inspect(engine)
    if "datasets" not in insp.get_table_names():
        return
    existing = {c["name"] for c in insp.get_columns("datasets")}
    with engine.begin() as conn:
        if "owner_id" not in existing:
            conn.execute(text("ALTER TABLE datasets ADD COLUMN owner_id VARCHAR(36) REFERENCES users(id) ON DELETE CASCADE"))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_datasets_owner_id ON datasets (owner_id)"))
        if "ai_summary_cache" not in existing:
            conn.execute(text("ALTER TABLE datasets ADD COLUMN ai_summary_cache JSON"))


_ensure_columns()

app = FastAPI(
    title="ArthaLoka Analytics API",
    description="Backend API untuk platform Business Intelligence & AI Analytics lintas industri.",
    version="1.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],  # agar frontend bisa membaca nama file Excel
)

app.include_router(auth.router)
app.include_router(datasets.router)
app.include_router(analytics.router)


@app.get("/", tags=["Health"])
def root():
    return {"service": "ArthaLoka Analytics API", "status": "running", "docs": "/docs"}


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok", "service": "ArthaLoka Backend"}
  