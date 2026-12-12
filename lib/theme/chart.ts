/**
 * Chart colours reference the design tokens in app/globals.css (no raw hex).
 * Each token holds a light and a dark value, so charts follow the theme.
 * Actuals: series 1 (indigo). Forecast: series 2 (orange, dashed) with a tinted band.
 */
export const CHART = {
  primary: "var(--color-series-1)",
  forecast: "var(--color-series-2)",
  forecastBand: "var(--color-series-2)",
  series3: "var(--color-series-3)",
  series4: "var(--color-series-4)",
  series5: "var(--color-series-5)",
  other: "var(--color-series-other)",
  grid: "var(--color-chart-grid)",
  axis: "var(--color-chart-axis)",
  cursor: "var(--color-chart-cursor)",
  surface: "var(--color-surface)",
} as const;

/** Categorical palette in fixed order (validated for colour-vision deficiency). Never cycled. */
export const CATEGORICAL = [CHART.primary, CHART.forecast, CHART.series3, CHART.series4, CHART.series5] as const;

/** Colour for the i-th category; anything past the fifth folds into the neutral "other" colour. */
export function categoryColor(index: number): string {
  return CATEGORICAL[index] ?? CHART.other;
}

export const AXIS_TICK = { fontSize: 12, fill: CHART.axis } as const;
