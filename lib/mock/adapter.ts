import { ApiError } from "@/lib/api/errors";
import type { ArthaApi } from "@/lib/api/types";
import {
  buildBreakdown,
  buildForecast,
  buildInsights,
  buildOverview,
  buildPreview,
  buildProducts,
  buildSuggestion,
  buildTrend,
  mockRowCount,
  processMapping,
  type MockDatasetRecord,
} from "./data";
import { mockUuid, mulberry32 } from "./random";
import { getScenario } from "./scenario";

const STORE_KEY = "arthaloka.mock.store.v1";

function readStore(): Record<string, MockDatasetRecord> {
  try {
    return JSON.parse(window.localStorage.getItem(STORE_KEY) ?? "{}") as Record<string, MockDatasetRecord>;
  } catch {
    return {};
  }
}

function writeStore(store: Record<string, MockDatasetRecord>) {
  window.localStorage.setItem(STORE_KEY, JSON.stringify(store));
}

/** Simulated network latency so loading states are visible. */
function delay(min = 350, max = 800) {
  return new Promise((resolve) => setTimeout(resolve, min + Math.random() * (max - min)));
}

const http = (status: number, detail: string) => new ApiError("http", status, detail);

function failIfErrorScenario() {
  if (getScenario() === "error") {
    throw http(500, "Terjadi kesalahan internal pada server (simulasi skenario error).");
  }
}

function getRecord(id: string): MockDatasetRecord {
  const record = readStore()[id];
  if (!record) throw http(404, "Dataset tidak ditemukan.");
  return record;
}

function getReadyRecord(id: string): MockDatasetRecord {
  const record = getRecord(id);
  if (record.status !== "ready") {
    throw http(400, "Dataset belum diproses. Jalankan /process terlebih dahulu.");
  }
  return record;
}

function mockAuth(email: string, companyName: string) {
  return {
    access_token: "mock-token",
    token_type: "bearer",
    user: { id: "mock-user", email, company_name: companyName, created_at: new Date().toISOString() },
  };
}

/** In-browser stand-in for the FastAPI backend (NEXT_PUBLIC_USE_MOCK=true). */
export const mockApi: ArthaApi = {
  async health() {
    await delay(100, 250);
    return { status: "ok", service: "ArthaLoka Backend (mock)" };
  },

  // Mock mode has no accounts (the app shell skips the login gate); these exist to satisfy the contract.
  async register({ email, companyName }) {
    await delay(300, 600);
    return mockAuth(email, companyName);
  },

  async login(email) {
    await delay(300, 600);
    return mockAuth(email, "Demo Company");
  },

  async me() {
    return mockAuth("demo@arthaloka.test", "Demo Company").user;
  },

  async listDatasets() {
    await delay(100, 250);
    return Object.values(readStore()).map((r) => ({
      dataset_id: r.id,
      name: r.name,
      status: r.status,
      row_count: r.row_count,
      created_at: r.created_at,
    }));
  },

  async deleteDataset(id) {
    await delay(100, 250);
    const { [id]: _removed, ...rest } = readStore();
    void _removed;
    writeStore(rest);
  },

  async uploadDataset({ name, transactionFile, productFile }) {
    await delay(700, 1300);
    if (getScenario() === "error") {
      throw http(400, "Gagal membaca file transaksi: struktur file tidak dikenali (simulasi skenario error).");
    }
    const ext = transactionFile.name.slice(transactionFile.name.lastIndexOf(".")).toLowerCase();
    if (![".csv", ".xlsx", ".xls"].includes(ext)) {
      throw http(400, `Format file ${ext} tidak didukung. Gunakan CSV/XLSX.`);
    }
    const scenario = getScenario();
    const kind = scenario === "error" ? "full" : scenario;
    const id = mockUuid(mulberry32(Date.now() ^ Math.floor(Math.random() * 1e9)));
    const record: MockDatasetRecord = {
      id,
      name,
      status: "uploaded",
      row_count: mockRowCount(kind),
      has_product_file: Boolean(productFile) && kind !== "limited",
      created_at: new Date().toISOString(),
      kind,
    };
    writeStore({ ...readStore(), [id]: record });
    return {
      dataset_id: id,
      name,
      status: record.status,
      row_count: record.row_count,
      detected_delimiter: ext === ".csv" ? (kind === "limited" ? ";" : ",") : null,
      has_product_file: record.has_product_file,
      created_at: record.created_at,
    };
  },

  async getPreview(id, limit = 10) {
    await delay();
    failIfErrorScenario();
    return buildPreview(getRecord(id), limit);
  },

  async suggestMapping(id) {
    await delay();
    failIfErrorScenario();
    return buildSuggestion(getRecord(id));
  },

  async processDataset(id, mapping) {
    await delay(1000, 1800);
    failIfErrorScenario();
    const record = getRecord(id);
    const result = processMapping(record, mapping);
    if ("error" in result) throw http(400, result.error);
    const updated: MockDatasetRecord = { ...record, status: "ready", mapping, capabilities: result.capabilities };
    writeStore({ ...readStore(), [id]: updated });
    return {
      dataset_id: id,
      status: "ready",
      validation_report: result.report,
      capabilities: result.capabilities,
    };
  },

  async getOverview(id) {
    await delay();
    failIfErrorScenario();
    return buildOverview(getReadyRecord(id));
  },

  async getTrend(id, granularity) {
    await delay();
    failIfErrorScenario();
    return buildTrend(getReadyRecord(id), granularity);
  },

  async getProducts(id, topN = 15) {
    await delay();
    failIfErrorScenario();
    const result = buildProducts(getReadyRecord(id), topN);
    if ("error" in result) throw http(400, result.error);
    return result;
  },

  async getBreakdown(id) {
    await delay();
    failIfErrorScenario();
    return buildBreakdown(getReadyRecord(id));
  },

  async getForecast(id, { horizonDays = 30, targetDate }) {
    await delay(600, 1200);
    failIfErrorScenario();
    if (!targetDate && (horizonDays < 1 || horizonDays > 730)) {
      throw http(422, "horizon_days harus di antara 1 dan 730.");
    }
    const result = buildForecast(getReadyRecord(id), horizonDays, targetDate);
    if ("error" in result) throw http(400, result.error);
    return result;
  },

  async getInsights(id) {
    await delay(600, 1100);
    failIfErrorScenario();
    return buildInsights(getReadyRecord(id));
  },

  async getAiSummary(id) {
    await delay(900, 1600);
    failIfErrorScenario();
    const record = getReadyRecord(id);
    return {
      dataset_id: id,
      mode: "gemini_ai",
      model: "demo",
      cached: false,
      ai_report: buildMockAiReport(record),
    };
  },

  async askAdvisor(id, question) {
    await delay(900, 1600);
    failIfErrorScenario();
    const record = getReadyRecord(id);
    const overview = buildOverview(record);
    const insights = buildInsights(record);
    const top = insights.recommendations[0];
    const idr = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;
    return {
      dataset_id: id,
      model: "demo",
      question,
      answer: [
        `Berdasarkan data "${record.name}", total omzet tercatat ${idr(overview.kpi.total_revenue)} dari ${overview.kpi.total_transactions.toLocaleString("id-ID")} transaksi, dengan rata-rata ${idr(overview.kpi.average_order_value)} per transaksi.`,
        top ? `Prioritas utama saat ini: ${top.title}. ${top.action}` : "Belum ada rekomendasi prioritas tinggi dari data ini.",
        "(Jawaban contoh dari mode demo. Dengan backend dan GEMINI_API_KEY, jawaban ditulis oleh Gemini dari angka agregat data Anda.)",
      ].join("\n\n"),
    };
  },

  // The report is built by the backend; demo mode does not fake a file (the button is disabled there).
  async downloadExcelReport() {
    throw new ApiError("http", 501, "");
  },
};

