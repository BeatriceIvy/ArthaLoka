from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import analytics, datasets
from app.core.database import Base, engine

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="ArthaLoka Analytics API",
    description="Backend API untuk platform Business Intelligence & AI Analytics lintas industri.",
    version="1.0.0",
)

# Izinkan akses dari Frontend lokal (Vite, Next.js, dll.)
allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:4173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],  # Penting agar frontend bisa baca nama file Excel
)

app.include_router(datasets.router)
app.include_router(analytics.router)


@app.get("/", tags=["Health"])
def root():
    return {
        "service": "ArthaLoka Analytics API",
        "status": "running",
        "docs": "/docs",
    }