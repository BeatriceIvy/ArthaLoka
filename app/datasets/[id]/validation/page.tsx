import { DatasetPage } from "@/components/layout/DatasetPage";
import { ValidationView } from "@/components/features/import/ValidationView";

// The root layout blocks on the language cookie, so this page can't be instant either.
export const instant = false;

export default function Page({ params }: PageProps<"/datasets/[id]/validation">) {
  return <DatasetPage params={params} render={(id) => <ValidationView datasetId={id} />} />;
}
