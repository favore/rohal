import { Order, Product, Review, StaffUser, StoreInquiry, StorePlugin, SystemSettings } from '../types';

const LARAVEL_API_URL_STORAGE_KEY = 'rohal_laravel_api_url_v1';
const LARAVEL_TOKEN_STORAGE_KEY = 'rohal_laravel_sanctum_token';

function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (!/^https?:\/\//i.test(trimmed)) return '';
  return trimmed;
}

export function getLaravelApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem(LARAVEL_API_URL_STORAGE_KEY);
      if (saved) {
        const clean = normalizeBaseUrl(saved);
        if (clean) return clean;
      }
    } catch {
      // ignore storage errors
    }
  }
  const envUrl = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_LARAVEL_API_URL;
  return envUrl ? normalizeBaseUrl(envUrl) : '';
}

export function setLaravelApiBaseUrl(url: string): string {
  const clean = normalizeBaseUrl(url);
  if (typeof window !== 'undefined') {
    try {
      if (clean) {
        localStorage.setItem(LARAVEL_API_URL_STORAGE_KEY, clean);
      } else {
        localStorage.removeItem(LARAVEL_API_URL_STORAGE_KEY);
        sessionStorage.removeItem(LARAVEL_TOKEN_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }
  return clean;
}

export function isLaravelBackendConfigured(): boolean {
  return Boolean(getLaravelApiBaseUrl());
}

export function getLaravelSanctumToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return sessionStorage.getItem(LARAVEL_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearLaravelSanctumToken(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(LARAVEL_TOKEN_STORAGE_KEY);
  } catch {
    // ignore
  }
}

async function laravelFetch<T>(
  path: string,
  options: RequestInit = {},
  explicitBaseUrl?: string
): Promise<{ ok: boolean; status: number; data: T | null; error?: string }> {
  const baseUrl = normalizeBaseUrl(explicitBaseUrl ?? getLaravelApiBaseUrl());
  if (!baseUrl) {
    return { ok: false, status: 0, data: null, error: 'Laravel API URL is not configured.' };
  }

  const token = getLaravelSanctumToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  try {
    const res = await fetch(`${baseUrl}/api/v1${path}`, { ...options, headers });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: json,
        error: (json && (json.error || json.message)) || `HTTP ${res.status}`,
      };
    }
    return { ok: true, status: res.status, data: json as T };
  } catch (err: any) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: err?.message || 'Unable to reach Laravel API server (check URL & CORS).',
    };
  }
}

export async function testLaravelHealth(
  candidateUrl?: string
): Promise<{ ok: boolean; service?: string; version?: string; error?: string }> {
  const res = await laravelFetch<{ ok: boolean; service?: string; version?: string }>(
    '/health',
    { method: 'GET' },
    candidateUrl
  );
  if (!res.ok || !res.data?.ok) {
    return { ok: false, error: res.error || 'Laravel health check did not return ok: true.' };
  }
  return { ok: true, service: res.data.service, version: res.data.version };
}

export async function loginWithLaravelBackend(
  email: string,
  password: string
): Promise<{
  success: boolean;
  user?: StaffUser;
  token?: string;
  error?: string;
  isPendingApproval?: boolean;
}> {
  const res = await laravelFetch<{
    success: boolean;
    user?: StaffUser;
    token?: string;
    error?: string;
    isPendingApproval?: boolean;
  }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok || !res.data?.success || !res.data?.token || !res.data?.user) {
    return {
      success: false,
      isPendingApproval: res.data?.isPendingApproval,
      error: res.data?.error || res.error || 'Laravel authentication failed.',
    };
  }

  try {
    sessionStorage.setItem(LARAVEL_TOKEN_STORAGE_KEY, res.data.token);
  } catch {
    // ignore
  }

  return { success: true, user: res.data.user, token: res.data.token };
}

export async function logoutFromLaravelBackend(): Promise<void> {
  if (getLaravelApiBaseUrl() && getLaravelSanctumToken()) {
    await laravelFetch('/auth/logout', { method: 'POST' });
  }
  clearLaravelSanctumToken();
}

