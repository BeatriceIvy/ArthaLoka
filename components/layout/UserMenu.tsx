"use client";

import { useRouter } from "next/navigation";
import { logout } from "@/lib/auth/logout";
import { useSession } from "@/lib/auth/session";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/components/ui/Icon";

/** Company name + sign-out button (hidden when there is no session, e.g. mock mode). */
export function UserMenu({ showName = true }: { showName?: boolean }) {
  const { t } = useT();
  const router = useRouter();
  const session = useSession();
  if (session.status !== "authed") return null;
  const { company_name: company, email } = session.session.user;

  return (
    <div className="flex items-center gap-1.5">
      {showName && (
        <span className="hidden max-w-44 items-center gap-1.5 truncate text-sm text-fg-muted lg:inline-flex" title={email}>
          <Icon name="building" className="size-4 text-fg-subtle" />
          <span className="truncate">{company}</span>
        </span>
      )}
      <button
        type="button"
        onClick={() => {
          logout();
          router.replace("/login");
        }}
        className="pressable inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-fg-muted hover:bg-raised hover:text-fg pointer-coarse:h-10"
        title={t("auth.signedInAs", { company })}
      >
        <Icon name="logout" className="size-4 rtl:-scale-x-100" />
        <span className="hidden sm:inline">{t("auth.logout")}</span>
        <span className="sr-only sm:hidden">{t("auth.logout")}</span>
      </button>
    </div>
  );
}
