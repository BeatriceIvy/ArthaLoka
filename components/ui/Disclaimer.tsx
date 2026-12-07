"use client";

import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "./Icon";

/** "Data is historical; results are an experiment…" note (Forecast, Insights). */
export function Disclaimer({ className }: { className?: string }) {
  const { t } = useT();
  return (
    <aside className={cn("flex items-start gap-2.5 rounded-lg border border-warn-100 bg-warn-50 px-3.5 py-3 text-sm text-warn-800", className)}>
      <Icon name="info" className="mt-0.5 size-4.5" />
      <p>
        <span className="font-semibold">{t("disclaimer.title")}: </span>
        {t("disclaimer.body")}
      </p>
    </aside>
  );
}
