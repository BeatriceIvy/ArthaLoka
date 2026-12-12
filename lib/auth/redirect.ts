export const AUTH_PATHS = ["/login", "/register"] as const;

export function isAuthPath(pathname: string | null): boolean {
  return pathname !== null && (AUTH_PATHS as readonly string[]).includes(pathname);
}

/** Only same-site relative paths are allowed as a post-login target (no open redirect). */
export function safeNext(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  if (isAuthPath(value.split(/[?#]/)[0] ?? "")) return null;
  return value;
}

export function loginUrl(currentPath: string | null): string {
  const next = safeNext(currentPath);
  return next && next !== "/" ? `/login?next=${encodeURIComponent(next)}` : "/login";
}

export function readNextParam(): string | null {
  if (typeof window === "undefined") return null;
  return safeNext(new URLSearchParams(window.location.search).get("next"));
}
