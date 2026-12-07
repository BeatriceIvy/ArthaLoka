"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/components/ui/Icon";
import { BackendStatus } from "./BackendStatus";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";
import { ScenarioSwitcher } from "./ScenarioSwitcher";
import { SideNav } from "./SideNav";

/**
 * Responsive app frame: sidebar on the start side (flips in RTL) from `lg`,
 * top bar + slide-in drawer below that.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useT();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!drawerOpen) return;
    closeButtonRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const closeDrawer = () => {
    setDrawerOpen(false);
    menuButtonRef.current?.focus();
  };

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-white px-3 py-2 text-sm font-medium text-nila-700 shadow focus:not-sr-only focus:fixed focus:start-3 focus:top-3"
      >
        {t("nav.skipToContent")}
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 overflow-y-auto border-e border-slate-200 bg-white px-3 py-5 lg:flex">
        <Link href="/" className="rounded-lg px-2" aria-label="ArthaLoka">
          <Logo />
        </Link>
        <SideNav />
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label={t("nav.main")}>
          <div className="absolute inset-0 bg-slate-900/40" onClick={closeDrawer} aria-hidden="true" />
          <div className="absolute inset-y-0 start-0 flex w-[85%] max-w-xs flex-col gap-5 overflow-y-auto bg-white px-3 py-4 shadow-xl">
            <div className="flex items-center justify-between px-2">
              <Logo />
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeDrawer}
                className="grid size-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100"
                aria-label={t("nav.closeMenu")}
              >
                <Icon name="close" />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 px-2">
              <LanguageSwitcher />
              <BackendStatus />
            </div>
            <SideNav onNavigate={() => setDrawerOpen(false)} />
            <div className="px-2">
              <ScenarioSwitcher />
            </div>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-slate-200 bg-white/90 px-3 backdrop-blur sm:px-5">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="grid size-9 place-items-center rounded-lg text-slate-700 hover:bg-slate-100 lg:hidden"
            aria-label={t("nav.openMenu")}
            aria-expanded={drawerOpen}
          >
            <Icon name="menu" />
          </button>
          <Link href="/" className="rounded-lg lg:hidden" aria-label="ArthaLoka">
            <span className="hidden min-[400px]:inline">
              <Logo />
            </span>
            <span className="min-[400px]:hidden">
              <Logo compact />
            </span>
          </Link>
          <div className="ms-auto flex items-center gap-2 sm:gap-3">
            <div className="hidden md:block">
              <ScenarioSwitcher />
            </div>
            <div className="hidden sm:block">
              <BackendStatus />
            </div>
            <LanguageSwitcher />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-3 py-5 sm:px-5 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
