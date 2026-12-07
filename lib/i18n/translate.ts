import { LOCALE_META, type Locale } from "./config";
import type { Dictionary } from "./id";
import type { MessageKey, PluralForms, PluralKey, Vars } from "./types";

export type TKey = MessageKey<Dictionary>;
export type TPluralKey = PluralKey<Dictionary>;

function lookup(dict: Dictionary, path: string): unknown {
  let node: unknown = dict;
  for (const part of path.split(".")) {
    if (node && typeof node === "object" && part in node) {
      node = (node as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return node;
}

/** Replaces `{name}` placeholders. Unknown placeholders are left untouched. */
export function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

export interface Translator {
  /** Full-sentence message with optional `{placeholders}`. */
  t: (key: TKey, vars?: Vars) => string;
  /** Plural message; `{count}` is filled automatically (formatted for the locale). */
  tn: (key: TPluralKey, count: number, vars?: Vars) => string;
}

export function createTranslator(dict: Dictionary, locale: Locale): Translator {
  const rules = new Intl.PluralRules(LOCALE_META[locale].intl);
  const numberFormat = new Intl.NumberFormat(LOCALE_META[locale].intl);

  const t = (key: TKey, vars?: Vars) => {
    const value = lookup(dict, key);
    return typeof value === "string" ? interpolate(value, vars) : key;
  };

  const tn = (key: TPluralKey, count: number, vars?: Vars) => {
    const forms = lookup(dict, key) as PluralForms | undefined;
    if (!forms || typeof forms !== "object") return key;
    // Arabic distinguishes an explicit zero form; Intl returns "zero" for 0 in `ar`.
    const category = rules.select(count) as keyof PluralForms;
    const template = forms[category] ?? forms.other;
    return interpolate(template, { count: numberFormat.format(count), ...vars });
  };

  return { t, tn };
}