/** A Gemini-shaped report built from the mock analytics, so the advisor page can be demoed offline. */
function buildMockAiReport(record: MockDatasetRecord) {
  const overview = buildOverview(record);
  const insights = buildInsights(record);
  const idr = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;
  const growth = overview.kpi.last_30d_growth_pct;
  const recs = insights.recommendations;
  const bundles = insights.bundling_opportunities;
  return {
    headline: `Omzet ${idr(overview.kpi.total_revenue)} dari ${overview.kpi.total_transactions.toLocaleString("id-ID")} transaksi${growth !== null ? `, tumbuh ${growth.toFixed(1)}% dalam 30 hari terakhir` : ""}.`,
    executive_summary: `Bisnis "${record.name}" mencatat rata-rata ${idr(overview.kpi.average_daily_revenue)} per hari dengan nilai belanja rata-rata ${idr(overview.kpi.average_order_value)}. Pola penjualan stabil dengan beberapa hari anomali yang perlu diperiksa. Peluang terbesar ada pada paket bundling produk yang sering dibeli bersama dan pada optimasi jam sepi.`,
    key_strengths: [
      `Rata-rata nilai transaksi ${idr(overview.kpi.average_order_value)}.`,
      ...(bundles[0] ? [`${bundles[0].item_a} dan ${bundles[0].item_b} sering dibeli bersamaan (${bundles[0].co_occurrence_count} kali).`] : []),
      ...(growth !== null && growth > 0 ? [`Omzet 30 hari terakhir naik ${growth.toFixed(1)}%.`] : []),
    ],
    critical_risks: recs.filter((r) => r.priority === "high").map((r) => `${r.title}: ${r.finding}`),
    action_plan_7_days: recs.slice(0, 3).map((r, i) => ({
      day_focus: `Hari ${i * 2 + 1}-${i * 2 + 2}`,
      action: r.action,
      expected_impact: r.title,
    })),
    creative_promo_ideas: bundles.slice(0, 2).map((b) => ({
      promo_name: `Paket ${b.item_a} + ${b.item_b}`,
      mechanism: "Harga paket khusus untuk pembelian bersamaan.",
      target_segment: "Pelanggan reguler pada jam sepi",
    })),
  };
}
