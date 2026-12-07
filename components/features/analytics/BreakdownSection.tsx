"use client";

import type { BreakdownRow, CapabilityKey } from "@/lib/api/types";
import { datasetPath } from "@/lib/datasets/routes";
import { useT } from "@/lib/i18n/I18nProvider";
import { BarsChart } from "@/components/charts/BarsChart";
import { DonutChart, sliceColor } from "@/components/charts/DonutChart";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ChartCard } from "@/components/ui/ChartCard";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { Ltr } from "@/components/ui/Ltr";
import { SkeletonTable } from "@/components/ui/Skeleton";
import { UnavailableNotice } from "@/components/ui/UnavailableNotice";
import type { ApiError } from "@/lib/api/errors";

interface BreakdownSectionProps {
  datasetId: string;
  title: string;
  capability: CapabilityKey;
  enabled: boolean;
  rows: BreakdownRow[] | null;
  status: "loading" | "error" | "success";
  error?: ApiError | null;
  onRetry?: () => void;
  chart: "bars" | "donut";
}

/** Outlet / payment breakdown: chart + table, shown only when the capability is on. */
export function BreakdownSection({ datasetId, title, capability, enabled, rows, status, error, onRetry, chart }: BreakdownSectionProps) {
  const { t, fmt } = useT();

  if (!enabled) {
    return (
      <UnavailableNotice
        title={title}
        reason={`${t(`capabilities.items.${capability}.disabled`)} ${t("analytics.mappingHint")}`}
        action={
          <ButtonLink href={datasetPath(datasetId, "mapping")} size="sm" variant="secondary" icon={<Icon name="columns" className="size-4" />}>
            {t("common.goToMapping")}
          </ButtonLink>
        }
      />
    );
  }

  const sorted = rows ? [...rows].sort((a, b) => b.revenue - a.revenue) : [];
  const chartStatus = status === "success" ? (sorted.length ? "success" : "empty") : status;
  const top = sorted[0];
  const bottom = sorted[sorted.length - 1];

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <ChartCard
        title={title}
        status={chartStatus}
        error={error}
        onRetry={onRetry}
        emptyMessage={t("overview.breakdownEmptyTitle")}
        height={Math.max(220, chart === "bars" ? sorted.length * 56 : 240)}
        summary={top && bottom ? t("analytics.summaryBars", { top: top.name, topValue: fmt.idr(top.revenue), bottom: bottom.name, bottomValue: fmt.idr(bottom.revenue) }) : undefined}
      >
        {chart === "bars" ? (
          <BarsChart data={sorted.map((r) => ({ label: r.name, value: r.revenue }))} orientation="rows" kind="idr" seriesName={t("overview.table.revenue")} />
        ) : (
          <DonutChart data={sorted.map((r) => ({ name: r.name, value: r.revenue }))} kind="idr" seriesName={t("overview.table.revenue")} />
        )}
      </ChartCard>

      <Card className="min-w-0 p-4 sm:p-5">
        <h3 className="sr-only">{title}</h3>
        {status === "loading" ? (
          <SkeletonTable rows={4} />
        ) : status === "success" && sorted.length === 0 ? (
          <EmptyState title={t("overview.breakdownEmptyTitle")} description={t("overview.breakdownEmptyBody")} icon="table" className="py-6" />
        ) : (
          <DataTable
            dense
            caption={title}
            captionHidden
            rows={sorted}
            rowKey={(r) => r.name}
            columns={[
              {
                key: "name",
                header: t("overview.table.name"),
                truncate: true,
                cell: (r) => (
                  <span className="inline-flex items-center gap-2">
                    {chart === "donut" && <span className="size-2.5 shrink-0 rounded-full" style={{ background: sliceColor(sorted.indexOf(r)) }} aria-hidden="true" />}
                    <bdi>{r.name}</bdi>
                  </span>
                ),
              },
              { key: "revenue", header: t("overview.table.revenue"), align: "end", cell: (r) => <Ltr>{fmt.idr(r.revenue)}</Ltr> },
              { key: "share", header: t("overview.table.share"), align: "end", cell: (r) => <Ltr>{fmt.percent(r.revenue_share_pct)}</Ltr> },
              { key: "tx", header: t("overview.table.transactions"), align: "end", cell: (r) => <Ltr>{fmt.number(r.transactions)}</Ltr> },
              { key: "aov", header: t("overview.table.aov"), align: "end", cell: (r) => <Ltr>{fmt.idr(r.average_order_value)}</Ltr> },
            ]}
          />
        )}
      </Card>
    </div>
  );
}
