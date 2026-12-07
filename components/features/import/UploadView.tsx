"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { api, USE_MOCK } from "@/lib/api";
import { toApiError, type ApiError } from "@/lib/api/errors";
import { upsertDataset } from "@/lib/datasets/registry";
import { datasetPath } from "@/lib/datasets/routes";
import { useT } from "@/lib/i18n/I18nProvider";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import { FieldShell, TextInput, describedBy } from "@/components/ui/Field";
import { checkFile, FileDropzone, MAX_FILE_BYTES, type FileProblem } from "@/components/ui/FileDropzone";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { ImportSteps } from "./ImportSteps";

interface FormErrors {
  name?: string;
  transaction?: string;
  product?: string;
}

/** Step 1: dataset name + transaction file (required) + product file (optional). */
export function UploadView() {
  const { t, fmt } = useT();
  const router = useRouter();
  const nameId = useId();
  const [name, setName] = useState("");
  const [txFile, setTxFile] = useState<File | null>(null);
  const [productFile, setProductFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<ApiError | null>(null);

  const fileMessage = (file: File, problem: FileProblem) =>
    problem === "extension"
      ? t("upload.errorExtension")
      : problem === "empty"
        ? t("upload.errorEmpty")
        : t("upload.errorTooLarge", { size: fmt.bytes(file.size), max: fmt.bytes(MAX_FILE_BYTES) });

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!name.trim()) next.name = t("upload.nameRequired");
    if (!txFile) next.transaction = t("upload.transactionRequired");
    else {
      const problem = checkFile(txFile);
      if (problem) next.transaction = fileMessage(txFile, problem);
    }
    if (productFile) {
      const problem = checkFile(productFile);
      if (problem) next.product = fileMessage(productFile, problem);
    }
    return next;
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    setApiError(null);
    if (Object.keys(found).length > 0 || !txFile) {
      if (found.name) document.getElementById(nameId)?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const result = await api.uploadDataset({ name: name.trim(), transactionFile: txFile, productFile });
      upsertDataset({
        id: result.dataset_id,
        name: result.name,
        status: result.status,
        created_at: result.created_at,
        row_count: result.row_count,
        has_product_file: result.has_product_file,
      });
      router.push(datasetPath(result.dataset_id, "preview"));
    } catch (error) {
      setApiError(toApiError(error));
      setSubmitting(false);
    }
  };

  const fillSample = () => {
    setName((current) => current || "Contoh Kedai Kopi 2024");
    setTxFile(new File(["tanggal,total\n2024-12-01,25000\n"], "contoh_transaksi.csv", { type: "text/csv" }));
    setProductFile(new File(["kode_produk,nama_produk\nP001,Kopi\n"], "contoh_produk.csv", { type: "text/csv" }));
    setErrors({});
  };

  return (
    <>
      <PageHeader
        title={t("upload.title")}
        description={t("upload.description")}
        breadcrumbs={[{ label: t("nav.dashboard"), href: "/" }, { label: t("upload.title") }]}
      >
        <ImportSteps current="upload" />
      </PageHeader>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card as="section" aria-labelledby="upload-form-title">
          <CardHeader id="upload-form-title" title={t("upload.title")} />
          <CardBody>
            <form onSubmit={onSubmit} noValidate className="space-y-5">
              {apiError && <ErrorState error={apiError} title={t("upload.failedTitle")} compact />}

              <FieldShell
                id={nameId}
                label={t("upload.nameLabel")}
                help={t("upload.nameHelp")}
                error={errors.name}
                required
                requiredLabel={t("common.required")}
              >
                <TextInput
                  id={nameId}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("upload.namePlaceholder")}
                  invalid={Boolean(errors.name)}
                  aria-describedby={describedBy(nameId, t("upload.nameHelp"), errors.name)}
                  aria-required
                  disabled={submitting}
                  maxLength={120}
                  autoComplete="off"
                />
              </FieldShell>

              <FileDropzone
                label={t("upload.transactionFile")}
                help={t("upload.transactionHelp")}
                required
                file={txFile}
                onChange={(file) => {
                  setTxFile(file);
                  setErrors((e) => ({ ...e, transaction: undefined }));
                }}
                error={errors.transaction}
                disabled={submitting}
              />

              <FileDropzone
                label={t("upload.productFile")}
                help={t("upload.productHelp")}
                file={productFile}
                onChange={(file) => {
                  setProductFile(file);
                  setErrors((e) => ({ ...e, product: undefined }));
                }}
                error={errors.product}
                disabled={submitting}
              />

              <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                <Button type="submit" loading={submitting} icon={<Icon name="upload" className="size-4" />}>
                  {submitting ? t("upload.submitting") : t("upload.submit")}
                </Button>
                {USE_MOCK && (
                  <Button variant="ghost" onClick={fillSample} disabled={submitting}>
                    {t("upload.useSample")}
                  </Button>
                )}
              </div>
              {USE_MOCK && <p className="text-xs text-warn-800">{t("upload.sampleNote")}</p>}
              <p className="sr-only" role="status" aria-live="polite">
                {submitting ? t("upload.submitting") : ""}
              </p>
            </form>
          </CardBody>
        </Card>

        <Card as="aside" className="h-fit">
          <CardHeader title={t("upload.tipsTitle")} level={2} />
          <CardBody>
            <ul className="space-y-3 text-sm text-slate-700">
              {(["upload.tip1", "upload.tip2", "upload.tip3"] as const).map((key) => (
                <li key={key} className="flex gap-2">
                  <Icon name="checkCircle" className="mt-0.5 size-4 text-zamrud-600" />
                  <span>{t(key)}</span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
