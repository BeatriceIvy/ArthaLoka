"use client";

import { datasetPath } from "@/lib/datasets/routes";
import { useT } from "@/lib/i18n/I18nProvider";
import { Stepper } from "@/components/ui/Stepper";

const ORDER = ["upload", "preview", "mapping", "validation"] as const;
type ImportStep = (typeof ORDER)[number];

/** Upload → Preview → Mapping → Validation progress for the import flow. */
export function ImportSteps({ current, datasetId }: { current: ImportStep; datasetId?: string }) {
  const { t } = useT();
  const steps = ORDER.map((step) => ({
    id: step,
    label: t(`steps.${step}`),
    href: step === "upload" ? "/import" : datasetId ? datasetPath(datasetId, step) : undefined,
  }));
  return <Stepper steps={steps} currentIndex={ORDER.indexOf(current)} label={t("steps.label")} />;
}
