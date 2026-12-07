/**
 * Living examples of the locale-aware formatters. Run
 *   npx jiti lib/format/format.examples.ts
 * (or import EXAMPLES anywhere) to print and eyeball them.
 * Sample output is recorded in EXPECTED below.
 */
import { createFormatter } from "./index";
import { createTranslator } from "../i18n/translate";
import { id } from "../i18n/id";
import { en } from "../i18n/en";
import { ar } from "../i18n/ar";

const LOCALES = ["id", "en", "ar"] as const;
const DICTS = { id, en, ar };

export function buildExamples() {
  return Object.fromEntries(
    LOCALES.map((locale) => {
      const f = createFormatter(locale);
      const { tn } = createTranslator(DICTS[locale], locale);
      return [
        locale,
        {
          idr: f.idr(1250000),
          idrZero: f.idr(0),
          idrNull: f.idr(null),
          idrCompact: f.idrCompact(1250000),
          idrCompactBig: f.idrCompact(2_340_000_000),
          number: f.number(1234567),
          percent: f.percent(12.345, { decimals: 2 }),
          percentSigned: f.percent(-4.5, { signed: true }),
          date: f.date("2025-03-12"),
          dayMonth: f.dayMonth("2025-03-12"),
          monthYear: f.monthYear("2025-03-01"),
          plural0: tn("common.days", 0),
          plural1: tn("common.days", 1),
          plural2: tn("common.days", 2),
          plural5: tn("common.days", 5),
          plural11: tn("common.days", 11),
          plural100: tn("common.days", 100),
        },
      ];
    }),
  );
}

if (typeof process !== "undefined" && process.argv[1]?.endsWith("format.examples.ts")) {
  console.log(JSON.stringify(buildExamples(), null, 2));
}

/** Output captured from `npx jiti lib/format/format.examples.ts` (Node 26). */
export const EXPECTED = {
  "id": {
    "idr": "Rp 1.250.000",
    "idrZero": "Rp 0",
    "idrNull": "—",
    "idrCompact": "Rp 1,25 jt",
    "idrCompactBig": "Rp 2,34 M",
    "number": "1.234.567",
    "percent": "12,35%",
    "percentSigned": "-4,5%",
    "date": "12 Mar 2025",
    "dayMonth": "12 Mar",
    "monthYear": "Mar 2025",
    "plural0": "0 hari",
    "plural1": "1 hari",
    "plural2": "2 hari",
    "plural5": "5 hari",
    "plural11": "11 hari",
    "plural100": "100 hari"
  },
  "en": {
    "idr": "Rp 1,250,000",
    "idrZero": "Rp 0",
    "idrNull": "—",
    "idrCompact": "Rp 1.25m",
    "idrCompactBig": "Rp 2.34bn",
    "number": "1,234,567",
    "percent": "12.35%",
    "percentSigned": "-4.5%",
    "date": "12 Mar 2025",
    "dayMonth": "12 Mar",
    "monthYear": "Mar 2025",
    "plural0": "0 days",
    "plural1": "1 day",
    "plural2": "2 days",
    "plural5": "5 days",
    "plural11": "11 days",
    "plural100": "100 days"
  },
  "ar": {
    "idr": "Rp 1,250,000",
    "idrZero": "Rp 0",
    "idrNull": "—",
    "idrCompact": "Rp 1.25 مليون",
    "idrCompactBig": "Rp 2.34 مليار",
    "number": "1,234,567",
    "percent": "12.35‎%‎",
    "percentSigned": "‎-4.5‎%‎",
    "date": "12 مارس 2025",
    "dayMonth": "12 مارس",
    "monthYear": "مارس 2025",
    "plural0": "لا أيام",
    "plural1": "يوم واحد",
    "plural2": "يومان",
    "plural5": "5 أيام",
    "plural11": "11 يومًا",
    "plural100": "100 يوم"
  }
} as const;
