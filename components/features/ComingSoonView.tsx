"use client";

import { useT } from "@/lib/i18n/I18nProvider";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";

/** Temporary placeholder for analytics pages (built in Phase 2). */
export function ComingSoonView({ section }: { datasetId: string; section: "overview" | "products" | "forecast" | "insights" }) {
  const { t } = useT();
  return (
    <>
      <PageHeader title={t(`nav.${section}`)} breadcrumbs={[{ label: t("nav.dashboard"), href: "/" }, { label: t(`nav.${section}`) }]} />
      <Card>
        <EmptyState title={t(`nav.${section}`)} description={t("charts.noData")} icon="chart" action={<ButtonLink href="/">{t("common.goToDashboard")}</ButtonLink>} />
      </Card>
    </>
  );
}
