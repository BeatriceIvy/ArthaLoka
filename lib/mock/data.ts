/**
 * Mock "backend": deterministic, realistic data shaped exactly like the
 * FastAPI responses. This module plays the server's role, so it is the
 * only place in the frontend where aggregates are computed.
 */
import type {
  BreakdownResponse,
  Capabilities,
  ColumnMappingPayload,
  DatasetPreviewResponse,
  FilePreview,
  ForecastResponse,
  Granularity,
  InsightsResponse,
  OverviewResponse,
  ProductsResponse,
  SuggestMappingResponse,
  TrendResponse,
  ValidationReport,
} from "@/lib/api/types";
import { hashString, mulberry32 } from "./random";

export type MockKind = "full" | "limited" | "short";

export interface MockDatasetRecord {
  id: string;
  name: string;
  status: "uploaded" | "ready";
  row_count: number;
  has_product_file: boolean;
  created_at: string;
  kind: MockKind;
  mapping?: ColumnMappingPayload;
  capabilities?: Capabilities;
}

const END_DATE = Date.UTC(2024, 11, 31); // historical data, ends 31 Dec 2024
const DAY_MS = 86_400_000;

const PRODUCTS = [
  { code: "P001", name: "Kopi Susu Gula Aren", category: "Minuman", price: 22000, weight: 18 },
  { code: "P002", name: "Es Teh Manis", category: "Minuman", price: 8000, weight: 15 },
  { code: "P003", name: "Nasi Goreng Spesial", category: "Makanan", price: 32000, weight: 11 },
  { code: "P004", name: "Roti Bakar Cokelat Keju", category: "Camilan", price: 18000, weight: 9 },
  { code: "P005", name: "Americano", category: "Minuman", price: 20000, weight: 8 },
  { code: "P006", name: "Mie Ayam Bakso", category: "Makanan", price: 25000, weight: 7 },
  { code: "P007", name: "Matcha Latte", category: "Minuman", price: 28000, weight: 6 },
  { code: "P008", name: "Pisang Goreng Madu", category: "Camilan", price: 15000, weight: 6 },
  { code: "P009", name: "Ayam Geprek Sambal Matah", category: "Makanan", price: 27000, weight: 5 },
  { code: "P010", name: "Jus Alpukat", category: "Minuman", price: 18000, weight: 4 },
  { code: "P011", name: "Kentang Goreng", category: "Camilan", price: 16000, weight: 4 },
  { code: "P012", name: "Croissant Mentega", category: "Roti", price: 21000, weight: 3 },
  { code: "P013", name: "Teh Tarik", category: "Minuman", price: 15000, weight: 3 },
  { code: "P014", name: "Sate Taichan", category: "Makanan", price: 30000, weight: 3 },
  { code: "P015", name: "Donat Gula", category: "Roti", price: 9000, weight: 2 },
  { code: "P016", name: "Air Mineral 600 ml", category: "Minuman", price: 6000, weight: 2 },
  { code: "P017", name: "Lemon Tea", category: "Minuman", price: 14000, weight: 2 },
  { code: "P018", name: "Bakwan Sayur", category: "Camilan", price: 10000, weight: 1.5 },
  { code: "P019", name: "Soto Ayam", category: "Makanan", price: 24000, weight: 1.5 },
  { code: "P020", name: "Brownies Panggang", category: "Roti", price: 19000, weight: 1 },
];

const OUTLETS = [
  { name: "Cabang Malang Kota", weight: 0.46 },
  { name: "Cabang Batu", weight: 0.31 },
  { name: "Cabang Surabaya Barat", weight: 0.23 },
];

const PAYMENTS = [
  { name: "QRIS", weight: 0.41 },
  { name: "Tunai", weight: 0.29 },
  { name: "Kartu Debit", weight: 0.16 },
  { name: "GoPay", weight: 0.09 },
  { name: "OVO", weight: 0.05 },
];

// Share of revenue per hour of day (07:00–22:00)
const HOUR_WEIGHTS: Record<number, number> = {
  7: 3, 8: 6, 9: 6, 10: 5, 11: 7, 12: 11, 13: 9, 14: 5, 15: 5, 16: 6, 17: 8, 18: 10, 19: 9, 20: 6, 21: 3, 22: 1,
};

