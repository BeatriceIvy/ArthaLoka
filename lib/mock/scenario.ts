/**
 * Dev-only switch for the mock adapter. Select with `?scenario=full|limited|short|error`
 * on any page (remembered in localStorage) or with the switcher in the top bar.
 */
export const SCENARIOS = ["full", "limited", "short", "error"] as const;
export type Scenario = (typeof SCENARIOS)[number];

const KEY = "arthaloka.mock.scenario";
const EVENT = "arthaloka:scenario";

function isScenario(value: unknown): value is Scenario {
  return typeof value === "string" && (SCENARIOS as readonly string[]).includes(value);
}

export function getScenario(): Scenario {
  if (typeof window === "undefined") return "full";
  const fromUrl = new URLSearchParams(window.location.search).get("scenario");
  if (isScenario(fromUrl)) {
    window.localStorage.setItem(KEY, fromUrl);
    return fromUrl;
  }
  const stored = window.localStorage.getItem(KEY);
  return isScenario(stored) ? stored : "full";
}

export function setScenario(scenario: Scenario): void {
  window.localStorage.setItem(KEY, scenario);
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeScenario(callback: () => void): () => void {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}
