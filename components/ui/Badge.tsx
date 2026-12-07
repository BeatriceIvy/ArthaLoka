import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";

export type BadgeTone = "neutral" | "primary" | "success" | "warning" | "danger" | "info";

const TONES: Record<BadgeTone, string> = {
  neutral: "bg-slate-100 text-slate-700 ring-slate-200",
  primary: "bg-nila-50 text-nila-700 ring-nila-200",
  success: "bg-zamrud-50 text-zamrud-700 ring-zamrud-200",
  warning: "bg-warn-50 text-warn-800 ring-warn-100",
  danger: "bg-danger-50 text-danger-800 ring-danger-100",
  info: "bg-nila-50 text-nila-600 ring-nila-100",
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
        "inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        TONES[tone],
        className,
      )}
    >
      {icon && <Icon name={icon} className="size-3.5" />}
      <span className="truncate">{children}</span>
    </span>
  );
}