const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const round2 = (n: number) => Math.round(n * 100) / 100;

// ---------- Column layouts per mock kind ----------

function txColumns(record: MockDatasetRecord): { name: string; inferred_type: string }[] {
  if (record.kind === "limited") {
    return [
      { name: "tanggal", inferred_type: "object" },
      { name: "no_struk", inferred_type: "object" },
      { name: "total", inferred_type: "int64" },
      { name: "catatan", inferred_type: "object" },
    ];
  }
  const cols = [
    { name: "tanggal", inferred_type: "object" },
    { name: "jam", inferred_type: "object" },
    { name: "no_struk", inferred_type: "object" },
    { name: "kode_produk", inferred_type: "object" },
    { name: "nama_produk", inferred_type: "object" },
    { name: "kategori", inferred_type: "object" },
    { name: "qty", inferred_type: "int64" },
    { name: "total", inferred_type: "int64" },
    { name: "penjualan_bersih", inferred_type: "float64" },
    { name: "cabang", inferred_type: "object" },
    { name: "metode_pembayaran", inferred_type: "object" },
  ];
  return record.has_product_file ? cols : cols.filter((c) => c.name !== "kode_produk");
}

function productColumns() {
  return [
    { name: "kode_produk", inferred_type: "object" },
    { name: "nama_produk", inferred_type: "object" },
    { name: "kategori", inferred_type: "object" },
    { name: "harga", inferred_type: "int64" },
  ];
}

function dayCount(record: MockDatasetRecord) {
  return record.kind === "short" ? 10 : 120;
}

export function mockRowCount(kind: MockKind): number {
  return kind === "short" ? 412 : kind === "limited" ? 3876 : 5248;
}

