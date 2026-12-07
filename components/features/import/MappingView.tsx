"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { toApiError, type ApiError } from "@/lib/api/errors";
import {
  JOIN_FIELDS,
  OPTIONAL_FIELDS,
  REQUIRED_FIELDS,
  type CanonicalField,
  type CapabilityKey,
  type ColumnMappingPayload,
  type SuggestMappingResponse,
} from "@/lib/api/types";
import { useDatasetRegistry, upsertDataset } from "@/lib/datasets/registry";
import { datasetPath } from "@/lib/datasets/routes";
import { useAsync } from "@/lib/hooks/useAsync";
import { useT } from "@/lib/i18n/I18nProvider";
import { DatasetErrorState } from "@/components/layout/DatasetErrorState";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import { Select } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { SkeletonTable } from "@/components/ui/Skeleton";
import { ImportSteps } from "./ImportSteps";

type FormValues = Record<CanonicalField, string>;

/** Which analytics each optional field unlocks (shown as a hint next to the field). */
const UNLOCKS: Partial<Record<CanonicalField, CapabilityKey[]>> = {
  product_name: ["product_analytics"],
  category: ["category_analytics"],
  outlet: ["outlet_comparison"],
  payment_method: ["payment_analysis"],
  quantity: ["quantity_analysis"],
};

const ALL_FIELDS: CanonicalField[] = [...REQUIRED_FIELDS, ...OPTIONAL_FIELDS, ...JOIN_FIELDS];

function toFormValues(source: Partial<Record<string, string | null | undefined>>, allowed: Set<string>): FormValues {
  return Object.fromEntries(
    ALL_FIELDS.map((field) => {
      const value = source[field];
      return [field, value && allowed.has(value) ? value : ""];
    }),
  ) as FormValues;
}

/** Step 3: map file columns onto the Canonical Business Schema, then POST /process. */
export function MappingView({ datasetId }: { datasetId: string }) {
  const { t } = useT();
  const { datasets } = useDatasetRegistry();
  const entry = datasets.find((d) => d.id === datasetId);
  const suggestion = useAsync(`suggest:${datasetId}`, () => api.suggestMapping(datasetId));
  const name = entry?.name ?? datasetId;

  return (
    <>
      <PageHeader
        title={t("mapping.title")}
        description={t("mapping.description")}
        breadcrumbs={[{ label: t("nav.dashboard"), href: "/" }, { label: name }, { label: t("mapping.title") }]}
      >
        <ImportSteps current="mapping" datasetId={datasetId} />
      </PageHeader>

      {suggestion.status === "loading" && (
        <Card>
          <CardBody>
            <SkeletonTable rows={10} />
          </CardBody>
        </Card>
      )}
      {suggestion.status === "error" && (
        <DatasetErrorState datasetId={datasetId} error={suggestion.error} onRetry={suggestion.reload} />
      )}
      {suggestion.status === "success" && (
        <MappingForm
          key={datasetId}
          datasetId={datasetId}
          suggestion={suggestion.data}
          previous={entry?.mapping}
        />
      )}
    </>
  );
}

interface MappingFormProps {
  datasetId: string;
  suggestion: SuggestMappingResponse;
  previous?: ColumnMappingPayload;
}

