"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CapabilityKey } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { useActiveDataset } from "@/lib/datasets/useActiveDataset";
import { useCapabilities } from "@/lib/datasets/useCapabilities";
import { datasetPath, type DatasetSection } from "@/lib/datasets/routes";
import { useT } from "@/lib/i18n/I18nProvider";
import type { TKey } from "@/lib/i18n/translate";
import { Icon, type IconName } from "@/components/ui/Icon";
import { DatasetSwitcher } from "./DatasetSwitcher";

interface NavItemDef {
  section: DatasetSection;
  label: TKey;
  icon: IconName;
  /** Capability required for an analytics page; `null` = only needs a processed dataset. */
  capability?: CapabilityKey | null;
}

const IMPORT_ITEMS: NavItemDef[] = [
  { section: "preview", label: "nav.preview", icon: "table" },
  { section: "mapping", label: "nav.mapping", icon: "columns" },
  { section: "validation", label: "nav.validation", icon: "checkCircle" },
];

const ANALYTICS_ITEMS: NavItemDef[] = [
  { section: "overview", label: "nav.overview", icon: "chart", capability: "sales_overview" },
  { section: "products", label: "nav.products", icon: "box", capability: "product_analytics" },
  { section: "forecast", label: "nav.forecast", icon: "trend", capability: "forecasting" },
  { section: "insights", label: "nav.insights", icon: "bulb", capability: null },
  { section: "advisor", label: "nav.advisor", icon: "sparkle", capability: null },
];

/** Sidebar content (desktop sidebar and mobile drawer). Items are gated by capabilities. */
export function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useT();
  const pathname = usePathname();
  const active = useActiveDataset();
  const caps = useCapabilities(active.id);

  const linkClass = (current: boolean) =>
    cn(
      "relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 pointer-coarse:min-h-11",
      current
        ? "bg-primary-soft text-primary-text before:absolute before:inset-y-2 before:start-0 before:w-0.5 before:rounded-full before:bg-primary"
        : "text-fg-muted hover:bg-hover hover:text-fg",
    );

  const renderTop = (href: string, label: string, icon: IconName) => {
    const current = pathname === href;
    return (
      <li>
        <Link href={href} className={linkClass(current)} aria-current={current ? "page" : undefined} onClick={onNavigate}>
          <Icon name={icon} className="size-4.5" />
          {label}
        </Link>
      </li>
    );
  };

  const renderDatasetItem = (item: NavItemDef) => {
    const id = active.id!;
    const href = datasetPath(id, item.section);
    const current = pathname === href;
    let lockedReason: string | null = null;
    if (item.capability !== undefined) {
      if (caps.status !== "ready") lockedReason = t("nav.notReadyHint");
      else if (item.capability && !caps.can(item.capability)) {
        lockedReason = t(`capabilities.items.${item.capability}.disabled`);
      }
    }
    const label = t(item.label);
    if (lockedReason && caps.status !== "loading") {
      // Locked items point to the mapping page, which is how they get unlocked.
      return (
        <li key={item.section}>
          <Link
            href={datasetPath(id, "mapping")}
            onClick={onNavigate}
            aria-label={t("nav.lockedLabel", { item: label, reason: lockedReason })}
            title={lockedReason}
            className="flex items-start gap-2.5 rounded-lg px-3 py-2 text-sm text-fg-subtle transition-colors hover:bg-hover pointer-coarse:min-h-11"
          >
            <Icon name="lock" className="mt-0.5 size-4.5" />
            <span className="min-w-0">
              <span className="block font-medium text-fg-muted">{label}</span>
              <span className="block text-xs leading-snug text-fg-subtle">{lockedReason}</span>
            </span>
          </Link>
        </li>
      );
    }
    return (
      <li key={item.section}>
        <Link href={href} className={linkClass(current)} aria-current={current ? "page" : undefined} onClick={onNavigate}>
          <Icon name={item.icon} className="size-4.5" />
          {label}
        </Link>
      </li>
    );
  };

  return (
    <nav aria-label={t("nav.main")} className="flex flex-col gap-6">
      <ul className="space-y-0.5">
        {renderTop("/", t("nav.dashboard"), "home")}
        {renderTop("/import", t("nav.import"), "upload")}
      </ul>

      <DatasetSwitcher onNavigate={onNavigate} />

      {active.id ? (
        <>
          <div>
            <p className="px-3 pb-1.5 text-xs font-medium text-fg-subtle">{t("nav.datasetSection")}</p>
            <ul className="space-y-0.5">{IMPORT_ITEMS.map(renderDatasetItem)}</ul>
          </div>
          <div>
            <p className="px-3 pb-1.5 text-xs font-medium text-fg-subtle">{t("nav.analyticsSection")}</p>
            <ul className="space-y-0.5">{ANALYTICS_ITEMS.map(renderDatasetItem)}</ul>
          </div>
        </>
      ) : (
        <p className="px-3 text-xs text-fg-subtle">{t("nav.noActiveDataset")}</p>
      )}
    </nav>
  );
}