function pick<T extends { weight: number }>(items: T[], rand: () => number): T {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let r = rand() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

export function buildPreview(record: MockDatasetRecord, limit: number): DatasetPreviewResponse {
  const rand = mulberry32(hashString(record.id) ^ 0x51);
  const start = END_DATE - (dayCount(record) - 1) * DAY_MS;
  const columns = txColumns(record);
  const names = new Set(columns.map((c) => c.name));
  const rows = Array.from({ length: Math.min(limit, 50) }, (_, i) => {
    const product = pick(PRODUCTS, rand);
    const qty = 1 + Math.floor(rand() * 3);
    const hour = 7 + Math.floor(rand() * 15);
    const row: Record<string, unknown> = {
      tanggal: isoDay(start + Math.floor(i / 4) * DAY_MS),
      jam: `${String(hour).padStart(2, "0")}:${String(Math.floor(rand() * 60)).padStart(2, "0")}`,
      no_struk: `INV-${String(10231 + i).padStart(6, "0")}`,
      kode_produk: product.code,
      nama_produk: product.name,
      kategori: product.category,
      qty,
      total: product.price * qty,
      penjualan_bersih: round2(product.price * qty * 0.89),
      cabang: pick(OUTLETS, rand).name,
      metode_pembayaran: pick(PAYMENTS, rand).name,
      catatan: rand() > 0.7 ? "dibungkus" : null,
    };
    return Object.fromEntries(Object.entries(row).filter(([key]) => names.has(key)));
  });

  const transactions_preview: FilePreview = {
    detected_delimiter: record.kind === "limited" ? ";" : ",",
    columns,
    sample_rows: rows,
  };
  const products_preview: FilePreview | null = record.has_product_file
    ? {
        detected_delimiter: ",",
        columns: productColumns(),
        sample_rows: PRODUCTS.slice(0, limit).map((p) => ({
          kode_produk: p.code,
          nama_produk: p.name,
          kategori: p.category,
          harga: p.price,
        })),
      }
    : null;

  return {
    dataset_id: record.id,
    name: record.name,
    status: record.status,
    row_count: record.row_count,
    transactions_preview,
    products_preview,
  };
}

// Same heuristic as the backend's suggest_column_mapping.
const SYNONYMS: Record<string, string[]> = {
  transaction_date: ["date", "tanggal", "tgl", "transaction_date", "order_date", "created_at", "timestamp", "waktu"],
  total_amount: ["total", "total_amount", "amount", "revenue", "gross_sales", "grand_total", "subtotal", "price", "harga", "omzet", "penjualan"],
  transaction_id: ["transaction_id", "order_id", "invoice", "receipt", "no_struk", "id_transaksi", "bill_no"],
  net_sales: ["net_sales", "net_amount", "net_total", "pendapatan_bersih"],
  quantity: ["qty", "quantity", "jumlah", "unit", "units", "items"],
  product_name: ["product_name", "product", "item_name", "item", "menu", "nama_produk", "produk", "sku_name"],
  category: ["category", "product_category", "kategori", "type", "group", "product_type"],
  outlet: ["outlet", "store", "store_location", "branch", "cabang", "lokasi", "shop"],
  payment_method: ["payment", "payment_method", "metode_pembayaran", "tender", "pembayaran"],
};

export function buildSuggestion(record: MockDatasetRecord): SuggestMappingResponse {
  const tx = txColumns(record).map((c) => c.name);
  const prod = record.has_product_file ? productColumns().map((c) => c.name) : [];
  const all = [...tx, ...prod.filter((c) => !tx.includes(c))];
  const suggested: Record<string, string | null> = {};
  for (const [field, keywords] of Object.entries(SYNONYMS)) {
    suggested[field] =
      keywords.find((kw) => all.includes(kw)) ?? all.find((col) => keywords.some((kw) => col.includes(kw))) ?? null;
  }
  const common = tx.filter((c) => prod.includes(c));
  const key = common.find((c) => /id|sku|code|kode/i.test(c)) ?? common[0] ?? null;
  suggested.tx_join_key = prod.length ? key : null;
  suggested.product_join_key = prod.length ? key : null;
  return {
    dataset_id: record.id,
    available_tx_columns: tx,
    available_product_columns: prod,
    suggested_mapping: suggested,
  };
}

/** Returns an error detail (Indonesian, like the backend) or the processing result. */
export function processMapping(
  record: MockDatasetRecord,
  mapping: ColumnMappingPayload,
): { error: string } | { report: ValidationReport; capabilities: Capabilities } {
  const tx = txColumns(record).map((c) => c.name);
  const prod = record.has_product_file ? productColumns().map((c) => c.name) : [];
  const all = new Set([...tx, ...prod]);
  for (const field of ["transaction_date", "total_amount"] as const) {
    if (!mapping[field] || !all.has(mapping[field])) {
      return { error: `Kolom wajib '${field}' tidak ditemukan pada file transaksi.` };
    }
  }
  if (mapping.transaction_date !== "tanggal") {
    return { error: "Tidak ada baris valid setelah pembersihan data. Periksa kolom tanggal dan total transaksi." };
  }
  const days = dayCount(record);
  const has = (field: keyof ColumnMappingPayload) => Boolean(mapping[field]);
  const capabilities: Capabilities = {
    sales_overview: true,
    sales_trend: days >= 2,
    forecasting: days >= 14,
    product_analytics: has("product_name"),
    category_analytics: has("category"),
    outlet_comparison: has("outlet"),
    payment_analysis: has("payment_method"),
    quantity_analysis: has("quantity"),
  };
  const invalidDates = record.kind === "limited" ? 31 : 12;
  const invalidAmounts = record.kind === "short" ? 0 : 7;
  const warnings: string[] = [];
  if (invalidDates) warnings.push(`${invalidDates} baris memiliki format tanggal tidak valid dan dilewati.`);
  if (invalidAmounts) warnings.push(`${invalidAmounts} baris memiliki nilai total_amount kosong/tidak valid dan dilewati.`);
  if (!capabilities.forecasting) {
    warnings.push(`Data hanya mencakup ${days} hari unik (minimal 14 hari untuk mengaktifkan forecasting).`);
  }
  const start = END_DATE - (days - 1) * DAY_MS;
  return {
    capabilities,
    report: {
      total_raw_rows: record.row_count,
      valid_rows: record.row_count - invalidDates - invalidAmounts,
      dropped_rows: invalidDates + invalidAmounts,
      invalid_date_rows: invalidDates,
      invalid_amount_rows: invalidAmounts,
      joined_with_products: Boolean(record.has_product_file && mapping.tx_join_key && mapping.product_join_key),
      date_range: {
        start: new Date(start + 7 * 3_600_000).toISOString().slice(0, 19),
        end: new Date(END_DATE + 21 * 3_600_000).toISOString().slice(0, 19),
        unique_days: days,
      },
      warnings,
    },
  };
}

// ---------- Analytics ----------

interface DayPoint {
  date: string;
  revenue: number;
  transactions: number;
  items: number;
}

function dailySeries(record: MockDatasetRecord): DayPoint[] {
  const rand = mulberry32(hashString(record.id));
  const days = dayCount(record);
  const start = END_DATE - (days - 1) * DAY_MS;
  return Array.from({ length: days }, (_, i) => {
    const ms = start + i * DAY_MS;
    const dow = (new Date(ms).getUTCDay() + 6) % 7; // 0 = Monday
    const weekend = dow >= 5 ? 1.32 : dow === 4 ? 1.12 : 1;
    const trend = 1 + i * 0.0021;
    const noise = 0.86 + rand() * 0.28;
    let revenue = 4_350_000 * weekend * trend * noise;
    if (i === Math.floor(days * 0.62)) revenue *= 1.95; // promo spike
    if (i === Math.floor(days * 0.35)) revenue *= 0.38; // outage drop
    const transactions = Math.round(revenue / (58_000 + rand() * 9_000));
    return {
      date: isoDay(ms),
      revenue: round2(revenue),
      transactions,
      items: Math.round(transactions * (1.6 + rand() * 0.5)),
    };
  });
}

export function buildOverview(record: MockDatasetRecord): OverviewResponse {
  const series = dailySeries(record);
  const caps = record.capabilities!;
  const revenue = series.reduce((s, d) => s + d.revenue, 0);
  const transactions = series.reduce((s, d) => s + d.transactions, 0);
  const items = series.reduce((s, d) => s + d.items, 0);
  let growth: number | null = null;
  if (series.length >= 60) {
    const last = series.slice(-30).reduce((s, d) => s + d.revenue, 0);
    const prev = series.slice(-60, -30).reduce((s, d) => s + d.revenue, 0);
    growth = prev > 0 ? round2(((last - prev) / prev) * 100) : null;
  }
  return {
    dataset_id: record.id,
    date_range: { start: series[0].date, end: series[series.length - 1].date, active_days: series.length },
    kpi: {
      total_revenue: round2(revenue),
      total_net_sales: record.mapping?.net_sales ? round2(revenue * 0.89) : null,
      total_transactions: transactions,
      total_items: caps.quantity_analysis ? items : null,
      average_order_value: round2(revenue / transactions),
      average_daily_revenue: round2(revenue / series.length),
      last_30d_growth_pct: record.kind === "limited" ? null : growth,
    },
    capabilities: caps,
  };
}

export function buildTrend(record: MockDatasetRecord, granularity: Granularity): TrendResponse {
  const series = dailySeries(record);
  const withItems = Boolean(record.capabilities?.quantity_analysis);
  const buckets = new Map<string, DayPoint>();
  for (const d of series) {
    const date = new Date(`${d.date}T00:00:00Z`);
    let key = d.date;
    if (granularity === "weekly") {
      // pandas W-MON: bucket labelled by the Monday that ends the week
      const dow = (date.getUTCDay() + 6) % 7;
      key = isoDay(date.getTime() + ((7 - dow) % 7) * DAY_MS);
    } else if (granularity === "monthly") {
      key = isoDay(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0));
    }
    const bucket = buckets.get(key) ?? { date: key, revenue: 0, transactions: 0, items: 0 };
    bucket.revenue += d.revenue;
    bucket.transactions += d.transactions;
    bucket.items += d.items;
    buckets.set(key, bucket);
  }
  const totalRevenue = series.reduce((s, d) => s + d.revenue, 0);
  const totalTx = series.reduce((s, d) => s + d.transactions, 0);
  const hourTotal = Object.values(HOUR_WEIGHTS).reduce((a, b) => a + b, 0);
  const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const dow = dayNames.map((day_name, day_index) => {
    const days = series.filter((d) => (new Date(`${d.date}T00:00:00Z`).getUTCDay() + 6) % 7 === day_index);
    return {
      day_index,
      day_name,
      revenue: round2(days.reduce((s, d) => s + d.revenue, 0)),
      transactions: days.reduce((s, d) => s + d.transactions, 0),
    };
  });
  return {
    dataset_id: record.id,
    granularity,
    trend: [...buckets.values()].map((b) => ({
      period: b.date,
      revenue: round2(b.revenue),
      transactions: b.transactions,
      items: withItems ? b.items : 0,
    })),
    peak_hours: Object.entries(HOUR_WEIGHTS).map(([hour, weight]) => ({
      hour: Number(hour),
      label: `${hour.padStart(2, "0")}:00`,
      revenue: round2((totalRevenue * weight) / hourTotal),
      transactions: Math.round((totalTx * weight) / hourTotal),
    })),
    by_day_of_week: dow,
  };
}

