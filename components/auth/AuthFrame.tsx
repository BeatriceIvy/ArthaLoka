"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { ThemeSwitcher } from "@/components/layout/ThemeSwitcher";
import { Logo } from "@/components/layout/Logo";
import { Icon } from "@/components/ui/Icon";
import { useT } from "@/lib/i18n/I18nProvider";

/** Centered, sidebar-less frame for /login and /register. */
export function AuthFrame({ children }: { children: ReactNode }) {
  const { t } = useT();
  return (
    <div className="flex min-h-dvh flex-col bg-canvas bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,var(--color-primary-soft),transparent)]">
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <Link href="/login" className="rounded-lg" aria-label="ArthaLoka">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeSwitcher />
          <LanguageSwitcher />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-md flex-1 animate-enter flex-col justify-center px-4 pb-12 outline-none">
        {children}
        <p className="mt-6 flex items-start justify-center gap-2 text-center text-xs text-fg-subtle">
          <Icon name="lock" className="mt-0.5 size-3.5" />
          <span>{t("auth.privacyNote")}</span>
        </p>
      </main>
    </div>
  );
}
