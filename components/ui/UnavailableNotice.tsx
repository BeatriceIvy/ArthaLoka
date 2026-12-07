import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

interface UnavailableNoticeProps {
  title: string;
  /** Why it is unavailable (e.g. "Kolom kategori belum dipetakan"). */
  reason: ReactNode;
  action?: ReactNode;
  className?: string;
}

/** Explains why a metric/block is not shown, instead of rendering a fake zero. */
export function UnavailableNotice({ title, reason, action, className }: UnavailableNoticeProps) {
  return (
    <div className={cn("flex items-start gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4", className)}>
      <Icon name="lock" className="mt-0.5 size-5 text-slate-500" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-800">{title}</p>
        <p className="mt-0.5 text-sm text-slate-600">{reason}</p>
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  );
}
