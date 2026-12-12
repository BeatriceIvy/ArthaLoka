"use client";

import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "./Icon";

/** "Data is historical; results are an experiment…" note (Forecast, Insights). */
export function Disclaimer({ className }: { className?: string }) {
  const { t } = useT();
  return (
    <aside className={cn("flex items-start gap-2.5 rounded-xl border border-warn-line bg-warn-soft px-4 py-3 text-sm text-warn", className)}>
      <Icon name="info" className="mt-0.5 size-4.5" />
      <p>
        <span className="font-semibold">{t("disclaimer.title")}: </span>
        {t("disclaimer.body")}
      </p>
    </aside>
  );
}
