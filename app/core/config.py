import logging
import secrets
from typing import List, Optional

from pydantic_settings import BaseSettings

logger = logging.getLogger("arthaloka")


class Settings(BaseSettings):
    DATABASE_URL: str
    STORAGE_DIR: str = "storage"

    GEMINI_API_KEY: Optional[str] = None
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"

    # --- Auth ---
    SECRET_KEY: Optional[str] = None
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24
    JWT_ALGORITHM: str = "HS256"

    # --- Keamanan akses ---
    CORS_ORIGINS: str = "http://localhost:3000"
    MAX_UPLOAD_MB: int = 50

    class Config:
        env_file = ".env"
        extra = "ignore"

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]


settings = Settings()

if not settings.SECRET_KEY:
    settings.SECRET_KEY = secrets.token_urlsafe(48)
    logger.warning("SECRET_KEY belum diatur: memakai kunci acak sementara. Set SECRET_KEY di .env untuk production.")
elif len(settings.SECRET_KEY) < 32:
    logger.warning("SECRET_KEY terlalu pendek (< 32 karakter). Gunakan nilai acak yang panjang.")