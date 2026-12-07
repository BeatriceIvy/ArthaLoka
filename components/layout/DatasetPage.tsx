import { Suspense, type ReactNode } from "react";
import { PageLoading } from "./PageLoading";

interface DatasetPageProps {
  params: Promise<{ id: string }>;
  render: (datasetId: string) => ReactNode;
}

/** Resolves the `[id]` route param inside Suspense and renders the client view. */
export function DatasetPage({ params, render }: DatasetPageProps) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Resolved params={params} render={render} />
    </Suspense>
  );
}

async function Resolved({ params, render }: DatasetPageProps) {
  const { id } = await params;
  return render(decodeURIComponent(id));
}
