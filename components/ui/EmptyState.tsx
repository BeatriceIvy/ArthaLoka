import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";

interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  icon?: IconName;
  /** Helpful next step (button/link). */
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, icon = "database", action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center px-4 py-10 text-center", className)}>
      <span className="grid size-12 place-items-center rounded-full bg-nila-50 text-nila-600">
        <Icon name={icon} className="size-6" />
      </span>
      <h3 className="mt-3 text-base font-semibold text-slate-900">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-slate-600">{description}</p>}
      {action && <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
