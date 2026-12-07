# ArthaLoka Frontend: Progress

## Phase 1: foundation + import flow (done, waiting for `continue`)
- Cleanup: deleted `app/lesson2`, `app/lesson3`, `components/Section.tsx`, `components/StatCard.tsx`, and the default `public/*.svg`. Metadata is now "ArthaLoka". `recharts` is installed. Added `.env.example` (allowed in `.gitignore`) and `.env.local` (mock on).
- Design tokens in `app/globals.css`.
- i18n: `lib/i18n` has typed `id`/`en`/`ar` dictionaries, plurals, and the language cookie. `<html lang dir>` is set on the server.
- `lib/format`: locale-aware formatting. Examples are in `format.examples.ts`.
- API layer `lib/api` plus a mock adapter `lib/mock` (scenarios full/limited/short/error).
- Local dataset registry and hooks in `lib/datasets` and `lib/hooks`.
- UI kit in `components/ui`, app shell in `components/layout`.
- Routes: `/`, `/import`, and `/datasets/[id]/{preview,mapping,validation}`. Overview, products, forecast and insights are placeholders until Phase 2.

### Verification (browser, mock mode)
- full: upload → preview → mapping → validation all work. The required-field error works and moves focus to the field. The dashboard KPI strip and sparkline render.
- limited: product performance is locked with its reason. The other columns are not mapped.
- short: forecasting is locked with "minimum 14 days". The backend warning shows in Indonesian.
- error: upload 400 and page 500 show the API `detail`, the status code and the Indonesian-only note. Retry works.
- Stale id: the 404 state offers "Remove from list".
- 360 / 768 / 1280 px: no horizontal overflow. Wide tables scroll inside their cards. AR (RTL) shows the sidebar and drawer on the right, a mirrored stepper, the Noto Sans Arabic font, and numbers kept LTR.
- Hard-coded strings: grep finds only the "ArthaLoka" brand name, which is never translated.
- `npx tsc --noEmit`, `npm run lint` and `npm run build` all pass.

## Phase 2: analytics pages (done, waiting for `continue`)
Routes: `/datasets/[id]/overview`, `/products`, `/forecast`, `/insights`. All use `DatasetGate` (header + loading / not found / not processed / error), `ChartCard`, `KpiCard`, `DataTable`, and the state components.
- Overview: 7 KPIs, date-range chip, revenue and transactions trend with a daily/weekly/monthly switch, day-of-week and peak-hour bars, outlet (bars + table) and payment (donut + table) blocks.
- Products: top-N 10/15/25, ranked table with "Estimasi" labelled revenue, horizontal bar chart, category donut + table. A 400 from the API becomes a capability notice, not an error screen.
- Forecast: 7/30 day switch, actual (solid) + forecast (dashed) + band + last-data-day divider, model metric cards, "how to read" panel, Disclaimer.
- Insights: summary cards, recommendations grouped high → medium → info, filters by priority and category, evidence tables (spikes, drops, bundles), forecast outlook, Disclaimer. A 404 from the insights route shows "endpoint not available".

### Phase 2 verification (browser, mock mode)
- Overview, Products, Forecast and Insights render with real chart colours from the design tokens (full scenario).
- limited: net sales, items and growth show "—" with the reason; outlet and payment show a notice with a link to mapping; Products shows "not available" with a mapping link.
- short: Forecast shows "needs 14 unique days" plus the Disclaimer.
- error: the API `detail` + retry shows; the KPI cards are hidden so no misleading "not mapped" reasons appear.
- Arabic RTL: sidebar on the right, value axis on the right (wider for Arabic compact amounts), time axis still left→right, tables mirrored, Rp amounts and dates kept LTR, backend texts marked Indonesian-only.
- tsc, lint and build pass. The grep for hard-coded text finds only the "ArthaLoka" brand name.
- Not visually checked in this phase: 360 px layouts of the four new pages (Phase 1 checked the shell and import pages at 360/768/1280).

