"""Mesin forecasting ArthaLoka.

Alur:
  1. Bangun fitur kalender dari deret omzet harian.
  2. Bandingkan beberapa kandidat model. Tiap model di-tuning dengan
     GridSearchCV + TimeSeriesSplit (validasi berurutan, tanpa kebocoran data masa depan).
  3. Pilih model terbaik berdasarkan skor cross-validation (BUKAN holdout, agar holdout tetap jujur).
  4. Laporkan error pada holdout (hari-hari terakhir) untuk semua model.
  5. Latih ulang model terbaik pada seluruh data lalu prediksi ke depan.

Fungsi inti murni (tanpa database) sehingga mudah diuji.
"""
from __future__ import annotations

import warnings
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, RegressorMixin, clone
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import ElasticNet, Ridge
from sklearn.model_selection import GridSearchCV, TimeSeriesSplit
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

MIN_DAYS = 14          # minimum data untuk forecast apa pun
MIN_DAYS_TUNING = 49   # minimum data agar GridSearchCV + holdout bermakna
MAX_CV_SPLITS = 5
SELECTION_TOLERANCE = 0.05  # selisih CV <= 5% dianggap setara -> pilih model lebih sederhana
INTERVAL_Z = 1.28      # ~80% interval prediksi
TREND_DAMPING = 0.98   # redam ekstrapolasi tren agar tidak meledak


# --------------------------------------------------------------------------- #
# Fitur
# --------------------------------------------------------------------------- #
def make_features(dates: pd.DatetimeIndex, start_date: pd.Timestamp) -> pd.DataFrame:
    dow = dates.day_of_week
    dom = dates.day
    dim = dates.days_in_month

    f = pd.DataFrame(index=dates)
    f["trend"] = (dates - start_date).days.astype(float)
    for d in range(7):
        f[f"dow_{d}"] = (dow == d).astype(float)
    f["is_weekend"] = (dow >= 5).astype(float)
    f["dom_sin"] = np.sin(2 * np.pi * dom / dim)
    f["dom_cos"] = np.cos(2 * np.pi * dom / dim)
    f["is_payday"] = ((dom >= 25) | (dom <= 3)).astype(float)  # efek gajian / awal bulan
    f["month_sin"] = np.sin(2 * np.pi * dates.month / 12.0)
    f["month_cos"] = np.cos(2 * np.pi * dates.month / 12.0)
    return f


def _damp_future_trend(feats: pd.DataFrame, last_train_trend: float) -> pd.DataFrame:
    """Damped trend: ekstrapolasi tren melandai (seperti Holt damped) alih-alih lurus tak terbatas."""
    out = feats.copy()
    h = (out["trend"] - last_train_trend).clip(lower=0)
    extra = TREND_DAMPING * (1 - TREND_DAMPING ** h) / (1 - TREND_DAMPING)
    out["trend"] = np.where(h > 0, last_train_trend + extra, out["trend"])
    return out


# --------------------------------------------------------------------------- #
# Estimator kustom
# --------------------------------------------------------------------------- #
class WeekdayProfile(BaseEstimator, RegressorMixin):
    """Baseline: rata-rata omzet per hari-dalam-minggu (opsional hanya N minggu terakhir)."""

    def __init__(self, recent_weeks: Optional[int] = None):
        self.recent_weeks = recent_weeks

    def fit(self, X: pd.DataFrame, y):
        y = np.asarray(y, dtype=float)
        dow = np.argmax(X[[f"dow_{d}" for d in range(7)]].to_numpy(), axis=1)
        self.global_mean_ = float(y.mean())
        self.profile_ = {}
        for d in range(7):
            vals = y[dow == d]
            if self.recent_weeks:
                vals = vals[-self.recent_weeks:]
            self.profile_[d] = float(vals.mean()) if len(vals) else self.global_mean_
        return self

    def predict(self, X: pd.DataFrame):
        dow = np.argmax(X[[f"dow_{d}" for d in range(7)]].to_numpy(), axis=1)
        return np.array([self.profile_[d] for d in dow])


