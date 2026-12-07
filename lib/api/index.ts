import { mockApi } from "@/lib/mock/adapter";
import { realApi } from "./real";
import type { ArthaApi } from "./types";

/** `NEXT_PUBLIC_USE_MOCK=true` selects the in-browser mock; the real backend is the default. */
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

const adapter: ArthaApi = USE_MOCK ? mockApi : realApi;

const inflight = new Map<string, Promise<unknown>>();

/** Concurrent identical calls share one request (the sidebar, page gate and page body all ask for /overview). */
function shareInflight<T>(key: string, call: () => Promise<T>): Promise<T> {
  const existing = inflight.get(key);
  if (existing) return existing as Promise<T>;
  const promise = call().finally(() => inflight.delete(key));
  inflight.set(key, promise);
  return promise;
}

/** The single API entry point. Views never know which adapter is active. */
export const api: ArthaApi = {
  ...adapter,
  getOverview: (id) => shareInflight(`overview:${id}`, () => adapter.getOverview(id)),
};

export { ApiError } from "./errors";
export { API_BASE_URL } from "./http";
export type * from "./types";
