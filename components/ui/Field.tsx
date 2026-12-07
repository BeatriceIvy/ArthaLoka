import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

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
      <label htmlFor={id} className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-800">
        {label}
        {required && requiredLabel && (
          <span className="rounded bg-nila-50 px-1.5 py-0.5 text-[11px] font-semibold text-nila-700">{requiredLabel}</span>
        )}
        {!required && optionalLabel && <span className="text-xs font-normal text-slate-500">({optionalLabel})</span>}
      </label>
      {children}
      {help && !error && (
        <p id={`${id}-help`} className="text-xs text-slate-500">
          {help}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="flex items-center gap-1 text-xs font-medium text-danger-600">
          <span aria-hidden="true">!</span> {error}
        </p>
      )}
    </div>
  );
}

export function describedBy(id: string, help?: ReactNode, error?: string | null) {
  return error ? `${id}-error` : help ? `${id}-help` : undefined;
}

const CONTROL =
  "block w-full rounded-lg border bg-white px-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-nila-500 focus:outline-none focus:ring-2 focus:ring-nila-200 disabled:bg-slate-50";

export function TextInput({ invalid, className, ...rest }: ComponentProps<"input"> & { invalid?: boolean }) {
  return (
    <input
      className={cn(CONTROL, "h-10", invalid ? "border-danger-600" : "border-slate-300", className)}
      aria-invalid={invalid || undefined}
      {...rest}
    />
  );
}

export function Select({ invalid, className, children, ...rest }: ComponentProps<"select"> & { invalid?: boolean }) {
  return (
    <select
      className={cn(CONTROL, "h-10 pe-8", invalid ? "border-danger-600" : "border-slate-300", className)}
      aria-invalid={invalid || undefined}
      {...rest}
    >
      {children}
    </select>
  );
}