export function buildProducts(record: MockDatasetRecord, topN: number): ProductsResponse | { error: string } {
  if (!record.capabilities?.product_analytics) return { error: "Dataset ini tidak memiliki kolom produk." };
  const enriched = Boolean(record.has_product_file && record.mapping?.tx_join_key && record.mapping?.product_join_key);
  const totalWeight = PRODUCTS.reduce((s, p) => s + p.weight, 0);
  const occurrences = Math.round(record.row_count * 0.98);
  const rows = PRODUCTS.map((p) => {
    const times = Math.round((occurrences * p.weight) / totalWeight);
    return {
      product_name: p.name,
      category: enriched ? p.category : "Uncategorized",
      times_ordered: times,
      share_pct: round2((times / occurrences) * 100),
      estimated_revenue: enriched ? round2(times * p.price * 1.4) : null,
    };
  });
  const categories = new Map<string, { times: number; revenue: number }>();
  for (const row of rows) {
    const c = categories.get(row.category ?? "Uncategorized") ?? { times: 0, revenue: 0 };
    c.times += row.times_ordered;
    c.revenue += row.estimated_revenue ?? 0;
    categories.set(row.category ?? "Uncategorized", c);
  }
  return {
    dataset_id: record.id,
    total_unique_products: PRODUCTS.length,
    total_item_occurrences: occurrences,
    enriched_with_product_master: enriched,
    top_products: rows.slice(0, topN),
    category_breakdown: [...categories.entries()]
      .map(([category, c]) => ({
        category,
        times_ordered: c.times,
        estimated_revenue: round2(c.revenue),
        share_pct: round2((c.times / occurrences) * 100),
      }))
      .sort((a, b) => b.times_ordered - a.times_ordered),
  };
}

