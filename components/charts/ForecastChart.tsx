"use client";

import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ForecastResponse } from "@/lib/api/types";
import { useT } from "@/lib/i18n/I18nProvider";
import { AXIS_TICK, CHART } from "@/lib/theme/chart";
import { useChartStyle } from "./useChartStyle";

interface Row {
  date: string;
  actual?: number;
  predicted?: number;
  band?: [number, number];
}

/**
 * Actual (solid) + forecast (dashed) with a tinted lower/upper band and a divider at the last data day.
 * Long horizons arrive grouped per week/month (`granularity`); labels and the tooltip follow that.
 */
export function ForecastChart({ data }: { data: ForecastResponse }) {
  const { t, fmt } = useT();
  const { tooltipStyle, tooltipLabelStyle, tooltipItemStyle, animation, valueAxisOrientation, idrAxisWidth } = useChartStyle();
  const granularity = data.granularity ?? "daily";
  const tick = (value: string) => (granularity === "monthly" ? fmt.monthYear(value) : fmt.dayMonth(value));
  const full = (value: string) =>
    granularity === "monthly"
      ? fmt.monthYear(value)
      : granularity === "weekly"
        ? t("forecast.weekEnding", { date: fmt.date(value) })
        : fmt.date(value);

  // With weekly/monthly grouping the last history bucket and the first forecast bucket can be the same
  // period (e.g. data ends Tuesday: that week holds 1 actual day + 5 forecast days). Plotting the actual
  // part alone would look like a sales crash, so it is left out; the forecast bucket covers the period.
  const firstForecastDate = data.forecast[0]?.date;
  const lastHistory = data.recent_history[data.recent_history.length - 1];
  const sharedBucket = granularity !== "daily" && lastHistory !== undefined && lastHistory.date === firstForecastDate;
  const history = sharedBucket ? data.recent_history.slice(0, -1) : data.recent_history;

  const rows: Row[] = [
    ...history.map((h): Row => ({ date: h.date, actual: h.actual_revenue })),
    ...data.forecast.map((f): Row => ({ date: f.date, predicted: f.predicted_revenue, band: [f.lower_bound, f.upper_bound] })),
  ];
  // Divider sits on the last day of data; for a shared bucket that is the bucket where the forecast starts.
  const lastActual = lastHistory?.date;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={rows} margin={{ top: 12, right: 12, bottom: 4, left: 4 }}>
        <CartesianGrid stroke={CHART.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" tickFormatter={tick} tick={AXIS_TICK} minTickGap={28} tickMargin={6} stroke={CHART.grid} />
        <YAxis orientation={valueAxisOrientation} tickFormatter={(v: number) => fmt.idrCompact(v)} tick={AXIS_TICK} width={idrAxisWidth} stroke={CHART.grid} />
        <Tooltip
          contentStyle={tooltipStyle}
          labelStyle={tooltipLabelStyle}
          itemStyle={tooltipItemStyle}
          cursor={{ stroke: CHART.axis, strokeDasharray: "3 3" }}
          labelFormatter={(l) => full(String(l))}
          formatter={(value, name) => {
            if (Array.isArray(value)) return [`${fmt.idr(Number(value[0]))} – ${fmt.idr(Number(value[1]))}`, String(name)];
            return [fmt.idr(Number(value)), String(name)];
          }}
        />
        {lastActual && (
          <ReferenceLine x={lastActual} stroke={CHART.axis} strokeDasharray="4 3" label={{ value: t("forecast.lastDay"), position: "insideTopRight", style: AXIS_TICK }} />
        )}
        <Area dataKey="band" name={t("forecast.band")} stroke="none" fill={CHART.forecastBand} fillOpacity={0.16} {...animation} connectNulls={false} />
        <Line dataKey="actual" name={t("forecast.actual")} stroke={CHART.primary} strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: CHART.surface }} {...animation} connectNulls={false} />
        <Line dataKey="predicted" name={t("forecast.predicted")} stroke={CHART.forecast} strokeWidth={2} strokeDasharray="6 4" dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: CHART.surface }} {...animation} connectNulls={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
