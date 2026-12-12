# ArthaLoka

**ArthaLoka** is an adaptive business analytics and sales forecasting platform (Machine Learning course final project). Each company signs up with its own account, uploads transaction data from any sector (F&B, pharmacy, Indonesian e-commerce), maps its columns to a Canonical Business Schema, and gets a business overview, product performance, a sales forecast and rule-based insights. A company only ever sees its own datasets.

The repository holds the **Next.js frontend** and the **FastAPI backend** (Python files in `app/api`, `app/core`, `app/models`, `app/schemas`, `app/services`). The frontend does no analytics itself: it formats, sorts for display and charts what the API returns.

> Data is historical. Results are an experiment on the uploaded dataset, not a picture of the current market.

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS v4 · Recharts. No i18n or UI framework: a small typed i18n layer and component kit live in `lib/i18n` and `components/ui`.

> This Next.js version has breaking changes. Read `node_modules/next/dist/docs/` before changing framework-level code (see `AGENTS.md`).

## Run it

```bash
npm install
cp .env.example .env.local   # then edit
npm run dev                  # http://localhost:3000
```

| Variable | Meaning |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Backend base URL, default `http://localhost:8000` |
| `NEXT_PUBLIC_USE_MOCK` | `true` = in-browser mock backend (no server needed); `false`/unset = real backend |

Restart `npm run dev` after changing env vars.