export function buildBreakdown(record: MockDatasetRecord): BreakdownResponse {
  const series = dailySeries(record);
  const revenue = series.reduce((s, d) => s + d.revenue, 0);
  const tx = series.reduce((s, d) => s + d.transactions, 0);
  const rows = (items: { name: string; weight: number }[]) =>
    items.map((item) => {
      const r = revenue * item.weight;
      const t = Math.max(1, Math.round(tx * (item.weight * 0.94 + 0.012)));
      return {
        name: item.name,
        revenue: round2(r),
        revenue_share_pct: round2(item.weight * 100),
        transactions: t,
        average_order_value: round2(r / t),
      };
    });
  return {
    dataset_id: record.id,
    by_outlet: record.capabilities?.outlet_comparison ? rows(OUTLETS) : [],
    by_payment_method: record.capabilities?.payment_analysis ? rows(PAYMENTS) : [],
  };
}

/** Sums daily points into week (label = Monday ending the week) or month (label = first day) buckets. */
function bucketKey(date: string, granularity: "weekly" | "monthly"): string {
  const ms = Date.parse(`${date}T00:00:00Z`);
  if (granularity === "monthly") return `${date.slice(0, 7)}-01`;
  const dow = (new Date(ms).getUTCDay() + 6) % 7; // Monday = 0
  return isoDay(ms + ((7 - dow) % 7) * DAY_MS);
}

