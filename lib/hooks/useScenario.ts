"use client";

import { useSyncExternalStore } from "react";
import { getScenario, subscribeScenario, type Scenario } from "@/lib/mock/scenario";

/** Current mock scenario (always "full" during SSR). */
export function useScenario(): Scenario {
  return useSyncExternalStore(subscribeScenario, getScenario, () => "full");
}
