import { LOCALE_META, type Locale } from "../i18n/config";

/** Rendered for any missing/unavailable value. A real zero is never replaced. */
export const DASH = "—";

type Maybe = number | null | undefined;

const isMissing = (value: Maybe): value is null | undefined =>
  value === null || value === undefined || Number.isNaN(value);

const cache = new Map<string, Intl.NumberFormat | Intl.DateTimeFormat>();
function numberFormat(locale: Locale, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `n|${locale}|${JSON.stringify(options)}`;
  let fmt = cache.get(key) as Intl.NumberFormat | undefined;
  if (!fmt) {
    fmt = new Intl.NumberFormat(LOCALE_META[locale].intl, options);
    cache.set(key, fmt);
  }
  return fmt;
}
function dateFormat(locale: Locale, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `d|${locale}|${JSON.stringify(options)}`;
  let fmt = cache.get(key) as Intl.DateTimeFormat | undefined;
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(LOCALE_META[locale].intl, { timeZone: "UTC", ...options });
    cache.set(key, fmt);
  }
  return fmt;
}

/** `Rp 1.250.000` (id) · `Rp 1,250,000` (en, ar). Always Rupiah, no decimals. */
export function formatIdr(value: Maybe, locale: Locale): string {
  if (isMissing(value)) return DASH;
  const sign = value < 0 ? "-" : "";
  return `${sign}Rp ${numberFormat(locale, { maximumFractionDigits: 0 }).format(Math.abs(value))}`;
}

/** Compact Rupiah for chart axes: `Rp 1,25 jt` (id) · `Rp 1.25M` (en) · `Rp 1.25 مليون` (ar). */
export function formatIdrCompact(value: Maybe, locale: Locale): string {
  if (isMissing(value)) return DASH;
  const sign = value < 0 ? "-" : "";
  const body = numberFormat(locale, {
    notation: "compact",
    compactDisplay: "short",
    maximumFractionDigits: 2,
  }).format(Math.abs(value));
  return `${sign}Rp ${body}`;
}

export function formatNumber(value: Maybe, locale: Locale, maximumFractionDigits = 0): string {
  if (isMissing(value)) return DASH;
  return numberFormat(locale, { maximumFractionDigits }).format(value);
}

export function formatCompactNumber(value: Maybe, locale: Locale): string {
  if (isMissing(value)) return DASH;
  return numberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

/**
 * `value` is already in percent units (12.5 → "12,5%"), as the API returns it.
 * `signed` adds an explicit + for positive values (for deltas).
 */
export function formatPercent(value: Maybe, locale: Locale, opts: { decimals?: number; signed?: boolean } = {}): string {
  if (isMissing(value)) return DASH;
  const decimals = opts.decimals ?? 1;
  return numberFormat(locale, {
    style: "percent",
    minimumFractionDigits: decimals > 1 ? 1 : 0,
    maximumFractionDigits: decimals,
    signDisplay: opts.signed ? "exceptZero" : "auto",
  }).format(value / 100);
}

/** Parses API dates (`2025-03-12`, ISO datetimes). Date-only values are treated as UTC days. */
export function parseApiDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  // The backend sends naive timestamps (no zone); treat them as UTC so the calendar day never shifts.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00Z`)
    : new Date(/(Z|[+-]\d{2}:?\d{2})$/.test(value) ? value : `${value}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** `12 Mar 2025` in each language's month names. */
export function formatDate(value: string | Date | null | undefined, locale: Locale): string {
  const date = value instanceof Date ? value : parseApiDate(value);
  if (!date) return DASH;
  return dateFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(date);
}

/** `12 Mar` — for chart ticks. */
export function formatDayMonth(value: string | Date | null | undefined, locale: Locale): string {
  const date = value instanceof Date ? value : parseApiDate(value);
  if (!date) return DASH;
  return dateFormat(locale, { day: "numeric", month: "short" }).format(date);
}

/** `Mar 2025` — for monthly buckets. */
export function formatMonthYear(value: string | Date | null | undefined, locale: Locale): string {
  const date = value instanceof Date ? value : parseApiDate(value);
  if (!date) return DASH;
  return dateFormat(locale, { month: "short", year: "numeric" }).format(date);
}

/** Weekday name for a Monday-based index (0 = Monday … 6 = Sunday), in the active language. */
export function formatWeekday(dayIndex: number, locale: Locale, style: "long" | "short" = "long"): string {
  // 1 Jan 2024 was a Monday.
  return dateFormat(locale, { weekday: style }).format(new Date(Date.UTC(2024, 0, 1 + dayIndex)));
}

/** Byte size, e.g. `12,4 MB`. */
export function formatBytes(bytes: number, locale: Locale): string {
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${numberFormat(locale, { maximumFractionDigits: unit === 0 ? 0 : 1 }).format(value)} ${units[unit]}`;
}

export interface Formatter {
  idr: (value: Maybe) => string;
  idrCompact: (value: Maybe) => string;
  number: (value: Maybe, maximumFractionDigits?: number) => string;
  compact: (value: Maybe) => string;
  percent: (value: Maybe, opts?: { decimals?: number; signed?: boolean }) => string;
  date: (value: string | Date | null | undefined) => string;
  dayMonth: (value: string | Date | null | undefined) => string;
  monthYear: (value: string | Date | null | undefined) => string;
  bytes: (bytes: number) => string;
  weekday: (dayIndex: number, style?: "long" | "short") => string;
}

/** All formatters bound to one locale (exposed through `useT().fmt`). */
export function createFormatter(locale: Locale): Formatter {
  return {
    idr: (v) => formatIdr(v, locale),
    idrCompact: (v) => formatIdrCompact(v, locale),
    number: (v, d) => formatNumber(v, locale, d),
    compact: (v) => formatCompactNumber(v, locale),
    percent: (v, o) => formatPercent(v, locale, o),
    date: (v) => formatDate(v, locale),
    dayMonth: (v) => formatDayMonth(v, locale),
    monthYear: (v) => formatMonthYear(v, locale),
    bytes: (b) => formatBytes(b, locale),
    weekday: (i, style) => formatWeekday(i, locale, style),
  };
}
