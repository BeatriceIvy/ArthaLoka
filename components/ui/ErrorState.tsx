"use client";

import type { ReactNode } from "react";
import type { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n/I18nProvider";
import type { Translator } from "@/lib/i18n/translate";
import { BackendNote, BackendText } from "./BackendText";
import { Button } from "./Button";
import { Icon } from "./Icon";

/** Human-readable message for an ApiError; `fromBackend` marks Indonesian server text. */
export function describeApiError(error: ApiError, t: Translator["t"]): { message: string; fromBackend: boolean } {
  if (error.kind === "network") return { message: t("states.networkError"), fromBackend: false };
  if (error.kind === "timeout") return { message: t("states.timeoutError"), fromBackend: false };
  if (error.kind === "http" && error.message) return { message: error.message, fromBackend: true };
  if (error.kind === "http") return { message: t("states.httpStatus", { status: error.status }), fromBackend: false };
  return { message: t("states.unknownError"), fromBackend: false };
}

interface ErrorStateProps {
  error: ApiError;
  onRetry?: () => void;
  title?: string;
  /** Extra actions next to the retry button. */
  actions?: ReactNode;
  compact?: boolean;
  className?: string;
}

/** Error view: API `detail` (as received) + retry. */
export function ErrorState({ error, onRetry, title, actions, compact, className }: ErrorStateProps) {
  const { t } = useT();
  const { message, fromBackend } = describeApiError(error, t);
  return (
    <div
      role="alert"
      className={cn(
        "rounded-xl border border-danger-100 bg-danger-50 text-danger-800",
        compact ? "p-3" : "p-5",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <Icon name="alert" className="mt-0.5 size-5 text-danger-600" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{title ?? t("states.errorTitle")}</p>
          <p className="mt-1 text-sm break-words">
            {fromBackend ? <BackendText>{message}</BackendText> : message}
          </p>
          {fromBackend && <BackendNote className="mt-1 text-danger-800/80" />}
          {error.kind === "http" && error.status > 0 && message !== t("states.httpStatus", { status: error.status }) && (
            <p className="mt-1 text-xs opacity-75">{t("states.httpStatus", { status: error.status })}</p>
          )}
          {(onRetry || actions) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {onRetry && (
                <Button variant="secondary" size="sm" onClick={onRetry} icon={<Icon name="refresh" className="size-4" />}>
                  {t("common.retry")}
                </Button>
              )}
              {actions}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
