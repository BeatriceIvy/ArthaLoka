"use client";

import { cn } from "@/lib/cn";
import { LOCALE_META, LOCALES } from "@/lib/i18n/config";
import { useT } from "@/lib/i18n/I18nProvider";

/** ID / EN / العربية toggle. Stores the choice in a cookie via a Server Action. */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { t, locale, setLocale, isSwitching } = useT();
  return (
    <div role="group" aria-label={t("shell.language")} className={cn("inline-flex rounded-lg bg-raised p-0.5 ring-1 ring-line ring-inset", className)}>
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
              "pressable h-8 min-w-9 rounded-md px-2 text-xs font-semibold disabled:cursor-progress pointer-coarse:h-10",
              active ? "bg-surface text-fg shadow-xs ring-1 ring-line" : "text-fg-subtle hover:text-fg",
            )}
          >
            {code === "ar" ? LOCALE_META.ar.nativeName : LOCALE_META[code].short}
          </button>
        );
      })}
    </div>
  );
}
