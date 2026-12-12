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
    <Tag className={cn("rounded-xl border border-line bg-surface shadow-card", className)} {...rest}>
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
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line-soft px-4 py-3.5 sm:px-5">
      <div className="min-w-0">
        <Heading id={id} className="text-base font-semibold tracking-tight text-fg">
          {title}
        </Heading>
        {description && <p className="mt-0.5 text-meta text-fg-subtle">{description}</p>}
      </div>
      {actions && <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function CardBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("p-4 sm:p-5", className)}>{children}</div>;
}
