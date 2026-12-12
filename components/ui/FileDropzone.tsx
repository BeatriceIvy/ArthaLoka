"use client";

import { useId, useRef, useState, type DragEvent } from "react";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "./Icon";
import { Ltr } from "./Ltr";

export const ACCEPTED_EXTENSIONS = [".csv", ".xlsx", ".xls"] as const;
export const MAX_FILE_BYTES = 50 * 1024 * 1024;

export type FileProblem = "extension" | "empty" | "tooLarge";

/** Client-side sanity checks; the backend still validates the content. */
export function checkFile(file: File): FileProblem | null {
  const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
  if (!(ACCEPTED_EXTENSIONS as readonly string[]).includes(ext)) return "extension";
  if (file.size === 0) return "empty";
  if (file.size > MAX_FILE_BYTES) return "tooLarge";
  return null;
}

interface FileDropzoneProps {
  label: string;
  help?: string;
  required?: boolean;
  file: File | null;
  onChange: (file: File | null) => void;
  error?: string | null;
  disabled?: boolean;
}

/** Keyboard-accessible file picker with drag & drop. */
export function FileDropzone({ label, help, required, file, onChange, error, disabled }: FileDropzoneProps) {
  const { t, fmt } = useT();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) onChange(dropped);
  };

  const describedBy = [help ? `${id}-help` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-fg">
        <label htmlFor={id}>{label}</label>
        {required ? (
          <span className="rounded-md bg-primary-soft px-1.5 py-0.5 text-xs font-semibold text-primary-text">{t("common.required")}</span>
        ) : (
          <span className="text-xs font-normal text-fg-subtle">({t("common.optional")})</span>
        )}
      </div>

      {file ? (
        <div
          className={cn(
            "flex animate-fade items-center gap-3 rounded-xl border bg-surface p-3 shadow-xs",
            error ? "border-danger" : "border-success-line",
          )}
        >
          <span className="grid size-9 place-items-center rounded-lg bg-success-soft text-success">
            <Icon name="file" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-fg" title={file.name}>
              <span className="sr-only">{t("upload.selectedFile")}: </span>
              <Ltr>{file.name}</Ltr>
            </p>
            <p className="text-xs text-fg-subtle">
              <Ltr>{fmt.bytes(file.size)}</Ltr>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            disabled={disabled}
            className="pressable grid size-9 place-items-center rounded-lg text-fg-subtle hover:bg-hover hover:text-fg pointer-coarse:size-11"
            aria-label={t("upload.removeFile", { name: file.name })}
          >
            <Icon name="close" className="size-4" />
          </button>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "flex flex-col items-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors duration-200",
            dragging ? "border-primary bg-primary-soft" : error ? "border-danger bg-danger-soft" : "border-line-strong bg-raised/50 hover:border-primary hover:bg-primary-soft/50",
          )}
        >
          <span className="mb-1 grid size-11 place-items-center rounded-full bg-surface text-primary-text shadow-xs ring-1 ring-line">
            <Icon name="upload" className="size-5" />
          </span>
          <p className="text-sm text-fg-muted">
            {t("upload.dropHere")}{" "}
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
              className="font-semibold text-primary-text underline underline-offset-2 hover:text-primary-text"
            >
              {t("upload.browse")}
            </button>
          </p>
          <p className="text-xs text-fg-subtle">{t("upload.acceptedFormats", { size: fmt.bytes(MAX_FILE_BYTES) })}</p>
        </div>
      )}

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={ACCEPTED_EXTENSIONS.join(",")}
        className="sr-only"
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        disabled={disabled}
        onChange={(e) => {
          onChange(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />
      {help && !error && (
        <p id={`${id}-help`} className="text-xs text-fg-subtle">
          {help}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="flex items-start gap-1 text-xs font-medium text-danger">
          <Icon name="alert" className="mt-px size-3.5" />
          {error}
        </p>
      )}
    </div>
  );
}
