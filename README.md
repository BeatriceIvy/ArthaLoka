# ArthaLoka — Frontend

**ArthaLoka** is an adaptive business analytics and sales forecasting platform (Machine Learning course final project). Users upload transaction data from any sector (F&B, pharmacy, Indonesian e-commerce), map their columns to a Canonical Business Schema, and get a business overview, product performance, a sales forecast and rule-based insights.

This repository is the **frontend** only. It talks to the FastAPI backend (branch `Arthaloka-Backend` of `BeatriceIvy/ArthaLoka`). The frontend does no analytics itself: it formats, sorts for display and charts what the API returns.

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

**Real backend:** start the FastAPI app (it needs PostgreSQL and a `.env` with `DATABASE_URL`), then set `NEXT_PUBLIC_USE_MOCK=false`. The top bar shows "Server connected" when `GET /health` answers.

**Mock mode:** realistic Indonesian sample data (~120 days). Choose a scenario with `?scenario=full|limited|short|error` on any page or with the switch in the top bar:

| Scenario | Shows |
|---|---|
| `full` | every capability on |
| `limited` | product/outlet/payment/quantity off, null KPIs |
| `short` | under 14 days: forecasting off |
| `error` | 500/404 responses |

In mock mode the uploaded file content is ignored; the mock generates its own data.

**Demo files:** `sample-data/` has a synthetic transaction file and product master for use with the real backend (see its README).

Checks: `npm run lint`, `npx tsc --noEmit`, `npm run build`. If `tsc` complains about `PageProps`/`LayoutProps`, run `npx next typegen` first.

## Languages

Indonesian (default), English and Arabic (RTL). The choice is a cookie (`arthaloka_locale`) read on the server so `<html lang dir>` is right on first paint. Dictionaries: `lib/i18n/id.ts` (defines the shape), `en.ts`, `ar.ts`; a missing key fails `tsc`. Text that comes from the backend (insights, warnings, errors) is Indonesian only and is shown as received, with a note in other languages.

## Routes

| Route | Page |
|---|---|
| `/` | Dashboard: datasets in this browser, KPI snapshot |
| `/import` | Upload (transactions required, product file optional) |
| `/datasets/[id]/preview` | Columns, types, sample rows |
| `/datasets/[id]/mapping` | Column mapping to the Canonical Business Schema |
| `/datasets/[id]/validation` | Validation report and capability matrix |
| `/datasets/[id]/overview` | KPIs, trends, day/hour patterns, outlet and payment breakdown |
| `/datasets/[id]/products` | Top products, categories |
| `/datasets/[id]/forecast` | 7/30-day forecast with model metrics |
| `/datasets/[id]/insights` | Rule-based recommendations and evidence |

## Structure

```
app/                  routes (thin pages)
components/ui/        reusable kit: Card, KpiCard, DataTable, ChartCard, states, forms…
components/charts/    Recharts wrappers (trend, bars, donut, forecast, sparkline)
components/layout/    app shell, navigation, language/dataset switchers
components/features/  import, dashboard, analytics views
lib/api/              typed fetch wrapper, one function per endpoint (real adapter)
lib/mock/             mock adapter, deterministic data, scenarios
lib/datasets/         local dataset registry, capabilities hook, routes
lib/i18n/, lib/format locale-aware strings and Intl formatting (Rp, dates, plurals)
sample-data/          synthetic demo files
```

Rules the UI follows: an unavailable metric is shown as `—` with the reason, never as `0`; every data view has loading, error, empty and success states; the dataset id lives in the URL.

## Known limitations

- **No `GET /api/datasets`:** the dashboard and dataset switcher use a local registry (localStorage), so datasets uploaded elsewhere don't appear and a dataset created outside the UI shows its id instead of its name.
- **No `GET /api/analytics/{id}/insights` route yet:** the Business Insights page shows "endpoint not available" against the real backend (it works in mock mode). See `BACKEND_REQUESTS.md`.
- The validation report is only returned by `POST /process`, so it is kept in the browser; it is missing on another browser or after clearing site data.
- The backend's auto-suggested mapping can pick a column from the product file instead of the transaction file; the mapping page labels such choices. The backend only recognises a product master with columns `product_name`, `category`, `price`.
- The backend forecast is a simple Ridge regression (trend, day of week, seasonality); it does not know holidays or promotions.
- The AI summary / Q&A endpoints (`/ai-summary`, `/ask`) are out of scope and not used.
- Not tested: the Business Insights page with real backend data (route missing), the four analytics pages at 360 px in Arabic.
