"use client";

import { useId } from "react";
import { USE_MOCK } from "@/lib/api";
import { useScenario } from "@/lib/hooks/useScenario";
import { useT } from "@/lib/i18n/I18nProvider";
import { SCENARIOS, setScenario, type Scenario } from "@/lib/mock/scenario";

/** Dev-only: choose the mock scenario (full / limited / short / error). Hidden with the real API. */
export function ScenarioSwitcher() {
  const { t } = useT();
  const scenario = useScenario();
  const id = useId();
  if (!USE_MOCK) return null;
  return (
    <div className="flex items-center gap-1.5 text-xs">
      <label htmlFor={id} className="text-slate-500">
        {t("shell.scenario")}
      </label>
      <select
        id={id}
        value={scenario}
        onChange={(e) => {
          setScenario(e.target.value as Scenario);
          // Data views re-fetch on reload; scenario is a dev tool so a reload is acceptable.
          const url = new URL(window.location.href);
          url.searchParams.delete("scenario");
          window.location.assign(url.toString());
        }}
        className="h-7 rounded-md border border-warn-100 bg-warn-50 px-1.5 text-xs font-medium text-warn-800"
      >
        {SCENARIOS.map((s) => (
          <option key={s} value={s}>
            {t(`shell.scenarios.${s}`)}
          </option>
        ))}
      </select>
    </div>
  );
}
