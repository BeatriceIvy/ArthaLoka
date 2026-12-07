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

/** Actual (solid) + forecast (dashed) with a tinted lower/upper band and a divider at the last data day. */
export function ForecastChart({ data }: { data: ForecastResponse }) {
  const { t, fmt } = useT();
  const { tooltipStyle, valueAxisOrientation, idrAxisWidth } = useChartStyle();
  const rows: Row[] = [
    ...data.recent_history.map((h) => ({ date: h.date, actual: h.actual_revenue })),
    ...data.forecast.map((f) => ({ date: f.date, predicted: f.predicted_revenue, band: [f.lower_bound, f.upper_bound] as [number, number] })),
  ];
  const lastActual = data.recent_history[data.recent_history.length - 1]?.date;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={rows} margin={{ top: 12, right: 12, bottom: 4, left: 4 }}>
        <CartesianGrid stroke={CHART.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" tickFormatter={(v: string) => fmt.dayMonth(v)} tick={AXIS_TICK} minTickGap={28} tickMargin={6} stroke={CHART.grid} />
        <YAxis orientation={valueAxisOrientation} tickFormatter={(v: number) => fmt.idrCompact(v)} tick={AXIS_TICK} width={idrAxisWidth} stroke={CHART.grid} />
        <Tooltip
          contentStyle={tooltipStyle}
          labelFormatter={(l) => fmt.date(String(l))}
          formatter={(value, name) => {
            if (Array.isArray(value)) return [`${fmt.idr(Number(value[0]))} – ${fmt.idr(Number(value[1]))}`, String(name)];
            return [fmt.idr(Number(value)), String(name)];
          }}
        />
        {lastActual && (
          <ReferenceLine x={lastActual} stroke={CHART.axis} strokeDasharray="4 3" label={{ value: t("forecast.lastDay"), position: "insideTopRight", style: AXIS_TICK }} />
        )}
        <Area dataKey="band" name={t("forecast.band")} stroke="none" fill={CHART.forecastBand} fillOpacity={0.45} isAnimationActive={false} connectNulls={false} />
        <Line dataKey="actual" name={t("forecast.actual")} stroke={CHART.primary} strokeWidth={2} dot={false} isAnimationActive={false} connectNulls={false} />
        <Line dataKey="predicted" name={t("forecast.predicted")} stroke={CHART.forecast} strokeWidth={2} strokeDasharray="6 4" dot={false} isAnimationActive={false} connectNulls={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
