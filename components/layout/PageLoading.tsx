"use client";

import { Skeleton, SkeletonCards } from "@/components/ui/Skeleton";

/** Generic page skeleton (route-level fallback). */
export function PageLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <SkeletonCards />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
