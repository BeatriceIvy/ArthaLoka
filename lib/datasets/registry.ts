"use client";

import { useSyncExternalStore } from "react";
import type { Capabilities, ColumnMappingPayload, DatasetListItem, DatasetStatus, ValidationReport } from "@/lib/api/types";
import { getSession } from "@/lib/auth/session";

/**
 * Local cache of the signed-in account's datasets (plus UI-only extras such as
 * the last mapping). It is scoped per user so two companies sharing a browser
 * never see each other's list; `reconcileWithServer` keeps it in line with
 * `GET /api/datasets`, which is the source of truth.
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

const BASE_KEY = "arthaloka.registry.v1";
const EVENT = "arthaloka:registry";
const SESSION_EVENT = "arthaloka:session";
const EMPTY: RegistryState = { datasets: [], activeId: null };

/** Per-account key; no session (mock mode) falls back to the legacy unscoped key. */
function storageKey(): string {
  const userId = getSession()?.user.id;
  return userId ? `${BASE_KEY}.${userId}` : BASE_KEY;
}

let cachedKey: string | null = null;
let cachedRaw: string | null = null;
let cachedState: RegistryState = EMPTY;

function read(): RegistryState {
  if (typeof window === "undefined") return EMPTY;
  const key = storageKey();
  const raw = window.localStorage.getItem(key);
  if (key === cachedKey && raw === cachedRaw) return cachedState;
  cachedKey = key;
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
  window.localStorage.setItem(storageKey(), JSON.stringify(next));
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener(SESSION_EVENT, callback); // another account signed in: re-read under its own key
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener(SESSION_EVENT, callback);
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

/** Makes the local list match the server's: adds new datasets, drops deleted ones, keeps UI-only extras. */
export function reconcileWithServer(items: DatasetListItem[]) {
  const state = read();
  const existing = new Map(state.datasets.map((d) => [d.id, d]));
  const datasets = items
    .map(
      (item) =>
        ({
          ...existing.get(item.dataset_id),
          id: item.dataset_id,
          name: item.name,
          status: item.status,
          row_count: item.row_count,
          created_at: item.created_at,
        }) as DatasetEntry,
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const activeId = state.activeId && datasets.some((d) => d.id === state.activeId) ? state.activeId : null;
  const next = { datasets, activeId };
  if (JSON.stringify(next) !== JSON.stringify(state)) write(next);
}

/** Wipes the cached list of an account (called on logout so shared computers keep nothing). */
export function clearRegistryFor(userId: string) {
  window.localStorage.removeItem(`${BASE_KEY}.${userId}`);
  window.dispatchEvent(new Event(EVENT));
}
