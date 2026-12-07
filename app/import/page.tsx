import { UploadView } from "@/components/features/import/UploadView";

// The root layout blocks on the language cookie, so this page can't be instant either.
export const instant = false;

export default function ImportPage() {
  return <UploadView />;
}
