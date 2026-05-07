import type {
  ApiResponse,
  User,
  LoginForm,
  RegisterForm,
  CaptchaResponse,
  ChangePasswordForm,
  Channel,
  Group,
  Token,
  Log,
  Notification,
  Settings,
  UpstreamGroup,
  UpstreamGroupChannel,
  DashboardData,
  UsageData,
  StatsData,
  LBStatus,
  VersionInfo,
  MyDashboardData,
  PaginatedResponse,
} from '@/types'

const BASE_URL = ''

function getToken(): string | null {
  return localStorage.getItem('token')
}

function setToken(token: string): void {
  localStorage.setItem('token', token)
}

function removeToken(): void {
  localStorage.removeItem('token')
}

async function request<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const response = await fetch(`${BASE_URL}${url}`, {
    ...options,
    headers,
  })

  if (response.status === 401) {
    removeToken()
    localStorage.removeItem('user')
    // Avoid infinite redirect loops
    if (!window.location.pathname.includes('/login')) {
      window.location.href = '/login'
    }
    throw new Error('Unauthorized')
  }

  if (!response.ok) {
    let message = `Request failed: ${response.status}`
    try {
      const errBody = await response.json()
      if (errBody.message) message = errBody.message
    } catch {
      // ignore parse error
    }
    throw new Error(message)
  }

  // Handle blob responses (file downloads)
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/octet-stream') || contentType.includes('text/csv') || contentType.includes('spreadsheet')) {
    return response.blob() as unknown as T
  }

  return response.json()
}

