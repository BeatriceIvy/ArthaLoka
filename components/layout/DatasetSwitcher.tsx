"use client";

import { usePathname, useRouter } from "next/navigation";
import { useId } from "react";
import { useActiveDataset } from "@/lib/datasets/useActiveDataset";
import { useDatasetRegistry } from "@/lib/datasets/registry";
import { datasetPath, sectionFromPath } from "@/lib/datasets/routes";
import { useT } from "@/lib/i18n/I18nProvider";
import { Select } from "@/components/ui/Field";

/** Switch between datasets known to this browser, keeping the current section. */
export function DatasetSwitcher({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useT();
  const id = useId();
  const router = useRouter();
  const pathname = usePathname();
  const { datasets } = useDatasetRegistry();
  const active = useActiveDataset();
  const known = Boolean(active.id && datasets.some((d) => d.id === active.id));

  if (datasets.length === 0) {
    return <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">{t("shell.noDatasets")}</p>;
  }

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-xs font-medium text-slate-500">
        {t("shell.datasetSwitcher")}
      </label>
      <Select
        id={id}
        value={known ? active.id! : ""}
        onChange={(e) => {
          const next = datasets.find((d) => d.id === e.target.value);
          if (!next) return;
          const current = sectionFromPath(pathname);
          const section = current ?? (next.status === "ready" ? "overview" : "preview");
          onNavigate?.();
          router.push(datasetPath(next.id, section));
        }}
        className="h-9"
      >
        {!known && <option value="">{t("shell.chooseDataset")}</option>}
        {datasets.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </Select>
    </div>
  );
}
