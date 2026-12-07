import { DatasetPage } from "@/components/layout/DatasetPage";
import { PreviewView } from "@/components/features/import/PreviewView";

// The root layout blocks on the language cookie, so this page can't be instant either.
export const instant = false;

export default function Page({ params }: PageProps<"/datasets/[id]/preview">) {
  return <DatasetPage params={params} render={(id) => <PreviewView datasetId={id} />} />;
}
