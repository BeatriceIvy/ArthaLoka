"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import type { Capabilities } from "@/lib/api/types";
import { useAsync } from "@/lib/hooks/useAsync";
import { useT } from "@/lib/i18n/I18nProvider";
import { ForecastChart } from "@/components/charts/ForecastChart";
import { BackendNote, BackendText } from "@/components/ui/BackendText";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ChartCard } from "@/components/ui/ChartCard";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { DatasetErrorState } from "@/components/layout/DatasetErrorState";
import { Icon } from "@/components/ui/Icon";
import { KpiCard } from "@/components/ui/KpiCard";
import { Segmented } from "@/components/ui/Segmented";
import { SkeletonCards } from "@/components/ui/Skeleton";
import { UnavailableNotice } from "@/components/ui/UnavailableNotice";
import { CHART } from "@/lib/theme/chart";
import { DatasetGate } from "./DatasetGate";

const HORIZONS = [7, 30] as const;
type Horizon = (typeof HORIZONS)[number];

export function ForecastView({ datasetId }: { datasetId: string }) {
  const { t, tn } = useT();
  const [horizon, setHorizon] = useState<Horizon>(30);
  return (
    <DatasetGate
      datasetId={datasetId}
      title={t("forecast.title")}
      description={t("forecast.description")}
      actions={<Segmented label={t("forecast.horizon")} value={horizon} onChange={setHorizon} options={HORIZONS.map((h) => ({ value: h, label: tn("common.days", h) }))} />}
    >
      {(caps) => <ForecastBody datasetId={datasetId} caps={caps} horizon={horizon} />}
    </DatasetGate>
  );
}

function ForecastBody({ datasetId, caps, horizon }: { datasetId: string; caps: Capabilities; horizon: Horizon }) {
  const { t, tn, fmt } = useT();
  const forecast = useAsync(caps.forecasting ? `forecast:${datasetId}:${horizon}` : null, () => api.getForecast(datasetId, horizon));

  const unavailable = (detail?: string) => (
    <UnavailableNotice
      title={t("forecast.unavailableTitle")}
      reason={
        detail ? (
          <>
            <BackendText>{detail}</BackendText> <BackendNote className="mt-1" />
          </>
        ) : (
          t("forecast.unavailableBody")
        )
      }
      action={
        <ButtonLink href="/import" size="sm" variant="secondary" icon={<Icon name="upload" className="size-4" />}>
          {t("common.uploadDataset")}
        </ButtonLink>
      }
    />
  );

  if (!caps.forecasting) return <div className="space-y-5">{unavailable()}<Disclaimer /></div>;
  if (forecast.status === "error" && forecast.error.kind === "http" && forecast.error.status === 400) {
    return <div className="space-y-5">{unavailable(forecast.error.message)}<Disclaimer /></div>;
  }

  const data = forecast.status === "success" ? forecast.data : null;
  const loading = forecast.status === "loading";
  const info = data?.model_info;
  const days = tn("common.days", horizon);
  const first = data?.forecast[0];
  const last = data?.forecast[data.forecast.length - 1];

  return (
    <div className="space-y-6">
      {forecast.status === "error" && <DatasetErrorState datasetId={datasetId} error={forecast.error} onRetry={forecast.reload} />}

      {loading ? (
        <SkeletonCards />
      ) : (
        <section aria-label={t("forecast.title")} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label={t("forecast.projected")}
            icon="trend"
            value={data ? fmt.idr(data.projected_total_revenue) : null}
            hint={t("forecast.projectedHint", { days })}
            className="sm:col-span-2 xl:col-span-1"
          />
          <KpiCard label={t("forecast.algorithm")} icon="sparkle" value={info ? info.algorithm : null} wrap />
          <KpiCard label={t("forecast.trainingDays")} icon="calendar" value={info ? fmt.number(info.training_days) : null} />
          <div className="grid grid-cols-2 gap-3 sm:col-span-2 xl:col-span-4 xl:grid-cols-2">
            <KpiCard label={t("forecast.mae")} icon="chart" value={info ? fmt.idr(info.validation_mae) : null} hint={t("forecast.maeHelp")} />
            <KpiCard
              label={t("forecast.mape")}
              icon="chart"
              value={info && info.validation_mape_pct !== null ? fmt.percent(info.validation_mape_pct, { decimals: 2 }) : null}
              unavailableReason={t("forecast.mapeUnavailable")}
            />
          </div>
        </section>
      )}

      <ChartCard
        title={t("forecast.chartTitle")}
        subtitle={t("forecast.chartSubtitle", { days })}
        status={data ? (data.forecast.length ? "success" : "empty") : forecast.status === "error" ? "error" : "loading"}
        error={forecast.status === "error" ? forecast.error : null}
        onRetry={forecast.reload}
        height={340}
        legend={[
          { label: t("forecast.actual"), color: CHART.primary, variant: "solid" },
          { label: t("forecast.predicted"), color: CHART.forecast, variant: "dashed" },
          { label: t("forecast.band"), color: CHART.forecastBand, variant: "band" },
        ]}
        summary={
          data && first && last && data.recent_history.length
            ? t("forecast.chartSummary", {
                start: fmt.date(data.recent_history[0].date),
                end: fmt.date(data.recent_history[data.recent_history.length - 1].date),
                fstart: fmt.date(first.date),
                fend: fmt.date(last.date),
                total: fmt.idr(data.projected_total_revenue),
              })
            : undefined
        }
      >
        {data && <ForecastChart data={data} />}
      </ChartCard>

      <Card as="section" aria-labelledby="how-to-read">
        <CardHeader id="how-to-read" title={t("forecast.howTitle")} />
        <CardBody>
          <ul className="space-y-2 text-sm text-slate-700">
            {(["forecast.how1", "forecast.how2", "forecast.how3"] as const).map((key) => (
              <li key={key} className="flex gap-2">
                <Icon name="info" className="mt-0.5 size-4 text-nila-600" />
                {t(key)}
              </li>
            ))}
          </ul>
        </CardBody>
      </Card>

      <Disclaimer />
    </div>
  );
}
