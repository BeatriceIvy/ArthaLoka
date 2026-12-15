import { DatasetPage } from "@/components/layout/DatasetPage";
import { AdvisorView } from "@/components/features/analytics/AdvisorView";

// The root layout blocks on the language cookie, so this page can't be instant either.
export const instant = false;

export default function Page({ params }: PageProps<"/datasets/[id]/advisor">) {
  return <DatasetPage params={params} render={(id) => <AdvisorView datasetId={id} />} />;
}
