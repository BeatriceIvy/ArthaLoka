"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { EmptyState } from "./EmptyState";

export interface Column<Row> {
  key: string;
  header: ReactNode;
  cell: (row: Row, index: number) => ReactNode;
  /** Numeric columns align to the end (right in LTR, left in RTL). */
  align?: "start" | "end" | "center";
  /** Truncate long text with a tooltip (cell must return a string for the title). */
  truncate?: boolean;
  className?: string;
}

interface DataTableProps<Row> {
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row, index: number) => string;
  /** Visible caption describing the table (also its accessible name). */
  caption?: ReactNode;
  captionHidden?: boolean;
  emptyTitle?: string;
  emptyDescription?: ReactNode;
  /** Max height before the body scrolls (header stays sticky). */
  maxHeight?: string;
  dense?: boolean;
  className?: string;
}

const ALIGN = { start: "text-start", end: "text-end", center: "text-center" } as const;

/** Sticky header, horizontal scroll on small screens, truncation and empty state. */
export function DataTable<Row>({
  columns,
  rows,
  rowKey,
  caption,
  captionHidden,
  emptyTitle,
  emptyDescription,
  maxHeight = "28rem",
  dense,
  className,
}: DataTableProps<Row>) {
  if (rows.length === 0 && emptyTitle) {
    return <EmptyState title={emptyTitle} description={emptyDescription} icon="table" className="py-8" />;
  }
  return (
    <div
      className={cn("overflow-auto rounded-lg border border-slate-200", className)}
      style={{ maxHeight }}
      tabIndex={0}
      role="region"
      aria-label={typeof caption === "string" ? caption : undefined}
    >
      <table className="w-full border-collapse text-sm">
        {caption && <caption className={cn("px-3 py-2 text-start text-xs text-slate-500", captionHidden && "sr-only")}>{caption}</caption>}
        <thead className="sticky top-0 z-10 bg-slate-50">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={cn(
                  "border-b border-slate-200 px-3 font-semibold whitespace-nowrap text-slate-700",
                  dense ? "py-2" : "py-2.5",
                  ALIGN[col.align ?? "start"],
                  col.className,
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={rowKey(row, index)} className="odd:bg-white even:bg-slate-50/60 hover:bg-nila-50/40">
              {columns.map((col) => {
                const content = col.cell(row, index);
                return (
                  <td
                    key={col.key}
                    className={cn(
                      "border-b border-slate-100 px-3 align-top text-slate-800 [&_.ltr-isolate]:whitespace-nowrap",
                      dense ? "py-1.5" : "py-2",
                      ALIGN[col.align ?? "start"],
                      col.truncate && "max-w-[16rem] truncate",
                      col.className,
                    )}
                    title={col.truncate && typeof content === "string" ? content : undefined}
                  >
                    {content}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
