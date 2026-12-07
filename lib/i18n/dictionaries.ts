import { ar } from "./ar";
import type { Locale } from "./config";
import { en } from "./en";
import { id, type Dictionary } from "./id";

const DICTIONARIES: Record<Locale, Dictionary> = { id, en, ar };

/** Server-side lookup; only the active dictionary is sent to the client. */
export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}
