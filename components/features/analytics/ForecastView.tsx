"use client";

import { useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import type { Capabilities, ForecastModelInfo, ForecastModelRow, ForecastRequest } from "@/lib/api/types";
import { DASH } from "@/lib/format";
import { useAsync } from "@/lib/hooks/useAsync";
import { useT } from "@/lib/i18n/I18nProvider";
import type { Translator } from "@/lib/i18n/translate";
import { ForecastChart } from "@/components/charts/ForecastChart";
import { Badge } from "@/components/ui/Badge";
import { BackendNote, BackendText } from "@/components/ui/BackendText";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ChartCard } from "@/components/ui/ChartCard";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { DatasetErrorState } from "@/components/layout/DatasetErrorState";
import { TextInput } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { KpiCard } from "@/components/ui/KpiCard";
import { Ltr } from "@/components/ui/Ltr";
import { Segmented } from "@/components/ui/Segmented";
import { SkeletonCards } from "@/components/ui/Skeleton";
import { UnavailableNotice } from "@/components/ui/UnavailableNotice";
import { CHART } from "@/lib/theme/chart";
import { DatasetGate } from "./DatasetGate";

/** Preset horizons; any other length (1–730 days) is reachable through the date picker. */
const PRESETS = [7, 30, 90, 180, 365] as const;
const MAX_HORIZON_DAYS = 730;
/** The model was validated on ~28-day horizons; beyond this the page warns the user. */
const RELIABLE_HORIZON_DAYS = 30;

type Mode = { kind: "days"; days: number } | { kind: "date"; date: string };

const MODEL_KEYS = [
  "weekday_profile",
  "level_weekday",
  "ridge_no_month",
  "ridge",
  "elastic_net",
  "trend_random_forest",
  "trend_gradient_boosting",
] as const;
type ModelKey = (typeof MODEL_KEYS)[number];

function modelName(t: Translator["t"], key: string | undefined, fallback: string): string {
  return key && (MODEL_KEYS as readonly string[]).includes(key) ? t(`forecast.models.${key as ModelKey}`) : fallback;
}

/** `alpha=1, l1_ratio=0.5` from sklearn's `elasticnet__alpha`-style parameter names. */
function paramsText(params: Record<string, number | string | null> | undefined): string {
  if (!params) return "";
  return Object.entries(params)
    .map(([key, value]) => `${key.split("__").pop()}=${value ?? "all"}`)
    .join(", ");
}

