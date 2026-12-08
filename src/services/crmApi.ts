/**
 * Production CRM, Live Analytics & SEO API Client for hubeienergy.ru
 * Talks directly to hubei-crm.service (FastAPI + SQLite WAL on VPS) via /api/public/* and /api/crm/*.
 */

const _rawCrmApi =
  typeof import.meta !== 'undefined' ? (import.meta.env?.VITE_CRM_API_URL as string | undefined) : undefined;

export const CRM_API_BASE =
  _rawCrmApi === 'same-origin'
    ? ''
    : _rawCrmApi
      ? _rawCrmApi.replace(/\/$/, '')
      : typeof window !== 'undefined' &&
          (window.location.hostname === 'hubeienergy.ru' ||
            window.location.hostname === 'www.hubeienergy.ru')
        ? ''
        : 'https://hubeienergy.ru';

const TOKEN_KEY = 'hubei_crm_token_v2';
const USER_KEY = 'hubei_crm_user_v2';
const VISITOR_KEY = 'hubei_visitor_id_v2';
const SESSION_KEY = 'hubei_session_id_v2';
const SESSION_TS_KEY = 'hubei_session_ts_v2';
const UTM_KEY = 'hubei_utm_v2';

export interface CrmUser {
  id: number;
  login: string;
  name: string;
  role: string;
  last_login_at?: string;
}

export interface LeadAttachment {
  id: number;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  uploaded_at: string;
}

export interface LeadNote {
  id: number;
  author: string;
  note_type: 'system' | 'status' | 'comment';
  text: string;
  created_at: string;
}

export interface CrmLead {
  id: string;
  created_at: string;
  updated_at: string;
  company_name: string;
  inn?: string;
  contact_name: string;
  phone: string;
  email: string;
  category_title: string;
  category_slug: string;
  power_kva: string;
  voltage_hv?: string;
  voltage_lv?: string;
  comment?: string;
  status: 'new' | 'in_progress' | 'quote_sent' | 'contract' | 'archived';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  deal_amount?: string;
  source: string;
  source_page?: string;
  referrer?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  visitor_id?: string;
  client_ip?: string;
  client_city?: string;
  is_read: number;
  is_demo: number;
  attachments?: LeadAttachment[];
  notes?: LeadNote[];
}

export interface LiveAnalyticsResponse {
  period: 'today' | '7d' | '30d' | '90d';
  kpi: {
    visits: number;
    users: number;
    pageviews: number;
    goals: number;
    leads: number;
    avgDurationSec: number;
    bounceRatePct: number;
    conversionRatePct: number;
    onlineNow: number;
    visitsDeltaPct: number | null;
    usersDeltaPct: number | null;
    pageviewsDeltaPct: number | null;
    leadsDeltaPct: number | null;
    lastUpdated: string;
  };
  timeseries: Array<{
    label: string;
    bucket: string;
    visits: number;
    users: number;
    pageviews: number;
    goals: number;
    leads: number;
  }>;
  funnel: Array<{ stage: string; count: number; pct: number }>;
  popularPages: Array<{
    path: string;
    title: string;
    views: number;
    uniqueViews: number;
    sharePct: number;
    avgTimeSec: number;
    leadsGenerated: number;
  }>;
  sources: Array<{ name: string; visits: number; users: number; sharePct: number }>;
  utmCampaigns: Array<{
    source: string;
    medium: string;
    campaign: string;
    visits: number;
    users: number;
    leads: number;
  }>;
  geography: Array<{ region: string; country: string; visits: number; sharePct: number }>;
  devices: Array<{ name: string; visits: number; sharePct: number }>;
  browsers: Array<{ name: string; visits: number; sharePct: number }>;
  goalsBreakdown: Array<{ name: string; count: number }>;
  recentEvents: Array<{
    id: number;
    createdAt: string;
    type: string;
    path: string;
    title: string;
    source: string;
    device: string;
    browser: string;
    city: string;
    country: string;
    goalName: string;
    meta: string;
  }>;
}

export interface MetrikaProxyResponse {
  status: 'connected' | 'no_token' | 'error' | 'pending_accumulation';
  counterId: number;
  errorMessage?: string;
  kpi: {
    visits: number;
    users: number;
    pageviews: number;
    bounceRatePct: number;
    avgDurationSec: number;
    lastUpdated: string;
  } | null;
  sources: Array<{ name: string; visits: number; users: number; sharePct: number }>;
  popularPages: Array<{
    path: string;
    title: string;
    views: number;
    uniqueViews: number;
    sharePct: number;
    avgTimeSec: number;
    bounceRatePct: number;
  }>;
  searchQueries: Array<{ query: string; visits: number; users: number }>;
  geography: Array<{ region: string; country: string; visits: number; sharePct: number }>;
}