export async function fetchLaravelProducts(): Promise<Product[] | null> {
  const res = await laravelFetch<{ products?: Product[] }>('/products', { method: 'GET' });
  return res.ok && Array.isArray(res.data?.products) ? res.data.products : null;
}

export async function saveLaravelProduct(product: Product): Promise<boolean> {
  const res = await laravelFetch('/products', {
    method: 'POST',
    body: JSON.stringify(product),
  });
  return res.ok;
}

export async function deleteLaravelProduct(productId: string): Promise<boolean> {
  const res = await laravelFetch(`/products/${encodeURIComponent(productId)}`, {
    method: 'DELETE',
  });
  return res.ok;
}

export async function saveLaravelOrder(order: Order): Promise<boolean> {
  const res = await laravelFetch('/orders', {
    method: 'POST',
    body: JSON.stringify(order),
  });
  return res.ok;
}

export async function updateLaravelOrder(order: Order): Promise<boolean> {
  const res = await laravelFetch(`/orders/${encodeURIComponent(order.id)}`, {
    method: 'PUT',
    body: JSON.stringify({
      status: order.status,
      payment: order.payment,
      timeline: order.timeline,
    }),
  });
  return res.ok;
}

export async function submitLaravelReview(productId: string, review: Review): Promise<boolean> {
  const res = await laravelFetch(`/products/${encodeURIComponent(productId)}/reviews`, {
    method: 'POST',
    body: JSON.stringify(review),
  });
  return res.ok;
}

export async function saveLaravelSettings(settings: SystemSettings): Promise<boolean> {
  const res = await laravelFetch('/settings', {
    method: 'POST',
    body: JSON.stringify(settings),
  });
  return res.ok;
}

export async function fetchLaravelPlugins(): Promise<StorePlugin[] | null> {
  const res = await laravelFetch<{ plugins?: StorePlugin[] }>('/plugins', { method: 'GET' });
  return res.ok && Array.isArray(res.data?.plugins) ? res.data.plugins : null;
}

export async function saveLaravelPlugin(plugin: StorePlugin): Promise<boolean> {
  const res = await laravelFetch(`/plugins/${encodeURIComponent(plugin.id)}`, {
    method: 'POST',
    body: JSON.stringify(plugin),
  });
  return res.ok;
}

export async function deleteLaravelPlugin(pluginId: string): Promise<boolean> {
  const res = await laravelFetch(`/plugins/${encodeURIComponent(pluginId)}`, {
    method: 'DELETE',
  });
  return res.ok;
}

export async function fetchLaravelSettings(): Promise<SystemSettings | null> {
  const res = await laravelFetch<SystemSettings>('/settings', { method: 'GET' });
  if (!res.ok || !res.data || typeof res.data !== 'object' || Object.keys(res.data).length === 0) {
    return null;
  }
  return res.data;
}

export async function fetchLaravelOrders(): Promise<Order[] | null> {
  if (!getLaravelSanctumToken()) return null;
  const res = await laravelFetch<{ orders?: Order[] }>('/orders', { method: 'GET' });
  return res.ok && Array.isArray(res.data?.orders) ? res.data.orders : null;
}

export async function trackLaravelOrders(query: string): Promise<Order[] | null> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const res = await laravelFetch<{ orders?: Order[] }>(
    `/orders/track?q=${encodeURIComponent(trimmed)}`,
    { method: 'GET' }
  );
  return res.ok && Array.isArray(res.data?.orders) ? res.data.orders : null;
}

export async function fetchLaravelReviews(productId?: string): Promise<Review[] | null> {
  const suffix = productId ? `?productId=${encodeURIComponent(productId)}` : '';
  const res = await laravelFetch<{ reviews?: Review[] }>(`/reviews${suffix}`, { method: 'GET' });
  return res.ok && Array.isArray(res.data?.reviews) ? res.data.reviews : null;
}