class LevelWeekday(BaseEstimator, RegressorMixin):
    """Level terkini x indeks hari-dalam-minggu.

    Level = rata-rata `level_days` hari terakhir (sudah dibersihkan dari efek hari).
    Cocok untuk bisnis yang omzet dasarnya bergeser dari bulan ke bulan (promo, musim, event).
    """

    def __init__(self, level_days: int = 28):
        self.level_days = level_days

    def fit(self, X: pd.DataFrame, y):
        y = np.asarray(y, dtype=float)
        dow = np.argmax(X[[f"dow_{d}" for d in range(7)]].to_numpy(), axis=1)
        s = pd.Series(y)
        local = s.rolling(7, center=True, min_periods=4).mean().replace(0, np.nan)
        ratio = (s / local).groupby(dow).mean()
        idx = np.array([ratio.get(d, 1.0) for d in range(7)], dtype=float)
        idx = np.where(np.isfinite(idx) & (idx > 0), idx, 1.0)
        self.index_ = idx / idx.mean()
        tail = slice(-self.level_days, None)
        self.level_ = float(np.mean(y[tail] / self.index_[dow[tail]]))
        return self

    def predict(self, X: pd.DataFrame):
        dow = np.argmax(X[[f"dow_{d}" for d in range(7)]].to_numpy(), axis=1)
        return self.level_ * self.index_[dow]


class DropColumns(BaseEstimator, RegressorMixin):
    """Bungkus model agar kolom berawalan tertentu (mis. fitur bulan) tidak dipakai."""

    def __init__(self, base=None, drop_prefix=("month_",)):
        self.base = base
        self.drop_prefix = drop_prefix

    def fit(self, X: pd.DataFrame, y):
        self.cols_ = [c for c in X.columns if not c.startswith(tuple(self.drop_prefix))]
        self.base_ = clone(self.base).fit(X[self.cols_], y)
        return self

    def predict(self, X: pd.DataFrame):
        return self.base_.predict(X[self.cols_])


class TrendPlusModel(BaseEstimator, RegressorMixin):
    """Tren linear (Ridge) + model non-linear pada residual.

    Model berbasis pohon tidak bisa mengekstrapolasi tren; kombinasi ini menutup kelemahan itu.
    """

    def __init__(self, base=None):
        self.base = base

    def fit(self, X: pd.DataFrame, y):
        y = np.asarray(y, dtype=float)
        self.trend_ = Ridge(alpha=1.0).fit(X[["trend"]], y)
        resid = y - self.trend_.predict(X[["trend"]])
        self.base_ = clone(self.base).fit(X.drop(columns="trend"), resid)
        return self

    def predict(self, X: pd.DataFrame):
        return self.trend_.predict(X[["trend"]]) + self.base_.predict(X.drop(columns="trend"))


# --------------------------------------------------------------------------- #
# Kandidat model + grid hyperparameter
# --------------------------------------------------------------------------- #
def _candidates() -> Dict[str, Dict[str, Any]]:
    return {
        "weekday_profile": {
            "label": "Weekday Profile (baseline)",
            "estimator": WeekdayProfile(),
            "grid": {"recent_weeks": [4, 8, None]},
        },
        "level_weekday": {
            "label": "Recent Level x Weekday Index",
            "estimator": LevelWeekday(),
            "grid": {"level_days": [7, 14, 28, 56]},
        },
        "ridge_no_month": {
            "label": "Ridge (tanpa fitur bulan)",
            "estimator": DropColumns(base=make_pipeline(StandardScaler(), Ridge())),
            "grid": {"base__ridge__alpha": [0.1, 1.0, 10.0, 100.0]},
        },
        "ridge": {
            "label": "Ridge Regression",
            "estimator": make_pipeline(StandardScaler(), Ridge()),
            "grid": {"ridge__alpha": [0.1, 1.0, 10.0, 100.0]},
        },
        "elastic_net": {
            "label": "Elastic Net",
            "estimator": make_pipeline(StandardScaler(), ElasticNet(max_iter=20000)),
            "grid": {
                "elasticnet__alpha": [0.001, 0.01, 0.1],
                "elasticnet__l1_ratio": [0.2, 0.5, 0.8],
            },
        },
        "trend_random_forest": {
            "label": "Trend + Random Forest",
            "estimator": TrendPlusModel(base=RandomForestRegressor(n_estimators=150, random_state=42, n_jobs=1)),
            "grid": {
                "base__max_depth": [4, 8],
                "base__min_samples_leaf": [2, 5],
            },
        },
        "trend_gradient_boosting": {
            "label": "Trend + Gradient Boosting",
            "estimator": TrendPlusModel(base=GradientBoostingRegressor(random_state=42)),
            "grid": {
                "base__n_estimators": [100, 200],
                "base__learning_rate": [0.03, 0.1],
                "base__max_depth": [2, 3],
            },
        },
    }