export interface SeoGlobalConfig {
  id: number;
  site_name: string;
  title_suffix: string;
  yandex_verification: string;
  google_verification: string;
  metrika_counter_id: number;
  org_name: string;
  org_phone: string;
  org_email: string;
  default_og_image: string;
  robots_txt: string;
  updated_at: string;
  last_applied_at: string;
}

export interface SeoPageConfig {
  path: string;
  title: string;
  description: string;
  h1: string;
  canonical: string;
  robots: string;
  og_title: string;
  og_description: string;
  sitemap_include: number;
  sitemap_priority: number;
  sitemap_changefreq: string;
  updated_at?: string;
}

export interface SeoAuditResult {
  score: number;
  checkedPages: number;
  errors: number;
  warnings: number;
  passed: string[];
  issues: Array<{ severity: 'error' | 'warning' | 'info'; scope: string; message: string }>;
  auditedAt: string;
}

export interface CrmSettingsData {
  notify_email_enabled: boolean;
  notify_email_to: string;
  smtp_host: string;
  smtp_port: string;
  smtp_security: 'ssl' | 'starttls' | 'none';
  smtp_user: string;
  smtp_password_set: boolean;
  smtp_from: string;
  metrika_counter_id: number;
  metrika_oauth_token_set: boolean;
  email_logs: Array<{
    id: number;
    created_at: string;
    lead_id: string;
    recipient: string;
    subject: string;
    status: string;
    detail: string;
  }>;
  db_size_kb: number;
}

export interface PublicLeadPayload {
  companyName: string;
  inn?: string;
  contactName: string;
  phone: string;
  email: string;
  categoryTitle: string;
  categorySlug?: string;
  powerKva?: string | number;
  voltageHV?: string;
  voltageLV?: string;
  comment?: string;
  source?: string;
  attachment?: File | null;
}

export interface BiQueryParams {
  source: 'metrika' | 'live';
  date1: string;
  date2: string;
  group?: 'auto' | 'hour' | 'day' | 'week' | 'month';
  compare?: boolean;
  no_robots?: boolean;
  ru_cis_only?: boolean;
  channel?: string;
  device?: string;
  section?: string;
  cross_dim?: string;
  cross_val?: string;
  force?: boolean;
}

export interface BiOverviewResponse {
  status: 'connected' | 'no_token' | 'error';
  source: 'metrika' | 'live';
  counterId: number;
  date1: string;
  date2: string;
  prevDate1?: string;
  prevDate2?: string;
  group?: 'hour' | 'day' | 'week' | 'month';
  errorMessage?: string;
  kpi?: {
    visits: number;
    users: number;
    newUsers: number;
    newUsersPct: number;
    pageviews: number;
    pageDepth: number;
    avgDurationSec: number;
    bounceRatePct: number;
    goals: number;
    leads: number;
    conversionRatePct: number;
    onlineNow: number;
    visitsDeltaPct: number | null;
    usersDeltaPct: number | null;
    pageviewsDeltaPct: number | null;
    goalsDeltaPct: number | null;
    leadsDeltaPct: number | null;
    lastUpdated: string;
  };
  timeseries?: Array<{
    label: string;
    start: string;
    end: string;
    visits: number;
    prevVisits: number;
    users: number;
    newUsers: number;
    pageviews: number;
    pageDepth: number;
    avgDurationSec: number;
    bounceRatePct: number;
    goals: number;
    leads: number;
  }>;
  productMatrix?: Array<{
    id: string;
    name: string;
    group: string;
    path: string;
    views: number;
    uniqueUsers: number;
    avgTimeSec: number;
    bounceRatePct: number;
    leads: number;
    conversionPct: number;
  }>;
  topCities?: Array<{
    city: string;
    country: string;
    visits: number;
    users: number;
    bounceRatePct: number;
    avgDurationSec: number;
    sharePct: number;
    leads: number;
  }>;
  funnel?: Array<{ stage: string; count: number; pct: number }>;
  insights?: Array<{ tone: 'good' | 'warn' | 'info'; title: string; text: string }>;
}