function sumBy<T extends { date: string }>(rows: T[], granularity: "weekly" | "monthly", fields: (keyof T)[]): T[] {
  const buckets = new Map<string, Record<string, number>>();
  for (const row of rows) {
    const key = bucketKey(row.date, granularity);
    const acc = buckets.get(key) ?? Object.fromEntries(fields.map((f) => [String(f), 0]));
    for (const f of fields) acc[String(f)] += Number(row[f]);
    buckets.set(key, acc);
  }
  return [...buckets.entries()].map(([date, acc]) => ({
    date,
    ...Object.fromEntries(Object.entries(acc).map(([k, v]) => [k, round2(v)])),
  })) as unknown as T[];
}

export function buildForecast(record: MockDatasetRecord, horizonDays: number, targetDate?: string): ForecastResponse | { error: string } {
  const series = dailySeries(record);
  if (series.length < 14) return { error: "Minimal dibutuhkan 14 hari data historis untuk menjalankan forecasting." };
  const lastDate = series[series.length - 1].date;
  const last = Date.parse(`${lastDate}T00:00:00Z`);

  let horizon = horizonDays;
  if (targetDate) {
    const target = Date.parse(`${targetDate}T00:00:00Z`);
    if (!(target > last)) return { error: `Tanggal prediksi harus setelah data terakhir (${lastDate}).` };
    horizon = Math.round((target - last) / DAY_MS);
  }
  if (horizon < 1 || horizon > 730) return { error: "Durasi prediksi harus antara 1 hari hingga 730 hari (2 tahun)." };

  const rand = mulberry32(hashString(record.id) ^ horizon);
  const recent = series.slice(-28);
  const base = recent.reduce((s, d) => s + d.revenue, 0) / recent.length;
  const daily = Array.from({ length: horizon }, (_, i) => {
    const ms = last + (i + 1) * DAY_MS;
    const dow = (new Date(ms).getUTCDay() + 6) % 7;
    const weekend = dow >= 5 ? 1.25 : dow === 4 ? 1.08 : 0.95;
    const predicted = base * weekend * (0.97 + rand() * 0.06);
    const spread = base * 0.09;
    return {
      date: isoDay(ms),
      predicted_revenue: round2(predicted),
      lower_bound: round2(Math.max(0, predicted - spread)),
      upper_bound: round2(predicted + spread),
    };
  });
  const projected = round2(daily.reduce((s, f) => s + f.predicted_revenue, 0));

  const granularity = horizon <= 60 ? "daily" : horizon <= 180 ? "weekly" : "monthly";
  const histDays = granularity === "daily" ? 30 : granularity === "weekly" ? 90 : 365;
  const history = series.slice(-histDays).map((d) => ({ date: d.date, actual_revenue: d.revenue }));
  const forecast =
    granularity === "daily" ? daily : sumBy(daily, granularity, ["predicted_revenue", "lower_bound", "upper_bound"]);
  const recentHistory = granularity === "daily" ? history : sumBy(history, granularity, ["actual_revenue"]);

  const tuned = series.length >= 49;
  const holdoutDays = series.length >= 120 ? 28 : series.length >= 70 ? 14 : 7;
  const mae = round2(base * 0.081);
  const row = (model: string, label: string, params: Record<string, number | string | null>, cv: number, hold: number, mape: number, selected = false) => ({
    model, label, best_params: params, cv_mae: round2(base * cv), holdout_mae: round2(base * hold),
    holdout_mape_pct: mape, holdout_wape_pct: round2(mape * 0.95), selected,
  });
  const comparison = tuned
    ? [
        row("elastic_net", "Elastic Net", { elasticnet__alpha: 0.01, elasticnet__l1_ratio: 0.5 }, 0.081, 0.115, 12.4),
        row("ridge", "Ridge Regression", { ridge__alpha: 10 }, 0.082, 0.121, 13.1),
        row("trend_gradient_boosting", "Trend + Gradient Boosting", { base__learning_rate: 0.03, base__max_depth: 2, base__n_estimators: 200 }, 0.083, 0.094, 9.8),
        row("ridge_no_month", "Ridge (tanpa fitur bulan)", { base__ridge__alpha: 1 }, 0.084, 0.088, 9.1),
        row("level_weekday", "Recent Level x Weekday Index", { level_days: 28 }, 0.085, 0.081, 8.74, true),
        row("trend_random_forest", "Trend + Random Forest", { base__max_depth: 4, base__min_samples_leaf: 5 }, 0.086, 0.097, 10.2),
        row("weekday_profile", "Weekday Profile (baseline)", { recent_weeks: 8 }, 0.089, 0.076, 7.9),
      ]
    : [];

  return {
    dataset_id: record.id,
    horizon_days: horizon,
    granularity,
    last_historical_date: lastDate,
    target_end_date: daily[daily.length - 1].date,
    model_info: tuned
      ? {
          algorithm: "Recent Level x Weekday Index (dipilih otomatis via GridSearchCV + TimeSeriesSplit)",
          best_model: "level_weekday",
          best_params: { level_days: 28 },
          grid_search: true,
          training_days: series.length,
          validation_mae: mae,
          validation_mape_pct: 8.74,
          validation_wape_pct: 8.3,
          cv_mae: round2(base * 0.085),
          cv_folds: 3,
          holdout_days: holdoutDays,
          improvement_vs_baseline_pct: round2(((base * 0.076 - mae) / (base * 0.076)) * 100),
          interval: "±1.28 × std error holdout (~80%)",
          model_comparison: comparison,
        }
      : {
          algorithm: "Recent Level x Weekday Index (data terlalu pendek untuk GridSearchCV)",
          best_model: "level_weekday",
          best_params: { level_days: Math.min(14, series.length) },
          grid_search: false,
          training_days: series.length,
          validation_mae: null,
          validation_mape_pct: null,
          validation_wape_pct: null,
          cv_mae: null,
          holdout_days: 0,
          model_comparison: [],
          notes: `Tuning butuh >= 49 hari data; saat ini ${series.length} hari.`,
        },
    projected_total_revenue: projected,
    recent_history: recentHistory,
    forecast,
  };
}

