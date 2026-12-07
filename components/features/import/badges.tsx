"use client";

import type { DatasetStatus } from "@/lib/api/types";
import { useT } from "@/lib/i18n/I18nProvider";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import type { IconName } from "@/components/ui/Icon";

type TypeGroup = "number" | "text" | "date" | "boolean" | "unknown";

/** Groups pandas dtypes ("int64", "float64", "object", "datetime64[ns]", "bool") for display. */
export function typeGroup(dtype: string): TypeGroup {
  const d = dtype.toLowerCase();
  if (/^u?int|^float|decimal|number/.test(d)) return "number";
  if (d.startsWith("datetime") || d.startsWith("date") || d.includes("timestamp")) return "date";
  if (d.startsWith("bool")) return "boolean";
  if (d === "object" || d.startsWith("str") || d === "category") return "text";
  return "unknown";
}

const TYPE_TONE: Record<TypeGroup, BadgeTone> = {
  number: "primary",
  text: "neutral",
  date: "success",
  boolean: "warning",
  unknown: "neutral",
};

/** Friendly type label with the raw dtype kept visible for transparency. */
export function TypeBadge({ dtype }: { dtype: string }) {
  const { t } = useT();
  const group = typeGroup(dtype);
  return (
    <span className="inline-flex items-center gap-1.5">
      <Badge tone={TYPE_TONE[group]}>{t(`types.${group}`)}</Badge>
      <code className="text-[11px] text-slate-500" dir="ltr">
        {dtype}
      </code>
    </span>
  );
}

const STATUS_STYLE: Record<string, { tone: BadgeTone; icon: IconName }> = {
  ready: { tone: "success", icon: "checkCircle" },
  uploaded: { tone: "warning", icon: "upload" },
  processing: { tone: "info", icon: "refresh" },
};

export function StatusBadge({ status }: { status: DatasetStatus }) {
  const { t } = useT();
  const style = STATUS_STYLE[status] ?? { tone: "neutral" as const, icon: "info" as const };
  const label =
    status === "ready" || status === "uploaded" || status === "processing"
      ? t(`status.${status as "ready" | "uploaded" | "processing"}`)
      : t("status.unknownStatus", { status });
  return (
    <Badge tone={style.tone} icon={style.icon}>
      {label}
    </Badge>
  );
}
