"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "./Icon";

/**
 * Text produced by the backend (Indonesian only). Rendered as received,
 * marked `lang="id"`, never machine-translated.
 */
export function BackendText({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span lang="id" dir="auto" className={className}>
      {children}
    </span>
  );
}

/** Small note shown next to backend text when the UI language is not Indonesian. */
export function BackendNote({ className }: { className?: string }) {
  const { t, locale } = useT();
  if (locale === "id") return null;
  return (
    <p className={cn("flex items-start gap-1.5 text-xs text-slate-500", className)}>
      <Icon name="globe" className="mt-px size-3.5" />
      <span>{t("states.backendNote")}</span>
    </p>
  );
}
