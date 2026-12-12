import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";

export type BadgeTone = "neutral" | "primary" | "success" | "warning" | "danger" | "info";

const TONES: Record<BadgeTone, string> = {
  neutral: "bg-hover text-fg-muted ring-line",
  primary: "bg-primary-soft text-primary-text ring-primary-line",
  success: "bg-success-soft text-success ring-success-line",
  warning: "bg-warn-soft text-warn ring-warn-line",
  danger: "bg-danger-soft text-danger ring-danger-line",
  info: "bg-primary-soft text-primary-text ring-primary-line",
};

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  /** Icon reinforces meaning so tone is never the only signal. */
  icon?: IconName;
  className?: string;
}

export function Badge({ children, tone = "neutral", icon, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        TONES[tone],
        className,
      )}
    >
      {icon && <Icon name={icon} className="size-3.5" />}
      <span className="truncate">{children}</span>
    </span>
  );
}
