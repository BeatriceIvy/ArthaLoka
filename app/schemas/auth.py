import re
from datetime import datetime

from pydantic import BaseModel, Field, field_validator

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class _EmailMixin(BaseModel):
    email: str = Field(..., max_length=255)

    @field_validator("email")
    @classmethod
    def _valid_email(cls, v: str) -> str:
        v = v.strip().lower()
        if not _EMAIL_RE.match(v):
            raise ValueError("Format email tidak valid.")
        return v


class RegisterRequest(_EmailMixin):
    # bcrypt hanya membaca 72 byte pertama, jadi dibatasi agar tidak menipu pengguna.
    password: str = Field(..., min_length=8, max_length=72)
    company_name: str = Field(..., min_length=2, max_length=255)


class LoginRequest(_EmailMixin):
    password: str = Field(..., min_length=1, max_length=72)


class UserOut(BaseModel):
    id: str
    email: str
    company_name: str
    created_at: datetime

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
