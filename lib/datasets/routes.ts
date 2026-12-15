/** URL helpers so the dataset id always lives in the path (refreshable/shareable). */
export const DATASET_SECTIONS = ["preview", "mapping", "validation", "overview", "products", "forecast", "insights", "advisor"] as const;
export type DatasetSection = (typeof DATASET_SECTIONS)[number];

export function datasetPath(id: string, section: DatasetSection): string {
  return `/datasets/${encodeURIComponent(id)}/${section}`;
}

export function sectionFromPath(pathname: string): DatasetSection | null {
  const match = /^\/datasets\/[^/]+\/([^/?#]+)/.exec(pathname);
  const section = match?.[1];
  return section && (DATASET_SECTIONS as readonly string[]).includes(section) ? (section as DatasetSection) : null;
}