# --------------------------------------------------------------------------- #
# Metrik
# --------------------------------------------------------------------------- #
def _metrics(actual: np.ndarray, pred: np.ndarray) -> Dict[str, Optional[float]]:
    err = actual - pred
    mae = float(np.mean(np.abs(err)))
    nz = actual > 0
    mape = float(np.mean(np.abs(err[nz] / actual[nz])) * 100) if nz.any() else None
    denom = float(np.sum(np.abs(actual)))
    wape = float(np.sum(np.abs(err)) / denom * 100) if denom > 0 else None  # tahan terhadap hari omzet ~0
    return {"mae": mae, "mape_pct": mape, "wape_pct": wape}


def _r(v: Optional[float], n: int = 2) -> Optional[float]:
    return None if v is None else round(float(v), n)


# --------------------------------------------------------------------------- #
# Training
# --------------------------------------------------------------------------- #
@dataclass
class FittedForecaster:
    estimator: Any
    scale: float
    start_date: pd.Timestamp
    last_date: pd.Timestamp
    last_trend: float
    resid_std: float
    model_info: Dict[str, Any] = field(default_factory=dict)


def train_forecaster(daily: pd.Series) -> FittedForecaster:
    if len(daily) < MIN_DAYS:
        raise ValueError(f"Minimal dibutuhkan {MIN_DAYS} hari data historis untuk menjalankan forecasting.")

    n = len(daily)
    start_date = daily.index.min()
    X = make_features(daily.index, start_date)
    y_raw = daily.to_numpy(dtype=float)
    last_trend = float(X["trend"].iloc[-1])

    # --- Data terlalu pendek untuk tuning: model sederhana, jujur dilaporkan ---
    if n < MIN_DAYS_TUNING:
        # Model paling stabil untuk data pendek: level terkini x indeks hari. Tanpa ekstrapolasi tren/bulan.
        scale = float(y_raw.mean()) or 1.0
        level_days = min(14, n)
        est = LevelWeekday(level_days=level_days).fit(X, y_raw / scale)
        resid = y_raw - np.clip(est.predict(X) * scale, 0, None)
        return FittedForecaster(
            estimator=est, scale=scale, start_date=start_date, last_date=daily.index.max(),
            last_trend=last_trend, resid_std=float(np.std(resid)),
            model_info={
                "algorithm": "Recent Level x Weekday Index (data terlalu pendek untuk GridSearchCV)",
                "best_model": "level_weekday",
                "best_params": {"level_days": level_days},
                "grid_search": False,
                "training_days": n,
                "validation_mae": None,
                "validation_mape_pct": None,
                "validation_wape_pct": None,
                "cv_mae": None,
                "holdout_days": 0,
                "interval": f"±{INTERVAL_Z} × std residual training (~80%)",
                "model_comparison": [],
                "notes": f"Tuning butuh >= {MIN_DAYS_TUNING} hari data; saat ini {n} hari.",
            },
        )

    # --- Holdout + CV ---
    # Horizon validasi mengikuti penggunaan nyata (forecast 30 hari). Fold yang terlalu pendek
    # membuat model fitur-bulan tampak bagus karena bulan yang sama sudah ada di data latih.
    val_size = 28 if n >= 120 else (14 if n >= 70 else 7)
    n_train = n - val_size
    X_tr, X_val = X.iloc[:-val_size], X.iloc[-val_size:]
    y_tr_raw, y_val = y_raw[:-val_size], y_raw[-val_size:]

    scale_tr = float(y_tr_raw.mean()) or 1.0  # skala target agar alpha regularisasi bebas-satuan
    y_tr = y_tr_raw / scale_tr

    min_train = 56 if val_size >= 28 else 28
    n_splits = max(2, min(MAX_CV_SPLITS, (n_train - min_train) // val_size))
    cv = TimeSeriesSplit(n_splits=n_splits, test_size=val_size)

    comparison: List[Dict[str, Any]] = []
    all_params: Dict[str, Dict[str, Any]] = {}

    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        for key, spec in _candidates().items():
            gs = GridSearchCV(
                spec["estimator"], spec["grid"], cv=cv,
                scoring="neg_mean_absolute_error", refit=True, n_jobs=1,
            )
            gs.fit(X_tr, y_tr)
            cv_mae = float(-gs.best_score_ * scale_tr)
            pred_val = np.clip(gs.predict(X_val) * scale_tr, 0, None)
            m = _metrics(y_val, pred_val)
            comparison.append({
                "model": key,
                "label": spec["label"],
                "best_params": {k: (None if v is None else v) for k, v in gs.best_params_.items()},
                "cv_mae": _r(cv_mae),
                "holdout_mae": _r(m["mae"]),
                "holdout_mape_pct": _r(m["mape_pct"]),
                "holdout_wape_pct": _r(m["wape_pct"]),
                "selected": False,
            })
            all_params[key] = gs.best_params_

    # Pilih berdasarkan CV (bukan holdout) -> holdout tetap estimasi error yang tidak bias.
    # Aturan parsimoni: jika beberapa model selisih CV-nya <= SELECTION_TOLERANCE dari yang terbaik,
    # pilih yang paling sederhana (urutan _candidates() = dari sederhana ke kompleks).
    min_cv = min(r["cv_mae"] for r in comparison)
    by_key = {r["model"]: r for r in comparison}
    best_key = next(k for k in _candidates() if by_key[k]["cv_mae"] <= min_cv * (1 + SELECTION_TOLERANCE))
    best_params = all_params[best_key]
    for row in comparison:
        row["selected"] = row["model"] == best_key
    comparison.sort(key=lambda r: r["cv_mae"])
    best_row = next(r for r in comparison if r["selected"])

    # Residual holdout model terbaik untuk interval prediksi (lebih jujur daripada residual in-sample)
    spec = _candidates()[best_key]
    est_eval = clone(spec["estimator"]).set_params(**best_params)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        est_eval.fit(X_tr, y_tr)
    val_pred = np.clip(est_eval.predict(X_val) * scale_tr, 0, None)
    resid_std = float(np.std(y_val - val_pred))

    # --- Refit model terbaik pada SELURUH data ---
    scale = float(y_raw.mean()) or 1.0
    est_final = clone(spec["estimator"]).set_params(**best_params)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        est_final.fit(X, y_raw / scale)

    baseline = next((r for r in comparison if r["model"] == "weekday_profile"), None)
    improvement = None
    if baseline and baseline["holdout_mae"] and baseline["holdout_mae"] > 0:
        improvement = _r((baseline["holdout_mae"] - best_row["holdout_mae"]) / baseline["holdout_mae"] * 100, 1)

    return FittedForecaster(
        estimator=est_final, scale=scale, start_date=start_date, last_date=daily.index.max(),
        last_trend=last_trend, resid_std=resid_std,
        model_info={
            "algorithm": f"{best_row['label']} (dipilih otomatis via GridSearchCV + TimeSeriesSplit)",
            "best_model": best_key,
            "best_params": {k: v for k, v in best_row["best_params"].items()},
            "grid_search": True,
            "training_days": n,
            "validation_mae": best_row["holdout_mae"],
            "validation_mape_pct": best_row["holdout_mape_pct"],
            "validation_wape_pct": best_row["holdout_wape_pct"],
            "cv_mae": best_row["cv_mae"],
            "cv_folds": n_splits,
            "holdout_days": val_size,
            "improvement_vs_baseline_pct": improvement,
            "interval": f"±{INTERVAL_Z} × std error holdout (~80%)",
            "model_comparison": comparison,
        },
    )


# --------------------------------------------------------------------------- #
# Prediksi
# --------------------------------------------------------------------------- #
def predict_forecaster(fc: FittedForecaster, horizon_days: int) -> List[Dict[str, Any]]:
    future_dates = pd.date_range(fc.last_date + pd.Timedelta(days=1), periods=horizon_days, freq="D")
    feats = make_features(future_dates, fc.start_date)
    feats = _damp_future_trend(feats, fc.last_trend)
    pred = np.clip(fc.estimator.predict(feats) * fc.scale, 0, None)

    return [
        {
            "date": dt.strftime("%Y-%m-%d"),
            "predicted_revenue": round(float(p), 2),
            "lower_bound": round(max(0.0, float(p - INTERVAL_Z * fc.resid_std)), 2),
            "upper_bound": round(float(p + INTERVAL_Z * fc.resid_std), 2),
        }
        for dt, p in zip(future_dates, pred)
    ]