export function buildInsights(record: MockDatasetRecord): InsightsResponse {
  const series = dailySeries(record);
  const overview = buildOverview(record);
  const mean = series.reduce((s, d) => s + d.revenue, 0) / series.length;
  const sd = Math.sqrt(series.reduce((s, d) => s + (d.revenue - mean) ** 2, 0) / series.length);
  const anomalies = series
    .map((d) => ({
      date: d.date,
      revenue: d.revenue,
      z_score: round2((d.revenue - mean) / sd),
      deviation_pct: round2(((d.revenue - mean) / mean) * 100),
    }))
    .filter((a) => Math.abs(a.z_score) >= 2);
  const spikes = anomalies.filter((a) => a.z_score > 0);
  const drops = anomalies.filter((a) => a.z_score < 0);
  const caps = record.capabilities!;
  const growth = overview.kpi.last_30d_growth_pct;
  const recommendations: InsightsResponse["recommendations"] = [];
  if (growth !== null) {
    recommendations.push({
      category: "growth",
      priority: growth >= 0 ? "info" : "high",
      title: growth >= 0 ? `Momentum Penjualan Naik +${growth}%` : `Peringatan: Omzet Turun ${growth}%`,
      finding: `Pendapatan 30 hari terakhir berubah ${growth}% dibanding 30 hari sebelumnya.`,
      action: growth >= 0
        ? "Pertahankan produk unggulan dan pastikan stok mencukupi saat permintaan naik."
        : "Tinjau perubahan harga, ketersediaan produk, dan promosi pada periode terakhir.",
    });
  }
  if (drops[0]) {
    recommendations.push({
      category: "anomaly",
      priority: "high",
      title: `Penurunan Ekstrem Terdeteksi (${drops[0].date})`,
      finding: `Pendapatan pada ${drops[0].date} ${drops[0].deviation_pct}% di bawah rata-rata harian (z-score ${drops[0].z_score}).`,
      action: "Periksa apakah ada gangguan operasional, libur, atau data yang belum tercatat pada tanggal tersebut.",
    });
  }
  if (spikes[0]) {
    recommendations.push({
      category: "anomaly",
      priority: "info",
      title: `Rekor Lonjakan Omzet (${spikes[0].date})`,
      finding: `Pendapatan pada ${spikes[0].date} ${spikes[0].deviation_pct}% di atas rata-rata harian.`,
      action: "Identifikasi penyebab lonjakan (promo, acara) dan pertimbangkan untuk mengulanginya.",
    });
  }
  recommendations.push({
    category: "operations",
    priority: "medium",
    title: "Optimasi Jam Sibuk (12:00) & Jam Sepi (21:00)",
    finding: "Jam 12:00 menyumbang porsi pendapatan tertinggi, sedangkan jam 21:00 paling rendah.",
    action: "Tambahkan staf pada jam sibuk dan uji promo terbatas pada jam sepi.",
  });
  if (caps.product_analytics && record.kind !== "short") {
    recommendations.push({
      category: "product_bundling",
      priority: "medium",
      title: "Peluang Paket Bundling: Kopi Susu Gula Aren + Roti Bakar Cokelat Keju",
      finding: "Kedua produk muncul bersama dalam 6,8% transaksi.",
      action: "Uji paket hemat untuk kombinasi ini dan pantau dampaknya terhadap nilai rata-rata transaksi.",
    });
  }
  if (caps.outlet_comparison) {
    recommendations.push({
      category: "outlet",
      priority: "medium",
      title: "Kesenjangan Performa Cabang (Cabang Malang Kota vs Cabang Surabaya Barat)",
      finding: "Pendapatan cabang tertinggi sekitar 2 kali lipat cabang terendah.",
      action: "Bandingkan jam operasional, lokasi, dan produk terlaris di kedua cabang.",
    });
  }
  if (caps.payment_analysis) {
    recommendations.push({
      category: "payment",
      priority: "info",
      title: "Dominasi Pembayaran: QRIS (41%)",
      finding: "QRIS menjadi metode pembayaran dengan porsi pendapatan terbesar.",
      action: "Pastikan perangkat dan koneksi pembayaran QRIS selalu siap pada jam sibuk.",
    });
  }
  let forecast_outlook: InsightsResponse["forecast_outlook"] = null;
  if (caps.forecasting) {
    const fc = buildForecast(record, 30);
    if (!("error" in fc)) {
      const last30 = series.slice(-30).reduce((s, d) => s + d.revenue, 0);
      const change = round2(((fc.projected_total_revenue - last30) / last30) * 100);
      forecast_outlook = {
        projected_next_30d_revenue: fc.projected_total_revenue,
        last_30d_actual_revenue: round2(last30),
        expected_change_pct: change,
        model_mape_pct: fc.model_info.validation_mape_pct,
      };
      recommendations.push({
        category: "forecast",
        priority: change < -5 ? "high" : "info",
        title: `Proyeksi 30 Hari Ke Depan (${change >= 0 ? "+" : ""}${change}%)`,
        finding: `Model memproyeksikan pendapatan 30 hari ke depan berubah ${change}% dibanding 30 hari terakhir.`,
        action: "Gunakan proyeksi ini sebagai acuan awal perencanaan stok dan staf, bukan sebagai kepastian.",
      });
    }
  }
  return {
    dataset_id: record.id,
    summary: {
      total_recommendations: recommendations.length,
      high_priority_count: recommendations.filter((r) => r.priority === "high").length,
      last_30d_growth_pct: growth,
      anomalies_detected: anomalies.length,
    },
    recommendations,
    anomalies: { mean_daily_revenue: round2(mean), spikes, drops },
    bundling_opportunities:
      caps.product_analytics && record.kind !== "short"
        ? [
            { item_a: "Kopi Susu Gula Aren", item_b: "Roti Bakar Cokelat Keju", co_occurrence_count: 357, support_pct: 6.8 },
            { item_a: "Es Teh Manis", item_b: "Nasi Goreng Spesial", co_occurrence_count: 298, support_pct: 5.68 },
            { item_a: "Americano", item_b: "Croissant Mentega", co_occurrence_count: 141, support_pct: 2.69 },
          ]
        : [],
    forecast_outlook,
  };
}
