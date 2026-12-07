/**
 * Chart colours reference the design tokens in app/globals.css (no raw hex).
 * Primary series: Biru Nila. Forecast: Hijau Zamrud (dashed) with a tinted band.
 */
export const CHART = {
  primary: "var(--color-nila-700)",
  primarySoft: "var(--color-nila-200)",
  forecast: "var(--color-zamrud-600)",
  forecastBand: "var(--color-zamrud-200)",
  series3: "var(--color-chart-3)",
  series4: "var(--color-chart-4)",
  series5: "var(--color-chart-5)",
  grid: "var(--color-chart-grid)",
  axis: "var(--color-chart-axis)",
} as const;

/** Limited categorical palette, in order of use. */
export const CATEGORICAL = [CHART.primary, CHART.forecast, CHART.series3, CHART.series4, CHART.series5] as const;

export const AXIS_TICK = { fontSize: 11, fill: CHART.axis } as const;
