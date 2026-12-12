"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { DASH } from "@/lib/format";
import { useCountUp } from "@/lib/hooks/useCountUp";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon, type IconName } from "./Icon";
import { Ltr } from "./Ltr";
import { Skeleton } from "./Skeleton";

interface KpiCardProps {
  label: string;
  /** Pre-formatted value. `null` = unavailable → "—" plus `unavailableReason`. */
  value: string | null;
  /**
   * Optional raw number behind `value`, to count up on first show. `format`
   * must produce the same text as `value` for `to` (the final frame shows `value`).
   */
  count?: { to: number; format: (n: number) => string };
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

export function KpiCard({ label, value, count, icon, hint, delta, unavailableReason, loading, wrap, className }: KpiCardProps) {
  const { t } = useT();
  const unavailable = value === null;

  return (
    <div
      className={cn(
        "@container flex min-w-0 flex-col rounded-xl border border-line bg-surface p-4 shadow-card transition-shadow duration-200 hover:shadow-card-hover sm:p-5",
        className,
      )}
    >
      <div className="flex items-center gap-2 text-meta text-fg-muted">
        {icon && (
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-text">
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
            className={cn(
              "mt-2.5 font-semibold tracking-tight tabular-nums",
              wrap ? "text-lg leading-snug break-words" : "truncate text-xl @[15rem]:text-2xl",
              unavailable ? "text-fg-subtle" : "text-fg",
            )}
            title={unavailable ? unavailableReason : value}
          >
            {unavailable ? (
              <span aria-label={`${t("states.unavailable")}${unavailableReason ? `: ${unavailableReason}` : ""}`}>{DASH}</span>
            ) : count ? (
              <CountUpValue value={value} count={count} />
            ) : (
              <Ltr>{value}</Ltr>
            )}
          </p>
          {unavailable && unavailableReason && <p className="mt-1 text-xs text-fg-subtle">{unavailableReason}</p>}
          {!unavailable && delta !== null && delta !== undefined && <Delta value={delta} />}
          {hint && <div className="mt-1 text-xs text-fg-subtle">{hint}</div>}
        </>
      )}
    </div>
  );
}

/**
 * The final text sits invisibly underneath and fixes the width, so the
 * animated number never shifts the layout. Screen readers get the final value only.
 */
function CountUpValue({ value, count }: { value: string; count: { to: number; format: (n: number) => string } }) {
  const { value: current, running } = useCountUp(count.to);
  // Once settled, render plain text so the card's truncation (with ellipsis) applies.
  if (!running) return <Ltr>{value}</Ltr>;
  return (
    <Ltr className="inline-grid">
      <span className="invisible col-start-1 row-start-1" aria-hidden="true">
        {value}
      </span>
      <span className="sr-only">{value}</span>
      <span className="col-start-1 row-start-1" aria-hidden="true">
        {count.format(current)}
      </span>
    </Ltr>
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
        "mt-1.5 inline-flex w-fit items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium",
        dir === "up" && "bg-success-soft text-success",
        dir === "down" && "bg-danger-soft text-danger",
        dir === "flat" && "bg-raised text-fg-muted",
      )}
    >
      {dir !== "flat" && <Icon name={dir === "up" ? "arrowUp" : "arrowDown"} className="size-3.5" />}
      <span>{text}</span>
    </p>
  );
}
