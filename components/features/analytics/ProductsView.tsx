"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import type { Capabilities, ProductsResponse } from "@/lib/api/types";
import { datasetPath } from "@/lib/datasets/routes";
import { useAsync } from "@/lib/hooks/useAsync";
import { useT } from "@/lib/i18n/I18nProvider";
import { BarsChart } from "@/components/charts/BarsChart";
import { DonutChart, sliceColor } from "@/components/charts/DonutChart";
import { BackendNote, BackendText } from "@/components/ui/BackendText";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ChartCard } from "@/components/ui/ChartCard";
import { DataTable } from "@/components/ui/DataTable";
import { DatasetErrorState } from "@/components/layout/DatasetErrorState";
import { Icon } from "@/components/ui/Icon";
import { KpiCard } from "@/components/ui/KpiCard";
import { Ltr } from "@/components/ui/Ltr";
import { Segmented } from "@/components/ui/Segmented";
import { SkeletonCards, SkeletonTable } from "@/components/ui/Skeleton";
import { UnavailableNotice } from "@/components/ui/UnavailableNotice";
import { DatasetGate } from "./DatasetGate";

const TOP_N = [10, 15, 25] as const;
type TopN = (typeof TOP_N)[number];

export function ProductsView({ datasetId }: { datasetId: string }) {
  const { t } = useT();
  const [topN, setTopN] = useState<TopN>(15);
  return (
    <DatasetGate
      datasetId={datasetId}
      title={t("products.title")}
      description={t("products.description")}
      actions={
        <Segmented label={t("products.topN")} value={topN} onChange={setTopN} options={TOP_N.map((n) => ({ value: n, label: t("products.topNOption", { count: n }) }))} />
      }
    >
      {(caps) => <ProductsBody datasetId={datasetId} caps={caps} topN={topN} />}
    </DatasetGate>
  );
}

function MappingLink({ datasetId }: { datasetId: string }) {
  const { t } = useT();
  return (
    <ButtonLink href={datasetPath(datasetId, "mapping")} size="sm" variant="secondary" icon={<Icon name="columns" className="size-4" />}>
      {t("common.goToMapping")}
    </ButtonLink>
  );
}

function ProductsBody({ datasetId, caps, topN }: { datasetId: string; caps: Capabilities; topN: TopN }) {
  const { t } = useT();
  const products = useAsync(caps.product_analytics ? `products:${datasetId}:${topN}` : null, () => api.getProducts(datasetId, topN));

  if (!caps.product_analytics) {
    return (
      <UnavailableNotice
        title={t("products.unavailableTitle")}
        reason={`${t("capabilities.items.product_analytics.disabled")} ${t("analytics.mappingHint")}`}
        action={<MappingLink datasetId={datasetId} />}
      />
    );
  }
  if (products.status === "loading") {
    return (
      <div className="space-y-6">
        <SkeletonCards count={2} className="xl:grid-cols-2" />
        <SkeletonTable rows={8} />
      </div>
    );
  }
  if (products.status === "error") {
    // 400 = the backend says there is no product column: show it as a capability notice, not an error screen.
    if (products.error.kind === "http" && products.error.status === 400) {
      return (
        <UnavailableNotice
          title={t("products.unavailableTitle")}
          reason={
            <>
              <BackendText>{products.error.message}</BackendText> <BackendNote className="mt-1" />
            </>
          }
          action={<MappingLink datasetId={datasetId} />}
        />
      );
    }
    return <DatasetErrorState datasetId={datasetId} error={products.error} onRetry={products.reload} />;
  }
  if (products.status !== "success") return null;
  return <ProductsContent datasetId={datasetId} caps={caps} data={products.data} />;
}

