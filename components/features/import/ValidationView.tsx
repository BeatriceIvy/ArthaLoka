"use client";

import type { Capabilities, ValidationReport } from "@/lib/api/types";
import { useDatasetRegistry } from "@/lib/datasets/registry";
import { datasetPath, type DatasetSection } from "@/lib/datasets/routes";
import { useCapabilities } from "@/lib/datasets/useCapabilities";
import { useT } from "@/lib/i18n/I18nProvider";
import type { TKey } from "@/lib/i18n/translate";
import { DatasetErrorState } from "@/components/layout/DatasetErrorState";
import { BackendNote, BackendText } from "@/components/ui/BackendText";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon, type IconName } from "@/components/ui/Icon";
import { KpiCard } from "@/components/ui/KpiCard";
import { Ltr } from "@/components/ui/Ltr";
import { PageHeader } from "@/components/ui/PageHeader";
import { SkeletonCards } from "@/components/ui/Skeleton";
import { CapabilityMatrix } from "./CapabilityMatrix";
import { ImportSteps } from "./ImportSteps";

/** Step 4: validation report, warnings, capability matrix and next steps. */
export function ValidationView({ datasetId }: { datasetId: string }) {
  const { t } = useT();
  const { datasets } = useDatasetRegistry();
  const entry = datasets.find((d) => d.id === datasetId);
  const report = entry?.validation_report;
  const caps = useCapabilities(datasetId);
  const name = entry?.name ?? datasetId;

  return (
    <>
      <PageHeader
        title={t("validation.title")}
        description={t("validation.description")}
        breadcrumbs={[{ label: t("nav.dashboard"), href: "/" }, { label: name }, { label: t("validation.title") }]}
        actions={
          <ButtonLink href={datasetPath(datasetId, "mapping")} variant="secondary" icon={<Icon name="columns" className="size-4" />}>
            {t("validation.remap")}
          </ButtonLink>
        }
      >
        <ImportSteps current="validation" datasetId={datasetId} />
      </PageHeader>

      <div className="space-y-5">
        {report ? (
          <ReportSection report={report} processedAt={entry?.processed_at} />
        ) : (
          <Card>
            <EmptyState
              title={t("validation.missingTitle")}
              description={t("validation.missingBody")}
              icon="checkCircle"
              action={
                <ButtonLink href={datasetPath(datasetId, "mapping")} icon={<Icon name="columns" className="size-4" />}>
                  {t("common.goToMapping")}
                </ButtonLink>
              }
            />
          </Card>
        )}

        {caps.status === "loading" && <SkeletonCards count={2} className="xl:grid-cols-2" />}
        {caps.status === "error" && caps.error && <DatasetErrorState datasetId={datasetId} error={caps.error} onRetry={caps.reload} />}
        {caps.status === "not-found" && caps.error && <DatasetErrorState datasetId={datasetId} error={caps.error} />}
        {caps.status === "ready" && caps.capabilities && (
          <>
            <CapabilityMatrix
              datasetId={datasetId}
              capabilities={caps.capabilities}
              note={report ? undefined : t("validation.capabilitiesFromServer")}
            />
            <NextSteps datasetId={datasetId} capabilities={caps.capabilities} />
          </>
        )}
      </div>
    </>
  );
}

function ReportSection({ report, processedAt }: { report: ValidationReport; processedAt?: string }) {
  const { t, fmt } = useT();
  const validShare = report.total_raw_rows > 0 ? (report.valid_rows / report.total_raw_rows) * 100 : null;
  return (
    <>
      {processedAt && <p className="text-xs text-slate-500">{t("validation.reportFrom", { date: fmt.date(processedAt) })}</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard label={t("validation.totalRaw")} value={fmt.number(report.total_raw_rows)} icon="table" />
        <KpiCard
          label={t("validation.validRows")}
          value={fmt.number(report.valid_rows)}
          icon="checkCircle"
          hint={validShare !== null ? t("validation.validShare", { percent: fmt.percent(validShare) }) : undefined}
        />
        <KpiCard label={t("validation.droppedRows")} value={fmt.number(report.dropped_rows)} icon="xCircle" />
        <KpiCard label={t("validation.invalidDates")} value={fmt.number(report.invalid_date_rows)} icon="calendar" />
        <KpiCard label={t("validation.invalidAmounts")} value={fmt.number(report.invalid_amount_rows)} icon="alert" />
        <KpiCard
          label={t("validation.joinedProducts")}
          value={report.joined_with_products ? t("common.yes") : t("common.no")}
          icon="box"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card as="section" aria-labelledby="val-range">
          <CardHeader id="val-range" title={t("validation.dateRange")} />
          <CardBody className="space-y-2">
            <p className="text-lg font-semibold text-slate-900">
              {t("common.dateRange", { start: fmt.date(report.date_range.start), end: fmt.date(report.date_range.end) })}
            </p>
            <p className="text-sm text-slate-600">
              {t("validation.uniqueDays")}: <Ltr className="font-medium text-slate-900">{fmt.number(report.date_range.unique_days)}</Ltr>
            </p>
          </CardBody>
        </Card>

        <Card as="section" aria-labelledby="val-warn">
          <CardHeader id="val-warn" title={t("validation.warningsTitle")} />
          <CardBody>
            {report.warnings.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-zamrud-700">
                <Icon name="checkCircle" className="size-4" />
                {t("validation.noWarnings")}
              </p>
            ) : (
              <>
                <ul className="space-y-2">
                  {report.warnings.map((w, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-warn-800">
                      <Icon name="alert" className="mt-0.5 size-4" />
                      <BackendText>{w}</BackendText>
                    </li>
                  ))}
                </ul>
                <BackendNote className="mt-3" />
              </>
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}

const DESTINATIONS: { section: DatasetSection; label: TKey; icon: IconName; enabled: (c: Capabilities) => boolean }[] = [
  { section: "overview", label: "nav.overview", icon: "chart", enabled: (c) => c.sales_overview },
  { section: "products", label: "nav.products", icon: "box", enabled: (c) => c.product_analytics },
  { section: "forecast", label: "nav.forecast", icon: "trend", enabled: (c) => c.forecasting },
  { section: "insights", label: "nav.insights", icon: "bulb", enabled: () => true },
];

function NextSteps({ datasetId, capabilities }: { datasetId: string; capabilities: Capabilities }) {
  const { t } = useT();
  const available = DESTINATIONS.filter((d) => d.enabled(capabilities));
  return (
    <Card as="section" aria-labelledby="val-next">
      <CardHeader id="val-next" title={t("validation.ctaTitle")} />
      <CardBody className="flex flex-wrap gap-2">
        {available.map((d, i) => (
          <ButtonLink
            key={d.section}
            href={datasetPath(datasetId, d.section)}
            variant={i === 0 ? "primary" : "secondary"}
            icon={<Icon name={d.icon} className="size-4" />}
          >
            {t(d.label)}
          </ButtonLink>
        ))}
      </CardBody>
    </Card>
  );
}
