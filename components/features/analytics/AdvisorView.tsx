"use client";

import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { api } from "@/lib/api";
import { toApiError, type ApiError } from "@/lib/api/errors";
import type { AiReport, AiSummaryResponse } from "@/lib/api/types";
import { useAsync } from "@/lib/hooks/useAsync";
import { useT } from "@/lib/i18n/I18nProvider";
import { BackendNote, BackendText } from "@/components/ui/BackendText";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { ErrorState } from "@/components/ui/ErrorState";
import { FieldShell, Textarea, describedBy } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Ltr } from "@/components/ui/Ltr";
import { SkeletonBlock } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/Spinner";
import { DatasetErrorState } from "@/components/layout/DatasetErrorState";
import { DatasetGate } from "./DatasetGate";

const QUESTION_MIN = 3;
const QUESTION_MAX = 500;
/** `model` value the backend returns when no AI model could answer. */
const NO_AI = "rule_based_fallback";
/** `model` value of the in-browser mock adapter (sample-data mode). */
const DEMO_MODEL = "demo";

export function AdvisorView({ datasetId }: { datasetId: string }) {
  const { t } = useT();
  return (
    <DatasetGate datasetId={datasetId} title={t("advisor.title")} description={t("advisor.description")}>
      {() => (
        <div className="stagger space-y-6">
          <p className="flex items-start gap-2 rounded-lg bg-primary-soft px-3.5 py-2.5 text-sm text-primary-text">
            <Icon name="lock" className="mt-0.5 size-4 shrink-0" />
            <span>{t("advisor.privacy")}</span>
          </p>
          <SummaryCard datasetId={datasetId} />
          <AskCard datasetId={datasetId} />
          <Disclaimer />
        </div>
      )}
    </DatasetGate>
  );
}

// ---------- Executive summary ----------

function SummaryCard({ datasetId }: { datasetId: string }) {
  const { t } = useT();
  // Each "regenerate" bumps the counter; any count above 0 asks the backend to skip its cache.
  const [refreshes, setRefreshes] = useState(0);
  const summary = useAsync(`advisor-summary:${datasetId}:${refreshes}`, () => api.getAiSummary(datasetId, refreshes > 0));
  const busy = summary.status === "loading";

  return (
    <Card as="section" aria-labelledby="advisor-summary-title" aria-busy={busy || undefined}>
      <CardHeader
        id="advisor-summary-title"
        title={t("advisor.summaryTitle")}
        description={t("advisor.summaryHelp")}
        actions={
          <Button size="sm" variant="secondary" loading={busy} icon={<Icon name="refresh" className="size-4" />} onClick={() => setRefreshes((n) => n + 1)}>
            {t("advisor.regenerate")}
          </Button>
        }
      />
      <CardBody>
        {busy ? (
          <div className="space-y-4" role="status">
            <p className="flex items-center gap-2 text-sm text-fg-muted">
              <Spinner className="size-4" />
              {t("advisor.thinking")}
            </p>
            <SkeletonBlock lines={4} />
          </div>
        ) : summary.status === "error" ? (
          <DatasetErrorState datasetId={datasetId} error={summary.error} onRetry={summary.reload} />
        ) : summary.status === "success" ? (
          <SummaryContent data={summary.data} />
        ) : null}
      </CardBody>
    </Card>
  );
}

