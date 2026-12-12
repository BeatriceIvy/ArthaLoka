"use client";

import { useT } from "@/lib/i18n/I18nProvider";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";

export function NotFoundView() {
  const { t } = useT();
  return (
    <Card>
      <EmptyState
        title={t("states.pageNotFoundTitle")}
        description={t("states.pageNotFoundBody")}
        illustration="notFound"
        className="py-14"
        action={<ButtonLink href="/">{t("common.goToDashboard")}</ButtonLink>}
      />
    </Card>
  );
}
