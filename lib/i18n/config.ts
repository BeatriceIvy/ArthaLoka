export const LOCALES = ["id", "en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "id";
export const LOCALE_COOKIE = "arthaloka_locale";
/** One year, in seconds. */
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export type Direction = "ltr" | "rtl";

export interface LocaleMeta {
  /** BCP 47 tag used for every Intl formatter. Arabic keeps Western digits. */
  intl: string;
  dir: Direction;
  /** Native name shown in the language switcher. */
  nativeName: string;
  /** Short label for compact controls. */
  short: string;
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  id: { intl: "id-ID", dir: "ltr", nativeName: "Bahasa Indonesia", short: "ID" },
  en: { intl: "en-GB", dir: "ltr", nativeName: "English", short: "EN" },
  ar: { intl: "ar-u-nu-latn", dir: "rtl", nativeName: "العربية", short: "AR" },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/**
 * Picks the UI locale: an explicit cookie wins; otherwise the first
 * supported language in Accept-Language (only `en`/`ar` override the
 * Indonesian default, as agreed for this project).
 */
export function resolveLocale(cookieValue: string | undefined, acceptLanguage: string | null): Locale {
  if (isLocale(cookieValue)) return cookieValue;
  if (acceptLanguage) {
    const tags = acceptLanguage
      .split(",")
      .map((part) => part.split(";")[0]?.trim().toLowerCase().slice(0, 2))
      .filter(Boolean);
    for (const tag of tags) {
      if (tag === "id") return "id";
      if (tag === "en" || tag === "ar") return tag;
    }
  }
  return DEFAULT_LOCALE;
}