function SummaryContent({ data }: { data: AiSummaryResponse }) {
  const { t } = useT();
  const report: AiReport = data.ai_report ?? {};
  const strengths = report.key_strengths ?? [];
  const risks = report.critical_risks ?? [];
  const plan = report.action_plan_7_days ?? [];
  const promos = report.creative_promo_ideas ?? [];
  const isAi = data.mode === "gemini_ai";
  const hasContent = Boolean(report.headline || report.executive_summary || strengths.length || risks.length || plan.length || promos.length);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {data.model === DEMO_MODEL ? (
          <Badge tone="info" icon="info">
            {t("advisor.modeDemo")}
          </Badge>
        ) : isAi ? (
          <Badge tone="success" icon="sparkle">
            {t("advisor.modeAi")}
          </Badge>
        ) : (
          <Badge tone="warning" icon="info">
            {t("advisor.modeRules")}
          </Badge>
        )}
        {isAi && data.model && data.model !== DEMO_MODEL && (
          <span className="text-xs text-fg-subtle">
            {t("advisor.model")}: <Ltr className="font-mono">{data.model}</Ltr>
          </span>
        )}
        {data.cached && <span className="text-xs text-fg-subtle">· {t("advisor.cached")}</span>}
      </div>

      {!isAi && (
        <p className="rounded-lg border border-warn-line bg-warn-soft px-3.5 py-2.5 text-sm text-fg">{t("advisor.rulesExplained")}</p>
      )}

      <BackendNote />

      {!hasContent ? (
        <p className="text-sm text-fg-muted">{t("advisor.emptyReport")}</p>
      ) : (
        <>
          {report.headline && (
            <p className="text-lg font-semibold leading-snug text-fg">
              <BackendText>{report.headline}</BackendText>
            </p>
          )}
          {report.executive_summary && (
            <p className="text-sm leading-relaxed text-fg-muted">
              <BackendText>{report.executive_summary}</BackendText>
            </p>
          )}

          {(strengths.length > 0 || risks.length > 0) && (
            <div className="grid gap-4 lg:grid-cols-2">
              {strengths.length > 0 && (
                <PointList title={t("advisor.strengths")} icon="checkCircle" iconClass="text-success" items={strengths} />
              )}
              {risks.length > 0 && <PointList title={t("advisor.risks")} icon="alert" iconClass="text-danger" items={risks} />}
            </div>
          )}

          {plan.length > 0 && (
            <section aria-labelledby="advisor-plan" className="space-y-3">
              <h3 id="advisor-plan" className="text-sm font-semibold text-fg">
                {t("advisor.plan")}
              </h3>
              <ol className="stagger grid gap-3 lg:grid-cols-3">
                {plan.map((step, i) => (
                  <li key={i} className="rounded-xl border border-line bg-surface p-4 shadow-xs">
                    <p className="text-xs font-semibold text-primary-text">
                      <BackendText>{step.day_focus}</BackendText>
                    </p>
                    <p className="mt-1.5 text-sm text-fg">
                      <BackendText>{step.action}</BackendText>
                    </p>
                    {step.expected_impact && (
                      <p className="mt-2 text-xs text-fg-subtle">
                        <span className="font-semibold">{t("advisor.impact")}: </span>
                        <BackendText>{step.expected_impact}</BackendText>
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {promos.length > 0 && (
            <section aria-labelledby="advisor-promos" className="space-y-3">
              <h3 id="advisor-promos" className="text-sm font-semibold text-fg">
                {t("advisor.promos")}
              </h3>
              <ul className="grid gap-3 lg:grid-cols-2">
                {promos.map((promo, i) => (
                  <li key={i} className="rounded-xl border border-line bg-raised/60 p-4">
                    <p className="font-semibold text-fg">
                      <BackendText>{promo.promo_name}</BackendText>
                    </p>
                    <p className="mt-1 text-sm text-fg-muted">
                      <BackendText>{promo.mechanism}</BackendText>
                    </p>
                    {promo.target_segment && (
                      <p className="mt-2 text-xs text-fg-subtle">
                        <span className="font-semibold">{t("advisor.target")}: </span>
                        <BackendText>{promo.target_segment}</BackendText>
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function PointList({ title, icon, iconClass, items }: { title: string; icon: "checkCircle" | "alert"; iconClass: string; items: string[] }) {
  return (
    <section className="rounded-xl border border-line p-4">
      <h3 className="mb-2.5 text-sm font-semibold text-fg">{title}</h3>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-fg-muted">
            <Icon name={icon} className={`mt-0.5 size-4 shrink-0 ${iconClass}`} />
            <BackendText>{item}</BackendText>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------- Ask the advisor ----------

type Exchange =
  | { id: number; question: string; status: "pending" }
  | { id: number; question: string; status: "answered"; answer: string; model: string }
  | { id: number; question: string; status: "unavailable" }
  | { id: number; question: string; status: "failed"; error: ApiError };

function AskCard({ datasetId }: { datasetId: string }) {
  const { t } = useT();
  const fieldId = useId();
  const [question, setQuestion] = useState("");
  const [touched, setTouched] = useState(false);
  const [history, setHistory] = useState<Exchange[]>([]);
  const nextId = useRef(0);
  const pending = history.some((h) => h.status === "pending");

  const trimmed = question.trim();
  const tooShort = trimmed.length < QUESTION_MIN;
  const error = touched && tooShort ? t("advisor.tooShort", { min: QUESTION_MIN }) : null;
  const help = t("advisor.counter", { count: trimmed.length, max: QUESTION_MAX });
  const suggestions = [t("advisor.suggest1"), t("advisor.suggest2"), t("advisor.suggest3")];

  async function ask(text: string) {
    const id = ++nextId.current;
    setHistory((h) => [{ id, question: text, status: "pending" }, ...h]);
    setQuestion("");
    setTouched(false);
    let next: Exchange;
    try {
      const res = await api.askAdvisor(datasetId, text);
      next = res.model === NO_AI ? { id, question: text, status: "unavailable" } : { id, question: text, status: "answered", answer: res.answer, model: res.model };
    } catch (err) {
      next = { id, question: text, status: "failed", error: toApiError(err) };
    }
    setHistory((h) => h.map((x) => (x.id === id ? next : x)));
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (tooShort || pending) return;
    void ask(trimmed);
  }

  return (
    <Card as="section" aria-labelledby="advisor-ask-title">
      <CardHeader id="advisor-ask-title" title={t("advisor.askTitle")} description={t("advisor.askHelp")} />
      <CardBody className="space-y-5">
        <form onSubmit={onSubmit} className="space-y-3" noValidate>
          <FieldShell id={fieldId} label={t("advisor.questionLabel")} help={help} error={error}>
            <Textarea
              id={fieldId}
              value={question}
              maxLength={QUESTION_MAX}
              rows={3}
              placeholder={t("advisor.placeholder")}
              invalid={Boolean(error)}
              aria-describedby={describedBy(fieldId, help, error)}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) onSubmit(e);
              }}
            />
          </FieldShell>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" loading={pending} icon={<Icon name="sparkle" className="size-4" />}>
              {t("advisor.ask")}
            </Button>
            <span className="text-xs text-fg-subtle">{t("advisor.shortcut")}</span>
          </div>
        </form>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-fg-subtle">{t("advisor.tryAsking")}</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                disabled={pending}
                onClick={() => void ask(s)}
                className="pressable rounded-full border border-line bg-surface px-3 py-1.5 text-start text-sm text-fg-muted transition-colors hover:border-primary-line hover:bg-primary-soft hover:text-primary-text disabled:opacity-50 pointer-coarse:min-h-11"
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {history.length > 0 && (
          <ol className="space-y-4" aria-live="polite">
            {history.map((h) => (
              <li key={h.id} className="animate-enter space-y-2.5 rounded-xl border border-line p-4">
                <p className="flex items-start gap-2 text-sm font-semibold text-fg">
                  <Icon name="user" className="mt-0.5 size-4 shrink-0 text-fg-subtle" />
                  <span dir="auto">{h.question}</span>
                </p>
                <div className="flex items-start gap-2">
                  <Icon name="sparkle" className="mt-0.5 size-4 shrink-0 text-primary-text" />
                  <div className="min-w-0 flex-1 text-sm text-fg-muted">
                    {h.status === "pending" && (
                      <span className="flex items-center gap-2" role="status">
                        <Spinner className="size-4" />
                        {t("advisor.thinking")}
                      </span>
                    )}
                    {h.status === "answered" && (
                      <>
                        <BackendNote className="mb-2" />
                        <FormattedAnswer text={h.answer} />
                      </>
                    )}
                    {h.status === "unavailable" && <p className="text-fg">{t("advisor.unavailable")}</p>}
                    {h.status === "failed" && <ErrorState compact error={h.error} onRetry={pending ? undefined : () => void ask(h.question)} />}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardBody>
    </Card>
  );
}

/**
 * Gemini answers in light Markdown. Render it as plain React text (never HTML):
 * paragraphs, "-" / "*" bullets, and **bold**. Anything else stays literal.
 */
function FormattedAnswer({ text }: { text: string }) {
  const blocks = text.replace(/\r\n/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div lang="id" dir="auto" className="space-y-2.5 leading-relaxed">
      {blocks.map((block, i) => {
        const lines = block.split("\n");
        const isList = lines.every((l) => /^\s*([-*•]|\d+[.)])\s+/.test(l));
        if (isList) {
          return (
            <ul key={i} className="list-disc space-y-1 ps-5">
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(/^\s*([-*•]|\d+[.)])\s+/, ""))}</li>
              ))}
            </ul>
          );
        }
        const heading = /^#{1,6}\s+/.test(block);
        return (
          <p key={i} className={heading ? "font-semibold text-fg" : undefined}>
            {lines.map((l, j) => (
              <span key={j}>
                {j > 0 && <br />}
                {inline(l.replace(/^#{1,6}\s+/, ""))}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

function inline(line: string): ReactNode[] {
  return line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
      <strong key={i} className="font-semibold text-fg">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    ),
  );
}
