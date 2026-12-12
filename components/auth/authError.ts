import type { ApiError } from "@/lib/api/errors";
import type { Translator } from "@/lib/i18n/translate";
import { describeApiError } from "@/components/ui/ErrorState";

/** Maps auth API failures to a translated message (the backend's own text is Indonesian only). */
export function describeAuthError(error: ApiError, t: Translator["t"]): string {
  if (error.kind === "http") {
    if (error.status === 401) return t("auth.errors.invalidCredentials");
    if (error.status === 409) return t("auth.errors.emailTaken");
    if (error.status === 422) return t("auth.errors.invalidInput");
    if (error.status === 429) return t("auth.errors.tooManyAttempts");
  }
  return describeApiError(error, t).message;
}
