"use client";

import type { ReactNode } from "react";
import type { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n/I18nProvider";
import { Card } from "./Card";
import { EmptyState } from "./EmptyState";
import { ErrorState } from "./ErrorState";
import { Skeleton } from "./Skeleton";

export interface LegendItem {
  label: string;
  /** CSS colour (use chart tokens, e.g. var(--color-series-1)). */
  color: string;
  variant?: "solid" | "dashed" | "band";
}

interface ChartCardProps {
  title: string;
  subtitle?: ReactNode;
  legend?: LegendItem[];
  /** Text alternative describing what the chart shows (shown under the chart). */
  summary?: ReactNode;
  status: "loading" | "error" | "empty" | "success";
  error?: ApiError | null;
  onRetry?: () => void;
  emptyMessage?: string;
  actions?: ReactNode;
  /** Chart height in px (loading skeleton uses the same height). */
  height?: number;
  className?: string;
  children?: ReactNode;
}

/** Frame for every chart: title, legend, state handling and a text summary. */
export function ChartCard({
  title,
  subtitle,
  legend,
  summary,
  status,
  error,
  onRetry,
  emptyMessage,
  actions,
  height = 260,
  className,
  children,
}: ChartCardProps) {
  const { t } = useT();
  return (
    <Card as="section" className={cn("flex min-w-0 flex-col", className)}>
      <figure className="m-0 flex flex-1 flex-col">
        <div className="flex flex-wrap items-start justify-between gap-2 px-4 pt-4 sm:px-5 sm:pt-5">
          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-tight text-fg">{title}</h2>
            {subtitle && <p className="mt-0.5 text-meta text-fg-subtle">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        {legend && legend.length > 0 && status === "success" && (
          <ul className="flex flex-wrap gap-x-4 gap-y-1 px-4 pt-3 text-xs text-fg-muted sm:px-5" aria-hidden="true">
            {legend.map((item) => (
              <li key={item.label} className="flex items-center gap-1.5">
                <LegendSwatch item={item} />
                {item.label}
              </li>
            ))}
          </ul>
        )}
        <div className="flex-1 px-2 pt-3 pb-2 sm:px-3">
          {status === "loading" && (
            <div role="status" aria-live="polite" className="px-2">
              <span className="sr-only">{t("common.loading")}</span>
              <div style={{ height }} className="flex items-end gap-2 border-b border-line-soft">
                {[40, 65, 50, 80, 60, 90, 70, 55, 75, 85].map((h, i) => (
                  <Skeleton key={i} className="flex-1 rounded-b-none" style={{ height: `${h}%` }} />
                ))}
              </div>
            </div>
          )}
          {status === "error" && error && (
            <div className="px-2 pb-2">
              <ErrorState error={error} onRetry={onRetry} compact />
            </div>
          )}
          {status === "empty" && <EmptyState title={emptyMessage ?? t("charts.noData")} icon="chart" className="py-8" />}
          {status === "success" && (
            <div role="img" aria-label={title} style={{ height }} className="w-full animate-fade" dir="ltr">
              {children}
            </div>
          )}
        </div>
        {summary && status === "success" && (
          <figcaption className="border-t border-line-soft px-4 py-3 text-xs leading-relaxed text-fg-muted sm:px-5">
            <span className="sr-only">{t("charts.summaryLabel")}: </span>
            {summary}
          </figcaption>
        )}
      </figure>
    </Card>
  );
}

function LegendSwatch({ item }: { item: LegendItem }) {
  if (item.variant === "band") {
    return <span className="inline-block h-2.5 w-4 rounded-sm opacity-25" style={{ background: item.color }} />;
  }
  return (
    <span
      className="inline-block w-4 border-t-2"
      style={{ borderColor: item.color, borderStyle: item.variant === "dashed" ? "dashed" : "solid" }}
    />
  );
}
