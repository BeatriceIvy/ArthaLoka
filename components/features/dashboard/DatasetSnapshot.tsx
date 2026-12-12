"use client";

import { api } from "@/lib/api";
import type { DatasetEntry } from "@/lib/datasets/registry";
import { datasetPath } from "@/lib/datasets/routes";
import { useAsync } from "@/lib/hooks/useAsync";
import { useT } from "@/lib/i18n/I18nProvider";
import { RevenueSparkline } from "@/components/charts/RevenueSparkline";
import { DatasetErrorState, NotProcessedNotice } from "@/components/layout/DatasetErrorState";
import { ButtonLink } from "@/components/ui/Button";
import { ChartCard } from "@/components/ui/ChartCard";
import { Icon } from "@/components/ui/Icon";
import { KpiCard } from "@/components/ui/KpiCard";
import { Ltr } from "@/components/ui/Ltr";

const SPARK_DAYS = 30;

/** Compact KPI strip + daily revenue sparkline for the selected dataset. */
export function DatasetSnapshot({ entry }: { entry: DatasetEntry }) {
  const { t, tn, fmt } = useT();
  const isReady = entry.status === "ready";
  const overview = useAsync(isReady ? `overview:${entry.id}` : null, () => api.getOverview(entry.id));
  const trend = useAsync(isReady ? `trend:${entry.id}:daily` : null, () => api.getTrend(entry.id, "daily"));

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-semibold text-fg">
        {t("dashboard.snapshotTitle", { name: entry.name })}
      </h2>
      {isReady && (
        <ButtonLink href={datasetPath(entry.id, "overview")} variant="ghost" size="sm" icon={<Icon name="arrowRight" directional className="size-4" />}>
          {t("dashboard.viewOverview")}
        </ButtonLink>
      )}
    </div>
  );

  if (!isReady) {
    return (
      <section className="space-y-3">
        {header}
        <NotProcessedNotice datasetId={entry.id} />
      </section>
    );
  }

  if (overview.status === "error") {
    return (
      <section className="space-y-3">
        {header}
        <DatasetErrorState datasetId={entry.id} error={overview.error} onRetry={overview.reload} />
      </section>
    );
  }

  const kpi = overview.status === "success" ? overview.data.kpi : null;
  const range = overview.status === "success" ? overview.data.date_range : null;
  const loading = overview.status !== "success";
  const points =
    trend.status === "success" ? trend.data.trend.slice(-SPARK_DAYS).map((p) => ({ date: p.period, value: p.revenue })) : [];
  const max = points.reduce<(typeof points)[number] | null>((m, p) => (!m || p.value > m.value ? p : m), null);
  const min = points.reduce<(typeof points)[number] | null>((m, p) => (!m || p.value < m.value ? p : m), null);

  return (
    <section className="space-y-3" aria-label={t("dashboard.snapshotTitle", { name: entry.name })}>
      {header}
      <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={t("kpi.revenue")}
          icon="chart"
          loading={loading}
          value={kpi ? fmt.idr(kpi.total_revenue) : null}
          count={kpi ? { to: kpi.total_revenue, format: (n) => fmt.idr(n) } : undefined}
          hint={range ? <Ltr>{t("common.dateRange", { start: fmt.date(range.start), end: fmt.date(range.end) })}</Ltr> : undefined}
        />
        <KpiCard label={t("kpi.transactions")} icon="table" loading={loading} value={kpi ? fmt.number(kpi.total_transactions) : null}
          count={kpi ? { to: kpi.total_transactions, format: (n) => fmt.number(Math.round(n)) } : undefined} />
        <KpiCard label={t("kpi.aov")} icon="box" loading={loading} value={kpi ? fmt.idr(kpi.average_order_value) : null}
          count={kpi ? { to: kpi.average_order_value, format: (n) => fmt.idr(n) } : undefined} />
        <KpiCard
          label={t("kpi.growth")}
          icon="trend"
          loading={loading}
          value={kpi && kpi.last_30d_growth_pct !== null ? fmt.percent(kpi.last_30d_growth_pct, { decimals: 2, signed: true }) : null}
          unavailableReason={t("kpi.growthUnavailable")}
        />
      </div>
      <ChartCard
        title={t("charts.revenueSparkTitle")}
        subtitle={tn("charts.revenueSparkSubtitle", points.length || SPARK_DAYS)}
        status={trend.status === "success" ? (points.length ? "success" : "empty") : trend.status === "error" ? "error" : "loading"}
        error={trend.status === "error" ? trend.error : null}
        onRetry={trend.reload}
        height={140}
        summary={
          max && min && points.length
            ? t("charts.revenueSparkSummary", {
                start: fmt.date(points[0].date),
                end: fmt.date(points[points.length - 1].date),
                max: fmt.idr(max.value),
                maxDate: fmt.date(max.date),
                min: fmt.idr(min.value),
                minDate: fmt.date(min.date),
              })
            : undefined
        }
      >
        <RevenueSparkline data={points} />
      </ChartCard>
    </section>
  );
}
