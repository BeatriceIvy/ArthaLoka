import { request, requestBlob } from "./http";
import type { ArthaApi } from "./types";

const LONG = 120_000;

/** Adapter for the real FastAPI backend. */
export const realApi: ArthaApi = {
  health: () => request("/health", { timeoutMs: 5_000 }),

  register: ({ email, password, companyName }) =>
    request("/api/auth/register", {
      method: "POST",
      json: { email, password, company_name: companyName },
      anonymous: true,
    }),

  login: (email, password) =>
    request("/api/auth/login", { method: "POST", json: { email, password }, anonymous: true }),

  me: () => request("/api/auth/me"),

  listDatasets: () => request("/api/datasets"),

  deleteDataset: async (id) => {
    await request(`/api/datasets/${encodeURIComponent(id)}`, { method: "DELETE" });
  },

  uploadDataset: ({ name, transactionFile, productFile }) => {
    const form = new FormData();
    form.append("name", name);
    form.append("transaction_file", transactionFile);
    if (productFile) form.append("product_file", productFile);
    return request("/api/datasets/upload", { method: "POST", form, timeoutMs: LONG });
  },

  getPreview: (id, limit = 10) =>
    request(`/api/datasets/${encodeURIComponent(id)}/preview`, { query: { limit } }),

  suggestMapping: (id) => request(`/api/datasets/${encodeURIComponent(id)}/suggest-mapping`),

  processDataset: (id, mapping) =>
    request(`/api/datasets/${encodeURIComponent(id)}/process`, { method: "POST", json: mapping, timeoutMs: LONG }),

  getOverview: (id) => request(`/api/analytics/${encodeURIComponent(id)}/overview`),

  getTrend: (id, granularity) =>
    request(`/api/analytics/${encodeURIComponent(id)}/trend`, { query: { granularity } }),

  getProducts: (id, topN = 15) =>
    request(`/api/analytics/${encodeURIComponent(id)}/products`, { query: { top_n: topN } }),

  getBreakdown: (id) => request(`/api/analytics/${encodeURIComponent(id)}/breakdown`),

  // `target_date` wins over `horizon_days` on the backend. The first call per dataset runs
  // GridSearchCV (several seconds); later calls reuse the cached model.
  getForecast: (id, { horizonDays, targetDate }) =>
    request(`/api/analytics/${encodeURIComponent(id)}/forecast`, {
      query: { horizon_days: horizonDays, target_date: targetDate },
      timeoutMs: LONG,
    }),

  // Requested route (see BACKEND_REQUESTS.md). A 404 is shown as "endpoint not available".
  getInsights: (id) => request(`/api/analytics/${encodeURIComponent(id)}/insights`, { timeoutMs: LONG }),

  // Gemini can take a while and the backend retries several models, so both calls get the long timeout.
  getAiSummary: (id, forceRefresh = false) =>
    request(`/api/analytics/${encodeURIComponent(id)}/ai-summary`, {
      query: { force_refresh: forceRefresh ? "true" : undefined },
      timeoutMs: LONG,
    }),

  askAdvisor: (id, question) =>
    request(`/api/analytics/${encodeURIComponent(id)}/ask`, { method: "POST", json: { question }, timeoutMs: LONG }),

  // The report also runs the 30-day forecast, so it gets the long timeout.
  downloadExcelReport: (id) => requestBlob(`/api/analytics/${encodeURIComponent(id)}/export-excel`, LONG),
};
