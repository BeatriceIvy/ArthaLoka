"use client";

import { useRouter } from "next/navigation";
import type { ApiError } from "@/lib/api/errors";
import { removeDataset } from "@/lib/datasets/registry";
import { datasetPath } from "@/lib/datasets/routes";
import { useT } from "@/lib/i18n/I18nProvider";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { UnavailableNotice } from "@/components/ui/UnavailableNotice";

interface DatasetErrorStateProps {
  datasetId: string;
  error: ApiError;
  onRetry?: () => void;
}

/**
 * Error view for dataset pages: 404 → stale id (offer to remove it from this
 * browser's list); 400 "not processed" → link to mapping; otherwise generic.
 */
export function DatasetErrorState({ datasetId, error, onRetry }: DatasetErrorStateProps) {
  const { t } = useT();
  const router = useRouter();

  if (error.isNotFound) {
    return (
      <ErrorState
        error={error}
        title={t("states.notFoundTitle")}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                removeDataset(datasetId);
                router.push("/");
              }}
            >
              {t("common.removeFromList")}
            </Button>
            <ButtonLink href="/" variant="ghost" size="sm">
              {t("common.goToDashboard")}
            </ButtonLink>
          </>
        }
      />
    );
  }

  return <ErrorState error={error} onRetry={onRetry} />;
}

/** Shown on analytics pages when the dataset has not been processed yet. */
export function NotProcessedNotice({ datasetId }: { datasetId: string }) {
  const { t } = useT();
  return (
    <UnavailableNotice
      title={t("states.notReadyTitle")}
      reason={t("states.notReadyBody")}
      action={
        <ButtonLink href={datasetPath(datasetId, "mapping")} size="sm" icon={<Icon name="columns" className="size-4" />}>
          {t("common.goToMapping")}
        </ButtonLink>
      }
    />
  );
}
