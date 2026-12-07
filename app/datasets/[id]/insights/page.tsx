import { DatasetPage } from "@/components/layout/DatasetPage";
import { InsightsView } from "@/components/features/analytics/InsightsView";

// The root layout blocks on the language cookie, so this page can't be instant either.
export const instant = false;

export default function Page({ params }: PageProps<"/datasets/[id]/insights">) {
  return <DatasetPage params={params} render={(id) => <InsightsView datasetId={id} />} />;
}