// ========== Auth API ==========
export const authApi = {
  login(data: LoginForm): Promise<ApiResponse<{ token: string; user: User }>> {
    return request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  register(data: RegisterForm): Promise<ApiResponse<{ token: string; user: User }>> {
    return request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  me(): Promise<ApiResponse<User>> {
    return request('/api/auth/me')
  },

  changePassword(data: ChangePasswordForm): Promise<ApiResponse> {
    return request('/api/auth/password', {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  captcha(): Promise<ApiResponse<CaptchaResponse>> {
    return request('/api/auth/captcha')
  },

  refresh(): Promise<ApiResponse<{ token: string }>> {
    return request('/api/auth/refresh', { method: 'POST' })
  },
}

// ========== Admin Channels API ==========
export const channelApi = {
  list(params?: Record<string, unknown>): Promise<PaginatedResponse<Channel>> {
    const query = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return request(`/api/channels${query}`)
  },

  get(id: number): Promise<ApiResponse<Channel>> {
    return request(`/api/channels/${id}`)
  },

  create(data: Partial<Channel>): Promise<ApiResponse<Channel>> {
    return request('/api/channels', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  update(id: number, data: Partial<Channel>): Promise<ApiResponse<Channel>> {
    return request(`/api/channels/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  delete(id: number): Promise<ApiResponse> {
    return request(`/api/channels/${id}`, { method: 'DELETE' })
  },

  test(id: number): Promise<ApiResponse> {
    return request(`/api/channels/${id}/test`, { method: 'POST' })
  },
}

// ========== Admin Users API ==========
export const userApi = {
  list(params?: Record<string, unknown>): Promise<PaginatedResponse<User>> {
    const query = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return request(`/api/users${query}`)
  },

  get(id: number): Promise<ApiResponse<User>> {
    return request(`/api/users/${id}`)
  },

  create(data: Partial<User> & { password: string }): Promise<ApiResponse<User>> {
    return request('/api/users', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  update(id: number, data: Partial<User>): Promise<ApiResponse<User>> {
    return request(`/api/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  delete(id: number): Promise<ApiResponse> {
    return request(`/api/users/${id}`, { method: 'DELETE' })
  },

  recharge(id: number, amount: number): Promise<ApiResponse> {
    return request(`/api/users/${id}/recharge`, {
      method: 'POST',
      body: JSON.stringify({ amount }),
    })
  },

  deduct(id: number, amount: number): Promise<ApiResponse> {
    return request(`/api/users/${id}/deduct`, {
      method: 'POST',
      body: JSON.stringify({ amount }),
    })
  },

  toggleEnabled(id: number, enabled: boolean): Promise<ApiResponse> {
    return request(`/api/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ enabled }),
    })
  },

  resetPassword(id: number, password: string): Promise<ApiResponse> {
    return request(`/api/users/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    })
  },
}

// ========== Admin Tokens API ==========
export const tokenApi = {
  list(params?: Record<string, unknown>): Promise<PaginatedResponse<Token>> {
    const query = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return request(`/api/tokens${query}`)
  },

  get(id: number): Promise<ApiResponse<Token>> {
    return request(`/api/tokens/${id}`)
  },

  create(data: Partial<Token>): Promise<ApiResponse<Token>> {
    return request('/api/tokens', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  update(id: number, data: Partial<Token>): Promise<ApiResponse<Token>> {
    return request(`/api/tokens/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  delete(id: number): Promise<ApiResponse> {
    return request(`/api/tokens/${id}`, { method: 'DELETE' })
  },

  recharge(id: number, amount: number): Promise<ApiResponse> {
    return request(`/api/tokens/${id}/recharge`, {
      method: 'POST',
      body: JSON.stringify({ amount }),
    })
  },

  setUnlimited(id: number, unlimited: boolean): Promise<ApiResponse> {
    return request(`/api/tokens/${id}/set-unlimited`, {
      method: 'PUT',
      body: JSON.stringify({ unlimited_quota: unlimited }),
    })
  },
}

// ========== Admin Groups API ==========
export const groupApi = {
  list(params?: Record<string, unknown>): Promise<PaginatedResponse<Group>> {
    const query = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return request(`/api/groups${query}`)
  },

  get(id: number): Promise<ApiResponse<Group>> {
    return request(`/api/groups/${id}`)
  },

  create(data: Partial<Group>): Promise<ApiResponse<Group>> {
    return request('/api/groups', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  update(id: number, data: Partial<Group>): Promise<ApiResponse<Group>> {
    return request(`/api/groups/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  delete(id: number): Promise<ApiResponse> {
    return request(`/api/groups/${id}`, { method: 'DELETE' })
  },
}

// ========== Upstream Groups API ==========
export const upstreamGroupApi = {
  list(params?: Record<string, unknown>): Promise<PaginatedResponse<UpstreamGroup>> {
    const query = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return request(`/api/upstream-groups${query}`)
  },

  get(id: number): Promise<ApiResponse<UpstreamGroup>> {
    return request(`/api/upstream-groups/${id}`)
  },

  create(data: Partial<UpstreamGroup>): Promise<ApiResponse<UpstreamGroup>> {
    return request('/api/upstream-groups', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  update(id: number, data: Partial<UpstreamGroup>): Promise<ApiResponse<UpstreamGroup>> {
    return request(`/api/upstream-groups/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  delete(id: number): Promise<ApiResponse> {
    return request(`/api/upstream-groups/${id}`, { method: 'DELETE' })
  },

  listChannels(id: number): Promise<ApiResponse<UpstreamGroupChannel[]>> {
    return request(`/api/upstream-groups/${id}/channels`)
  },

  addChannel(id: number, data: Partial<UpstreamGroupChannel>): Promise<ApiResponse> {
    return request(`/api/upstream-groups/${id}/channels`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  updateChannel(id: number, cid: number, data: Partial<UpstreamGroupChannel>): Promise<ApiResponse> {
    return request(`/api/upstream-groups/${id}/channels/${cid}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  removeChannel(id: number, cid: number): Promise<ApiResponse> {
    return request(`/api/upstream-groups/${id}/channels/${cid}`, { method: 'DELETE' })
  },
}

// ========== Load Balancer API ==========
export const lbApi = {
  status(): Promise<ApiResponse<LBStatus[]>> {
    return request('/api/lb/status')
  },

  resetCircuit(id: number): Promise<ApiResponse> {
    return request(`/api/lb/reset-circuit/${id}`, { method: 'POST' })
  },
}

// ========== Dashboard & Stats API ==========
export const dashboardApi = {
  admin(): Promise<ApiResponse<DashboardData>> {
    return request('/api/dashboard')
  },

  stats(): Promise<ApiResponse<StatsData>> {
    return request('/api/stats')
  },

  usage(params?: Record<string, unknown>): Promise<ApiResponse<UsageData[]>> {
    const query = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return request(`/api/stats/usage${query}`)
  },
}

// ========== Settings API ==========
export const settingsApi = {
  get(): Promise<ApiResponse<Settings>> {
    return request('/api/settings')
  },

  update(data: Partial<Settings>): Promise<ApiResponse<Settings>> {
    return request('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  public(): Promise<ApiResponse<Settings>> {
    return request('/api/settings/public')
  },
}

// ========== Version API ==========
export const versionApi = {
  get(): Promise<ApiResponse<VersionInfo>> {
    return request('/api/version')
  },
}

// ========== Logs API ==========
export const logApi = {
  list(params?: Record<string, unknown>): Promise<PaginatedResponse<Log>> {
    const query = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return request(`/api/logs${query}`)
  },

  operatorLogs(params?: Record<string, unknown>): Promise<PaginatedResponse<Log>> {
    const query = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return request(`/api/logs/operator${query}`)
  },
}

// ========== Reports API ==========
export const reportApi = {
  exportAdmin(params?: Record<string, unknown>): Promise<Blob> {
    const query = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return request(`/api/reports/export${query}`)
  },

  exportOperator(params?: Record<string, unknown>): Promise<Blob> {
    const query = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return request(`/api/reports/export/operator${query}`)
  },

  exportMy(params?: Record<string, unknown>): Promise<Blob> {
    const query = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return request(`/api/reports/my/export${query}`)
  },
}

// ========== Operator API ==========
export const operatorApi = {
  usage(params?: Record<string, unknown>): Promise<ApiResponse<UsageData[]>> {
    const query = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return request(`/api/stats/usage/operator${query}`)
  },
}

// ========== User (My) API ==========
export const myApi = {
  dashboard(): Promise<ApiResponse<MyDashboardData>> {
    return request('/api/my/dashboard')
  },

  tokens(params?: Record<string, unknown>): Promise<PaginatedResponse<Token>> {
    const query = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return request(`/api/my/tokens${query}`)
  },

  getToken(id: number): Promise<ApiResponse<Token>> {
    return request(`/api/my/tokens/${id}`)
  },

  createToken(data: Partial<Token>): Promise<ApiResponse<Token>> {
    return request('/api/my/tokens', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  updateToken(id: number, data: Partial<Token>): Promise<ApiResponse<Token>> {
    return request(`/api/my/tokens/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  deleteToken(id: number): Promise<ApiResponse> {
    return request(`/api/my/tokens/${id}`, { method: 'DELETE' })
  },

  models(): Promise<ApiResponse<string[]>> {
    return request('/api/my/models')
  },

  logs(params?: Record<string, unknown>): Promise<PaginatedResponse<Log>> {
    const query = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return request(`/api/my/logs${query}`)
  },

  usage(params?: Record<string, unknown>): Promise<ApiResponse<UsageData[]>> {
    const query = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return request(`/api/my/usage${query}`)
  },

  recharge(tokenId: number, amount: number): Promise<ApiResponse> {
    return request(`/api/my/tokens/${tokenId}/recharge`, {
      method: 'POST',
      body: JSON.stringify({ amount }),
    })
  },
}

// ========== Notifications API ==========
export const notificationApi = {
  list(params?: Record<string, unknown>): Promise<PaginatedResponse<Notification>> {
    const query = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return request(`/api/notifications${query}`)
  },

  get(id: number): Promise<ApiResponse<Notification>> {
    return request(`/api/notifications/${id}`)
  },

  markRead(id: number): Promise<ApiResponse> {
    return request(`/api/notifications/${id}/read`, { method: 'PUT' })
  },

  markAllRead(): Promise<ApiResponse> {
    return request('/api/notifications/read_all', { method: 'PUT' })
  },

  batch(data: { notification_ids: number[] }): Promise<ApiResponse> {
    return request('/api/notifications/batch', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  sent(params?: Record<string, unknown>): Promise<PaginatedResponse<Notification>> {
    const query = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return request(`/api/notifications/sent${query}`)
  },

  getSent(id: number): Promise<ApiResponse<Notification>> {
    return request(`/api/notifications/sent/${id}`)
  },

  unreadCount(): Promise<ApiResponse<{ count: number }>> {
    return request('/api/notifications/unread_count')
  },

  delete(id: number): Promise<ApiResponse> {
    return request(`/api/notifications/${id}`, { method: 'DELETE' })
  },

  deleteSent(id: number): Promise<ApiResponse> {
    return request(`/api/notifications/sent/${id}`, { method: 'DELETE' })
  },

  send(data: { title: string; content: string; category: string; mode: string; receiver_id?: number | null }): Promise<ApiResponse> {
    return request('/api/notifications', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  sendBatch(data: { title: string; content: string; category: string; mode: string; receiver_ids?: number[] }): Promise<ApiResponse> {
    return request('/api/notifications/batch', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },
}

// Re-export helpers for stores
export { getToken, setToken, removeToken }
