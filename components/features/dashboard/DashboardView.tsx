"use client";

import { CAPABILITY_KEYS } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { setActiveDataset, useDatasetRegistry, type DatasetEntry } from "@/lib/datasets/registry";
import { datasetPath } from "@/lib/datasets/routes";
import { useActiveDataset } from "@/lib/datasets/useActiveDataset";
import { useT } from "@/lib/i18n/I18nProvider";
import { StatusBadge } from "@/components/features/import/badges";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { Ltr } from "@/components/ui/Ltr";
import { PageHeader } from "@/components/ui/PageHeader";
import { DatasetSnapshot } from "./DatasetSnapshot";

/** Home: product intro, datasets known to this browser, and a KPI snapshot. */
export function DashboardView() {
  const { t } = useT();
  const { datasets } = useDatasetRegistry();
  const active = useActiveDataset();

  return (
    <>
      <PageHeader
        title={t("dashboard.title")}
        description={t("dashboard.description")}
        actions={
          <ButtonLink href="/import" icon={<Icon name="upload" className="size-4" />}>
            {t("common.uploadDataset")}
          </ButtonLink>
        }
      />

      <div className="space-y-6">
        <Card as="section" className="overflow-hidden" aria-labelledby="hero-title">
          <div className="grid gap-6 bg-gradient-to-br from-nila-700 to-nila-900 p-5 text-white sm:p-7 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div>
              <h2 id="hero-title" className="text-xl font-semibold sm:text-2xl">
                {t("dashboard.heroTitle")}
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-nila-100">{t("dashboard.heroBody")}</p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zamrud-200">{t("dashboard.howTitle")}</h3>
              <ol className="mt-2 space-y-2 text-sm text-nila-50">
                {(["dashboard.how1", "dashboard.how2", "dashboard.how3", "dashboard.how4"] as const).map((key, i) => (
                  <li key={key} className="flex gap-2">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-zamrud-600 text-[11px] font-semibold">
                      <bdi>{i + 1}</bdi>
                    </span>
                    <span>{t(key)}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Card>

        {active.entry && <DatasetSnapshot entry={active.entry} />}

        <Card as="section" aria-labelledby="recent-title">
          <CardHeader id="recent-title" title={t("dashboard.recentTitle")} description={t("dashboard.recentHelp")} />
          <CardBody>
            {datasets.length === 0 ? (
              <EmptyState
                title={t("dashboard.emptyTitle")}
                description={t("dashboard.emptyBody")}
                icon="upload"
                action={
                  <ButtonLink href="/import" icon={<Icon name="upload" className="size-4" />}>
                    {t("common.uploadDataset")}
                  </ButtonLink>
                }
              />
            ) : (
              <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {datasets.map((d) => (
                  <DatasetCard key={d.id} entry={d} selected={d.id === active.id} />
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}

function DatasetCard({ entry, selected }: { entry: DatasetEntry; selected: boolean }) {
  const { t, tn, fmt } = useT();
  const ready = entry.status === "ready";
  const enabled = entry.capabilities ? CAPABILITY_KEYS.filter((k) => entry.capabilities![k]).length : null;
  return (
    <li
      className={cn(
        "flex flex-col gap-3 rounded-xl border bg-white p-4",
        selected ? "border-nila-500 ring-2 ring-nila-100" : "border-slate-200",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 truncate font-semibold text-slate-900" title={entry.name}>
          <bdi>{entry.name}</bdi>
        </h3>
        <StatusBadge status={entry.status} />
      </div>
      <dl className="space-y-1 text-xs text-slate-600">
        <div>
          <dt className="sr-only">{t("dashboard.uploadedAt", { date: "" })}</dt>
          <dd>{t("dashboard.uploadedAt", { date: fmt.date(entry.created_at) })}</dd>
        </div>
        {entry.row_count !== undefined && (
          <div>
            <dd>
              <Ltr>{tn("common.rows", entry.row_count)}</Ltr>
            </dd>
          </div>
        )}
        {enabled !== null && (
          <div>
            <dd>{tn("dashboard.capabilityCount", enabled)}</dd>
          </div>
        )}
      </dl>
      <div className="mt-auto flex flex-wrap gap-2">
        {ready ? (
          <ButtonLink href={datasetPath(entry.id, "overview")} size="sm" icon={<Icon name="chart" className="size-4" />}>
            {t("dashboard.openAnalytics")}
          </ButtonLink>
        ) : (
          <ButtonLink href={datasetPath(entry.id, "mapping")} size="sm" icon={<Icon name="columns" className="size-4" />}>
            {t("dashboard.continueImport")}
          </ButtonLink>
        )}
        {selected ? (
          <span className="inline-flex h-8 items-center gap-1 px-2 text-xs font-medium text-nila-700">
            <Icon name="check" className="size-4" />
            {t("dashboard.selected")}
          </span>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setActiveDataset(entry.id)} aria-label={`${t("dashboard.select")}: ${entry.name}`}>
            {t("dashboard.select")}
          </Button>
        )}
      </div>
    </li>
  );
}
