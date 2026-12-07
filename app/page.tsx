import { DashboardView } from "@/components/features/dashboard/DashboardView";

// The root layout blocks on the language cookie, so this page can't be instant either.
export const instant = false;

export default function HomePage() {
  return <DashboardView />;
}
