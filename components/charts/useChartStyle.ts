"use client";

import type { CSSProperties } from "react";
import { useT } from "@/lib/i18n/I18nProvider";
import { useChartAnimation } from "@/lib/theme/motion";

/**
 * Shared chart settings. The plot itself stays left→right (time runs
 * chronologically in every language); tooltips and the value axis side follow
 * the reading direction.
 */
export function useChartStyle() {
  const { dir, locale } = useT();
  const animation = useChartAnimation();
  const tooltipStyle: CSSProperties = {
    borderRadius: 10,
    fontSize: 12,
    direction: dir,
    background: "var(--color-surface)",
    color: "var(--color-fg)",
    border: "1px solid var(--color-line)",
    boxShadow: "var(--shadow-pop)",
    padding: "8px 10px",
  };
  /** Tooltip label (date/category) and item text in theme colours. */
  const tooltipLabelStyle: CSSProperties = { color: "var(--color-fg)", fontWeight: 600, marginBottom: 2 };
  const tooltipItemStyle: CSSProperties = { color: "var(--color-fg-muted)", padding: 0 };
  return {
    dir,
    tooltipStyle,
    tooltipLabelStyle,
    tooltipItemStyle,
    /** Spread onto Recharts series: short entrance, off under reduced motion. */
    animation,
    /** Arabic compact amounts ("Rp 7.5 مليون") need a wider value axis than "Rp 7,5 jt". */
    idrAxisWidth: locale === "ar" ? 124 : 78,
    valueAxisOrientation: dir === "rtl" ? ("right" as const) : ("left" as const),
  };
}

export function truncateLabel(label: string, max = 24): string {
  return label.length > max ? `${label.slice(0, max - 1)}…` : label;
}
