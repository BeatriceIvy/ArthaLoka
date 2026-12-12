"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { toApiError } from "@/lib/api/errors";
import { readNextParam } from "@/lib/auth/redirect";
import { setSession, useSessionExpiredNotice } from "@/lib/auth/session";
import { validateEmail } from "@/lib/auth/validate";
import { useT } from "@/lib/i18n/I18nProvider";
import type { TKey } from "@/lib/i18n/translate";
import { Button } from "@/components/ui/Button";
import { describedBy, FieldShell, TextInput } from "@/components/ui/Field";
import { AuthCard } from "./AuthCard";
import { describeAuthError } from "./authError";

export function LoginView() {
  const { t } = useT();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: TKey; password?: TKey }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Set by the HTTP layer when the server rejected the stored token.
  const expired = useSessionExpiredNotice();

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const next = {
      email: validateEmail(email) ?? undefined,
      password: password ? undefined : ("auth.errors.passwordRequired" as TKey),
    };
    setErrors(next);
    setFormError(null);
    if (next.email || next.password) return;

    setSubmitting(true);
    try {
      const result = await api.login(email.trim(), password);
      setSession({ token: result.access_token, user: result.user });
      router.replace(readNextParam() ?? "/");
    } catch (error) {
      setFormError(describeAuthError(toApiError(error), t));
      setSubmitting(false);
    }
  }

  return (
    <AuthCard
      title={t("auth.login.title")}
      subtitle={t("auth.login.subtitle")}
      notice={expired && !formError ? t("auth.sessionExpired") : undefined}
      error={formError}
      footer={
        <>
          {t("auth.login.noAccount")}{" "}
          <Link href="/register" className="font-medium text-primary-text hover:underline">
            {t("auth.login.goRegister")}
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <FieldShell id="email" label={t("auth.fields.email")} error={errors.email ? t(errors.email) : null}>
          <TextInput
            id="email"
            type="email"
            dir="ltr"
            autoComplete="email"
            inputMode="email"
            placeholder={t("auth.fields.emailPlaceholder")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            invalid={Boolean(errors.email)}
            aria-describedby={describedBy("email", undefined, errors.email ? t(errors.email) : null)}
            autoFocus
          />
        </FieldShell>
        <FieldShell id="password" label={t("auth.fields.password")} error={errors.password ? t(errors.password) : null}>
          <TextInput
            id="password"
            type="password"
            dir="ltr"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            invalid={Boolean(errors.password)}
            aria-describedby={describedBy("password", undefined, errors.password ? t(errors.password) : null)}
          />
        </FieldShell>
        <Button type="submit" loading={submitting} className="w-full">
          {t("auth.login.submit")}
        </Button>
      </form>
    </AuthCard>
  );
}
