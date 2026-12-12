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

      <div className="stagger space-y-6">
        <Card as="section" className="overflow-hidden border-transparent" aria-labelledby="hero-title">
          <div className="grid gap-6 bg-gradient-to-br from-hero-from to-hero-to p-5 text-white sm:p-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div>
              <h2 id="hero-title" className="text-xl font-semibold tracking-tight sm:text-2xl">
                {t("dashboard.heroTitle")}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-hero-muted">{t("dashboard.heroBody")}</p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">{t("dashboard.howTitle")}</h3>
              <ol className="mt-3 space-y-2.5 text-sm text-hero-muted">
                {(["dashboard.how1", "dashboard.how2", "dashboard.how3", "dashboard.how4"] as const).map((key, i) => (
                  <li key={key} className="flex gap-2">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white/15 text-xs font-semibold text-white ring-1 ring-white/25">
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
                illustration="datasets"
                icon="upload"
                action={
                  <ButtonLink href="/import" icon={<Icon name="upload" className="size-4" />}>
                    {t("common.uploadDataset")}
                  </ButtonLink>
                }
              />
            ) : (
              <ul className="stagger grid gap-4 md:grid-cols-2 xl:grid-cols-3">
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
        "flex flex-col gap-3 rounded-xl border bg-surface p-4 transition-[border-color,box-shadow] duration-200 sm:p-5",
        selected ? "border-primary ring-3 ring-primary-line" : "border-line hover:border-line-strong hover:shadow-card-hover",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 truncate font-semibold text-fg" title={entry.name}>
          <bdi>{entry.name}</bdi>
        </h3>
        <StatusBadge status={entry.status} />
      </div>
      <dl className="space-y-1 text-xs text-fg-muted">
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
          <span className="inline-flex h-8 items-center gap-1 px-2 text-xs font-medium text-primary-text">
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
