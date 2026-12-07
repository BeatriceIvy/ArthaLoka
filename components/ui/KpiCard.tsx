"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { DASH } from "@/lib/format";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon, type IconName } from "./Icon";
import { Ltr } from "./Ltr";
import { Skeleton } from "./Skeleton";

interface KpiCardProps {
  label: string;
  /** Pre-formatted value. `null` = unavailable → "—" plus `unavailableReason`. */
  value: string | null;
  icon?: IconName;
  /** Secondary line (e.g. date range). */
  hint?: ReactNode;
  /** Change in percent units (12.3 = +12.3%). `null`/undefined hides the delta. */
  delta?: number | null;
  /** Explains why the value is missing (rule: never show unavailable as 0). */
  unavailableReason?: string;
  loading?: boolean;
  /** Let long text values wrap (e.g. algorithm names) instead of truncating. */
  wrap?: boolean;
  className?: string;
}

export function KpiCard({ label, value, icon, hint, delta, unavailableReason, loading, wrap, className }: KpiCardProps) {
  const { t } = useT();
  const unavailable = value === null;

  return (
    <div className={cn("flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-card", className)}>
      <div className="flex items-center gap-2 text-sm text-slate-600">
        {icon && (
          <span className="grid size-7 place-items-center rounded-lg bg-nila-50 text-nila-700">
            <Icon name={icon} className="size-4" />
          </span>
        )}
        <span className="truncate font-medium">{label}</span>
      </div>
      {loading ? (
        <>
          <Skeleton className="mt-3 h-7 w-3/4" />
          <Skeleton className="mt-2 h-3 w-1/2" />
        </>
      ) : (
        <>
          <p
            className={cn("mt-2 font-semibold tracking-tight", wrap ? "text-lg leading-snug break-words" : "truncate text-2xl", unavailable ? "text-slate-400" : "text-slate-900")}
            title={unavailable ? unavailableReason : value}
          >
            {unavailable ? (
              <span aria-label={`${t("states.unavailable")}${unavailableReason ? `: ${unavailableReason}` : ""}`}>{DASH}</span>
            ) : (
              <Ltr>{value}</Ltr>
            )}
          </p>
          {unavailable && unavailableReason && <p className="mt-1 text-xs text-slate-500">{unavailableReason}</p>}
          {!unavailable && delta !== null && delta !== undefined && <Delta value={delta} />}
          {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
        </>
      )}
    </div>
  );

}

/** Percent change with arrow + words, so meaning never relies on colour alone. */
export function Delta({ value }: { value: number }) {
  const { t, fmt } = useT();
  const dir = value > 0 ? "up" : value < 0 ? "down" : "flat";
  const formatted = fmt.percent(Math.abs(value), { decimals: 2 });
  const text =
    dir === "up"
      ? t("kpi.deltaUp", { value: formatted })
      : dir === "down"
        ? t("kpi.deltaDown", { value: formatted })
        : t("kpi.deltaFlat", { value: formatted });
  return (
    <p
      className={cn(
        "mt-1 inline-flex items-center gap-1 text-xs font-medium",
        dir === "up" && "text-zamrud-700",
        dir === "down" && "text-danger-600",
        dir === "flat" && "text-slate-600",
      )}
    >
      {dir !== "flat" && <Icon name={dir === "up" ? "arrowUp" : "arrowDown"} className="size-3.5" />}
      <span>{text}</span>
    </p>
  );
}
