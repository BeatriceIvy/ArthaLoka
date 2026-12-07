"use client";

import { useParams } from "next/navigation";
import { useEffect } from "react";
import { setActiveDataset, useDatasetRegistry, type DatasetEntry } from "./registry";

/**
 * The dataset the shell is focused on: the `[id]` in the URL wins; otherwise
 * the last active one from the registry, else the newest.
 */
export function useActiveDataset(): { id: string | null; entry: DatasetEntry | undefined; fromUrl: boolean } {
  const params = useParams<{ id?: string }>();
  const { datasets, activeId } = useDatasetRegistry();
  const urlId = typeof params?.id === "string" ? decodeURIComponent(params.id) : null;

  useEffect(() => {
    if (urlId) setActiveDataset(urlId);
  }, [urlId]);

  const id = urlId ?? (activeId && datasets.some((d) => d.id === activeId) ? activeId : (datasets[0]?.id ?? null));
  return { id, entry: datasets.find((d) => d.id === id), fromUrl: Boolean(urlId) };
}
