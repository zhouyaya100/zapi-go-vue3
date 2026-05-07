// ========== User & Auth ==========
export interface User {
  id: number
  username: string
  role: 'admin' | 'operator' | 'user'
  group_id: number
  email?: string
  status?: string
  quota?: number
  used_quota?: number
  request_count?: number
  created_at?: string
  updated_at?: string
}

export interface LoginForm {
  username: string
  password: string
  captcha_id?: string
  captcha_code?: string
}

export interface RegisterForm {
  username: string
  password: string
  email?: string
  invite_code?: string
  captcha_id?: string
  captcha_code?: string
}

export interface CaptchaResponse {
  captcha_id: string
  captcha_image: string
}

export interface ChangePasswordForm {
  old_password: string
  new_password: string
}

// ========== Channel ==========
export interface Channel {
  id: number
  name: string
  type: number
  key: string
  base_url: string
  models: string
  model_mapping?: string
  group?: string
  groups?: string
  priority?: number
  weight?: number
  status?: number
  test_model?: string
  max_input_tokens?: number
  other?: string
  created_at?: string
  updated_at?: string
}

// ========== Group ==========
export interface Group {
  id: number
  name: string
  description?: string
  status?: number
  ratio?: string
  created_at?: string
  updated_at?: string
}

// ========== Token ==========
export interface Token {
  id: number
  name: string
  key: string
  status: number
  user_id: number
  quota?: number
  used_quota?: number
  unlimited_quota?: boolean
  models?: string
  subnet?: string
  created_at?: string
  expired_time?: number
  group?: string
  tags?: string
}

// ========== Log ==========
export interface Log {
  id: number
  user_id: number
  token_id?: number
  token_name?: string
  model?: string
  channel_id?: number
  channel_name?: string
  type?: number
  prompt_tokens?: number
  completion_tokens?: number
  quota?: number
  request_id?: string
  ip?: string
  detail?: string
  created_at?: string
}

// ========== Notification ==========
export interface Notification {
  id: number
  title: string
  content: string
  type: 'system' | 'user' | 'broadcast'
  sender_id?: number
  sender_name?: string
  read?: boolean
  created_at?: string
  updated_at?: string
}

// ========== Settings ==========
export interface Settings {
  server_address?: string
  register_enabled?: boolean
  email_verification?: boolean
  email_domain_whitelist?: string
  invite_code_required?: boolean
  default_quota?: number
  quota_reminder_threshold?: number
  group_ratio?: string
  top_up_link?: string
  chat_link?: string
  quota_per_unit?: number
  display_in_currency_enabled?: boolean
  display_token_stat_enabled?: boolean
  [key: string]: unknown
}

// ========== Upstream Group ==========
export interface UpstreamGroup {
  id: number
  name: string
  description?: string
  channels?: UpstreamGroupChannel[]
  strategy?: string
  status?: number
  created_at?: string
  updated_at?: string
}

export interface UpstreamGroupChannel {
  id: number
  upstream_group_id: number
  channel_id: number
  channel_name?: string
  priority?: number
  weight?: number
  enabled?: boolean
}

// ========== Dashboard & Stats ==========
export interface DashboardData {
  total_users?: number
  total_tokens?: number
  total_channels?: number
  total_requests?: number
  total_quota?: number
  used_quota?: number
  active_users?: number
  recent_logs?: Log[]
  chart_data?: ChartDataPoint[]
}

export interface ChartDataPoint {
  date: string
  request_count: number
  quota_used: number
  token_count?: number
}

export interface UsageData {
  date: string
  request_count: number
  quota: number
  prompt_tokens: number
  completion_tokens: number
  model?: string
}

export interface StatsData {
  total_requests?: number
  total_quota?: number
  total_tokens?: number
  today_requests?: number
  today_quota?: number
  active_users?: number
  active_channels?: number
}

// ========== Load Balancer ==========
export interface LBStatus {
  id: number
  name: string
  healthy: boolean
  circuit_open: boolean
  active_connections: number
  total_requests: number
  failed_requests: number
  last_error?: string
}

// ========== Version ==========
export interface VersionInfo {
  version: string
  build_time?: string
  commit_hash?: string
}

// ========== API Response ==========
export interface ApiResponse<T = unknown> {
  success: boolean
  message: string
  data?: T
}

export interface PaginatedData<T> {
  items: T[]
  total: number
  page: number
  page_size: number
}

export interface PaginatedResponse<T> extends ApiResponse<PaginatedData<T>> {}

// ========== My Dashboard (User) ==========
export interface MyDashboardData {
  quota?: number
  used_quota?: number
  request_count?: number
  token_count?: number
  recent_logs?: Log[]
  chart_data?: ChartDataPoint[]
}

// ========== Toast ==========
export interface Toast {
  id: number
  type: 'success' | 'error' | 'info' | 'warning'
  message: string
  duration?: number
}

// ========== Route Meta ==========
export interface RouteMeta {
  requiresAuth?: boolean
  requiredRole?: string[]
  title?: string
  icon?: string
  superAdminOnly?: boolean
}
