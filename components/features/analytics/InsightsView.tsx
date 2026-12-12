"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import type { InsightPriority, InsightsResponse } from "@/lib/api/types";
import { useAsync } from "@/lib/hooks/useAsync";
import { useT } from "@/lib/i18n/I18nProvider";
import { BackendNote, BackendText } from "@/components/ui/BackendText";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { EmptyState } from "@/components/ui/EmptyState";
import { DatasetErrorState } from "@/components/layout/DatasetErrorState";
import { Select } from "@/components/ui/Field";
import { KpiCard } from "@/components/ui/KpiCard";
import { Ltr } from "@/components/ui/Ltr";
import { Segmented } from "@/components/ui/Segmented";
import { SkeletonCards, SkeletonTable } from "@/components/ui/Skeleton";
import { UnavailableNotice } from "@/components/ui/UnavailableNotice";
import { DatasetGate } from "./DatasetGate";

const PRIORITY_ORDER: InsightPriority[] = ["high", "medium", "info"];
const PRIORITY_TONE: Record<InsightPriority, BadgeTone> = { high: "danger", medium: "warning", info: "info" };
const PRIORITY_ICON = { high: "alert", medium: "info", info: "info" } as const;
const KNOWN_CATEGORIES = ["growth", "anomaly", "operations", "product_bundling", "outlet", "payment", "forecast"] as const;
type KnownCategory = (typeof KNOWN_CATEGORIES)[number];

export function InsightsView({ datasetId }: { datasetId: string }) {
  const { t } = useT();
  return (
    <DatasetGate datasetId={datasetId} title={t("insights.title")} description={t("insights.description")}>
      {() => <InsightsBody datasetId={datasetId} />}
    </DatasetGate>
  );
}

function InsightsBody({ datasetId }: { datasetId: string }) {
  const { t } = useT();
  const insights = useAsync(`insights:${datasetId}`, () => api.getInsights(datasetId));

  if (insights.status === "loading") {
    return (
      <div className="space-y-6">
        <SkeletonCards count={3} className="xl:grid-cols-3" />
        <SkeletonTable rows={6} />
      </div>
    );
  }
  if (insights.status === "error") {
    // The dataset itself was already confirmed by the gate, so a 404 here means the route is missing on the server.
    // FastAPI answers an unknown route with detail "Not Found"; an unknown dataset has its own detail text.
    if (insights.error.isNotFound && insights.error.message === "Not Found") {
      return (
        <div className="space-y-6">
          <UnavailableNotice title={t("insights.endpointTitle")} reason={t("insights.endpointBody")} />
          <Disclaimer />
        </div>
      );
    }
    return <DatasetErrorState datasetId={datasetId} error={insights.error} onRetry={insights.reload} />;
  }
  if (insights.status !== "success") return null;
  return <InsightsContent data={insights.data} />;
}

function categoryLabel(slug: string, t: ReturnType<typeof useT>["t"]): string {
  return (KNOWN_CATEGORIES as readonly string[]).includes(slug) ? t(`insights.categories.${slug as KnownCategory}`) : slug;
}

