import { DatasetPage } from "@/components/layout/DatasetPage";
import { ComingSoonView } from "@/components/features/ComingSoonView";

// Phase 2 replaces this placeholder with the real analytics view.
// The root layout blocks on the language cookie, so this page can't be instant either.
export const instant = false;

export default function Page({ params }: PageProps<"/datasets/[id]/forecast">) {
  return <DatasetPage params={params} render={(id) => <ComingSoonView datasetId={id} section="forecast" />} />;
}
