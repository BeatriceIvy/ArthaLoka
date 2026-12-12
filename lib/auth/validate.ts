import type { TKey } from "@/lib/i18n/translate";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export const PASSWORD_MIN = 8;
// bcrypt only reads the first 72 bytes, so the backend rejects anything longer.
export const PASSWORD_MAX = 72;

export function validateEmail(value: string): TKey | null {
  const v = value.trim();
  if (!v) return "auth.errors.emailRequired";
  if (!EMAIL_RE.test(v)) return "auth.errors.emailInvalid";
  return null;
}

export function validateNewPassword(value: string): TKey | null {
  if (!value) return "auth.errors.passwordRequired";
  if (value.length < PASSWORD_MIN) return "auth.errors.passwordShort";
  if (new TextEncoder().encode(value).length > PASSWORD_MAX) return "auth.errors.passwordLong";
  return null;
}

export function validateCompany(value: string): TKey | null {
  return value.trim().length < 2 ? "auth.errors.companyShort" : null;
}
