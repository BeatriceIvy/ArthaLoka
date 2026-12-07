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

## Decisions and assumptions
- English uses `en-GB`, so dates read "12 Mar 2025".
- The validation report is only returned by `/process`, so the frontend keeps it in the local registry.
- Backend trend `items` is `0` (not null) when quantity isn't mapped. The UI must gate it on `quantity_analysis`.
- `cacheComponents` is on. The root layout and every page export `instant = false`, because the locale cookie decides `<html lang dir>`. Data is fetched on the client, so no static shell is lost.
- Next keeps recently visited pages mounted but hidden (React Activity). Browser tests must select only visible elements.

## Next (Phase 2)
- Business Overview, Product Performance, Sales Forecasting and Business Insights pages built on the existing UI kit.
- Add new strings in id/en/ar.
- Map `FE DEV.md` §2/§4 to files.
