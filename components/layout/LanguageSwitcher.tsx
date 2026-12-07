"use client";

import { cn } from "@/lib/cn";
import { LOCALE_META, LOCALES } from "@/lib/i18n/config";
import { useT } from "@/lib/i18n/I18nProvider";

/** ID / EN / العربية toggle. Stores the choice in a cookie via a Server Action. */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { t, locale, setLocale, isSwitching } = useT();
  return (
    <div role="group" aria-label={t("shell.language")} className={cn("inline-flex rounded-lg border border-slate-300 bg-white p-0.5", className)}>
      {LOCALES.map((code) => {
        const active = code === locale;
        return (
          <button
            key={code}
            type="button"
            lang={code}
            aria-pressed={active}
            disabled={isSwitching}
            onClick={() => setLocale(code)}
            title={LOCALE_META[code].nativeName}
            className={cn(
              "h-7 min-w-9 rounded-md px-2 text-xs font-semibold transition-colors",
              active ? "bg-nila-700 text-white" : "text-slate-600 hover:bg-slate-100",
            )}
          >
            {code === "ar" ? LOCALE_META.ar.nativeName : LOCALE_META[code].short}
          </button>
        );
      })}
    </div>
  );
}
