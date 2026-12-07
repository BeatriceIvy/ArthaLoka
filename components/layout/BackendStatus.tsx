"use client";

import { cn } from "@/lib/cn";
import { useHealth } from "@/lib/hooks/useHealth";
import { useT } from "@/lib/i18n/I18nProvider";

const DOT = {
  checking: "bg-slate-400 animate-pulse",
  online: "bg-zamrud-500",
  offline: "bg-danger-600",
  mock: "bg-warn-600",
} as const;

/** "Is the backend reachable?" indicator (GET /health every 30 s). */
export function BackendStatus({ className }: { className?: string }) {
  const { t } = useT();
  const status = useHealth();
  return (
    <p
      className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-xs text-slate-700 ring-1 ring-slate-200", className)}
      role="status"
      aria-live="polite"
    >
      <span className={cn("size-2 rounded-full", DOT[status])} aria-hidden="true" />
      <span className="sr-only">{t("shell.backendStatus")}: </span>
      {t(`shell.backend.${status}`)}
    </p>
  );
}