**Real backend:** start the FastAPI app (see [Run the backend](#run-the-backend)), then set `NEXT_PUBLIC_USE_MOCK=false`. The top bar shows "Server connected" when `GET /health` answers. You must register or sign in before any page opens.

**Mock mode:** realistic Indonesian sample data (~120 days), no sign-in needed. Choose a scenario with `?scenario=full|limited|short|error` on any page or with the switch in the top bar:

| Scenario | Shows |
|---|---|
| `full` | every capability on |
| `limited` | product/outlet/payment/quantity off, null KPIs |
| `short` | under 14 days: forecasting off |
| `error` | 500/404 responses |

In mock mode the uploaded file content is ignored; the mock generates its own data.

**Demo files:** `sample-data/` has a synthetic transaction file and product master for use with the real backend (see its README).

Checks: `npm run lint`, `npx tsc --noEmit`, `npm run build`. If `tsc` complains about `PageProps`/`LayoutProps`, run `npx next typegen` first.

## Run the backend

Python 3.10+ (the code uses `int | None` annotations) and a database (PostgreSQL, or SQLite for a quick local try). Settings come from environment variables or a `.env` file in the folder you start the server from:

| Variable | Meaning |
|---|---|
| `DATABASE_URL` | Required. `postgresql://user:password@localhost:5432/arthaloka`, or `sqlite:///arthaloka.db` for local tests |
| `SECRET_KEY` | Signs login tokens. Set a long random value (`openssl rand -hex 32`). If empty, a random key is used and every login is lost on each restart |
| `CORS_ORIGINS` | Allowed frontend origins, comma-separated. Default `http://localhost:3000` |
| `MAX_UPLOAD_MB` | Upload size cap, default 50 |
| `STORAGE_DIR` | Where uploaded files are kept (a folder per account), default `storage` |
| `GEMINI_API_KEY` | Optional, for the AI advisor endpoints (not used by the frontend) |

The packages the backend imports are: `fastapi uvicorn sqlalchemy psycopg2-binary pandas numpy scikit-learn pydantic-settings python-multipart bcrypt python-jose openpyxl google-genai` (`requirements.txt` is a full `pip freeze` of one machine, including unrelated packages such as `torch`).

```bash
uvicorn app.main:app --reload --reload-dir app --port 8000
```

`--reload-dir app` matters: without it `--reload` also watches the virtual environment and uses a lot of CPU. Tables are created on start; an older database gets the `datasets.owner_id` column added automatically (datasets created before accounts existed have no owner and cannot be opened by any account).

> **`.env` clash:** the backend reads `.env` from the folder it starts in and rejects variables it does not know. In this folder `.env` holds the frontend's `NEXT_PUBLIC_*` variables, so starting the backend here fails with "Extra inputs are not permitted". Start it from another folder with its own `.env`, or pass the variables in the environment (see `BACKEND_REQUESTS.md` #13).

## Accounts

One account = one company. `POST /api/auth/register`, `POST /api/auth/login` and `GET /api/auth/me` issue and check a JWT (valid for one day); every other `/api/datasets` and `/api/analytics` route requires it. A dataset that belongs to another account answers `404`, exactly like one that does not exist.

- The frontend keeps the token and the user in `localStorage` (`arthaloka.session.v1`) and sends it as `Authorization: Bearer …` (`lib/api/http.ts`). If the server answers `401` the session is cleared and the user lands on `/login?next=…` with a notice. `next` only accepts paths on this site.
- The dataset list is loaded from `GET /api/datasets` and cached in `localStorage` per user (`arthaloka.registry.v1.<userId>`); both are wiped on sign out.
- Passwords are stored as bcrypt hashes, never in the browser. After 8 failed sign-ins in 15 minutes for the same email and address the server answers `429`.
- Any email address is accepted: there is no email verification and no password reset yet.
- Uploaded files above `MAX_UPLOAD_MB` answer `413`. `DELETE /api/datasets/{id}` removes the raw file, the transactions and the cached model permanently (the UI has no delete button yet).

## Languages

Indonesian (default), English and Arabic (RTL). The choice is a cookie (`arthaloka_locale`) read on the server so `<html lang dir>` is right on first paint. Dictionaries: `lib/i18n/id.ts` (defines the shape), `en.ts`, `ar.ts`; a missing key fails `tsc`. Text that comes from the backend (insights, warnings, errors) is Indonesian only and is shown as received, with a note in other languages.

## Routes

| Route | Page |
|---|---|
| `/login`, `/register` | Sign in / create a company account (open without a session) |
| `/` | Dashboard: datasets of this account, KPI snapshot |
| `/import` | Upload (transactions required, product file optional) |
| `/datasets/[id]/preview` | Columns, types, sample rows |
| `/datasets/[id]/mapping` | Column mapping to the Canonical Business Schema |
| `/datasets/[id]/validation` | Validation report and capability matrix |
| `/datasets/[id]/overview` | KPIs, trends, day/hour patterns, outlet and payment breakdown |
| `/datasets/[id]/products` | Top products, categories |
| `/datasets/[id]/forecast` | Forecast for 7–365 days or up to a chosen date (max 730 days), model metrics and model comparison |
| `/datasets/[id]/insights` | Rule-based recommendations and evidence |

## Structure

```
app/                  routes (thin pages)
components/ui/        reusable kit: Card, KpiCard, DataTable, ChartCard, states, forms…
components/charts/    Recharts wrappers (trend, bars, donut, forecast, sparkline)
components/auth/      sign-in and register forms
components/layout/    app shell, navigation, user menu, language/dataset switchers
components/features/  import, dashboard, analytics views
lib/api/              typed fetch wrapper, one function per endpoint (real adapter)
lib/mock/             mock adapter, deterministic data, scenarios
lib/auth/             session storage, redirect safety, validation, logout
lib/datasets/         per-user dataset registry, capabilities hook, routes
lib/i18n/, lib/format locale-aware strings and Intl formatting (Rp, dates, plurals)
sample-data/          synthetic demo files
```

Rules the UI follows: an unavailable metric is shown as `—` with the reason, never as `0`; every data view has loading, error, empty and success states; the dataset id lives in the URL.

## Forecast

The backend aggregates sales per day, hides the last 28 days (14 or 7 for shorter data) as a test set, and tunes **seven candidate models** with `GridSearchCV` over rolling time-series folds: weekday profile, recent level × weekday, Ridge (with and without month features), Elastic Net, Trend + Random Forest and Trend + Gradient Boosting. The model with the lowest cross-validation MAE wins; when several are within 5% of it the simplest is chosen. It is then refit on all the data. The page shows the chosen model and its parameters, MAE / MAPE / WAPE on the test days, the cross-validation MAE, and a table with every candidate.

- **Horizon:** 1–730 days, or a target date after the last day of data. Up to 60 days the points are daily, up to 180 weekly totals, beyond that monthly totals; the chart and its note follow that.
- **Interval:** ±1.28 × the standard deviation of the test-day errors (about 80%).
- **Reliability:** the model was only tested on horizons of about 28 days. Beyond roughly 30 days the page warns that the forecast is less reliable; it does not know holidays, promotions or seasons it has not seen.
- **Short data:** under 49 days no tuning runs (a simple recent-level model is used and the error fields are `—`); under 14 days there is no forecast.
- **Timing:** the first request for a dataset trains the models (a few seconds); the trained model is cached in server memory, so later requests are fast and a restart clears it.

## Known limitations

- `GET /api/datasets` returns `id`, `name`, `status`, `row_count` and `created_at` but not the capabilities or the last mapping, and `GET /api/datasets/{id}` does not exist, so the validation report (returned only by `POST /process`) stays in the browser and is missing on another browser or after clearing site data.
- Business Insights: the route exists and its JSON matches `InsightsResponse` (checked with the sample file), but the page has not been re-tested in the browser against the real backend.
- Insight texts still contain F&B wording (for example "Happy Hour"). Backend texts are Indonesian only and are shown as received, with a note in other languages.
- The backend's auto-suggested mapping can pick a column from the product file instead of the transaction file; the mapping page labels such choices. The backend only recognises a product master with columns `product_name`, `category`, `price`.
- No email verification, password reset or token refresh; the login throttle lives in one server process's memory. Do these before opening the service to the public, together with HTTPS.
- The token sits in `localStorage`, readable by any script on the page: do not add third-party scripts.
- The AI summary, Q&A and Excel export endpoints (`/ai-summary`, `/ask`, `/export-excel`) exist in the backend but the frontend does not use them.
- Not tested: Business Insights with real data in the browser; Overview, Products and Insights at 360 px in Arabic (Forecast was checked at 375 px in Arabic).
