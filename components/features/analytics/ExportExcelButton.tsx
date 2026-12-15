"use client";

import { useId, useState } from "react";
import { api, USE_MOCK } from "@/lib/api";
import { toApiError, type ApiError } from "@/lib/api/errors";
import { useT } from "@/lib/i18n/I18nProvider";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";

/** Saves a blob under `filename` through a temporary object URL. */
function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before the URL is revoked.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Downloads the backend's Excel report (KPIs, products, categories, branches,
 * payment methods, 30-day forecast). The file needs the auth header, so it is
 * fetched first and then saved; a plain link would get a 401.
 */
export function ExportExcelButton({ datasetId }: { datasetId: string }) {
  const { t } = useT();
  const hintId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function download() {
    setBusy(true);
    setError(null);
    try {
      const blob = await api.downloadExcelReport(datasetId);
      saveBlob(blob, `ArthaLoka_Report_${datasetId.slice(0, 8)}.xlsx`);
    } catch (e) {
      setError(toApiError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <Button
        variant="secondary"
        icon={<Icon name="download" className="size-4" />}
        loading={busy}
        disabled={USE_MOCK}
        aria-describedby={USE_MOCK || busy ? hintId : undefined}
        onClick={download}
      >
        {busy ? t("export.preparing") : t("export.excel")}
      </Button>
      {(USE_MOCK || busy) && (
        <p id={hintId} className="max-w-xs text-end text-xs text-fg-muted">
          {USE_MOCK ? t("export.demoUnavailable") : t("export.preparingHelp")}
        </p>
      )}
      {error && (
        <div className="w-full max-w-sm">
          <ErrorState compact error={error} onRetry={download} />
        </div>
      )}
    </div>
  );
}
