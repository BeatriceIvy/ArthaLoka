"use client";

import { cn } from "@/lib/cn";
import { useHealth } from "@/lib/hooks/useHealth";
import { useT } from "@/lib/i18n/I18nProvider";

const DOT = {
  checking: "bg-fg-subtle animate-pulse",
  online: "bg-success-solid",
  offline: "bg-danger-solid",
  mock: "bg-warn-solid",
} as const;

/** "Is the backend reachable?" indicator (GET /health every 30 s). */
export function BackendStatus({ className }: { className?: string }) {
  const { t } = useT();
  const status = useHealth();
  return (
    <p
      className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-surface px-2.5 py-1 text-xs text-fg-muted ring-1 ring-line ring-inset", className)}
      role="status"
      aria-live="polite"
    >
      <span className={cn("size-2 rounded-full", DOT[status])} aria-hidden="true" />
      <span className="sr-only">{t("shell.backendStatus")}: </span>
      {t(`shell.backend.${status}`)}
    </p>
  );
}
