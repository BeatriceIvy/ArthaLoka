"use client";

import Link from "next/link";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "./Icon";

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const { t } = useT();
  if (items.length === 0) return null;
  return (
    <nav aria-label={t("nav.breadcrumb")} className="mb-2">
      <ol className="flex flex-wrap items-center gap-1 text-xs text-fg-subtle">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`} className="flex min-w-0 items-center gap-1">
              {item.href && !last ? (
                <Link href={item.href} className="max-w-[14rem] truncate rounded transition-colors hover:text-primary-text">
                  {item.label}
                </Link>
              ) : (
                <span className="max-w-[14rem] truncate" aria-current={last ? "page" : undefined}>
                  {item.label}
                </span>
              )}
              {!last && <Icon name="chevron" directional className="size-3.5 text-fg-faint" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
