/**
 * Types mirroring the ArthaLoka FastAPI backend (branch `Arthaloka-Backend`).
 * Nullable fields are typed `| null` exactly where the backend may send null.
 */

export type DatasetStatus = "uploaded" | "ready" | (string & {});

export interface HealthResponse {
  status: string;
  service: string;
}

// ---------- Datasets & ingestion ----------

export interface DatasetUploadResponse {
  dataset_id: string;
  name: string;
  status: DatasetStatus;
  row_count: number;
  detected_delimiter: string | null;
  has_product_file: boolean;
  created_at: string;
}

export interface ColumnInfo {
  name: string;
  /** pandas dtype, e.g. "int64", "float64", "object", "datetime64[ns]", "bool". */
  inferred_type: string;
}

export interface FilePreview {
  detected_delimiter: string | null;
  columns: ColumnInfo[];
  sample_rows: Record<string, unknown>[];
}

export interface DatasetPreviewResponse {
  dataset_id: string;
  name: string;
  status: DatasetStatus;
  row_count: number;
  transactions_preview: FilePreview;
  products_preview?: FilePreview | null;
}

/** Canonical Business Schema field names. */
export const REQUIRED_FIELDS = ["transaction_date", "total_amount"] as const;
export const OPTIONAL_FIELDS = [
  "transaction_time",
  "transaction_id",
  "net_sales",
  "quantity",
  "product_name",
  "category",
  "outlet",
  "payment_method",
] as const;
export const JOIN_FIELDS = ["tx_join_key", "product_join_key"] as const;

export type RequiredField = (typeof REQUIRED_FIELDS)[number];
export type OptionalField = (typeof OPTIONAL_FIELDS)[number];
export type JoinField = (typeof JOIN_FIELDS)[number];
export type CanonicalField = RequiredField | OptionalField | JoinField;

/** Body of POST /api/datasets/{id}/process. Values are column names from the uploaded files. */
export type ColumnMappingPayload = { [K in RequiredField]: string } & {
  [K in OptionalField | JoinField]?: string | null;
};

export interface SuggestMappingResponse {
  dataset_id: string;
  available_tx_columns: string[];
  available_product_columns: string[];
  suggested_mapping: Record<string, string | null>;
}

export interface ValidationReport {
  total_raw_rows: number;
  valid_rows: number;
  dropped_rows: number;
  invalid_date_rows: number;
  invalid_amount_rows: number;
  joined_with_products: boolean;
  date_range: { start: string; end: string; unique_days: number };
  /** Indonesian-only texts from the backend. */
  warnings: string[];
}

export const CAPABILITY_KEYS = [
  "sales_overview",
  "sales_trend",
  "forecasting",
  "product_analytics",
  "category_analytics",
  "outlet_comparison",
  "payment_analysis",
  "quantity_analysis",
] as const;
export type CapabilityKey = (typeof CAPABILITY_KEYS)[number];
export type Capabilities = Record<CapabilityKey, boolean>;

export interface ProcessDatasetResponse {
  dataset_id: string;
  status: DatasetStatus;
  validation_report: ValidationReport;
  capabilities: Capabilities;
}

// ---------- Analytics ----------

export interface OverviewResponse {
  dataset_id: string;
  date_range: { start: string; end: string; active_days: number };
  kpi: {
    total_revenue: number;
    total_net_sales: number | null;
    total_transactions: number;
    total_items: number | null;
    average_order_value: number;
    average_daily_revenue: number;
    last_30d_growth_pct: number | null;
  };
  capabilities: Capabilities;
}

export type Granularity = "daily" | "weekly" | "monthly";

export interface TrendPoint {
  period: string;
  revenue: number;
  transactions: number;
  items: number | null;
}

export interface TrendResponse {
  dataset_id: string;
  granularity: Granularity;
  trend: TrendPoint[];
  peak_hours: { hour: number; label: string; revenue: number; transactions: number }[];
  by_day_of_week: { day_index: number; day_name: string; revenue: number; transactions: number }[];
}

export interface ProductsResponse {
  dataset_id: string;
  total_unique_products: number;
  total_item_occurrences: number;
  enriched_with_product_master: boolean;
  top_products: {
    product_name: string;
    category: string | null;
    times_ordered: number;
    share_pct: number;
    estimated_revenue: number | null;
  }[];
  category_breakdown: {
    category: string;
    times_ordered: number;
    estimated_revenue: number | null;
    share_pct: number;
  }[];
}

export interface BreakdownRow {
  name: string;
  revenue: number;
  revenue_share_pct: number;
  transactions: number;
  average_order_value: number;
}

export interface BreakdownResponse {
  dataset_id: string;
  by_outlet: BreakdownRow[];
  by_payment_method: BreakdownRow[];
}

export interface ForecastResponse {
  dataset_id: string;
  horizon_days: number;
  model_info: {
    algorithm: string;
    training_days: number;
    validation_mae: number;
    validation_mape_pct: number | null;
  };
  projected_total_revenue: number;
  recent_history: { date: string; actual_revenue: number }[];
  forecast: { date: string; predicted_revenue: number; lower_bound: number; upper_bound: number }[];
}

export type InsightPriority = "high" | "medium" | "info";

export interface AnomalyPoint {
  date: string;
  revenue: number;
  z_score: number;
  deviation_pct: number;
}

/** Shape of `generate_business_insights()`; route `GET /api/analytics/{id}/insights` is requested (not yet exposed). */
export interface InsightsResponse {
  dataset_id: string;
  summary: {
    total_recommendations: number;
    high_priority_count: number;
    last_30d_growth_pct: number | null;
    anomalies_detected: number;
  };
  recommendations: {
    category: string;
    priority: InsightPriority;
    title: string;
    finding: string;
    action: string;
  }[];
  anomalies: {
    mean_daily_revenue: number;
    spikes: AnomalyPoint[];
    drops: AnomalyPoint[];
  };
  bundling_opportunities: {
    item_a: string;
    item_b: string;
    co_occurrence_count: number;
    support_pct: number;
  }[];
  forecast_outlook: {
    projected_next_30d_revenue: number;
    last_30d_actual_revenue: number;
    expected_change_pct: number;
    model_mape_pct: number | null;
  } | null;
}

// ---------- Adapter contract ----------

export interface UploadInput {
  name: string;
  transactionFile: File;
  productFile?: File | null;
}

/** One function per endpoint. Real and mock adapters both implement this. */
export interface ArthaApi {
  health(): Promise<HealthResponse>;
  uploadDataset(input: UploadInput): Promise<DatasetUploadResponse>;
  getPreview(datasetId: string, limit?: number): Promise<DatasetPreviewResponse>;
  suggestMapping(datasetId: string): Promise<SuggestMappingResponse>;
  processDataset(datasetId: string, mapping: ColumnMappingPayload): Promise<ProcessDatasetResponse>;
  getOverview(datasetId: string): Promise<OverviewResponse>;
  getTrend(datasetId: string, granularity: Granularity): Promise<TrendResponse>;
  getProducts(datasetId: string, topN?: number): Promise<ProductsResponse>;
  getBreakdown(datasetId: string): Promise<BreakdownResponse>;
  getForecast(datasetId: string, horizonDays: number): Promise<ForecastResponse>;
  getInsights(datasetId: string): Promise<InsightsResponse>;
}