function InsightsContent({ data }: { data: InsightsResponse }) {
  const { t, fmt, locale } = useT();
  const [priority, setPriority] = useState<InsightPriority | "all">("all");
  const [category, setCategory] = useState<string>("all");

  const categories = [...new Set(data.recommendations.map((r) => r.category))];
  const filtered = data.recommendations.filter((r) => (priority === "all" || r.priority === priority) && (category === "all" || r.category === category));
  const filtersActive = priority !== "all" || category !== "all";

  const anomalyRows = (rows: InsightsResponse["anomalies"]["spikes"]) => (
    <DataTable
      dense
      caption={t("insights.evidenceTitle")}
      captionHidden
      rows={rows}
      rowKey={(r) => r.date}
      emptyTitle=""
      columns={[
        { key: "date", header: t("insights.date"), cell: (r) => <Ltr>{fmt.date(r.date)}</Ltr> },
        { key: "rev", header: t("insights.revenue"), align: "end", cell: (r) => <Ltr>{fmt.idr(r.revenue)}</Ltr> },
        { key: "z", header: t("insights.zScore"), align: "end", cell: (r) => <Ltr>{fmt.number(r.z_score, 2)}</Ltr> },
        { key: "dev", header: t("insights.deviation"), align: "end", cell: (r) => <Ltr>{fmt.percent(r.deviation_pct, { decimals: 1, signed: true })}</Ltr> },
      ]}
    />
  );

  return (
    <div className="stagger space-y-6">
      <section aria-label={t("insights.title")} className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={t("insights.total")} icon="bulb" value={fmt.number(data.summary.total_recommendations)} />
        <KpiCard label={t("insights.high")} icon="alert" value={fmt.number(data.summary.high_priority_count)} />
        <KpiCard label={t("insights.anomalies")} icon="chart" value={fmt.number(data.summary.anomalies_detected)} />
        <KpiCard
          label={t("kpi.growth")}
          icon="trend"
          value={data.summary.last_30d_growth_pct !== null ? fmt.percent(data.summary.last_30d_growth_pct, { decimals: 2, signed: true }) : null}
          unavailableReason={t("kpi.growthUnavailable")}
        />
      </section>

      <Card as="section" aria-labelledby="rec-title">
        <CardHeader
          id="rec-title"
          title={t("insights.title")}
          actions={
            <>
              <Segmented
                label={t("insights.priority")}
                value={priority}
                onChange={setPriority}
                options={[{ value: "all", label: t("insights.all") }, ...PRIORITY_ORDER.map((p) => ({ value: p, label: t(`insights.priorities.${p}`) }))]}
              />
              <label className="sr-only" htmlFor="insight-category">{t("insights.category")}</label>
              <Select id="insight-category" value={category} onChange={(e) => setCategory(e.target.value)} className="h-8 w-auto py-0 text-xs">
                <option value="all">{t("insights.category")}: {t("insights.all")}</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {categoryLabel(c, t)}
                  </option>
                ))}
              </Select>
              {filtersActive && (
                <Button size="sm" variant="ghost" onClick={() => { setPriority("all"); setCategory("all"); }}>
                  {t("insights.resetFilters")}
                </Button>
              )}
            </>
          }
        />
        <CardBody className="space-y-5">
          {locale !== "id" && data.recommendations.length > 0 && <BackendNote />}
          {data.recommendations.length === 0 ? (
            <EmptyState title={t("insights.emptyTitle")} description={t("insights.emptyBody")} icon="bulb" />
          ) : filtered.length === 0 ? (
            <EmptyState
              title={t("insights.noMatchTitle")}
              description={t("insights.noMatchBody")}
              icon="bulb"
              action={<Button variant="secondary" size="sm" onClick={() => { setPriority("all"); setCategory("all"); }}>{t("insights.resetFilters")}</Button>}
            />
          ) : (
            PRIORITY_ORDER.map((p) => {
              const group = filtered.filter((r) => r.priority === p);
              if (group.length === 0) return null;
              return (
                <div key={p} className="space-y-3">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-fg">
                    <Badge tone={PRIORITY_TONE[p]} icon={PRIORITY_ICON[p]}>
                      {t(`insights.priorities.${p}`)}
                    </Badge>
                    <Ltr className="text-xs font-normal text-fg-subtle">{fmt.number(group.length)}</Ltr>
                  </h3>
                  <ul className="stagger grid gap-4 lg:grid-cols-2">
                    {group.map((r, i) => (
                      <li key={`${r.title}-${i}`} className="rounded-xl border border-line bg-surface p-4 shadow-card transition-shadow duration-200 hover:shadow-card-hover sm:p-5">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <Badge tone="neutral">{categoryLabel(r.category, t)}</Badge>
                        </div>
                        <p className="font-semibold text-fg">
                          <BackendText>{r.title}</BackendText>
                        </p>
                        <dl className="mt-3 space-y-2 text-sm">
                          <div>
                            <dt className="text-xs font-semibold text-fg-subtle">{t("insights.finding")}</dt>
                            <dd className="text-fg-muted">
                              <BackendText>{r.finding}</BackendText>
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs font-semibold text-success">{t("insights.action")}</dt>
                            <dd className="text-fg-muted">
                              <BackendText>{r.action}</BackendText>
                            </dd>
                          </div>
                        </dl>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })
          )}
        </CardBody>
      </Card>

      <section aria-labelledby="evidence-title" className="space-y-5">
        <h2 id="evidence-title" className="text-lg font-semibold text-fg">
          {t("insights.evidenceTitle")}
        </h2>
        <div className="grid gap-5 xl:grid-cols-2">
          <Card as="section" className="min-w-0">
            <CardHeader level={3} title={t("insights.spikesTitle")} description={t("insights.meanDaily", { value: fmt.idr(data.anomalies.mean_daily_revenue) })} />
            <CardBody>{data.anomalies.spikes.length ? anomalyRows(data.anomalies.spikes) : <p className="text-sm text-fg-muted">{t("insights.noSpikes")}</p>}</CardBody>
          </Card>
          <Card as="section" className="min-w-0">
            <CardHeader level={3} title={t("insights.dropsTitle")} description={t("insights.meanDaily", { value: fmt.idr(data.anomalies.mean_daily_revenue) })} />
            <CardBody>{data.anomalies.drops.length ? anomalyRows(data.anomalies.drops) : <p className="text-sm text-fg-muted">{t("insights.noDrops")}</p>}</CardBody>
          </Card>
        </div>

        <Card as="section">
          <CardHeader level={3} title={t("insights.bundlingTitle")} />
          <CardBody>
            {data.bundling_opportunities.length === 0 ? (
              <p className="text-sm text-fg-muted">{t("insights.noBundling")}</p>
            ) : (
              <DataTable
                dense
                caption={t("insights.bundlingTitle")}
                captionHidden
                rows={data.bundling_opportunities}
                rowKey={(b) => `${b.item_a}|${b.item_b}`}
                columns={[
                  { key: "a", header: t("insights.itemA"), truncate: true, cell: (b) => <bdi>{b.item_a}</bdi> },
                  { key: "b", header: t("insights.itemB"), truncate: true, cell: (b) => <bdi>{b.item_b}</bdi> },
                  { key: "co", header: t("insights.coOccurrence"), align: "end", cell: (b) => <Ltr>{fmt.number(b.co_occurrence_count)}</Ltr> },
                  { key: "sup", header: t("insights.support"), align: "end", cell: (b) => <Ltr>{fmt.percent(b.support_pct, { decimals: 2 })}</Ltr> },
                ]}
              />
            )}
          </CardBody>
        </Card>

        <Card as="section">
          <CardHeader level={3} title={t("insights.outlookTitle")} />
          <CardBody>
            {data.forecast_outlook === null ? (
              <p className="text-sm text-fg-muted">{t("insights.outlookNone")}</p>
            ) : (
              <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard label={t("insights.outlookProjected")} value={fmt.idr(data.forecast_outlook.projected_next_30d_revenue)} />
                <KpiCard label={t("insights.outlookLast")} value={fmt.idr(data.forecast_outlook.last_30d_actual_revenue)} />
                <KpiCard
                  label={t("insights.outlookChange")}
                  value={fmt.percent(data.forecast_outlook.expected_change_pct, { decimals: 2, signed: true })}
                  delta={data.forecast_outlook.expected_change_pct}
                />
                <KpiCard
                  label={t("insights.outlookMape")}
                  value={data.forecast_outlook.model_mape_pct !== null ? fmt.percent(data.forecast_outlook.model_mape_pct, { decimals: 2 }) : null}
                  unavailableReason={t("forecast.mapeUnavailable")}
                />
              </div>
            )}
          </CardBody>
        </Card>
      </section>

      <Disclaimer />
    </div>
  );
}
