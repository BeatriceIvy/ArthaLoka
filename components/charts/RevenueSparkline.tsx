"use client";

import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useT } from "@/lib/i18n/I18nProvider";
import { CHART } from "@/lib/theme/chart";
import { useChartStyle } from "./useChartStyle";

export interface SparkPoint {
  date: string;
  value: number;
}

/** Compact revenue area chart (dashboard strip). Time runs left→right in every language. */
export function RevenueSparkline({ data }: { data: SparkPoint[] }) {
  const { fmt, dir } = useT();
  const { tooltipStyle, tooltipLabelStyle, tooltipItemStyle, animation } = useChartStyle();
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 4 }}>
        <defs>
          <linearGradient id="spark-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CHART.primary} stopOpacity={0.22} />
            <stop offset="100%" stopColor={CHART.primary} stopOpacity={0} />
          </linearGradient>
        </defs>
        <XAxis dataKey="date" hide />
        <YAxis hide domain={["auto", "auto"]} orientation={dir === "rtl" ? "right" : "left"} />
        <Tooltip
          cursor={{ stroke: CHART.axis, strokeDasharray: "3 3" }}
          contentStyle={tooltipStyle}
          labelStyle={tooltipLabelStyle}
          itemStyle={tooltipItemStyle}
          labelFormatter={(label) => fmt.date(String(label))}
          formatter={(value) => [fmt.idr(Number(value)), ""]}
          separator=""
        />
        <Area type="monotone" dataKey="value" stroke={CHART.primary} strokeWidth={2} fill="url(#spark-fill)" activeDot={{ r: 3.5, strokeWidth: 2, stroke: CHART.surface }} {...animation} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
