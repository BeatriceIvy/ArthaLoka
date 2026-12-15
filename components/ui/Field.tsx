import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

interface FieldShellProps {
  id: string;
  label: ReactNode;
  help?: ReactNode;
  error?: string | null;
  required?: boolean;
  requiredLabel?: string;
  optionalLabel?: string;
  children: ReactNode;
  className?: string;
}

/** Label + control + help + inline error, wired with aria-describedby. */
export function FieldShell({ id, label, help, error, required, requiredLabel, optionalLabel, children, className }: FieldShellProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="flex flex-wrap items-center gap-2 text-sm font-medium text-fg">
        {label}
        {required && requiredLabel && (
          <span className="rounded-md bg-primary-soft px-1.5 py-0.5 text-xs font-semibold text-primary-text">{requiredLabel}</span>
        )}
        {!required && optionalLabel && <span className="text-xs font-normal text-fg-subtle">({optionalLabel})</span>}
      </label>
      {children}
      {help && !error && (
        <p id={`${id}-help`} className="text-xs text-fg-subtle">
          {help}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="flex items-start gap-1 text-xs font-medium text-danger">
          <Icon name="alert" className="mt-px size-3.5" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export function describedBy(id: string, help?: ReactNode, error?: string | null) {
  return error ? `${id}-error` : help ? `${id}-help` : undefined;
}

const CONTROL =
  "block w-full max-w-full rounded-lg border bg-surface px-3 text-sm text-fg shadow-xs transition-[border-color,box-shadow] duration-150 placeholder:text-fg-subtle hover:border-fg-subtle focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary-line disabled:cursor-not-allowed disabled:bg-raised disabled:text-fg-subtle";

export function TextInput({ invalid, className, ...rest }: ComponentProps<"input"> & { invalid?: boolean }) {
  return (
    <input
      className={cn(CONTROL, "h-10 pointer-coarse:h-11", invalid ? "border-danger" : "border-line-strong", className)}
      aria-invalid={invalid || undefined}
      {...rest}
    />
  );
}

export function Select({ invalid, className, children, ...rest }: ComponentProps<"select"> & { invalid?: boolean }) {
  return (
    <select
      className={cn(CONTROL, "h-10 pe-8 pointer-coarse:h-11", invalid ? "border-danger" : "border-line-strong", className)}
      aria-invalid={invalid || undefined}
      {...rest}
    >
      {children}
    </select>
  );
}

export function Textarea({ invalid, className, ...rest }: ComponentProps<"textarea"> & { invalid?: boolean }) {
  return (
    <textarea
      className={cn(CONTROL, "min-h-24 resize-y py-2.5 leading-relaxed", invalid ? "border-danger" : "border-line-strong", className)}
      aria-invalid={invalid || undefined}
      {...rest}
    />
  );
}