export interface BiExplorerRow {
  key: string;
  visits: number;
  users: number;
  newUsers: number;
  newUsersPct: number;
  pageviews: number;
  pageDepth: number;
  avgDurationSec: number;
  bounceRatePct: number;
  goals: number;
  leads: number;
  conversionRatePct: number;
  sharePct: number;
}

export interface BiExplorerResponse {
  status: 'connected' | 'error';
  dimension: string;
  label: string;
  hitLevel?: boolean;
  date1?: string;
  date2?: string;
  errorMessage?: string;
  rows: BiExplorerRow[];
  availableDimensions?: Array<{ id: string; label: string }>;
}

export interface BiHeatmapResponse {
  date1: string;
  date2: string;
  days: string[];
  grid: number[][];
  maxValue: number;
  peakLabel: string;
}

export interface BiGoalsResponse {
  status: 'connected' | 'no_token' | 'error';
  errorMessage?: string;
  goals: Array<{
    id: number;
    name: string;
    type: string;
    reaches: number;
    conversionPct: number;
  }>;
}

export interface BiPreferences {
  defaultDashboard: 'executive' | 'marketing' | 'audience' | 'explorer';
  defaultSource: 'metrika' | 'live';
  defaultNoRobots: boolean;
  defaultRuCisOnly: boolean;
  chartType: 'line' | 'area' | 'bar' | 'combo';
  chartMetrics: string[];
  visibleWidgets: Record<string, boolean>;
}

// ==============================================================================
// Visitor / Session / UTM Tracking Helpers
// ==============================================================================

function randomId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getVisitorId(): string {
  if (typeof window === 'undefined') return 'v-ssr';
  try {
    let vid = localStorage.getItem(VISITOR_KEY);
    if (!vid) {
      vid = randomId('v');
      localStorage.setItem(VISITOR_KEY, vid);
    }
    return vid;
  } catch {
    return randomId('v');
  }
}

export function getSessionId(): string {
  if (typeof window === 'undefined') return 's-ssr';
  try {
    const now = Date.now();
    const lastTs = Number(sessionStorage.getItem(SESSION_TS_KEY) || 0);
    let sid = sessionStorage.getItem(SESSION_KEY);
    if (!sid || now - lastTs > 30 * 60 * 1000) {
      sid = randomId('s');
      sessionStorage.setItem(SESSION_KEY, sid);
    }
    sessionStorage.setItem(SESSION_TS_KEY, String(now));
    return sid;
  } catch {
    return randomId('s');
  }
}

export function captureUtmParams(): {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_term: string;
  referrer: string;
} {
  if (typeof window === 'undefined') {
    return { utm_source: '', utm_medium: '', utm_campaign: '', utm_term: '', referrer: '' };
  }
  try {
    const params = new URLSearchParams(window.location.search);
    const existingRaw = sessionStorage.getItem(UTM_KEY);
    const existing = existingRaw ? JSON.parse(existingRaw) : {};
    const merged = {
      utm_source: params.get('utm_source') || existing.utm_source || '',
      utm_medium: params.get('utm_medium') || existing.utm_medium || '',
      utm_campaign: params.get('utm_campaign') || existing.utm_campaign || '',
      utm_term: params.get('utm_term') || existing.utm_term || '',
      referrer: existing.referrer || document.referrer || '',
    };
    sessionStorage.setItem(UTM_KEY, JSON.stringify(merged));
    return merged;
  } catch {
    return { utm_source: '', utm_medium: '', utm_campaign: '', utm_term: '', referrer: document.referrer || '' };
  }
}

let _lastPagePath = '';
let _lastPageStartMs = 0;

function sendBeaconEvent(body: Record<string, any>): void {
  if (typeof window === 'undefined') return;
  const url = `${CRM_API_BASE}/api/public/track`;
  const jsonStr = JSON.stringify(body);
  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([jsonStr], { type: 'application/json' });
      navigator.sendBeacon(url, blob);
      return;
    }
  } catch {
    // fallback to fetch
  }
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: jsonStr,
    keepalive: true,
  }).catch(() => {});
}

// ==============================================================================
// Authenticated Fetch Wrapper
// ==============================================================================

