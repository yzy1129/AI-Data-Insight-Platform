export interface User {
  id: number;
  username: string;
  email: string;
  avatar?: string;
  is_admin: boolean;
  is_active: boolean;
  created_at?: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Dataset {
  id: number;
  name: string;
  description?: string;
  file_type: string;
  file_size: number;
  row_count: number;
  column_count: number;
  version: number;
  status: string;
  stats?: Record<string, any>;
  column_info?: Array<{ name: string; dtype: string }>;
  share_token?: string;
  parent_id?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Report {
  id: number;
  title: string;
  content?: string;
  report_type: string;
  chart_configs?: ChartConfig[];
  dataset_id: number;
  status: string;
  created_at?: string;
  updated_at?: string;
}

export interface ChartConfig {
  type: string;
  title: string;
  data: any;
}

export interface SavedChart {
  id: number;
  title: string;
  chart_type: string;
  chart_config: any;
  dataset_id: number;
  is_favorite: number;
  created_at?: string;
}

export interface PreviewData {
  columns: string[];
  data: Record<string, any>[];
  total_rows: number;
}

export interface ColumnInfo {
  all: string[];
  numeric: string[];
  categorical: string[];
}

export interface StatsData {
  stats: {
    columns: Record<string, any>;
  };
  anomalies: Array<{
    column: string;
    outlier_count: number;
    lower_bound: number;
    upper_bound: number;
    percentage: number;
  }>;
}

export interface MissingSummary {
  total_rows: number;
  total_missing: number;
  columns_with_missing: number;
  details: Record<string, { count: number; percentage: number; dtype: string }>;
}

export interface AuditLogEntry {
  id: number;
  user_id: number;
  action: string;
  resource_type?: string;
  resource_id?: number;
  detail?: string;
  ip_address?: string;
  created_at?: string;
}

export interface ScheduledTask {
  id: number;
  name: string;
  task_type: string;
  dataset_id: number;
  is_active: boolean;
  last_run?: string;
  next_run?: string;
  created_at?: string;
}

export interface VersionInfo {
  id: number;
  version: number;
  name: string;
  row_count: number;
  column_count: number;
  created_at: string;
  is_current: boolean;
}

export interface CompareResult {
  dataset_1: { id: number; name: string; rows: number; columns: number };
  dataset_2: { id: number; name: string; rows: number; columns: number };
  common_columns: string[];
  only_in_dataset_1: string[];
  only_in_dataset_2: string[];
  stat_comparison: Array<{
    column: string;
    dataset_1: { mean: number; std: number; min: number; max: number };
    dataset_2: { mean: number; std: number; min: number; max: number };
    mean_diff: number;
    mean_diff_pct: number;
  }>;
}

export interface CorrelationResult {
  columns: string[];
  matrix: number[][];
  method: string;
  top_pairs: Array<{ col1: string; col2: string; correlation: number }>;
}

export interface DataQualityResult {
  score: number;
  completeness: number;
  uniqueness: number;
  consistency: number;
  total_rows: number;
  total_columns: number;
  missing_cells: number;
  duplicate_rows: number;
  outlier_cells: number;
  missing_details: Record<string, { count: number; percentage: number }>;
  outlier_details: Record<string, { count: number; percentage: number }>;
}
