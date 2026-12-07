"use client";

import { useEffect } from "react";
import { api } from "@/lib/api";
import type { ApiError } from "@/lib/api/errors";
import type { Capabilities, CapabilityKey } from "@/lib/api/types";
import { useAsync } from "@/lib/hooks/useAsync";
import { upsertDataset, useDatasetRegistry } from "./registry";

export type CapabilityStatus = "loading" | "ready" | "not-ready" | "not-found" | "error";

export interface CapabilityState {
  status: CapabilityStatus;
  capabilities: Capabilities | null;
  error: ApiError | null;
  can: (key: CapabilityKey) => boolean;
  reload: () => void;
}

/**
 * Capabilities of a dataset. Uses the local registry when it already knows
 * them (set after /process); otherwise asks GET /overview once and caches.
 */
export function useCapabilities(datasetId: string | null): CapabilityState {
  const { datasets } = useDatasetRegistry();
  const entry = datasetId ? datasets.find((d) => d.id === datasetId) : undefined;
  const known = entry?.status === "ready" ? entry.capabilities : undefined;
  const overview = useAsync(datasetId && !known ? `capabilities:${datasetId}` : null, () =>
    api.getOverview(datasetId!),
  );

  useEffect(() => {
    if (datasetId && overview.status === "success") {
      upsertDataset({ id: datasetId, status: "ready", capabilities: overview.data.capabilities });
    }
  }, [datasetId, overview]);

  let status: CapabilityStatus;
  let capabilities: Capabilities | null = known ?? null;
  let error: ApiError | null = null;
  if (!datasetId) status = "not-ready";
  else if (known) status = "ready";
  else if (overview.status === "success") {
    status = "ready";
    capabilities = overview.data.capabilities;
  } else if (overview.status === "error") {
    error = overview.error;
    status = overview.error.isNotFound ? "not-found" : overview.error.status === 400 ? "not-ready" : "error";
  } else status = "loading";

  return {
    status,
    capabilities,
    error,
    can: (key) => Boolean(capabilities?.[key]),
    reload: overview.reload,
  };
}
