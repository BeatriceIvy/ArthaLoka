"use client";

import { useEffect, useState } from "react";
import { api, USE_MOCK } from "@/lib/api";

export type HealthStatus = "checking" | "online" | "offline" | "mock";

const INTERVAL_MS = 30_000;

/** Polls GET /health to show whether the backend is reachable. */
export function useHealth(): HealthStatus {
  const [status, setStatus] = useState<HealthStatus>(USE_MOCK ? "mock" : "checking");

  useEffect(() => {
    if (USE_MOCK) return;
    let cancelled = false;
    const check = () =>
      api.health().then(
        () => !cancelled && setStatus("online"),
        () => !cancelled && setStatus("offline"),
      );
    check();
    const timer = window.setInterval(check, INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  return status;
}
