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

/** In-browser stand-in for the FastAPI backend (NEXT_PUBLIC_USE_MOCK=true). */
export const mockApi: ArthaApi = {
  async health() {
    await delay(100, 250);
    return { status: "ok", service: "ArthaLoka Backend (mock)" };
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

  async getForecast(id, horizonDays) {
    await delay(600, 1200);
    failIfErrorScenario();
    if (horizonDays < 7 || horizonDays > 90) throw http(422, "horizon_days harus di antara 7 dan 90.");
    const result = buildForecast(getReadyRecord(id), horizonDays);
    if ("error" in result) throw http(400, result.error);
    return result;
  },

  async getInsights(id) {
    await delay(600, 1100);
    failIfErrorScenario();
    return buildInsights(getReadyRecord(id));
  },
};
