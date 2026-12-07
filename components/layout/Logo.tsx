import { cn } from "@/lib/cn";

/** Padma (lotus) mark + "ArthaLoka" wordmark (brand name is never translated). */
export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)} dir="ltr">
      <svg viewBox="0 0 40 40" className="size-8 shrink-0" aria-hidden="true">
        <circle cx="20" cy="20" r="19" className="fill-nila-700" />
        <g className="fill-zamrud-300">
          <path d="M20 9c3 3.2 4.4 7 4.4 10.6S22.9 26.2 20 28c-2.9-1.8-4.4-4.8-4.4-8.4S17 12.2 20 9Z" />
          <path className="fill-zamrud-200" d="M10.5 15.5c3.9.4 7 2.5 8.6 5.6s1.3 5.6.9 6.9c-1.4.2-4.6-.3-6.9-2.6s-3-6.1-2.6-9.9Z" />
          <path className="fill-zamrud-200" d="M29.5 15.5c-3.9.4-7 2.5-8.6 5.6s-1.3 5.6-.9 6.9c1.4.2 4.6-.3 6.9-2.6s3-6.1 2.6-9.9Z" />
        </g>
        <path d="M11 29.5h18" className="stroke-white" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      {!compact && (
        <span className="text-lg font-semibold tracking-tight text-nila-700">
          Artha<span className="text-zamrud-600">Loka</span>
        </span>
      )}
    </span>
  );
}
