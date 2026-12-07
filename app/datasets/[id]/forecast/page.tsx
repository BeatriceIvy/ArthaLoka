import { DatasetPage } from "@/components/layout/DatasetPage";
import { ForecastView } from "@/components/features/analytics/ForecastView";

// The root layout blocks on the language cookie, so this page can't be instant either.
export const instant = false;

export default function Page({ params }: PageProps<"/datasets/[id]/forecast">) {
  return <DatasetPage params={params} render={(id) => <ForecastView datasetId={id} />} />;
}
