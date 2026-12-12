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
    <div role="group" aria-label={label} className={cn("inline-flex rounded-lg bg-raised p-0.5 ring-1 ring-line ring-inset", className)}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "pressable h-8 rounded-md px-3 text-xs font-semibold whitespace-nowrap pointer-coarse:h-10",
              active ? "bg-surface text-fg shadow-xs ring-1 ring-line" : "text-fg-muted hover:text-fg",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
