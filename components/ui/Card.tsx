import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface CardProps {
  children: ReactNode;
  className?: string;
  /** Renders as <section> with an accessible name when `title` is given via CardHeader. */
  as?: "div" | "section" | "article" | "li" | "aside";
  "aria-labelledby"?: string;
}

/** Base surface for grouped content. */
export function Card({ children, className, as: Tag = "div", ...rest }: CardProps) {
  return (
    <Tag className={cn("rounded-xl border border-slate-200 bg-white shadow-card", className)} {...rest}>
      {children}
    </Tag>
  );
}

interface CardHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  id?: string;
  /** Heading level for document outline. */
  level?: 2 | 3;
}

export function CardHeader({ title, description, actions, id, level = 2 }: CardHeaderProps) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
      <div className="min-w-0">
        <Heading id={id} className="text-base font-semibold text-slate-900">
          {title}
        </Heading>
        {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function CardBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("px-4 py-4 sm:px-5", className)}>{children}</div>;
}