async function authFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = crmApi.getToken();
  const headers = new Headers(init.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const resp = await fetch(`${CRM_API_BASE}${path}`, { ...init, headers });
  if (resp.status === 401) {
    crmApi.logout();
    throw new Error('Сессия истекла. Войдите в CRM повторно.');
  }
  if (!resp.ok) {
    const errJson = await resp.json().catch(() => ({ detail: `HTTP ${resp.status}` }));
    throw new Error(typeof errJson.detail === 'string' ? errJson.detail : `Ошибка сервера (${resp.status})`);
  }
  return resp.json() as Promise<T>;
}

export const crmApi = {
  // --- Auth ---
  getToken(): string {
    if (typeof window === 'undefined') return '';
    return localStorage.getItem(TOKEN_KEY) || '';
  },

  isAuthenticated(): boolean {
    return !!this.getToken();
  },

  getCurrentUser(): CrmUser | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  async login(login: string, password: string): Promise<CrmUser> {
    const resp = await fetch(`${CRM_API_BASE}/api/crm/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login: login.trim(), password: password.trim() }),
    });
    if (!resp.ok) {
      const errJson = await resp.json().catch(() => ({ detail: 'Неверный логин или пароль' }));
      throw new Error(errJson.detail || 'Неверный логин или пароль');
    }
    const data = await resp.json();
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    return data.user;
  },

  logout(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    // Clean legacy v1 key too
    localStorage.removeItem('onearth_crm_auth_user');
  },

  async verifySession(): Promise<CrmUser | null> {
    if (!this.getToken()) return null;
    try {
      const data = await authFetch<{ user: CrmUser }>('/api/crm/auth/me');
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      return data.user;
    } catch {
      return null;
    }
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<string> {
    const res = await authFetch<{ ok: boolean; message: string }>('/api/crm/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    });
    return res.message;
  },

  // --- Public Tracking ---
  trackPageview(path: string, title?: string): void {
    if (typeof window === 'undefined') return;
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    if (cleanPath.startsWith('/crm') || cleanPath.startsWith('/admin')) return;

    const now = Date.now();
    // Flush previous page duration if moving within SPA
    if (_lastPagePath && _lastPageStartMs > 0) {
      const elapsedSec = Math.round((now - _lastPageStartMs) / 1000);
      if (elapsedSec >= 2 && elapsedSec <= 3600) {
        const utm = captureUtmParams();
        sendBeaconEvent({
          event_type: 'heartbeat',
          visitor_id: getVisitorId(),
          session_id: getSessionId(),
          path: _lastPagePath,
          duration_sec: elapsedSec,
          ...utm,
        });
      }
    }
    _lastPagePath = cleanPath;
    _lastPageStartMs = now;

    const utm = captureUtmParams();
    sendBeaconEvent({
      event_type: 'pageview',
      visitor_id: getVisitorId(),
      session_id: getSessionId(),
      path: cleanPath,
      title: title || document.title,
      ...utm,
    });
  },

  trackGoal(goalName: string, meta?: Record<string, any>): void {
    if (typeof window === 'undefined') return;
    const path = window.location.pathname.replace(/^\/Onearth/, '') || '/';
    if (path.startsWith('/crm') || path.startsWith('/admin')) return;
    const utm = captureUtmParams();
    sendBeaconEvent({
      event_type: 'goal',
      visitor_id: getVisitorId(),
      session_id: getSessionId(),
      path,
      title: document.title,
      goal_name: goalName,
      meta: meta || {},
      ...utm,
    });
  },

  // --- Public Lead Submission (Real DB!) ---
  async submitPublicLead(payload: PublicLeadPayload): Promise<{ id: string; lead: CrmLead }> {
    const utm = captureUtmParams();
    const form = new FormData();
    form.append('company_name', payload.companyName || 'Без названия');
    form.append('inn', payload.inn || '');
    form.append('contact_name', payload.contactName || 'Контактное лицо');
    form.append('phone', payload.phone || 'Не указан');
    form.append('email', payload.email || 'Не указан');
    form.append('category_title', payload.categoryTitle || 'Силовой трансформатор');
    form.append('category_slug', payload.categorySlug || '');
    form.append('power_kva', String(payload.powerKva ?? ''));
    form.append('voltage_hv', payload.voltageHV || '');
    form.append('voltage_lv', payload.voltageLV || '');
    form.append('comment', payload.comment || '');
    form.append('source', payload.source || 'catalog_card');
    form.append(
      'source_page',
      typeof window !== 'undefined' ? window.location.pathname.replace(/^\/Onearth/, '') || '/' : '/'
    );
    form.append('referrer', utm.referrer);
    form.append('utm_source', utm.utm_source);
    form.append('utm_medium', utm.utm_medium);
    form.append('utm_campaign', utm.utm_campaign);
    form.append('utm_term', utm.utm_term);
    form.append('visitor_id', getVisitorId());
    form.append('website_hp', '');
    if (payload.attachment) {
      form.append('attachment', payload.attachment);
    }

    const resp = await fetch(`${CRM_API_BASE}/api/public/leads`, {
      method: 'POST',
      body: form,
    });
    if (!resp.ok) {
      const errJson = await resp.json().catch(() => ({ detail: `HTTP ${resp.status}` }));
      throw new Error(errJson.detail || 'Не удалось отправить заявку. Повторите попытку.');
    }
    const data = await resp.json();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('crm-lead-added'));
    }
    return { id: data.id, lead: data.lead };
  },

  // --- Public SEO Config ---
  async getPublicSeoConfig(): Promise<{
    site_name: string;
    metrika_counter_id: number;
    yandex_verification: string;
    google_verification: string;
    pages: Record<
      string,
      { title: string; description: string; canonical: string; robots: string; og_title: string; og_description: string }
    >;
  } | null> {
    try {
      const resp = await fetch(`${CRM_API_BASE}/api/public/seo-config`);
      if (!resp.ok) return null;
      return resp.json();
    } catch {
      return null;
    }
  },

  // --- CRM Leads ---
  listLeads(params?: { status?: string; search?: string; include_demo?: boolean }) {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    if (params?.include_demo === false) qs.set('include_demo', 'false');
    const q = qs.toString() ? `?${qs.toString()}` : '';
    return authFetch<{
      leads: CrmLead[];
      total: number;
      unreadCount: number;
      demoCount: number;
      statusCounts: Record<string, number>;
    }>(`/api/crm/leads${q}`);
  },

  getLead(id: string) {
    return authFetch<{ lead: CrmLead }>(`/api/crm/leads/${encodeURIComponent(id)}`);
  },

  createManualLead(data: {
    company_name: string;
    inn?: string;
    contact_name: string;
    phone: string;
    email: string;
    category_title: string;
    category_slug: string;
    power_kva: string;
    voltage_hv: string;
    voltage_lv: string;
    comment: string;
    priority?: 'low' | 'normal' | 'high' | 'urgent';
    deal_amount?: string;
  }) {
    return authFetch<{ lead: CrmLead }>('/api/crm/leads', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateLead(id: string, patch: Partial<CrmLead>) {
    return authFetch<{ lead: CrmLead }>(`/api/crm/leads/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  addLeadNote(id: string, text: string) {
    return authFetch<{ lead: CrmLead }>(`/api/crm/leads/${encodeURIComponent(id)}/notes`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
  },

  deleteLead(id: string) {
    return authFetch<{ ok: boolean }>(`/api/crm/leads/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  clearDemoLeads() {
    return authFetch<{ ok: boolean; deleted: number }>('/api/crm/leads-demo', { method: 'DELETE' });
  },

  getAttachmentDownloadUrl(leadId: string, attId: number): string {
    return `${CRM_API_BASE}/api/crm/leads/${encodeURIComponent(leadId)}/attachments/${attId}?token=${encodeURIComponent(this.getToken())}`;
  },

  getCsvExportUrl(): string {
    return `${CRM_API_BASE}/api/crm/leads-export.csv?token=${encodeURIComponent(this.getToken())}`;
  },

  getDbBackupUrl(): string {
    return `${CRM_API_BASE}/api/crm/backup/db?token=${encodeURIComponent(this.getToken())}`;
  },

  // --- Analytics ---
  getLiveAnalytics(period: 'today' | '7d' | '30d' | '90d') {
    return authFetch<LiveAnalyticsResponse>(`/api/crm/analytics/live?period=${period}`);
  },

  getMetrikaAnalytics(period: 'today' | '7d' | '30d' | '90d', force = false) {
    return authFetch<MetrikaProxyResponse>(`/api/crm/analytics/metrika?period=${period}&force=${force ? 'true' : 'false'}`);
  },

  getCatalogStats() {
    return authFetch<{ viewsBySlug: Record<string, number>; leadsBySlug: Record<string, number> }>('/api/crm/catalog-stats');
  },

  // --- Full B2B BI Studio ---
  _buildBiQs(params: BiQueryParams & { dimension?: string; limit?: number }): string {
    const qs = new URLSearchParams();
    qs.set('source', params.source);
    if (params.date1) qs.set('date1', params.date1);
    if (params.date2) qs.set('date2', params.date2);
    if (params.group) qs.set('group', params.group);
    if (params.compare !== undefined) qs.set('compare', params.compare ? 'true' : 'false');
    if (params.no_robots !== undefined) qs.set('no_robots', params.no_robots ? 'true' : 'false');
    if (params.ru_cis_only !== undefined) qs.set('ru_cis_only', params.ru_cis_only ? 'true' : 'false');
    if (params.channel && params.channel !== 'all') qs.set('channel', params.channel);
    if (params.device && params.device !== 'all') qs.set('device', params.device);
    if (params.section && params.section !== 'all') qs.set('section', params.section);
    if (params.cross_dim) qs.set('cross_dim', params.cross_dim);
    if (params.cross_val) qs.set('cross_val', params.cross_val);
    if (params.dimension) qs.set('dimension', params.dimension);
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.force) qs.set('force', 'true');
    return qs.toString();
  },

  getBiOverview(params: BiQueryParams) {
    return authFetch<BiOverviewResponse>(`/api/crm/bi/overview?${this._buildBiQs(params)}`);
  },

  getBiExplorer(params: BiQueryParams & { dimension: string; limit?: number }) {
    return authFetch<BiExplorerResponse>(`/api/crm/bi/explorer?${this._buildBiQs(params)}`);
  },

  getBiExportCsvUrl(params: BiQueryParams & { dimension: string }): string {
    return `${CRM_API_BASE}/api/crm/bi/export.csv?${this._buildBiQs(params)}&token=${encodeURIComponent(this.getToken())}`;
  },

  getBiHeatmap(params: BiQueryParams) {
    return authFetch<BiHeatmapResponse>(`/api/crm/bi/heatmap?${this._buildBiQs(params)}`);
  },

  getBiGoals(params: BiQueryParams) {
    return authFetch<BiGoalsResponse>(`/api/crm/bi/goals?${this._buildBiQs(params)}`);
  },

  getBiPreferences() {
    return authFetch<BiPreferences>('/api/crm/bi/preferences');
  },

  saveBiPreferences(prefs: BiPreferences) {
    return authFetch<BiPreferences>('/api/crm/bi/preferences', {
      method: 'PUT',
      body: JSON.stringify(prefs),
    });
  },

  // --- SEO ---
  getSeo() {
    return authFetch<{
      global: SeoGlobalConfig;
      pages: SeoPageConfig[];
      sitemapPreview: string;
      indexnowKey?: string;
      indexnowLastSubmit?: string;
    }>('/api/crm/seo');
  },

  updateSeoGlobal(data: Omit<SeoGlobalConfig, 'id' | 'updated_at' | 'last_applied_at'>) {
    return authFetch<{ global: SeoGlobalConfig; pages: SeoPageConfig[] }>('/api/crm/seo/global', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  upsertSeoPage(page: SeoPageConfig) {
    return authFetch<{ global: SeoGlobalConfig; pages: SeoPageConfig[] }>('/api/crm/seo/page', {
      method: 'PUT',
      body: JSON.stringify(page),
    });
  },

  applySeoToSite() {
    return authFetch<{ applied: boolean; appliedAt?: string; patchedFiles: number; sitemapUrls?: number; detail?: string }>(
      '/api/crm/seo/apply',
      { method: 'POST' }
    );
  },

  runSeoAudit() {
    return authFetch<SeoAuditResult>('/api/crm/seo/audit');
  },

  submitIndexNow() {
    return authFetch<{
      ok: boolean;
      submittedAt: string;
      urlCount: number;
      keyLocation: string;
      engines: Record<string, { ok: boolean; status: number; detail: string }>;
    }>('/api/crm/seo/indexnow', { method: 'POST' });
  },

  // --- Settings ---
  getSettings() {
    return authFetch<CrmSettingsData>('/api/crm/settings');
  },

  updateSettings(data: Record<string, any>) {
    return authFetch<CrmSettingsData>('/api/crm/settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  sendTestEmail() {
    return authFetch<{ status: string; recipient: string; detail: string }>('/api/crm/settings/test-email', {
      method: 'POST',
    });
  },
};
