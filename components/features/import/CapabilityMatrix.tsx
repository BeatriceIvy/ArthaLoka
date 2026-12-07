"use client";

import Link from "next/link";
import { CAPABILITY_KEYS, type Capabilities, type CapabilityKey } from "@/lib/api/types";
import { datasetPath } from "@/lib/datasets/routes";
import { useT } from "@/lib/i18n/I18nProvider";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";

/** Capabilities that depend on mapping a column (others depend on data volume). */
const MAPPING_DRIVEN: CapabilityKey[] = ["product_analytics", "category_analytics", "outlet_comparison", "payment_analysis", "quantity_analysis"];

/** Enabled/disabled matrix with the reason and how to unlock each capability. */
export function CapabilityMatrix({ datasetId, capabilities, note }: { datasetId: string; capabilities: Capabilities; note?: string }) {
  const { t, tn } = useT();
  const enabledCount = CAPABILITY_KEYS.filter((k) => capabilities[k]).length;
  return (
    <Card as="section" aria-labelledby="cap-title">
      <CardHeader
        id="cap-title"
        title={t("capabilities.title")}
        description={note ?? t("capabilities.description")}
        actions={<Badge tone="primary">{tn("capabilities.summary", enabledCount, { total: CAPABILITY_KEYS.length })}</Badge>}
      />
      <CardBody className="py-1">
        <ul className="divide-y divide-slate-100">
          {CAPABILITY_KEYS.map((key) => {
            const on = capabilities[key];
            return (
              <li key={key} className="flex flex-wrap items-start gap-x-4 gap-y-1 py-3 sm:flex-nowrap">
                <div className="w-full sm:w-28 sm:shrink-0">
                  {on ? (
                    <Badge tone="success" icon="checkCircle">
                      {t("capabilities.statusEnabled")}
                    </Badge>
                  ) : (
                    <Badge tone="neutral" icon="lock">
                      {t("capabilities.statusDisabled")}
                    </Badge>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900">{t(`capabilities.items.${key}.label`)}</p>
                  <p className="text-xs text-slate-600">
                    {on ? t(`capabilities.items.${key}.enabled`) : t(`capabilities.items.${key}.disabled`)}
                  </p>
                </div>
                {!on && MAPPING_DRIVEN.includes(key) && (
                  <Link
                    href={datasetPath(datasetId, "mapping")}
                    className="text-xs font-semibold text-nila-700 underline-offset-2 hover:underline"
                  >
                    {t("common.goToMapping")}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </CardBody>
    </Card>
  );
}
