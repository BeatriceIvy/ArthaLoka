# Requests to the backend (Member B) / data (Member C)

Status checked on 12 Dec 2026 against the code in `app/` and a run on `sample-data/transaksi_kedai_kopi_2024.csv` (14,251 valid rows after processing).

## Done

1. **`GET /api/analytics/{dataset_id}/insights`** is exposed and its JSON has exactly the keys of `InsightsResponse` (`summary`, `recommendations`, `anomalies`, `bundling_opportunities`, `forecast_outlook`).
2. **`GET /api/datasets`** exists: only the signed-in account's datasets, newest first, with `id`, `dataset_id`, `name`, `status`, `row_count`, `created_at`. It still lacks `capabilities` (see #3).
7. **`/forecast` history** is now described in the contract below (the length depends on the granularity).
12. **Forecast evaluation and interval** are described in the contract below.

## Still open

2b. Add `capabilities` to each item of `GET /api/datasets`, so the dashboard does not need one request per dataset.
3. Please add `GET /api/datasets/{id}` returning status, capabilities, the last mapping and the `validation_report`. Right now the report is only returned by `POST /process` (today `GET /api/datasets/{id}` answers `405`).
4. Insight texts are partly F&B-flavoured: the peak-hour recommendation says "shift operasional" and "Happy Hour", the bundling one says "kasir". Please make the wording sector-neutral, or add a `sector` switch.
5. `/products`: `category_breakdown` shows "Uncategorized" unless a product master file is joined, even when `category` is mapped. Please use the mapped column.
6. `/trend`: `items` is `0` when quantity is not mapped. Please return `null` instead.
8. Please keep the error contract `{detail: string}` and document it: `400` validation/capability/forecast-range errors, `401` missing or invalid token, `404` unknown **or other account's** dataset, `409` email already registered, `413` upload above `MAX_UPLOAD_MB`, `422` invalid query/body, `429` too many failed sign-ins.
9. Backend texts are Indonesian only. Optional: add stable `code`s plus params so the frontend can translate them.
10. `GET /suggest-mapping` merges the columns of both files and goes through the synonyms in order, so it can suggest the product file's `product_name` instead of the transaction file's `nama_produk`. Please prefer transaction-file columns, or return which file each suggestion comes from.
11. The product master is only recognised if its columns are named `productname`/`product_name`/`name`, `category` and `price` (optionally `variant`; see `_build_product_lookup`). Please use the user's mapped columns and the join keys instead, so product files with other headers (for example `harga`) work.
13. `Settings` (`app/core/config.py`) rejects unknown variables, so the backend cannot start in a folder whose `.env` holds the frontend's `NEXT_PUBLIC_*` variables ("Extra inputs are not permitted"). Please set `extra = "ignore"` in its `Config`, or document that the backend needs its own `.env`.
14. `requirements.txt` is a full `pip freeze` (105 lines, including `torch` and `ultralytics`) and lacks `google-genai`, which `ai_advisor.py` imports. Please replace it with the packages the code needs.
15. Before a public release: email verification, password reset and token refresh do not exist; the login throttle is kept in one process's memory (it does not hold across several workers); uploaded files live on the server's local disk.

## Contract: forecast

`GET /api/analytics/{dataset_id}/forecast?horizon_days=30` or `?target_date=YYYY-MM-DD` (needs a token; `target_date` wins when both are given).

| Part | Behaviour |
|---|---|
| `horizon_days` | 1–730 (`422` outside). `target_date` must be after `last_historical_date` (`400` otherwise); the horizon is then the number of days from the last data day |
| Minimum data | 14 unique days (`400` below that) |
| `granularity` | `daily` when the horizon is at most 60 days, `weekly` up to 180, otherwise `monthly`. Weekly points are sums labelled with the Monday ending the week; monthly points are sums labelled with the first day of the month. The first and last periods can be partial |
| `recent_history` | Actual revenue in the same granularity: the last 30 days (daily), 90 days (weekly) or 365 days (monthly) |
| `forecast` | `{date, predicted_revenue, lower_bound, upper_bound}` per day / week / month, in the same granularity |
| `projected_total_revenue` | Sum of the predicted revenue over the horizon |
| `last_historical_date`, `target_end_date` | Last day of data (the forecast starts the day after) and the last forecast day |

`model_info`:

| Field | Meaning |
|---|---|
| `algorithm`, `best_model` | Display name (Indonesian) and stable key: `weekday_profile`, `level_weekday`, `ridge_no_month`, `ridge`, `elastic_net`, `trend_random_forest`, `trend_gradient_boosting` |
| `best_params` | Parameters chosen by `GridSearchCV` |
| `grid_search` | `false` when the data has fewer than 49 days: a simple recent-level model is used, `notes` says why, and the validation fields below are `null` |
| `training_days` | Days of data used |
| `holdout_days` | Last 28 days are hidden from tuning (14 if the data has under 120 days, 7 under 70). The chosen model is scored on them |
| `validation_mae`, `validation_mape_pct`, `validation_wape_pct` | Error on the hidden days: mean absolute error (Rp/day), mean absolute percentage error, and total error ÷ total actual (WAPE) |
| `cv_mae`, `cv_folds` | Mean absolute error over the rolling time-series folds; this is the score used to pick the model. The simplest model within 5% of the best score wins |
| `improvement_vs_baseline_pct` | Positive = the chosen model beat the weekday-average baseline on the hidden days; negative = it did not (it was still chosen on cross-validation) |
| `interval` | Text: the band is ±1.28 × the standard deviation of the hidden-day errors, about 80% |
| `model_comparison[]` | One row per candidate: `model`, `label`, `best_params`, `cv_mae`, `holdout_mae`, `holdout_mape_pct`, `holdout_wape_pct`, `selected` |

The first request per dataset trains the models (a few seconds); the result is cached in memory by dataset id and a fingerprint of the data (row count, last date, total), so reprocessing a dataset invalidates it, and a server restart clears it.

## Contract: accounts

| Route | Body → result |
|---|---|
| `POST /api/auth/register` | `{email, password (8–72 characters), company_name (2–255)}` → `201 {access_token, token_type, user}`; `409` if the email exists |
| `POST /api/auth/login` | `{email, password}` → `{access_token, token_type, user}`; `401` for wrong credentials; `429` after 8 failures in 15 minutes |
| `GET /api/auth/me` | → `{id, email, company_name, created_at}` |

The token is a JWT sent as `Authorization: Bearer <token>`, valid for `ACCESS_TOKEN_EXPIRE_MINUTES` (one day). Every `/api/datasets` and `/api/analytics` route requires it. `DELETE /api/datasets/{id}` (`204`) deletes the raw file, the transactions and the cached model permanently.
