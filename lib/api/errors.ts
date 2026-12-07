export type ApiErrorKind = "http" | "network" | "timeout" | "parse";

/**
 * Normalised API error. For `http` errors `message` is the backend's
 * `detail` (Indonesian text, shown as received). For other kinds the UI
 * shows a translated message based on `kind`.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly kind: ApiErrorKind;

  constructor(kind: ApiErrorKind, status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
  }

  get isNotFound(): boolean {
    return this.kind === "http" && this.status === 404;
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError")) {
    return new ApiError("timeout", 0, "");
  }
  if (error instanceof TypeError) return new ApiError("network", 0, "");
  return new ApiError("parse", 0, error instanceof Error ? error.message : "");
}