function ProductsContent({ datasetId, caps, data }: { datasetId: string; caps: Capabilities; data: ProductsResponse }) {
  const { t, fmt } = useT();
  const top = data.top_products;
  const categories = data.category_breakdown;
  const maxRow = top[0];
  const minRow = top[top.length - 1];

  return (
    <div className="stagger space-y-6">
      {!data.enriched_with_product_master && (
        <UnavailableNotice
          title={t("products.notEnrichedTitle")}
          reason={t("products.notEnrichedBody")}
          action={
            <div className="flex flex-wrap gap-2">
              <MappingLink datasetId={datasetId} />
              <ButtonLink href="/import" size="sm" variant="ghost" icon={<Icon name="upload" className="size-4" />}>
                {t("common.uploadDataset")}
              </ButtonLink>
            </div>
          }
        />
      )}

      <div className="stagger grid gap-4 sm:grid-cols-2">
        <KpiCard label={t("products.uniqueProducts")} icon="box" value={fmt.number(data.total_unique_products)} />
        <KpiCard label={t("products.occurrences")} icon="table" value={fmt.number(data.total_item_occurrences)} />
      </div>

      <ChartCard
        title={t("products.chartTitle")}
        status={top.length ? "success" : "empty"}
        height={Math.max(260, top.length * 30)}
        summary={maxRow && minRow ? t("analytics.summaryBars", { top: maxRow.product_name, topValue: fmt.number(maxRow.times_ordered), bottom: minRow.product_name, bottomValue: fmt.number(minRow.times_ordered) }) : undefined}
      >
        <BarsChart data={top.map((p) => ({ label: p.product_name, value: p.times_ordered }))} orientation="rows" kind="number" seriesName={t("products.timesOrdered")} />
      </ChartCard>

      <Card as="section" aria-labelledby="top-products">
        <CardHeader id="top-products" title={t("products.tableTitle")} description={t("products.estimateHelp")} />
        <CardBody>
          <DataTable
            caption={t("products.tableTitle")}
            captionHidden
            maxHeight="32rem"
            rows={top}
            rowKey={(p) => p.product_name}
            emptyTitle={t("charts.noData")}
            columns={[
              { key: "rank", header: t("products.rank"), align: "center", cell: (_, i) => <Ltr>{fmt.number(i + 1)}</Ltr> },
              { key: "name", header: t("products.product"), truncate: true, cell: (p) => <bdi>{p.product_name}</bdi> },
              { key: "cat", header: t("products.category"), truncate: true, cell: (p) => (p.category ? <bdi>{p.category}</bdi> : <span className="text-fg-subtle">—</span>) },
              { key: "times", header: t("products.timesOrdered"), align: "end", cell: (p) => <Ltr>{fmt.number(p.times_ordered)}</Ltr> },
              { key: "share", header: t("products.share"), align: "end", cell: (p) => <Ltr>{fmt.percent(p.share_pct, { decimals: 2 })}</Ltr> },
              {
                key: "rev",
                header: (
                  <span className="inline-flex items-center gap-1.5">
                    {t("products.estimatedRevenue")} <Badge tone="warning">{t("products.estimate")}</Badge>
                  </span>
                ),
                align: "end",
                cell: (p) => (p.estimated_revenue === null ? <span className="text-fg-subtle" title={t("products.notEnrichedBody")}>—</span> : <Ltr>{fmt.idr(p.estimated_revenue)}</Ltr>),
              },
            ]}
          />
        </CardBody>
      </Card>

      {!caps.category_analytics ? (
        <UnavailableNotice
          title={t("products.categoriesUnavailableTitle")}
          reason={`${t("capabilities.items.category_analytics.disabled")} ${t("analytics.mappingHint")}`}
          action={<MappingLink datasetId={datasetId} />}
        />
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          <ChartCard
            title={t("products.categoriesTitle")}
            status={categories.length ? "success" : "empty"}
            height={260}
            summary={categories[0] ? t("analytics.summaryBars", { top: categories[0].category, topValue: fmt.percent(categories[0].share_pct), bottom: categories[categories.length - 1].category, bottomValue: fmt.percent(categories[categories.length - 1].share_pct) }) : undefined}
          >
            <DonutChart data={categories.map((c) => ({ name: c.category, value: c.times_ordered }))} kind="number" seriesName={t("products.timesOrdered")} />
          </ChartCard>
          <Card className="min-w-0 p-4 sm:p-5">
            <h3 className="sr-only">{t("products.categoriesTitle")}</h3>
            <DataTable
              dense
              caption={t("products.categoriesTitle")}
              captionHidden
              rows={categories}
              rowKey={(c) => c.category}
              columns={[
                {
                  key: "cat",
                  header: t("products.category"),
                  truncate: true,
                  cell: (c) => (
                    <span className="inline-flex items-center gap-2">
                      <span className="size-2.5 shrink-0 rounded-full" style={{ background: sliceColor(categories.indexOf(c)) }} aria-hidden="true" />
                      <bdi>{c.category}</bdi>
                    </span>
                  ),
                },
                { key: "times", header: t("products.timesOrdered"), align: "end", cell: (c) => <Ltr>{fmt.number(c.times_ordered)}</Ltr> },
                { key: "share", header: t("products.share"), align: "end", cell: (c) => <Ltr>{fmt.percent(c.share_pct, { decimals: 2 })}</Ltr> },
                { key: "rev", header: t("products.estimatedRevenue"), align: "end", cell: (c) => (c.estimated_revenue === null ? "—" : <Ltr>{fmt.idr(c.estimated_revenue)}</Ltr>) },
              ]}
            />
          </Card>
        </div>
      )}
    </div>
  );
}
