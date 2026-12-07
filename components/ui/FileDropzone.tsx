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
      <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-800">
        <label htmlFor={id}>{label}</label>
        {required ? (
          <span className="rounded bg-nila-50 px-1.5 py-0.5 text-[11px] font-semibold text-nila-700">{t("common.required")}</span>
        ) : (
          <span className="text-xs font-normal text-slate-500">({t("common.optional")})</span>
        )}
      </div>

      {file ? (
        <div
          className={cn(
            "flex items-center gap-3 rounded-lg border bg-white p-3",
            error ? "border-danger-600" : "border-zamrud-200",
          )}
        >
          <span className="grid size-9 place-items-center rounded-lg bg-zamrud-50 text-zamrud-700">
            <Icon name="file" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900" title={file.name}>
              <span className="sr-only">{t("upload.selectedFile")}: </span>
              <Ltr>{file.name}</Ltr>
            </p>
            <p className="text-xs text-slate-500">
              <Ltr>{fmt.bytes(file.size)}</Ltr>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            disabled={disabled}
            className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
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
            "flex flex-col items-center gap-1 rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors",
            dragging ? "border-nila-500 bg-nila-50" : error ? "border-danger-600 bg-danger-50" : "border-slate-300 bg-slate-50",
          )}
        >
          <Icon name="upload" className="size-6 text-nila-600" />
          <p className="text-sm text-slate-700">
            {t("upload.dropHere")}{" "}
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
              className="font-semibold text-nila-700 underline underline-offset-2 hover:text-nila-800"
            >
              {t("upload.browse")}
            </button>
          </p>
          <p className="text-xs text-slate-500">{t("upload.acceptedFormats", { size: fmt.bytes(MAX_FILE_BYTES) })}</p>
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
        <p id={`${id}-help`} className="text-xs text-slate-500">
          {help}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-xs font-medium text-danger-600">
          {error}
        </p>
      )}
    </div>
  );
}