### FE DEV.md checklist (§2 responsibilities, §4 outputs, §7 standards)
| Item | Where |
|---|---|
| §2A Layout, navigation, reusable responsive components | `components/layout/*`, `components/ui/*` |
| §2A Main dashboard | `components/features/dashboard/*`, `app/page.tsx` |
| §2B Upload CSV/XLSX, preview, mapping, validation, errors/status | `components/features/import/*` |
| §2C Sales summary, trend chart, KPI by available data | `components/features/analytics/OverviewView.tsx`, `components/charts/TrendChart.tsx` |
| §2D Product table, best sellers, category chart | `ProductsView.tsx`, `BarsChart.tsx`, `DonutChart.tsx` |
| §2E Forecast chart, history + forecast, backend metrics | `ForecastView.tsx`, `ForecastChart.tsx` |
| §2F Insights page, rule-based recommendations, evidence | `InsightsView.tsx` |
| §2G API integration, loading/error/empty states | `lib/api/*`, `lib/hooks/useAsync.ts`, `ErrorState`, `EmptyState`, `Skeleton`. Real backend not tested yet (Phase 3). |
| §4 outputs 1–9 | Pages above; 10 (integrated with backend) is Phase 3 |
| §7 Responsive | Checked at 360/768/1280 for the shell and import pages |
| §7 Reusable components | `components/ui` used by every page |
| §7 Unavailable metric is never `0` | `KpiCard` (null → "—" + reason), `fmt.*` (null → "—"), capability notices |
| §7 Loading, error, empty states | `DatasetGate`, `ChartCard`, `ErrorState`, `EmptyState`, `Skeleton` |
| §7 Main pages integrated with API | `lib/api/real.ts` is written for every endpoint; verified against the mock only |

## Phase 3: integration and polish (done)
- Real backend at `http://localhost:8000` was reachable. Contract checked with curl and through the UI using `sample-data/` and a generated CSV: upload, preview, suggest-mapping, process, overview, trend, products, breakdown, forecast all matched `lib/api/types.ts`. No type changes were needed.
- Found and fixed on the frontend: the same `/overview` was requested ~7 times at once (now shared in flight); a stale dataset id (404) showed per-chart errors (now one "Dataset not found" state with "Remove from list"); breakdown tables showed empty while loading (now skeleton); mapping now labels columns that come from the product file.
- Found on the backend (in `BACKEND_REQUESTS.md` #10-12): suggest-mapping prefers product-file columns; the product master is only read if its columns are `product_name/category/price`; forecast uses a Ridge model with a 14-day holdout.
- `sample-data/master_produk_kedai_kopi.csv` headers changed to `kode_produk,product_name,category,price` so the real backend enriches categories.
- Mock algorithm name changed to the real one ("Ridge Regression (Trend + Day-of-Week + Seasonality)").
- 360 px check with real data: Overview, Products and Forecast have no horizontal overflow.
- `README.md` replaced. `.env.local` is now `NEXT_PUBLIC_USE_MOCK=false`.
- Datasets created in the user's local backend DB during testing: "Uji Integrasi Kedai Kopi", "Uji Integrasi v2", "Uji UI Real API", "Belum Diproses".

### Not verified
- Business Insights page with real data (the backend route does not exist; the notice state was verified).
- The four analytics pages at 360 px in Arabic, and Insights at 360 px.
- A full ID → EN → AR pass on every page against the real backend (AR was checked on the mock for Overview, Forecast and Insights; Phase 1 pages in AR at 360 px).

## Decisions and assumptions
- English uses `en-GB`, so dates read "12 Mar 2025".
- The validation report is only returned by `/process`, so the frontend keeps it in the local registry.
- Backend trend `items` is `0` (not null) when quantity isn't mapped. The UI must gate it on `quantity_analysis`.
- `cacheComponents` is on. The root layout and every page export `instant = false`, because the locale cookie decides `<html lang dir>`. Data is fetched on the client, so no static shell is lost.
- Next keeps recently visited pages mounted but hidden (React Activity). Browser tests must select only visible elements.

## Next
- Backend: expose `/insights` and the items in `BACKEND_REQUESTS.md`, then re-run the Insights page against real data.
