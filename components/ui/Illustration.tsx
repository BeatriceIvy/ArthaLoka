import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Spot illustrations for empty, error, locked and not-found states.
 * Drawn with theme tokens only (fill and stroke token utilities), so they follow
 * light and dark mode. Always decorative: the text next to them carries the meaning.
 */
export type IllustrationName = "datasets" | "chart" | "table" | "insights" | "error" | "notFound" | "locked";

const S = { strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Soft backdrop shared by every illustration. */
function Backdrop() {
  return (
    <>
      <ellipse cx="80" cy="104" rx="52" ry="6" className="fill-raised" />
      <circle cx="80" cy="56" r="44" className="fill-primary-soft" />
    </>
  );
}

const ART: Record<IllustrationName, ReactNode> = {
  datasets: (
    <>
      <Backdrop />
      <rect x="46" y="38" width="56" height="62" rx="6" className="fill-surface stroke-line-strong" {...S} transform="rotate(-6 74 69)" />
      <rect x="56" y="30" width="56" height="62" rx="6" className="fill-surface stroke-line-strong" {...S} />
      <path d="M56 44h56M74 44v48M56 58h56M56 72h56" className="stroke-line" {...S} />
      <circle cx="112" cy="88" r="13" className="fill-primary" />
      <path d="M112 82v12M106 88h12" className="stroke-white" {...S} strokeWidth={2.25} />
    </>
  ),
  chart: (
    <>
      <Backdrop />
      <rect x="38" y="26" width="84" height="66" rx="7" className="fill-surface stroke-line-strong" {...S} />
      <path d="M50 80h60" className="stroke-line" {...S} />
      <path d="M50 70 64 58l12 8 14-16 12 6" className="stroke-fg-faint" {...S} strokeDasharray="3 5" />
      <circle cx="102" cy="40" r="3" className="fill-series-2" />
      <circle cx="64" cy="58" r="3" className="fill-series-1" />
    </>
  ),
  table: (
    <>
      <Backdrop />
      <rect x="36" y="28" width="88" height="64" rx="7" className="fill-surface stroke-line-strong" {...S} />
      <path d="M36 42h88" className="stroke-line-strong" {...S} />
      <rect x="44" y="33" width="20" height="4" rx="2" className="fill-primary" />
      <path d="M46 54h28M46 66h20M46 78h24M88 54h26M88 66h18M88 78h22" className="stroke-line" {...S} strokeWidth={3} />
    </>
  ),
  insights: (
    <>
      <Backdrop />
      <path d="M80 24a20 20 0 0 0-12 36c2.3 1.7 3.6 4.3 3.6 7.2V70h16.8v-2.8c0-2.9 1.3-5.5 3.6-7.2A20 20 0 0 0 80 24Z" className="fill-surface stroke-line-strong" {...S} />
      <path d="M73 78h14M75 85h10" className="stroke-line-strong" {...S} />
      <path d="M80 36v10M74 42h12" className="stroke-series-2" {...S} strokeWidth={2.25} />
      <path d="M112 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5ZM46 62l1.5 3.5L51 67l-3.5 1.5L46 72l-1.5-3.5L41 67l3.5-1.5L46 62Z" className="fill-primary" />
    </>
  ),
  error: (
    <>
      <Backdrop />
      <path d="M52 64h14l6-8M108 64H94l-6 8" className="stroke-line-strong" {...S} />
      <rect x="40" y="56" width="14" height="16" rx="3" className="fill-surface stroke-line-strong" {...S} />
      <rect x="106" y="48" width="14" height="16" rx="3" className="fill-surface stroke-line-strong" {...S} />
      <circle cx="80" cy="38" r="13" className="fill-danger-soft stroke-danger" {...S} />
      <path d="M80 32v7M80 44h.01" className="stroke-danger" {...S} strokeWidth={2.5} />
    </>
  ),
  notFound: (
    <>
      <Backdrop />
      <rect x="44" y="30" width="60" height="62" rx="7" className="fill-surface stroke-line-strong" {...S} />
      <path d="M54 44h30M54 54h40M54 64h22" className="stroke-line" {...S} strokeWidth={3} />
      <circle cx="102" cy="72" r="15" className="fill-surface stroke-primary" {...S} strokeWidth={2.5} />
      <path d="M113 83l9 9" className="stroke-primary" {...S} strokeWidth={3} />
      <path d="M98 68.5a4 4 0 1 1 5.5 3.7c-1 .4-1.5 1.2-1.5 2.3M102 78h.01" className="stroke-primary-text" {...S} strokeWidth={2} />
    </>
  ),
  locked: (
    <>
      <Backdrop />
      <rect x="36" y="32" width="72" height="54" rx="7" className="fill-surface stroke-line-strong" {...S} />
      <path d="M46 74V62M58 74V54M70 74V66M82 74V50M94 74V58" className="stroke-line" {...S} strokeWidth={5} />
      <rect x="98" y="68" width="26" height="22" rx="4" className="fill-primary" />
      <path d="M104 68v-5a7 7 0 0 1 14 0v5" className="stroke-primary" {...S} strokeWidth={2.5} fill="none" />
      <path d="M111 76v6" className="stroke-white" {...S} strokeWidth={2.5} />
    </>
  ),
};

export function Illustration({ name, className }: { name: IllustrationName; className?: string }) {
  return (
    <svg viewBox="0 0 160 112" fill="none" className={cn("h-28 w-40 shrink-0", className)} aria-hidden="true" focusable="false">
      {ART[name]}
    </svg>
  );
}
