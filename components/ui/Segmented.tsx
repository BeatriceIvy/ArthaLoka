"use client";

import { cn } from "@/lib/cn";

interface SegmentedProps<T extends string | number> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/** Small toggle group (granularity, top-N, horizon). Keyboard focusable buttons with aria-pressed. */
export function Segmented<T extends string | number>({ label, options, value, onChange, className }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className={cn("inline-flex rounded-lg border border-slate-300 bg-white p-0.5", className)}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "h-7 rounded-md px-2.5 text-xs font-semibold whitespace-nowrap transition-colors",
              active ? "bg-nila-700 text-white" : "text-slate-600 hover:bg-slate-100",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
