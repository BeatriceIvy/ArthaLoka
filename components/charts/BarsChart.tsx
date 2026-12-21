"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useT } from "@/lib/i18n/I18nProvider";
import { AXIS_TICK, CHART } from "@/lib/theme/chart";
import { truncateLabel, useChartStyle } from "./useChartStyle";

export interface BarDatum {
  label: string;
  value: number;
}

interface BarsChartProps {
  data: BarDatum[];
  /** `rows` = horizontal bars with category names on the side (long labels). `columns` = vertical bars. */
  orientation: "rows" | "columns";
  kind: "idr" | "number";
  seriesName: string;
  color?: string;
}

export function BarsChart({ data, orientation, kind, seriesName, color = CHART.primary }: BarsChartProps) {
  const { fmt } = useT();
  const { tooltipStyle, tooltipLabelStyle, tooltipItemStyle, animation, valueAxisOrientation, idrAxisWidth } = useChartStyle();
  const format = (v: number) => (kind === "idr" ? fmt.idr(v) : fmt.number(v));
  const tickValue = (v: number) => (kind === "idr" ? fmt.idrCompact(v) : fmt.compact(v));

  if (orientation === "rows") {
    return (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 4 }}>
          <CartesianGrid stroke={CHART.grid} strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" tickFormatter={tickValue} tick={AXIS_TICK} stroke={CHART.grid} />
          <YAxis type="category" dataKey="label" width={150} tick={AXIS_TICK} tickFormatter={(v: string) => truncateLabel(v)} stroke={CHART.grid} interval={0} />
          <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} itemStyle={tooltipItemStyle} formatter={(v) => [format(Number(v)), seriesName]} cursor={{ fill: CHART.cursor }} />
          <Bar dataKey="value" name={seriesName} fill={color} radius={[0, 4, 4, 0]} maxBarSize={36} {...animation} />
        </BarChart>
      </ResponsiveContainer>
    );
  }
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 4 }}>
        <CartesianGrid stroke={CHART.grid} strokeDasharray="3 3" vertical={false} />
        {/* Few bars (weekdays): label each one. Many bars (hours): evenly spaced labels, so they never overlap. */}
        <XAxis
          dataKey="label"
          tick={AXIS_TICK}
          stroke={CHART.grid}
          interval={data.length > 7 ? "equidistantPreserveStart" : 0}
          minTickGap={8}
          tickFormatter={(v: string) => truncateLabel(v, 10)}
        />
        <YAxis orientation={valueAxisOrientation} tickFormatter={tickValue} tick={AXIS_TICK} width={kind === "idr" ? idrAxisWidth : 52} stroke={CHART.grid} />
        <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} itemStyle={tooltipItemStyle} formatter={(v) => [format(Number(v)), seriesName]} cursor={{ fill: CHART.cursor }} />
        <Bar dataKey="value" name={seriesName} fill={color} radius={[4, 4, 0, 0]} maxBarSize={36} {...animation} />
      </BarChart>
    </ResponsiveContainer>
  );
}
