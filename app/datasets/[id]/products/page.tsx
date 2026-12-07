import { DatasetPage } from "@/components/layout/DatasetPage";
import { ProductsView } from "@/components/features/analytics/ProductsView";

// The root layout blocks on the language cookie, so this page can't be instant either.
export const instant = false;

export default function Page({ params }: PageProps<"/datasets/[id]/products">) {
  return <DatasetPage params={params} render={(id) => <ProductsView datasetId={id} />} />;
}
