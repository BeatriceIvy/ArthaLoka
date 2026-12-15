import { clearSession, getToken } from "@/lib/auth/session";
import { ApiError, toApiError } from "./errors";

export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000").replace(/\/+$/, "");

const DEFAULT_TIMEOUT_MS = 30_000;

interface RequestOptions {
  method?: "GET" | "POST" | "DELETE";
  /** Login/register: a 401 here means "wrong credentials", not "session expired". */
  anonymous?: boolean;
  query?: Record<string, string | number | undefined>;
  json?: unknown;
  form?: FormData;
  /** Long-running calls (upload, process, forecast) get a longer timeout. */
  timeoutMs?: number;
}

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const url = new URL(`${API_BASE_URL}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

function extractDetail(body: unknown): string {
  if (body && typeof body === "object" && "detail" in body) {
    const detail = (body as { detail: unknown }).detail;
    if (typeof detail === "string") return detail;
    // FastAPI 422: detail is a list of {loc, msg}
    if (Array.isArray(detail)) {
      return detail
        .map((item) => (item && typeof item === "object" && "msg" in item ? String(item.msg) : JSON.stringify(item)))
        .join("; ");
    }
  }
  return "";
}

function buildHeaders(hasJson: boolean, anonymous: boolean): Record<string, string> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (hasJson) headers["Content-Type"] = "application/json";
  const token = anonymous ? null : getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

/** Typed fetch wrapper: JSON in/out, timeout, errors normalised to ApiError. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", query, json, form, timeoutMs = DEFAULT_TIMEOUT_MS, anonymous = false } = options;
  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers: buildHeaders(json !== undefined, anonymous),
      body: form ?? (json !== undefined ? JSON.stringify(json) : undefined),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
  } catch (error) {
    throw toApiError(error);
  }

  const text = await response.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      if (response.ok) throw new ApiError("parse", response.status, "");
    }
  }

  if (!response.ok) {
    // A rejected token (expired, tampered, account removed) ends the session; the app shell then redirects to /login.
    if (response.status === 401 && !anonymous) clearSession({ expired: true });
    throw new ApiError("http", response.status, extractDetail(body));
  }
  return body as T;
}

/** Authenticated binary download (e.g. the Excel report). Errors are normalised like `request`. */
export async function requestBlob(path: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<Blob> {
  const headers: Record<string, string> = { Accept: "*/*" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let response: Response;
  try {
    response = await fetch(buildUrl(path), { headers, signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
  } catch (error) {
    throw toApiError(error);
  }
  if (!response.ok) {
    let detail = "";
    try {
      detail = extractDetail(await response.json());
    } catch {
      // non-JSON error body: keep the status only
    }
    if (response.status === 401) clearSession({ expired: true });
    throw new ApiError("http", response.status, detail);
  }
  try {
    return await response.blob();
  } catch (error) {
    throw toApiError(error);
  }
}
