import { DatasetPage } from "@/components/layout/DatasetPage";
import { OverviewView } from "@/components/features/analytics/OverviewView";

// The root layout blocks on the language cookie, so this page can't be instant either.
export const instant = false;

export default function Page({ params }: PageProps<"/datasets/[id]/overview">) {
  return <DatasetPage params={params} render={(id) => <OverviewView datasetId={id} />} />;
}
