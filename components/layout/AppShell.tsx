"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { api, USE_MOCK } from "@/lib/api";
import { isAuthPath, loginUrl, readNextParam } from "@/lib/auth/redirect";
import { useSession } from "@/lib/auth/session";
import { reconcileWithServer } from "@/lib/datasets/registry";
import { useT } from "@/lib/i18n/I18nProvider";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { Icon } from "@/components/ui/Icon";
import { Spinner } from "@/components/ui/Spinner";
import { BackendStatus } from "./BackendStatus";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { PageTransition } from "./PageTransition";
import { Logo } from "./Logo";
import { ScenarioSwitcher } from "./ScenarioSwitcher";
import { SideNav } from "./SideNav";
import { ThemeSwitcher } from "./ThemeSwitcher";
import { UserMenu } from "./UserMenu";

function FullScreenStatus({ label }: { label: string }) {
  return (
    <div role="status" className="grid min-h-dvh place-items-center bg-canvas text-fg-subtle">
      <div className="flex items-center gap-3 text-sm">
        <Spinner className="size-5 text-primary-text" />
        {label}
      </div>
    </div>
  );
}

/**
 * Auth gate + frame switch. Signed-out visitors only ever see /login and
 * /register; everything else renders after a session exists. Mock mode has no
 * accounts, so the gate is skipped there.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useT();
  const pathname = usePathname();
  const router = useRouter();
  const session = useSession();
  const onAuthPage = isAuthPath(pathname);

  useEffect(() => {
    if (USE_MOCK) return;
    if (session.status === "anon" && !onAuthPage) router.replace(loginUrl(pathname));
    else if (session.status === "authed" && onAuthPage) router.replace(readNextParam() ?? "/");
  }, [session.status, onAuthPage, pathname, router]);

  if (onAuthPage) {
    if (!USE_MOCK && session.status === "authed") return <FullScreenStatus label={t("auth.redirecting")} />;
    return <AuthFrame>{children}</AuthFrame>;
  }
  if (!USE_MOCK && session.status !== "authed") {
    return <FullScreenStatus label={session.status === "loading" ? t("auth.checking") : t("auth.redirecting")} />;
  }
  return <ShellFrame>{children}</ShellFrame>;
}

/**
 * Responsive app frame: sidebar on the start side (flips in RTL) from `lg`,
 * top bar + slide-in drawer below that.
 */
function ShellFrame({ children }: { children: ReactNode }) {
  const { t } = useT();
  const session = useSession();
  const userId = session.status === "authed" ? session.session.user.id : null;

  // The server's dataset list is the source of truth; refresh the local cache once per sign-in.
  useEffect(() => {
    if (USE_MOCK || !userId) return;
    let cancelled = false;
    api.listDatasets().then(
      (items) => {
        if (!cancelled) reconcileWithServer(items);
      },
      () => {}, // offline / transient: keep the cached list
    );
    return () => {
      cancelled = true;
    };
  }, [userId]);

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
        className="sr-only z-50 rounded-lg bg-surface px-3 py-2 text-sm font-medium text-primary-text shadow-pop focus:not-sr-only focus:fixed focus:start-3 focus:top-3"
      >
        {t("nav.skipToContent")}
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-7 overflow-y-auto border-e border-line bg-surface px-3 py-5 lg:flex">
        <Link href="/" className="rounded-lg px-2" aria-label="ArthaLoka">
          <Logo />
        </Link>
        <SideNav />
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label={t("nav.main")}>
          <div className="absolute inset-0 animate-fade bg-scrim" onClick={closeDrawer} aria-hidden="true" />
          <div className="absolute inset-y-0 start-0 flex w-[85%] max-w-xs animate-[drawer-in_260ms_var(--ease-out)_both] flex-col gap-5 overflow-y-auto border-e border-line bg-surface px-3 py-4 shadow-overlay rtl:animate-[drawer-in-rtl_260ms_var(--ease-out)_both]">
            <div className="flex items-center justify-between px-2">
              <Logo />
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeDrawer}
                className="pressable grid size-10 place-items-center rounded-lg text-fg-muted hover:bg-hover hover:text-fg pointer-coarse:size-11"
                aria-label={t("nav.closeMenu")}
              >
                <Icon name="close" />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 px-2">
              <LanguageSwitcher />
              <ThemeSwitcher />
              <BackendStatus />
            </div>
            <SideNav onNavigate={() => setDrawerOpen(false)} />
            <div className="px-2">
              <ScenarioSwitcher />
            </div>
            <div className="mt-auto border-t border-line-soft px-2 pt-3 lg:hidden">
              <UserMenu showName />
            </div>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-surface/85 px-3 backdrop-blur-md backdrop-saturate-150 sm:px-6 lg:px-8">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="pressable grid size-10 place-items-center rounded-lg text-fg-muted hover:bg-hover hover:text-fg pointer-coarse:size-11 lg:hidden"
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
            <div className="hidden sm:block">
              <ThemeSwitcher />
            </div>
            <LanguageSwitcher />
            <UserMenu />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
    </div>
  );
}
