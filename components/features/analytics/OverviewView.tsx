"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import type { Capabilities, Granularity } from "@/lib/api/types";
import { datasetPath } from "@/lib/datasets/routes";
import { useAsync } from "@/lib/hooks/useAsync";
import { useT } from "@/lib/i18n/I18nProvider";
import { BarsChart } from "@/components/charts/BarsChart";
import { TrendChart } from "@/components/charts/TrendChart";
import { DatasetErrorState } from "@/components/layout/DatasetErrorState";
import { ButtonLink } from "@/components/ui/Button";
import { ChartCard } from "@/components/ui/ChartCard";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { KpiCard } from "@/components/ui/KpiCard";
import { Ltr } from "@/components/ui/Ltr";
import { Segmented } from "@/components/ui/Segmented";
import { UnavailableNotice } from "@/components/ui/UnavailableNotice";
import { CHART } from "@/lib/theme/chart";
import { BreakdownSection } from "./BreakdownSection";
import { DatasetGate } from "./DatasetGate";
import { ExportExcelButton } from "./ExportExcelButton";

const GRANULARITIES: Granularity[] = ["daily", "weekly", "monthly"];

export function OverviewView({ datasetId }: { datasetId: string }) {
  const { t } = useT();
  return (
    <DatasetGate
      datasetId={datasetId}
      title={t("overview.title")}
      description={t("overview.description")}
      actions={<ExportExcelButton datasetId={datasetId} />}
    >
      {(caps) => <OverviewBody datasetId={datasetId} caps={caps} />}
    </DatasetGate>
  );
}

