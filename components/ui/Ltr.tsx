import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Keeps numbers, Rp amounts, dates and codes left-to-right inside RTL text. */
export function Ltr({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <bdi dir="ltr" className={cn("ltr-isolate", className)}>
      {children}
    </bdi>
  );
}
