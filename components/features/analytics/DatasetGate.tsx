"use client";

import type { ReactNode } from "react";
import type { Capabilities } from "@/lib/api/types";
import { useDatasetRegistry } from "@/lib/datasets/registry";
import { useCapabilities } from "@/lib/datasets/useCapabilities";
import { useT } from "@/lib/i18n/I18nProvider";
import { DatasetErrorState, NotProcessedNotice } from "@/components/layout/DatasetErrorState";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton, SkeletonCards } from "@/components/ui/Skeleton";

interface DatasetGateProps {
  datasetId: string;
  title: string;
  description: string;
  actions?: ReactNode;
  children: (capabilities: Capabilities) => ReactNode;
}

/**
 * Common frame for analytics pages: header + breadcrumbs, and the shared
 * states (loading / not found / not processed / error) before the page body.
 */
export function DatasetGate({ datasetId, title, description, actions, children }: DatasetGateProps) {
  const { t } = useT();
  const { datasets } = useDatasetRegistry();
  const name = datasets.find((d) => d.id === datasetId)?.name ?? datasetId;
  const caps = useCapabilities(datasetId);

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[{ label: t("nav.dashboard"), href: "/" }, { label: name }, { label: title }]}
        actions={caps.status === "ready" ? actions : undefined}
      />
      {caps.status === "loading" && (
        <div className="space-y-6">
          <SkeletonCards />
          <Skeleton className="h-72 w-full" />
        </div>
      )}
      {(caps.status === "not-found" || caps.status === "error") && caps.error && (
        <DatasetErrorState datasetId={datasetId} error={caps.error} onRetry={caps.reload} />
      )}
      {caps.status === "not-ready" && <NotProcessedNotice datasetId={datasetId} />}
      {caps.status === "ready" && caps.capabilities && children(caps.capabilities)}
    </>
  );
}
