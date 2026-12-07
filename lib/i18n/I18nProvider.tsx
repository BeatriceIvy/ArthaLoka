"use client";

import { createContext, useContext, useMemo, useOptimistic, useTransition, type ReactNode } from "react";
import { setLocaleAction } from "./actions";
import { LOCALE_META, type Direction, type Locale } from "./config";
import type { Dictionary } from "./id";
import { createTranslator, type Translator } from "./translate";
import { createFormatter, type Formatter } from "@/lib/format";

interface I18nContextValue extends Translator {
  locale: Locale;
  dir: Direction;
  /** Bound, locale-aware formatters (IDR, numbers, percent, dates). */
  fmt: Formatter;
  setLocale: (locale: Locale) => void;
  isSwitching: boolean;
}

const I18nContext = createContext<I18nContextValue | null>(null);

interface I18nProviderProps {
  locale: Locale;
  dictionary: Dictionary;
  children: ReactNode;
}

export function I18nProvider({ locale: serverLocale, dictionary, children }: I18nProviderProps) {
  // The dictionary arrives from the server for the active locale. While a switch
  // is in flight we show the optimistic locale only for <html> attributes and the
  // switcher; strings update when the server re-renders with the new dictionary.
  const [optimisticLocale, setOptimisticLocale] = useOptimistic(serverLocale);
  const [isSwitching, startTransition] = useTransition();

  const value = useMemo<I18nContextValue>(() => {
    const { t, tn } = createTranslator(dictionary, serverLocale);
    return {
      t,
      tn,
      locale: optimisticLocale,
      dir: LOCALE_META[serverLocale].dir,
      fmt: createFormatter(serverLocale),
      isSwitching,
      setLocale: (next: Locale) => {
        if (next === serverLocale) return;
        startTransition(async () => {
          setOptimisticLocale(next);
          await setLocaleAction(next);
        });
      },
    };
  }, [dictionary, serverLocale, optimisticLocale, isSwitching, setOptimisticLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useT(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useT must be used inside <I18nProvider>");
  return ctx;
}
