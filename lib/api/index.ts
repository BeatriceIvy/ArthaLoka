import { mockApi } from "@/lib/mock/adapter";
import { realApi } from "./real";
import type { ArthaApi } from "./types";

/** `NEXT_PUBLIC_USE_MOCK=true` selects the in-browser mock; the real backend is the default. */
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

/** The single API entry point. Views never know which adapter is active. */
export const api: ArthaApi = USE_MOCK ? mockApi : realApi;

export { ApiError } from "./errors";
export { API_BASE_URL } from "./http";
export type * from "./types";
