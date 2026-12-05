from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.database import Base, engine
from app.api import datasets
from app.api import analytics, datasets

# Buat tabel otomatis di PostgreSQL saat pertama kali jalan (untuk MVP)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="ArthaLoka API",
    description="Adaptive Business Analytics & Sales Forecasting Platform",
    version="0.1.0",
)

# Izinkan akses dari Frontend (Anggota A)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(datasets.router)


app.include_router(analytics.router)

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "ArthaLoka Backend"}