function addDays(isoDay: string, days: number): string {
  return new Date(Date.parse(`${isoDay}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

export function ForecastView({ datasetId }: { datasetId: string }) {
  const { t } = useT();
  const [mode, setMode] = useState<Mode>({ kind: "days", days: 30 });
  return (
    <DatasetGate datasetId={datasetId} title={t("forecast.title")} description={t("forecast.description")}>
      {(caps) => <ForecastBody datasetId={datasetId} caps={caps} mode={mode} onModeChange={setMode} />}
    </DatasetGate>
  );
}

function ForecastControls({ mode, onChange, lastDay }: { mode: Mode; onChange: (mode: Mode) => void; lastDay: string | null }) {
  const { t, tn, fmt } = useT();
  const [dateError, setDateError] = useState<string | null>(null);
  const min = lastDay ? addDays(lastDay, 1) : undefined;
  const max = lastDay ? addDays(lastDay, MAX_HORIZON_DAYS) : undefined;

  const pickDate = (value: string) => {
    if (!value) return; // still typing
    if (min && max && (value < min || value > max)) {
      setDateError(t("forecast.dateOutOfRange", { min: fmt.date(min), max: fmt.date(max) }));
      return;
    }
    setDateError(null);
    onChange({ kind: "date", date: value });
  };

  return (
    <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-fg-muted">{t("forecast.horizon")}</p>
        <Segmented
          label={t("forecast.horizon")}
          value={mode.kind === "days" ? mode.days : 0}
          onChange={(days) => {
            setDateError(null);
            onChange({ kind: "days", days });
          }}
          options={PRESETS.map((days) => ({ value: days as number, label: tn("common.days", days) }))}
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="forecast-until" className="block text-xs font-medium text-fg-muted">
          {t("forecast.customDate")}
        </label>
        <TextInput
          id="forecast-until"
          type="date"
          dir="ltr"
          className="h-8 w-44 text-xs"
          min={min}
          max={max}
          value={mode.kind === "date" ? mode.date : ""}
          onChange={(event) => pickDate(event.target.value)}
          invalid={Boolean(dateError)}
          aria-describedby="forecast-until-note"
        />
        <p id="forecast-until-note" className={dateError ? "text-xs font-medium text-danger" : "text-xs text-fg-subtle"}>
          {dateError ?? (min && max ? t("forecast.customDateHint", { min: fmt.date(min), max: fmt.date(max) }) : null)}
        </p>
      </div>
    </div>
  );
}

function ForecastBody({ datasetId, caps, mode, onModeChange }: { datasetId: string; caps: Capabilities; mode: Mode; onModeChange: (mode: Mode) => void }) {
  const { t, tn, fmt } = useT();
  const request: ForecastRequest = mode.kind === "days" ? { horizonDays: mode.days } : { targetDate: mode.date };
  const forecast = useAsync(caps.forecasting ? `forecast:${datasetId}:${mode.kind === "days" ? mode.days : mode.date}` : null, () =>
    api.getForecast(datasetId, request),
  );
  // Last day of data bounds the date picker. Shared with the sidebar/gate, so usually no extra request.
  const overview = useAsync(caps.forecasting ? `overview:${datasetId}` : null, () => api.getOverview(datasetId));
  const lastDay = overview.status === "success" ? overview.data.date_range.end.slice(0, 10) : null;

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

  const data = forecast.status === "success" ? forecast.data : null;
  const loading = forecast.status === "loading";
  const badRequest = forecast.status === "error" && forecast.error.kind === "http" && forecast.error.status === 400;
  const info = data?.model_info;
  const granularity = data?.granularity ?? "daily";
  const horizon = data?.horizon_days ?? (mode.kind === "days" ? mode.days : null);
  const days = horizon === null ? "" : tn("common.days", horizon);
  const first = data?.forecast[0];
  const last = data?.forecast[data.forecast.length - 1];
  const periodStart = data ? (data.last_historical_date ? addDays(data.last_historical_date, 1) : first?.date) : undefined;
  const periodEnd = data ? (data.target_end_date ?? last?.date) : undefined;

  const idr = (value: number | null | undefined) => (value === null || value === undefined ? null : fmt.idr(value));
  const pct = (value: number | null | undefined) => (value === null || value === undefined ? null : fmt.percent(value, { decimals: 2 }));
  const algorithm = info ? modelName(t, info.best_model, info.algorithm) : null;
  const subtitleKey =
    granularity === "weekly" ? "forecast.chartSubtitleWeekly" : granularity === "monthly" ? "forecast.chartSubtitleMonthly" : "forecast.chartSubtitle";

  return (
    <div className="stagger space-y-6">
      <ForecastControls mode={mode} onChange={onModeChange} lastDay={lastDay} />

      {forecast.status === "error" && !badRequest && <DatasetErrorState datasetId={datasetId} error={forecast.error} onRetry={forecast.reload} />}
      {badRequest && unavailable(forecast.error.message)}

      {!badRequest && (
        <>
          {data && data.horizon_days > RELIABLE_HORIZON_DAYS && (
            <Note tone="warn" icon="alert">
              {t("forecast.longHorizonWarning")}
            </Note>
          )}

          {loading ? (
            <SkeletonCards />
          ) : (
            <section aria-label={t("forecast.title")} className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <KpiCard
                label={t("forecast.projected")}
                icon="trend"
                value={data ? fmt.idr(data.projected_total_revenue) : null}
                hint={
                  <>
                    {days && t("forecast.projectedHint", { days })}
                    {periodStart && periodEnd && (
                      <>
                        <br />
                        <Ltr>{t("common.dateRange", { start: fmt.date(periodStart), end: fmt.date(periodEnd) })}</Ltr>
                      </>
                    )}
                  </>
                }
                className="sm:col-span-2 xl:col-span-1"
              />
              <KpiCard
                label={t("forecast.algorithm")}
                icon="sparkle"
                value={algorithm}
                wrap
                hint={
                  info?.grid_search ? (
                    <span className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="primary">{t("forecast.gridSearchBadge")}</Badge>
                      <Ltr className="font-mono text-xs">{paramsText(info.best_params)}</Ltr>
                    </span>
                  ) : undefined
                }
              />
              <KpiCard label={t("forecast.trainingDays")} icon="calendar" value={info ? fmt.number(info.training_days) : null} />
              <KpiCard
                label={t("forecast.cvMae")}
                icon="chart"
                value={idr(info?.cv_mae)}
                hint={info?.cv_folds ? t("forecast.cvMaeHelp", { folds: info.cv_folds }) : undefined}
                unavailableReason={t("forecast.noValidation")}
              />
              <div className="grid grid-cols-1 gap-3 sm:col-span-2 sm:grid-cols-3 xl:col-span-4">
                <KpiCard
                  label={t("forecast.mae")}
                  icon="chart"
                  value={idr(info?.validation_mae)}
                  hint={info?.holdout_days ? t("forecast.holdoutHint", { days: info.holdout_days }) : t("forecast.maeHelp")}
                  unavailableReason={t("forecast.noValidation")}
                />
                <KpiCard label={t("forecast.mape")} icon="chart" value={pct(info?.validation_mape_pct)} unavailableReason={t("forecast.mapeUnavailable")} />
                <KpiCard
                  label={t("forecast.wape")}
                  icon="chart"
                  value={pct(info?.validation_wape_pct)}
                  hint={t("forecast.wapeHelp")}
                  unavailableReason={t("forecast.noValidation")}
                />
              </div>
            </section>
          )}

          <ChartCard
            title={t("forecast.chartTitle")}
            subtitle={t(subtitleKey, { days })}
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
                    // Weekly/monthly points are labelled by bucket, so use the real boundary dates.
                    start: fmt.date(data.recent_history[0].date),
                    end: fmt.date(data.last_historical_date ?? data.recent_history[data.recent_history.length - 1].date),
                    fstart: fmt.date(periodStart ?? first.date),
                    fend: fmt.date(periodEnd ?? last.date),
                    total: fmt.idr(data.projected_total_revenue),
                  })
                : undefined
            }
          >
            {data && <ForecastChart data={data} />}
          </ChartCard>

          {data && granularity !== "daily" && (
            <Note tone="info" icon="info">
              {t(granularity === "weekly" ? "forecast.granularityWeekly" : "forecast.granularityMonthly")}
            </Note>
          )}

          {info && <ModelSection info={info} />}
        </>
      )}

      <Card as="section" aria-labelledby="how-to-read">
        <CardHeader id="how-to-read" title={t("forecast.howTitle")} />
        <CardBody>
          <ul className="space-y-2 text-sm text-fg-muted">
            {(["forecast.how1", "forecast.how2", "forecast.how3", "forecast.how4"] as const).map((key) => (
              <li key={key} className="flex gap-2">
                <Icon name="info" className="mt-0.5 size-4 text-primary-text" />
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

function Note({ tone, icon, children }: { tone: "warn" | "info"; icon: "alert" | "info"; children: ReactNode }) {
  const style = tone === "warn" ? "border-warn-line bg-warn-soft text-warn" : "border-line bg-raised text-fg-muted";
  return (
    <p role="note" className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm ${style}`}>
      <Icon name={icon} className="mt-0.5 size-4.5" />
      <span>{children}</span>
    </p>
  );
}