export async function moderateLaravelReview(
  reviewId: string,
  status: 'published' | 'pending' | 'rejected'
): Promise<boolean> {
  const res = await laravelFetch(`/reviews/${encodeURIComponent(reviewId)}/moderate`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  return res.ok;
}

export async function deleteLaravelReview(reviewId: string): Promise<boolean> {
  const res = await laravelFetch(`/reviews/${encodeURIComponent(reviewId)}`, {
    method: 'DELETE',
  });
  return res.ok;
}

export async function createLaravelInquiry(inquiry: StoreInquiry): Promise<boolean> {
  const res = await laravelFetch('/inquiries', {
    method: 'POST',
    body: JSON.stringify(inquiry),
  });
  return res.ok;
}

export async function fetchLaravelInquiries(): Promise<StoreInquiry[] | null> {
  if (!getLaravelSanctumToken()) return null;
  const res = await laravelFetch<{ inquiries?: StoreInquiry[] }>('/inquiries', { method: 'GET' });
  return res.ok && Array.isArray(res.data?.inquiries) ? res.data.inquiries : null;
}

export async function updateLaravelInquiry(
  inquiryId: string,
  patch: { status?: 'new' | 'contacted' | 'resolved'; adminNotes?: string }
): Promise<boolean> {
  const res = await laravelFetch(`/inquiries/${encodeURIComponent(inquiryId)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  return res.ok;
}

export async function deleteLaravelInquiry(inquiryId: string): Promise<boolean> {
  const res = await laravelFetch(`/inquiries/${encodeURIComponent(inquiryId)}`, {
    method: 'DELETE',
  });
  return res.ok;
}

export interface LaravelMpesaStatus {
  configured: boolean;
  missingKeys: string[];
  environment: 'sandbox' | 'production';
  shortcode: string;
  shortcodeType: 'paybill' | 'till';
  accountReference: string;
  hasCallbackUrl: boolean;
  hasCallbackToken?: boolean;
}

export function getLaravelMpesaBaseUrl(): string {
  const base = getLaravelApiBaseUrl();
  return base ? `${base}/api/v1/mpesa` : '';
}

export async function verifyLaravelMpesaReceipt(receiptCode: string): Promise<{
  verified: boolean;
  receipt?: string;
  orderNumber?: string;
  message?: string;
}> {
  const code = receiptCode.trim().toUpperCase();
  const res = await laravelFetch<{
    verified?: boolean;
    receipt?: string;
    orderNumber?: string;
    message?: string;
  }>(`/mpesa/verify-receipt/${encodeURIComponent(code)}`, { method: 'GET' });

  return {
    verified: Boolean(res.ok && res.data?.verified),
    receipt: res.data?.receipt,
    orderNumber: res.data?.orderNumber,
    message: res.data?.message || res.error,
  };
}

export async function fetchLaravelMpesaStatus(): Promise<{
  ok: boolean;
  status?: LaravelMpesaStatus;
  error?: string;
}> {
  const res = await laravelFetch<LaravelMpesaStatus>('/mpesa/status', { method: 'GET' });
  if (!res.ok || !res.data) {
    return { ok: false, error: res.error || 'Could not reach Laravel /api/v1/mpesa/status.' };
  }
  return { ok: true, status: res.data };
}

export async function testLaravelMpesaCredentials(): Promise<{
  success: boolean;
  message: string;
  details?: string;
  missingKeys?: string[];
}> {
  const res = await laravelFetch<{
    success?: boolean;
    message?: string;
    details?: string;
    missingKeys?: string[];
    error?: string;
  }>('/mpesa/test-credentials', { method: 'POST' });

  if (!res.ok && !res.data) {
    return {
      success: false,
      message: res.error || 'Laravel credential check failed. Sign in as staff to test server-side Daraja OAuth.',
    };
  }
  return {
    success: Boolean(res.data?.success),
    message:
      res.data?.message ||
      res.data?.error ||
      res.error ||
      (res.ok ? 'Laravel M-Pesa OAuth verified.' : 'Laravel M-Pesa OAuth verification failed.'),
    details: res.data?.details,
    missingKeys: res.data?.missingKeys,
  };
}

