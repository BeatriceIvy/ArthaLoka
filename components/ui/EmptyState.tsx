import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";
import { Illustration, type IllustrationName } from "./Illustration";

interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  icon?: IconName;
  /** Larger spot illustration instead of the icon (page-level empty states). */
  illustration?: IllustrationName;
  /** Helpful next step (button/link). */
  action?: ReactNode;
  className?: string;
}

/** Icons that have a matching illustration get it automatically. */
const ICON_ART: Partial<Record<IconName, IllustrationName>> = {
  chart: "chart",
  table: "table",
  database: "datasets",
  bulb: "insights",
};

export function EmptyState({ title, description, icon = "database", illustration, action, className }: EmptyStateProps) {
  const art = illustration ?? ICON_ART[icon];
  return (
    <div className={cn("flex animate-fade flex-col items-center px-4 py-10 text-center", className)}>
      {art ? (
        <Illustration name={art} />
      ) : (
        <span className="grid size-12 place-items-center rounded-full bg-primary-soft text-primary-text">
          <Icon name={icon} className="size-6" />
        </span>
      )}
      <h3 className="mt-3 text-base font-semibold tracking-tight text-fg">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-fg-muted">{description}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