/** GridSearchCV results: every candidate model with its CV error and its error on the held-out days. */
function ModelSection({ info }: { info: ForecastModelInfo }) {
  const { t, fmt } = useT();
  const rows = info.model_comparison ?? [];

  // Data too short for tuning: explain instead of showing an empty table.
  if (info.grid_search === false) {
    return (
      <Card as="section" aria-labelledby="models-title">
        <CardHeader id="models-title" title={t("forecast.noTuningTitle")} />
        <CardBody className="space-y-2 text-sm text-fg-muted">
          <p>{t("forecast.noTuningBody")}</p>
          {info.notes && (
            <>
              <BackendText>{info.notes}</BackendText>
              <BackendNote />
            </>
          )}
        </CardBody>
      </Card>
    );
  }
  if (rows.length === 0) return null; // older backend: no comparison data

  const money = (value: number | null) => (value === null ? DASH : <Ltr>{fmt.idr(value)}</Ltr>);
  const percent = (value: number | null) => (value === null ? DASH : <Ltr>{fmt.percent(value, { decimals: 2 })}</Ltr>);
  const columns: Column<ForecastModelRow>[] = [
    {
      key: "model",
      header: t("forecast.colModel"),
      cell: (row) => (
        <span className="flex flex-wrap items-center gap-2">
          <span className={row.selected ? "font-semibold text-fg" : undefined}>{modelName(t, row.model, row.label)}</span>
          {row.selected && (
            <Badge tone="success" icon="check">
              {t("forecast.selected")}
            </Badge>
          )}
        </span>
      ),
    },
    {
      key: "params",
      header: t("forecast.colParams"),
      cell: (row) => <Ltr className="font-mono text-xs text-fg-muted">{paramsText(row.best_params)}</Ltr>,
    },
    { key: "cv", header: t("forecast.colCv"), align: "end", cell: (row) => money(row.cv_mae) },
    { key: "mae", header: t("forecast.colHoldoutMae"), align: "end", cell: (row) => money(row.holdout_mae) },
    { key: "mape", header: t("forecast.colMape"), align: "end", cell: (row) => percent(row.holdout_mape_pct) },
    { key: "wape", header: t("forecast.colWape"), align: "end", cell: (row) => percent(row.holdout_wape_pct) },
  ];

  const gain = info.improvement_vs_baseline_pct;
  const baselineText =
    gain === null || gain === undefined
      ? null
      : Math.abs(gain) < 0.05
        ? t("forecast.vsBaselineSame")
        : gain > 0
          ? t("forecast.vsBaselineBetter", { value: fmt.percent(gain, { decimals: 1 }) })
          : t("forecast.vsBaselineWorse", { value: fmt.percent(Math.abs(gain), { decimals: 1 }) });

  return (
    <Card as="section" aria-labelledby="models-title">
      <CardHeader id="models-title" title={t("forecast.modelsTitle")} description={t("forecast.modelsDescription")} />
      <CardBody className="space-y-3">
        <DataTable columns={columns} rows={rows} rowKey={(row) => row.model} caption={t("forecast.modelsTitle")} captionHidden dense />
        {baselineText && <p className="text-sm text-fg-muted">{baselineText}</p>}
      </CardBody>
    </Card>
  );
}
