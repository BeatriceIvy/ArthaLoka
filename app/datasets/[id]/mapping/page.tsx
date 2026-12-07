import { DatasetPage } from "@/components/layout/DatasetPage";
import { MappingView } from "@/components/features/import/MappingView";

// The root layout blocks on the language cookie, so this page can't be instant either.
export const instant = false;

export default function Page({ params }: PageProps<"/datasets/[id]/mapping">) {
  return <DatasetPage params={params} render={(id) => <MappingView datasetId={id} />} />;
}
