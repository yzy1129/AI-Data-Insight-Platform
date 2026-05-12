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

export interface AdminStats {
  total_users: number;
  active_users: number;
  total_datasets: number;
  total_reports: number;
  total_rows: number;
  total_file_size: number;
}

export interface AdminUser {
  id: number;
  username: string;
  email: string;
  is_admin: boolean;
  is_active: boolean;
  dataset_count: number;
  report_count: number;
  created_at?: string;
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
  owner_id?: number;
  owner_name?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Report {
  id: number;
  title: string;
  content?: string;
  report_type: string;
  dataset_id: number;
  status: string;
  owner_id?: number;
  owner_name?: string;
  created_at?: string;
}
