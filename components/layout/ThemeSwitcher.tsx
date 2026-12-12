"use client";

import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n/I18nProvider";
import { THEMES, type Theme } from "@/lib/theme/config";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { Icon, type IconName } from "@/components/ui/Icon";

const ICONS: Record<Theme, IconName> = { system: "monitor", light: "sun", dark: "moon" };

/** System / light / dark. Icon buttons with a text label for assistive tech and a tooltip. */
export function ThemeSwitcher({ className }: { className?: string }) {
  const { t } = useT();
  const { theme, setTheme } = useTheme();
  return (
    <div role="group" aria-label={t("shell.theme")} className={cn("inline-flex rounded-lg bg-raised p-0.5 ring-1 ring-line ring-inset", className)}>
      {THEMES.map((option) => {
        const active = option === theme;
        const label = t(`shell.themes.${option}`);
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            aria-label={label}
            title={label}
            onClick={() => setTheme(option)}
            className={cn(
              "pressable grid h-8 w-8 place-items-center rounded-md pointer-coarse:h-10 pointer-coarse:w-10",
              active ? "bg-surface text-fg shadow-xs ring-1 ring-line" : "text-fg-subtle hover:text-fg",
            )}
          >
            <Icon name={ICONS[option]} className="size-4" />
          </button>
        );
      })}
    </div>
  );
}
