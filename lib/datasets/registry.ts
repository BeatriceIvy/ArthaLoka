"use client";

import { useSyncExternalStore } from "react";
import type { Capabilities, ColumnMappingPayload, DatasetStatus, ValidationReport } from "@/lib/api/types";

/**
 * Local registry of datasets uploaded/processed in this browser. The backend
 * has no "list datasets" endpoint yet (see BACKEND_REQUESTS.md).
 */
export interface DatasetEntry {
  id: string;
  name: string;
  status: DatasetStatus;
  created_at: string;
  row_count?: number;
  has_product_file?: boolean;
  capabilities?: Capabilities;
  /** Last mapping sent to /process, used to pre-fill the mapping page. */
  mapping?: ColumnMappingPayload;
  /** Only /process returns the validation report, so we keep the last one. */
  validation_report?: ValidationReport;
  processed_at?: string;
}

interface RegistryState {
  datasets: DatasetEntry[];
  activeId: string | null;
}

const KEY = "arthaloka.registry.v1";
const EVENT = "arthaloka:registry";
const EMPTY: RegistryState = { datasets: [], activeId: null };

let cachedRaw: string | null = null;
let cachedState: RegistryState = EMPTY;

function read(): RegistryState {
  if (typeof window === "undefined") return EMPTY;
  const raw = window.localStorage.getItem(KEY);
  if (raw === cachedRaw) return cachedState;
  cachedRaw = raw;
  try {
    const parsed = raw ? (JSON.parse(raw) as RegistryState) : EMPTY;
    cachedState = { datasets: Array.isArray(parsed.datasets) ? parsed.datasets : [], activeId: parsed.activeId ?? null };
  } catch {
    cachedState = EMPTY;
  }
  return cachedState;
}

function write(next: RegistryState) {
  window.localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/** Newest first. */
export function useDatasetRegistry(): RegistryState {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function getDatasetEntry(id: string): DatasetEntry | undefined {
  return read().datasets.find((d) => d.id === id);
}

export function upsertDataset(entry: Partial<DatasetEntry> & { id: string }) {
  const state = read();
  const existing = state.datasets.find((d) => d.id === entry.id);
  const merged = { ...(existing ?? { name: entry.id, status: "uploaded", created_at: new Date().toISOString() }), ...entry } as DatasetEntry;
  const others = state.datasets.filter((d) => d.id !== entry.id);
  const datasets = [merged, ...others].sort((a, b) => b.created_at.localeCompare(a.created_at));
  write({ ...state, datasets });
}

export function removeDataset(id: string) {
  const state = read();
  write({
    datasets: state.datasets.filter((d) => d.id !== id),
    activeId: state.activeId === id ? null : state.activeId,
  });
}

export function setActiveDataset(id: string | null) {
  const state = read();
  if (state.activeId === id) return;
  write({ ...state, activeId: id });
}
