"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { toApiError } from "@/lib/api/errors";
import { readNextParam } from "@/lib/auth/redirect";
import { setSession } from "@/lib/auth/session";
import { validateCompany, validateEmail, validateNewPassword } from "@/lib/auth/validate";
import { useT } from "@/lib/i18n/I18nProvider";
import type { TKey } from "@/lib/i18n/translate";
import { Button } from "@/components/ui/Button";
import { describedBy, FieldShell, TextInput } from "@/components/ui/Field";
import { AuthCard } from "./AuthCard";
import { describeAuthError } from "./authError";

type FieldErrors = Partial<Record<"company" | "email" | "password" | "confirm", TKey>>;

export function RegisterView() {
  const { t } = useT();
  const router = useRouter();
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const next: FieldErrors = {
      company: validateCompany(company) ?? undefined,
      email: validateEmail(email) ?? undefined,
      password: validateNewPassword(password) ?? undefined,
      confirm: confirm !== password ? "auth.errors.passwordMismatch" : undefined,
    };
    setErrors(next);
    setFormError(null);
    if (Object.values(next).some(Boolean)) return;

    setSubmitting(true);
    try {
      const result = await api.register({ email: email.trim(), password, companyName: company.trim() });
      setSession({ token: result.access_token, user: result.user });
      router.replace(readNextParam() ?? "/");
    } catch (error) {
      setFormError(describeAuthError(toApiError(error), t));
      setSubmitting(false);
    }
  }

  const err = (key: keyof FieldErrors) => (errors[key] ? t(errors[key]) : null);

  return (
    <AuthCard
      title={t("auth.register.title")}
      subtitle={t("auth.register.subtitle")}
      error={formError}
      footer={
        <>
          {t("auth.register.haveAccount")}{" "}
          <Link href="/login" className="font-medium text-primary-text hover:underline">
            {t("auth.register.goLogin")}
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <FieldShell id="company" label={t("auth.fields.companyName")} error={err("company")}>
          <TextInput
            id="company"
            autoComplete="organization"
            placeholder={t("auth.fields.companyPlaceholder")}
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            invalid={Boolean(errors.company)}
            aria-describedby={describedBy("company", undefined, err("company"))}
            autoFocus
          />
        </FieldShell>
        <FieldShell id="email" label={t("auth.fields.email")} error={err("email")}>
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
            aria-describedby={describedBy("email", undefined, err("email"))}
          />
        </FieldShell>
        <FieldShell id="password" label={t("auth.fields.password")} help={t("auth.fields.passwordHelp")} error={err("password")}>
          <TextInput
            id="password"
            type="password"
            dir="ltr"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            invalid={Boolean(errors.password)}
            aria-describedby={describedBy("password", t("auth.fields.passwordHelp"), err("password"))}
          />
        </FieldShell>
        <FieldShell id="confirm" label={t("auth.fields.confirmPassword")} error={err("confirm")}>
          <TextInput
            id="confirm"
            type="password"
            dir="ltr"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            invalid={Boolean(errors.confirm)}
            aria-describedby={describedBy("confirm", undefined, err("confirm"))}
          />
        </FieldShell>
        <Button type="submit" loading={submitting} className="w-full">
          {t("auth.register.submit")}
        </Button>
      </form>
    </AuthCard>
  );
}
