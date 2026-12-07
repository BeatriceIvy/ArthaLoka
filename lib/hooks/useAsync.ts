"use client";

import { useCallback, useEffect, useEffectEvent, useState } from "react";
import { toApiError, type ApiError } from "@/lib/api/errors";

export type AsyncState<T> =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; error: ApiError }
  | { status: "success"; data: T };

type Settled<T> = Extract<AsyncState<T>, { status: "error" | "success" }>;

/**
 * Minimal data hook: runs `fn` whenever `key` changes (pass `null` to skip).
 * Exposes the four view states (loading / error / success; empty is decided
 * by the view) plus `reload` for retry buttons.
 */
export function useAsync<T>(key: string | null, fn: () => Promise<T>): AsyncState<T> & { reload: () => void } {
  const [nonce, setNonce] = useState(0);
  const [result, setResult] = useState<{ key: string; state: Settled<T> } | null>(null);
  const requestKey = key === null ? null : `${key}#${nonce}`;
  const run = useEffectEvent(fn);

  useEffect(() => {
    if (requestKey === null) return;
    let cancelled = false;
    run().then(
      (data) => {
        if (!cancelled) setResult({ key: requestKey, state: { status: "success", data } });
      },
      (error: unknown) => {
        if (!cancelled) setResult({ key: requestKey, state: { status: "error", error: toApiError(error) } });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [requestKey]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  let state: AsyncState<T>;
  if (requestKey === null) state = { status: "idle" };
  else if (result && result.key === requestKey) state = result.state;
  else state = { status: "loading" };

  return { ...state, reload };
}
