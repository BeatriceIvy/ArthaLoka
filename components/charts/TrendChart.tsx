"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Granularity } from "@/lib/api/types";
import { useT } from "@/lib/i18n/I18nProvider";
import { AXIS_TICK, CHART } from "@/lib/theme/chart";
import { useChartStyle } from "./useChartStyle";

export interface TrendDatum {
  period: string;
  value: number;
}

interface TrendChartProps {
  data: TrendDatum[];
  granularity: Granularity;
  kind: "idr" | "number";
  seriesName: string;
  color?: string;
  axisTitle: string;
}

/** Area chart over time (revenue or transactions). */
export function TrendChart({ data, granularity, kind, seriesName, color = CHART.primary, axisTitle }: TrendChartProps) {
  const { fmt } = useT();
  const { tooltipStyle, tooltipLabelStyle, tooltipItemStyle, animation, valueAxisOrientation, idrAxisWidth } = useChartStyle();
  const tick = (value: string) => (granularity === "monthly" ? fmt.monthYear(value) : fmt.dayMonth(value));
  const full = (value: string) => (granularity === "monthly" ? fmt.monthYear(value) : fmt.date(value));
  const format = (v: number) => (kind === "idr" ? fmt.idr(v) : fmt.number(v));
  const gradientId = `trend-${kind}-${color.replace(/[^a-z0-9]/gi, "")}`;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 4 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.22} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={CHART.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="period" tickFormatter={tick} tick={AXIS_TICK} minTickGap={28} tickMargin={6} stroke={CHART.grid} />
        <YAxis
          orientation={valueAxisOrientation}
          tickFormatter={(v: number) => (kind === "idr" ? fmt.idrCompact(v) : fmt.compact(v))}
          tick={AXIS_TICK}
          width={kind === "idr" ? idrAxisWidth : 52}
          stroke={CHART.grid}
          label={{ value: axisTitle, angle: -90, position: valueAxisOrientation === "left" ? "insideLeft" : "insideRight", style: { ...AXIS_TICK, textAnchor: "middle" }, offset: 8 }}
        />
        <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} itemStyle={tooltipItemStyle} cursor={{ stroke: CHART.axis, strokeDasharray: "3 3" }} labelFormatter={(l) => full(String(l))} formatter={(v) => [format(Number(v)), seriesName]} />
        <Area type="monotone" dataKey="value" name={seriesName} stroke={color} strokeWidth={2} fill={`url(#${gradientId})`} activeDot={{ r: 4, strokeWidth: 2, stroke: CHART.surface }} {...animation} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
