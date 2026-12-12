import time
from collections import defaultdict, deque
from typing import Deque, Dict

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import create_access_token, get_current_user, hash_password, verify_password
from app.models.user import User
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse, UserOut

router = APIRouter(prefix="/api/auth", tags=["Auth"])

# Pembatas percobaan login sederhana (in-memory, per proses): 8 gagal / 15 menit per email+IP.
# Untuk multi-instance ganti dengan Redis / reverse-proxy rate limit.
_WINDOW_SECONDS = 15 * 60
_MAX_FAILURES = 8
_failures: Dict[str, Deque[float]] = defaultdict(deque)


def _throttle_key(email: str, request: Request) -> str:
    ip = request.client.host if request.client else "unknown"
    return f"{email}|{ip}"


def _check_throttle(key: str) -> None:
    now = time.monotonic()
    q = _failures[key]
    while q and now - q[0] > _WINDOW_SECONDS:
        q.popleft()
    if len(q) >= _MAX_FAILURES:
        raise HTTPException(status_code=429, detail="Terlalu banyak percobaan login. Coba lagi dalam beberapa menit.")


@router.post("/register", response_model=TokenResponse, status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        company_name=payload.company_name.strip(),
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Email sudah terdaftar.")
    db.refresh(user)
    return TokenResponse(access_token=create_access_token(user.id), user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    key = _throttle_key(payload.email, request)
    _check_throttle(key)

    user = db.query(User).filter(User.email == payload.email).first()
    # verify_password tetap dijalankan walau user tidak ada -> waktu respons sama.
    if not verify_password(payload.password, user.password_hash if user else None):
        _failures[key].append(time.monotonic())
        raise HTTPException(status_code=401, detail="Email atau password salah.")

    _failures.pop(key, None)
    return TokenResponse(access_token=create_access_token(user.id), user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user
