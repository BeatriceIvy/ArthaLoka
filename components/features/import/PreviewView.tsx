"use client";

import { useEffect } from "react";
import { api } from "@/lib/api";
import type { FilePreview } from "@/lib/api/types";
import { useDatasetRegistry, upsertDataset } from "@/lib/datasets/registry";
import { datasetPath } from "@/lib/datasets/routes";
import { useAsync } from "@/lib/hooks/useAsync";
import { DASH } from "@/lib/format";
import { useT } from "@/lib/i18n/I18nProvider";
import { DatasetErrorState } from "@/components/layout/DatasetErrorState";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { KpiCard } from "@/components/ui/KpiCard";
import { Ltr } from "@/components/ui/Ltr";
import { PageHeader } from "@/components/ui/PageHeader";
import { SkeletonCards, SkeletonTable } from "@/components/ui/Skeleton";
import { ImportSteps } from "./ImportSteps";
import { StatusBadge, TypeBadge } from "./badges";

const PREVIEW_LIMIT = 10;

/** Step 2: columns with inferred types + sample rows for each uploaded file. */
export function PreviewView({ datasetId }: { datasetId: string }) {
  const { t, fmt } = useT();
  const { datasets } = useDatasetRegistry();
  const entry = datasets.find((d) => d.id === datasetId);
  const preview = useAsync(`preview:${datasetId}`, () => api.getPreview(datasetId, PREVIEW_LIMIT));

  useEffect(() => {
    if (preview.status === "success") {
      const p = preview.data;
      upsertDataset({ id: datasetId, name: p.name, status: p.status, row_count: p.row_count, has_product_file: Boolean(p.products_preview) });
    }
  }, [datasetId, preview]);

  const name = preview.status === "success" ? preview.data.name : (entry?.name ?? datasetId);

  return (
    <>
      <PageHeader
        title={t("preview.title")}
        description={t("preview.description")}
        breadcrumbs={[{ label: t("nav.dashboard"), href: "/" }, { label: name }, { label: t("preview.title") }]}
        actions={
          preview.status === "success" ? (
            <ButtonLink href={datasetPath(datasetId, "mapping")} icon={<Icon name="arrowRight" directional className="size-4" />}>
              {t("preview.continue")}
            </ButtonLink>
          ) : undefined
        }
      >
        <ImportSteps current="preview" datasetId={datasetId} />
      </PageHeader>

      {preview.status === "loading" && (
        <div className="space-y-5">
          <SkeletonCards />
          <SkeletonTable rows={8} />
        </div>
      )}

      {preview.status === "error" && <DatasetErrorState datasetId={datasetId} error={preview.error} onRetry={preview.reload} />}

      {preview.status === "success" && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard label={t("preview.rowCount")} value={fmt.number(preview.data.row_count)} icon="table" />
            <KpiCard label={t("preview.columnCount")} value={fmt.number(preview.data.transactions_preview.columns.length)} icon="columns" />
            <KpiCard
              label={t("preview.delimiter")}
              value={preview.data.transactions_preview.detected_delimiter ? `"${preview.data.transactions_preview.detected_delimiter}"` : t("preview.delimiterNone")}
              icon="file"
            />
            <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-card">
              <span className="text-sm font-medium text-slate-600">{t("preview.status")}</span>
              <span className="mt-3">
                <StatusBadge status={preview.data.status} />
              </span>
            </div>
          </div>

          <FileSection title={t("preview.transactionsTitle")} file={preview.data.transactions_preview} />
          {preview.data.products_preview && <FileSection title={t("preview.productsTitle")} file={preview.data.products_preview} />}

          <div className="flex justify-end">
            <ButtonLink href={datasetPath(datasetId, "mapping")} icon={<Icon name="arrowRight" directional className="size-4" />}>
              {t("preview.continue")}
            </ButtonLink>
          </div>
        </div>
      )}
    </>
  );

}

function FileSection({ title, file }: { title: string; file: FilePreview }) {
  const { t, tn } = useT();
  return (
    <Card as="section">
      <CardHeader
        title={title}
        description={tn("common.columns", file.columns.length)}
      />
      <CardBody className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)]">
        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-800">{t("preview.columnsTitle")}</h3>
          <DataTable
            dense
            caption={t("preview.columnsTitle")}
            captionHidden
            rows={file.columns}
            rowKey={(c) => c.name}
            columns={[
              { key: "name", header: t("preview.columnName"), cell: (c) => <bdi>{c.name}</bdi>, truncate: true },
              { key: "type", header: t("preview.inferredType"), cell: (c) => <TypeBadge dtype={c.inferred_type} /> },
            ]}
          />
        </div>
        <div className="min-w-0">
          <h3 className="mb-2 text-sm font-semibold text-slate-800">{t("preview.sampleTitle")}</h3>
          {file.sample_rows.length === 0 ? (
            <EmptyState title={t("preview.emptyTitle")} description={t("preview.emptyBody")} icon="table" />
          ) : (
            <DataTable
              dense
              caption={t("preview.sampleCaption", { count: file.sample_rows.length })}
              rows={file.sample_rows}
              rowKey={(_, i) => String(i)}
              columns={file.columns.map((c) => ({
                key: c.name,
                header: <bdi>{c.name}</bdi>,
                truncate: true,
                cell: (row: Record<string, unknown>) => <Cell value={row[c.name]} />,
              }))}
            />
          )}
        </div>
      </CardBody>
    </Card>
  );
}

function Cell({ value }: { value: unknown }) {
  const { t } = useT();
  if (value === null || value === undefined || value === "") {
    return (
      <span className="text-slate-400" aria-label={t("preview.emptyCell")}>
        {DASH}
      </span>
    );
  }
  if (typeof value === "number") return <Ltr>{String(value)}</Ltr>;
  return <bdi>{String(value)}</bdi>;
}
