import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";
import { Illustration } from "./Illustration";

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
    <div className={cn("flex animate-fade items-center gap-4 rounded-xl border border-dashed border-line-strong bg-raised/50 p-4 sm:p-5", className)}>
      <Illustration name="locked" className="hidden h-20 w-28 sm:block" />
      <span className="grid size-9 shrink-0 place-items-center self-start rounded-lg bg-surface text-fg-muted ring-1 ring-line sm:hidden">
        <Icon name="lock" className="size-4.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-fg">
          <Icon name="lock" className="hidden size-4 text-fg-subtle sm:block" />
          {title}
        </p>
        <p className="mt-0.5 text-sm text-fg-muted">{reason}</p>
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}