function MappingForm({ datasetId, suggestion, previous }: MappingFormProps) {
  const { t, tn } = useT();
  const router = useRouter();
  const txColumns = suggestion.available_tx_columns;
  const productColumns = suggestion.available_product_columns.filter((c) => !txColumns.includes(c));
  const hasProductFile = suggestion.available_product_columns.length > 0;
  const allowed = useMemo(
    () => new Set([...suggestion.available_tx_columns, ...suggestion.available_product_columns]),
    [suggestion],
  );
  const suggested = useMemo(() => toFormValues(suggestion.suggested_mapping, allowed), [suggestion, allowed]);

  const [values, setValues] = useState<FormValues>(() =>
    previous ? toFormValues(previous as Record<string, string | null | undefined>, allowed) : suggested,
  );
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<ApiError | null>(null);

  const errors = useMemo(() => {
    const found: Partial<Record<CanonicalField, string>> = {};
    for (const field of REQUIRED_FIELDS) if (!values[field]) found[field] = t("mapping.errorRequired");
    if (hasProductFile && Boolean(values.tx_join_key) !== Boolean(values.product_join_key)) {
      const missing = values.tx_join_key ? "product_join_key" : "tx_join_key";
      found[missing] = t("mapping.errorJoinPair");
    }
    return found;
  }, [values, hasProductFile, t]);
  const errorCount = Object.keys(errors).length;

  const duplicates = useMemo(() => {
    const counts = new Map<string, number>();
    for (const field of [...REQUIRED_FIELDS, ...OPTIONAL_FIELDS]) {
      const v = values[field];
      if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    return [...counts.entries()].filter(([, n]) => n > 1).map(([column]) => column);
  }, [values]);

  const setField = (field: CanonicalField, value: string) => setValues((v) => ({ ...v, [field]: value }));

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setShowErrors(true);
    setApiError(null);
    if (errorCount > 0) {
      const first = ALL_FIELDS.find((f) => errors[f]);
      if (first) document.getElementById(`map-${first}`)?.focus();
      return;
    }
    const payload = Object.fromEntries(
      ALL_FIELDS.filter((f) => values[f] && (hasProductFile || !(JOIN_FIELDS as readonly string[]).includes(f))).map((f) => [f, values[f]]),
    ) as ColumnMappingPayload;
    setSubmitting(true);
    try {
      const result = await api.processDataset(datasetId, payload);
      upsertDataset({
        id: datasetId,
        status: result.status,
        capabilities: result.capabilities,
        validation_report: result.validation_report,
        mapping: payload,
        processed_at: new Date().toISOString(),
      });
      router.push(datasetPath(datasetId, "validation"));
    } catch (error) {
      setApiError(toApiError(error));
      setSubmitting(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const renderRow = (field: CanonicalField, required: boolean) => {
    const id = `map-${field}`;
    const error = showErrors ? errors[field] : undefined;
    const isSuggested = Boolean(values[field]) && values[field] === suggested[field];
    const unlocks = UNLOCKS[field];
    const options =
      field === "product_join_key"
        ? { tx: [], product: suggestion.available_product_columns }
        : field === "tx_join_key"
          ? { tx: txColumns, product: [] }
          : field === "product_name" || field === "category"
            ? { tx: txColumns, product: productColumns }
            : { tx: txColumns, product: [] };
    const helpId = `${id}-help`;
    return (
      <li key={field} className="grid gap-2 py-3.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-start sm:gap-6">
        <div className="min-w-0">
          <label htmlFor={id} className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-900">
            {t(`fields.${field}.label`)}
            <code className="text-[11px] font-normal text-slate-500" dir="ltr">
              {field}
            </code>
            {required && <Badge tone="primary">{t("common.required")}</Badge>}
          </label>
          <p id={helpId} className="mt-0.5 text-xs text-slate-500">
            {t(`fields.${field}.help`)}
            {unlocks && (
              <span className="block text-zamrud-700">
                {t("mapping.unlocks", { features: unlocks.map((c) => t(`capabilities.items.${c}.label`)).join(", ") })}
              </span>
            )}
          </p>
        </div>
        <div className="min-w-0 space-y-1">
          <Select
            id={id}
            value={values[field]}
            onChange={(e) => setField(field, e.target.value)}
            invalid={Boolean(error)}
            aria-required={required || undefined}
            aria-describedby={[helpId, error ? `${id}-error` : null].filter(Boolean).join(" ")}
            disabled={submitting}
          >
            <option value="">{t("common.notSelected")}</option>
            {options.tx.length > 0 && (
              <optgroup label={t("mapping.txGroup")}>
                {options.tx.map((c) => (
                  <option key={`tx-${c}`} value={c}>
                    {c}
                  </option>
                ))}
              </optgroup>
            )}
            {options.product.length > 0 && (
              <optgroup label={t("mapping.productGroup")}>
                {options.product.map((c) => (
                  <option key={`p-${c}`} value={c}>
                    {c}
                  </option>
                ))}
              </optgroup>
            )}
          </Select>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {isSuggested && (
              <Badge tone="success" icon="sparkle">
                {t("mapping.suggested")}
              </Badge>
            )}
            {values[field] && productColumns.includes(values[field]) && field !== "product_join_key" && (
              <Badge tone="warning" icon="file">
                {t("mapping.fromProductFile")}
              </Badge>
            )}
            {!suggested[field] && !values[field] && <span className="text-slate-500">{t("mapping.noSuggestion")}</span>}
          </div>
          {error && (
            <p id={`${id}-error`} className="text-xs font-medium text-danger-600">
              {error}
            </p>
          )}
        </div>
      </li>
    );
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {apiError && <ErrorState error={apiError} title={t("mapping.processFailed")} />}
      {showErrors && errorCount > 0 && (
        <p role="alert" className="rounded-lg border border-danger-100 bg-danger-50 px-3 py-2 text-sm font-medium text-danger-800">
          {tn("mapping.errorSummary", errorCount)}
        </p>
      )}
      {previous && (
        <p className="flex items-center gap-2 text-sm text-slate-600">
          <Icon name="info" className="size-4 text-nila-600" />
          {t("mapping.previouslyUsed")}
        </p>
      )}

      <Card as="section" aria-labelledby="map-required">
        <CardHeader id="map-required" title={t("mapping.requiredSection")} description={t("mapping.requiredSectionHelp")} />
        <CardBody className="py-1">
          <ul className="divide-y divide-slate-100">{REQUIRED_FIELDS.map((f) => renderRow(f, true))}</ul>
        </CardBody>
      </Card>

      <Card as="section" aria-labelledby="map-optional">
        <CardHeader id="map-optional" title={t("mapping.optionalSection")} description={t("mapping.optionalSectionHelp")} />
        <CardBody className="py-1">
          <ul className="divide-y divide-slate-100">{OPTIONAL_FIELDS.map((f) => renderRow(f, false))}</ul>
        </CardBody>
      </Card>

      {hasProductFile && (
        <Card as="section" aria-labelledby="map-join">
          <CardHeader id="map-join" title={t("mapping.joinSection")} description={t("mapping.joinSectionHelp")} />
          <CardBody className="py-1">
            <ul className="divide-y divide-slate-100">{JOIN_FIELDS.map((f) => renderRow(f, false))}</ul>
          </CardBody>
        </Card>
      )}

      {duplicates.length > 0 && (
        <ul className="space-y-1 rounded-lg border border-warn-100 bg-warn-50 px-3 py-2 text-sm text-warn-800">
          {duplicates.map((column) => (
            <li key={column} className="flex items-center gap-2">
              <Icon name="alert" className="size-4" />
              {t("mapping.warnDuplicate", { column })}
            </li>
          ))}
        </ul>
      )}

      <div className="sticky bottom-0 z-10 -mx-3 flex flex-wrap items-center gap-3 border-t border-slate-200 bg-slate-50/95 px-3 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border sm:bg-white/95">
        <Button type="submit" loading={submitting} icon={<Icon name="check" className="size-4" />}>
          {submitting ? t("mapping.submitting") : t("mapping.submit")}
        </Button>
        <Button variant="ghost" onClick={() => setValues(suggested)} disabled={submitting}>
          {t("mapping.reset")}
        </Button>
        <p className="sr-only" role="status" aria-live="polite">
          {submitting ? t("mapping.submitting") : ""}
        </p>
      </div>
    </form>
  );
}
