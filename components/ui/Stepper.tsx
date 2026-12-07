"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "./Icon";

export interface Step {
  id: string;
  label: string;
  /** Only completed steps (and the current one) are links. */
  href?: string;
}

interface StepperProps {
  steps: Step[];
  currentIndex: number;
  label: string;
}

/** Horizontal progress stepper; order follows reading direction (mirrors in RTL). */
export function Stepper({ steps, currentIndex, label }: StepperProps) {
  const { t } = useT();
  return (
    <nav aria-label={label}>
      <p className="sr-only">{t("steps.stepOf", { current: currentIndex + 1, total: steps.length })}</p>
      <ol className="flex items-center gap-1 overflow-x-auto pb-1 sm:gap-2">
        {steps.map((step, i) => {
          const done = i < currentIndex;
          const current = i === currentIndex;
          const inner = (
            <>
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold ring-1",
                  done && "bg-zamrud-600 text-white ring-zamrud-600",
                  current && "bg-nila-700 text-white ring-nila-700",
                  !done && !current && "bg-white text-slate-500 ring-slate-300",
                )}
              >
                {done ? <Icon name="check" className="size-4" /> : <bdi>{i + 1}</bdi>}
              </span>
              <span className={cn("text-sm whitespace-nowrap", current ? "font-semibold text-slate-900" : "text-slate-600")}>
                {step.label}
                {done && <span className="sr-only"> ({t("steps.completed")})</span>}
              </span>
            </>
          );
          return (
            <li key={step.id} className="flex shrink-0 items-center gap-1 sm:gap-2" aria-current={current ? "step" : undefined}>
              {step.href && (done || current) ? (
                <Link href={step.href} className="flex items-center gap-2 rounded-lg px-1 py-1 hover:bg-slate-100">
                  {inner}
                </Link>
              ) : (
                <span className="flex items-center gap-2 px-1 py-1">{inner}</span>
              )}
              {i < steps.length - 1 && (
                <Icon name="chevron" directional className={cn("size-4", done ? "text-zamrud-600" : "text-slate-300")} />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
