"use client";

import type { ReactNode } from "react";
import type { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n/I18nProvider";
import type { Translator } from "@/lib/i18n/translate";
import { BackendNote, BackendText } from "./BackendText";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { Illustration } from "./Illustration";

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

/** Error view: API `detail` (as received) + retry. The full view adds an illustration. */
export function ErrorState({ error, onRetry, title, actions, compact, className }: ErrorStateProps) {
  const { t } = useT();
  const { message, fromBackend } = describeApiError(error, t);
  const statusLine =
    error.kind === "http" && error.status > 0 && message !== t("states.httpStatus", { status: error.status })
      ? t("states.httpStatus", { status: error.status })
      : null;

  const body = (
    <>
      <p className="font-semibold text-fg">{title ?? t("states.errorTitle")}</p>
      <p className="mt-1 text-sm break-words text-danger">{fromBackend ? <BackendText>{message}</BackendText> : message}</p>
      {fromBackend && <BackendNote className="mt-1" />}
      {statusLine && <p className="mt-1 text-xs text-fg-subtle">{statusLine}</p>}
      {(onRetry || actions) && (
        <div className={cn("mt-4 flex flex-wrap gap-2", !compact && "justify-center")}>
          {onRetry && (
            <Button variant="secondary" size="sm" onClick={onRetry} icon={<Icon name="refresh" className="size-4" />}>
              {t("common.retry")}
            </Button>
          )}
          {actions}
        </div>
      )}
    </>
  );

  if (compact) {
    return (
      <div role="alert" className={cn("flex animate-fade items-start gap-3 rounded-xl border border-danger-line bg-danger-soft p-3", className)}>
        <Icon name="alert" className="mt-0.5 size-5 text-danger" />
        <div className="min-w-0 flex-1">{body}</div>
      </div>
    );
  }
  return (
    <div
      role="alert"
      className={cn("flex animate-fade flex-col items-center rounded-xl border border-danger-line bg-surface px-5 py-8 text-center shadow-card", className)}
    >
      <Illustration name="error" />
      <div className="mt-2 max-w-lg">{body}</div>
    </div>
  );
}
