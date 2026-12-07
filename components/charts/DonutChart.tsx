"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { useT } from "@/lib/i18n/I18nProvider";
import { CATEGORICAL } from "@/lib/theme/chart";
import { useChartStyle } from "./useChartStyle";

export interface DonutDatum {
  name: string;
  value: number;
}

/** Colour for the i-th slice; the same order is used by the legend/table next to the chart. */
export const sliceColor = (index: number) => CATEGORICAL[index % CATEGORICAL.length];

export function DonutChart({ data, kind, seriesName }: { data: DonutDatum[]; kind: "idr" | "number"; seriesName: string }) {
  const { fmt } = useT();
  const { tooltipStyle } = useChartStyle();
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" paddingAngle={2} stroke="var(--color-white)" isAnimationActive={false}>
          {data.map((_, i) => (
            <Cell key={i} fill={sliceColor(i)} />
          ))}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} formatter={(v, name) => [kind === "idr" ? fmt.idr(Number(v)) : fmt.number(Number(v)), String(name || seriesName)]} />
      </PieChart>
    </ResponsiveContainer>
  );
}