function OverviewBody({ datasetId, caps }: { datasetId: string; caps: Capabilities }) {
  const { t, tn, fmt } = useT();
  const [granularity, setGranularity] = useState<Granularity>("daily");
  const overview = useAsync(`overview:${datasetId}`, () => api.getOverview(datasetId));
  const trend = useAsync(caps.sales_trend ? `trend:${datasetId}:${granularity}` : null, () => api.getTrend(datasetId, granularity));
  const breakdown = useAsync(caps.outlet_comparison || caps.payment_analysis ? `breakdown:${datasetId}` : null, () => api.getBreakdown(datasetId));

  const loading = overview.status === "loading";
  const kpi = overview.status === "success" ? overview.data.kpi : null;
  const range = overview.status === "success" ? overview.data.date_range : null;
  const tr = trend.status === "success" ? trend.data : null;

  const trendStatus = trend.status === "success" ? (trend.data.trend.length ? "success" : "empty") : trend.status === "error" ? "error" : "loading";
  const trendError = trend.status === "error" ? trend.error : null;
  const revenueSeries = tr?.trend.map((p) => ({ period: p.period, value: p.revenue })) ?? [];
  const txSeries = tr?.trend.map((p) => ({ period: p.period, value: p.transactions })) ?? [];
  const maxPoint = revenueSeries.reduce<(typeof revenueSeries)[number] | null>((m, p) => (!m || p.value > m.value ? p : m), null);
  const minPoint = revenueSeries.reduce<(typeof revenueSeries)[number] | null>((m, p) => (!m || p.value < m.value ? p : m), null);
  const dow = tr?.by_day_of_week.map((d) => ({ label: fmt.weekday(d.day_index, "short"), value: d.revenue })) ?? [];
  const hours = tr?.peak_hours.map((h) => ({ label: h.label, value: h.revenue })) ?? [];
  const bestDow = dow.reduce<(typeof dow)[number] | null>((m, p) => (!m || p.value > m.value ? p : m), null);
  const worstDow = dow.reduce<(typeof dow)[number] | null>((m, p) => (!m || p.value < m.value ? p : m), null);
  const bestHour = hours.reduce<(typeof hours)[number] | null>((m, p) => (!m || p.value > m.value ? p : m), null);
  const worstHour = hours.reduce<(typeof hours)[number] | null>((m, p) => (!m || p.value < m.value ? p : m), null);

  const granularityControl = (
    <Segmented
      label={t("analytics.granularity.label")}
      value={granularity}
      onChange={setGranularity}
      options={GRANULARITIES.map((g) => ({ value: g, label: t(`analytics.granularity.${g}`) }))}
    />
  );

  // The dataset no longer exists on the server (stale local entry): show one clear state instead of per-chart errors.
  if (overview.status === "error" && overview.error.isNotFound) {
    return <DatasetErrorState datasetId={datasetId} error={overview.error} />;
  }

  return (
    <div className="stagger space-y-6">
      {overview.status === "error" && <ErrorState error={overview.error} onRetry={overview.reload} />}

      {range && (
        <p className="inline-flex flex-wrap items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-sm text-fg-muted ring-1 ring-line">
          <Icon name="calendar" className="size-4 text-primary-text" />
          <Ltr>{t("analytics.dataRange", { range: t("common.dateRange", { start: fmt.date(range.start), end: fmt.date(range.end) }) })}</Ltr>
          <span className="text-fg-subtle">· {tn("analytics.activeDays", range.active_days)}</span>
        </p>
      )}

      {overview.status !== "error" && (
      <section aria-label={t("overview.title")} className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={t("kpi.revenue")} icon="chart" loading={loading} value={kpi ? fmt.idr(kpi.total_revenue) : null}
          count={kpi ? { to: kpi.total_revenue, format: (n) => fmt.idr(n) } : undefined} />
        <KpiCard
          label={t("overview.netSales")}
          icon="chart"
          loading={loading}
          value={kpi && kpi.total_net_sales !== null ? fmt.idr(kpi.total_net_sales) : null}
          count={kpi && kpi.total_net_sales !== null ? { to: kpi.total_net_sales, format: (n) => fmt.idr(n) } : undefined}
          unavailableReason={t("overview.netSalesUnavailable")}
        />
        <KpiCard label={t("kpi.transactions")} icon="table" loading={loading} value={kpi ? fmt.number(kpi.total_transactions) : null}
          count={kpi ? { to: kpi.total_transactions, format: (n) => fmt.number(Math.round(n)) } : undefined} />
        <KpiCard
          label={t("overview.items")}
          icon="box"
          loading={loading}
          value={kpi && kpi.total_items !== null ? fmt.number(kpi.total_items) : null}
          count={kpi && kpi.total_items !== null ? { to: kpi.total_items, format: (n) => fmt.number(Math.round(n)) } : undefined}
          unavailableReason={t("overview.itemsUnavailable")}
        />
        <KpiCard label={t("kpi.aov")} icon="box" loading={loading} value={kpi ? fmt.idr(kpi.average_order_value) : null}
          count={kpi ? { to: kpi.average_order_value, format: (n) => fmt.idr(n) } : undefined} />
        <KpiCard label={t("kpi.dailyRevenue")} icon="calendar" loading={loading} value={kpi ? fmt.idr(kpi.average_daily_revenue) : null}
          count={kpi ? { to: kpi.average_daily_revenue, format: (n) => fmt.idr(n) } : undefined} />
        <KpiCard
          label={t("kpi.growth")}
          icon="trend"
          loading={loading}
          value={kpi && kpi.last_30d_growth_pct !== null ? fmt.percent(kpi.last_30d_growth_pct, { decimals: 2, signed: true }) : null}
          unavailableReason={t("kpi.growthUnavailable")}
        />
      </section>
      )}

      {!caps.sales_trend ? (
        <UnavailableNotice
          title={t("overview.trendTitle")}
          reason={t("overview.trendUnavailable")}
          action={
            <ButtonLink href={datasetPath(datasetId, "mapping")} size="sm" variant="secondary">
              {t("common.goToMapping")}
            </ButtonLink>
          }
        />
      ) : (
        <>
          <ChartCard
            title={t("overview.trendTitle")}
            subtitle={t(`analytics.granularity.${granularity}`)}
            actions={granularityControl}
            status={trendStatus}
            error={trendError}
            onRetry={trend.reload}
            height={300}
            summary={
              maxPoint && minPoint
                ? t("analytics.summaryTrend", {
                    count: fmt.number(revenueSeries.length),
                    start: fmt.date(revenueSeries[0].period),
                    end: fmt.date(revenueSeries[revenueSeries.length - 1].period),
                    max: fmt.idr(maxPoint.value),
                    maxDate: fmt.date(maxPoint.period),
                    min: fmt.idr(minPoint.value),
                    minDate: fmt.date(minPoint.period),
                  })
                : undefined
            }
          >
            <TrendChart data={revenueSeries} granularity={granularity} kind="idr" seriesName={t("overview.revenueSeries")} axisTitle={t("charts.revenueAxis")} />
          </ChartCard>

          <ChartCard
            title={t("overview.txTrendTitle")}
            subtitle={t(`analytics.granularity.${granularity}`)}
            status={trendStatus}
            error={trendError}
            onRetry={trend.reload}
            height={240}
            summary={txSeries.length ? t("overview.txSummary", { min: fmt.number(Math.min(...txSeries.map((p) => p.value))), max: fmt.number(Math.max(...txSeries.map((p) => p.value))) }) : undefined}
          >
            <TrendChart data={txSeries} granularity={granularity} kind="number" seriesName={t("overview.transactionsSeries")} color={CHART.series3} axisTitle={t("overview.transactionsSeries")} />
          </ChartCard>

          <div className="grid gap-5 xl:grid-cols-2">
            <ChartCard
              title={t("overview.dowTitle")}
              status={trendStatus === "success" ? (dow.length ? "success" : "empty") : trendStatus}
              error={trendError}
              onRetry={trend.reload}
              height={240}
              summary={bestDow && worstDow ? t("analytics.summaryBars", { top: bestDow.label, topValue: fmt.idr(bestDow.value), bottom: worstDow.label, bottomValue: fmt.idr(worstDow.value) }) : undefined}
            >
              <BarsChart data={dow} orientation="columns" kind="idr" seriesName={t("overview.revenueSeries")} />
            </ChartCard>
            <ChartCard
              title={t("overview.hoursTitle")}
              status={trendStatus === "success" ? (hours.length ? "success" : "empty") : trendStatus}
              error={trendError}
              onRetry={trend.reload}
              height={240}
              summary={bestHour && worstHour ? t("analytics.summaryBars", { top: bestHour.label, topValue: fmt.idr(bestHour.value), bottom: worstHour.label, bottomValue: fmt.idr(worstHour.value) }) : undefined}
            >
              <BarsChart data={hours} orientation="columns" kind="idr" seriesName={t("overview.revenueSeries")} color={CHART.series3} />
            </ChartCard>
          </div>
        </>
      )}

      <BreakdownSection
        datasetId={datasetId}
        title={t("overview.outletTitle")}
        capability="outlet_comparison"
        enabled={caps.outlet_comparison}
        rows={breakdown.status === "success" ? breakdown.data.by_outlet : null}
        status={breakdown.status === "success" ? "success" : breakdown.status === "error" ? "error" : "loading"}
        error={breakdown.status === "error" ? breakdown.error : null}
        onRetry={breakdown.reload}
        chart="bars"
      />
      <BreakdownSection
        datasetId={datasetId}
        title={t("overview.paymentTitle")}
        capability="payment_analysis"
        enabled={caps.payment_analysis}
        rows={breakdown.status === "success" ? breakdown.data.by_payment_method : null}
        status={breakdown.status === "success" ? "success" : breakdown.status === "error" ? "error" : "loading"}
        error={breakdown.status === "error" ? breakdown.error : null}
        onRetry={breakdown.reload}
        chart="donut"
      />
    </div>
  );
}
