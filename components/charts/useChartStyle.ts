"use client";

import type { CSSProperties } from "react";
import { useT } from "@/lib/i18n/I18nProvider";

/**
 * Shared chart settings. The plot itself stays left→right (time runs
 * chronologically in every language); tooltips and the value axis side follow
 * the reading direction.
 */
export function useChartStyle() {
  const { dir, locale } = useT();
  const tooltipStyle: CSSProperties = {
    borderRadius: 8,
    fontSize: 12,
    direction: dir,
    border: "1px solid var(--color-slate-200)",
    boxShadow: "var(--shadow-card)",
  };
  return {
    dir,
    tooltipStyle,
    /** Arabic compact amounts ("Rp 7.5 مليون") need a wider value axis than "Rp 7,5 jt". */
    idrAxisWidth: locale === "ar" ? 124 : 78,
    valueAxisOrientation: dir === "rtl" ? ("right" as const) : ("left" as const),
  };
}

export function truncateLabel(label: string, max = 24): string {
  return label.length > max ? `${label.slice(0, max - 1)}…` : label;
}
