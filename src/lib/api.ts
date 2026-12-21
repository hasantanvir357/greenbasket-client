/**
 * GreenBasket API client.
 *
 * Everything that talks to the backend goes through here so that:
 *  - the base URL is normalized once (no duplicate/missing slashes),
 *  - non-JSON or error responses produce a clean `Error` message instead of
 *    blowing up inside `JSON.parse` with `Unexpected token '<'`,
 *  - route helpers stay tiny and typed.
 */

import { syncCartToAuthUser } from './cart';

const PRODUCTION_API_URL = 'https://greenbasket-server-six.vercel.app';
const LOCAL_API_URL = 'http://localhost:5000';

/** Trim whitespace, trailing slashes, and accidental trailing /api; fall back safely by environment. */
function normalizeBaseUrl(raw?: string | null): string {
  const value = (raw ?? '').trim().replace(/\/+$/, '').replace(/\/api$/i, '');
  if (value) return value;
  return process.env.NODE_ENV === 'production' ? PRODUCTION_API_URL : LOCAL_API_URL;
}

export const API_BASE_URL = normalizeBaseUrl(process.env.NEXT_PUBLIC_API_URL);

export interface AuthUser {
  _id: string;
  name: string;
  email: string;
  photoURL?: string;
  role: 'customer' | 'store_manager' | 'manager' | 'admin' | string;
  branch?: string;
  assignedStore?: string;
}

/* ------------------------------------------------------------------ */
/* Session helpers                                                     */
/* ------------------------------------------------------------------ */

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem('gb_token');
  } catch {
    return null;
  }
}

export function setAuthSession(token: string, user: AuthUser) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('gb_token', token);
    localStorage.setItem('gb_user', JSON.stringify(user));
  } catch {
    // Storage may be unavailable in restricted contexts.
  }
  // Re-scope the local cart to this account before anything can read it, so
  // the previous visitor's items never show up under the new identity.
  syncCartToAuthUser();
  window.dispatchEvent(new Event('gb-auth-change'));
}

export function clearAuthSession() {
  if (typeof window === 'undefined') return;

  try {
    localStorage.removeItem('gb_token');
    localStorage.removeItem('gb_user');
  } catch {
    // Ignore storage errors.
  }

  try {
    sessionStorage.removeItem('gb_token');
    sessionStorage.removeItem('gb_user');
  } catch {
    // Ignore storage errors.
  }

  // Expire any non-HttpOnly client cookie if present.
  try {
    document.cookie = 'gb_token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
  } catch {
    // Ignore cookie errors.
  }

  // Prevent Google Identity Services from auto-signing back in on next visit.
  try {
    const gsi = (
      window as unknown as {
        google?: {
          accounts?: {
            id?: {
              disableAutoSelect?: () => void;
              cancel?: () => void;
            };
          };
        };
      }
    ).google?.accounts?.id;
    gsi?.disableAutoSelect?.();
    gsi?.cancel?.();
  } catch {
    // Ignore GSI cleanup errors.
  }

  // Drop the signed-out cart scope too (logout must not leave items behind).
  syncCartToAuthUser();
  window.dispatchEvent(new Event('gb-auth-change'));
}

/**
 * Full production logout: clears HttpOnly auth cookie on the backend (non-blocking)
 * and immediately resets local/session storage, Google auto-select, cart scope, and UI state.
 */
export function logoutSession() {
  if (typeof window !== 'undefined') {
    void fetch(resolveUrl('/api/auth/logout'), {
      method: 'POST',
      credentials: 'include',
      keepalive: true,
    }).catch(() => {
      // Client-side logout must always succeed even if offline.
    });
  }
  clearAuthSession();
}

/**
 * Merges fields into the stored user (e.g. after `PATCH /api/users/me`) and
 * notifies listeners so the Navbar dropdown / profile page update instantly —
 * no reload required.
 */
export function updateStoredUser(patch: Partial<AuthUser>): AuthUser | null {
  if (typeof window === 'undefined') return null;
  const current = getStoredUser();
  if (!current) return null;
  const next: AuthUser = { ...current, ...patch };
  try {
    localStorage.setItem('gb_user', JSON.stringify(next));
  } catch {
    return next;
  }
  window.dispatchEvent(new Event('gb-auth-change'));
  return next;
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const token = localStorage.getItem('gb_token');
    const raw = localStorage.getItem('gb_user');
    if (!token || !raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Core request                                                        */
/* ------------------------------------------------------------------ */

function resolveUrl(endpoint: string): string {
  if (/^https?:\/\//i.test(endpoint)) return endpoint;
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${API_BASE_URL}${cleanEndpoint}`;
}

function extractMessage(data: unknown): string {
  if (data && typeof data === 'object') {
    if ('message' in data) {
      const message = (data as { message?: unknown }).message;
      if (typeof message === 'string' && message.trim()) return message.trim();
    }
    if ('error' in data) {
      const error = (data as { error?: unknown }).error;
      if (typeof error === 'string' && error.trim()) return error.trim();
    }
  }
  return '';
}

/**
 * Performs a JSON request and only ever resolves with parsed JSON.
 * Anything else (HTML error page, 502 from a proxy, network failure,
 * malformed body) throws a human-readable `Error`.
 */
export async function apiRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const url = resolveUrl(endpoint);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      credentials: options.credentials ?? 'include',
      cache: 'no-store',
    });
  } catch (err) {
    console.error('[GreenBasket API] Network/CORS request error:', {
      url,
      method: options.method || 'GET',
      error: err,
    });
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('The request timed out. Please try again.');
    }
    const detail = err instanceof Error && err.message ? err.message : 'Network error';
    throw new Error(
      `Unable to connect to the GreenBasket API (${detail}). Please check your internet connection and try again.`,
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const looksLikeJson = contentType.includes('json');

  let raw = '';
  try {
    raw = await response.text();
  } catch {
    raw = '';
  }

  let data: unknown = null;
  if (raw && looksLikeJson) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    console.error('[GreenBasket API] HTTP error:', {
      url,
      method: options.method || 'GET',
      status: response.status,
      statusText: response.statusText,
      body: data ?? raw,
    });
    const serverMessage = extractMessage(data);
    if (serverMessage) throw new Error(serverMessage);
    if (!looksLikeJson) {
      throw new Error(
        `Request failed (${response.status}${response.statusText ? ` ${response.statusText}` : ''}). Please try again.`,
      );
    }
    throw new Error(
      `Request to ${endpoint} failed with ${response.status}${response.statusText ? ` ${response.statusText}` : ''}.`,
    );
  }

  if (!looksLikeJson) {
    console.error('[GreenBasket API] Non-JSON response:', { url, contentType, raw: raw.slice(0, 200) });
    throw new Error(
      `Request to ${endpoint} did not return JSON (received "${contentType || 'no content-type'}"). ` +
        'The API base URL may be wrong or the route does not exist.',
    );
  }

  if (raw && data === null) {
    throw new Error(`Request to ${endpoint} returned a malformed JSON response.`);
  }

  return (data ?? {}) as T;
}

/** Convenience wrappers so call sites stay readable. */
export async function apiGet<T>(endpoint: string): Promise<T> {
  return apiRequest<T>(endpoint);
}

export async function apiPost<T>(endpoint: string, body?: unknown): Promise<T> {
  return apiRequest<T>(endpoint, { method: 'POST', body: JSON.stringify(body ?? {}) });
}

export async function apiPatch<T>(endpoint: string, body?: unknown): Promise<T> {
  return apiRequest<T>(endpoint, { method: 'PATCH', body: JSON.stringify(body ?? {}) });
}

export async function apiDelete<T = { success?: boolean; message?: string }>(endpoint: string): Promise<T> {
  return apiRequest<T>(endpoint, { method: 'DELETE' });
}

/* ------------------------------------------------------------------ */
/* Domain types                                                        */
/* ------------------------------------------------------------------ */

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  category?: string;
  storeName?: string;
  managerId?: string;
  image?: string;
}

export type OrderStatus = 'pending' | 'confirmed' | 'delivered' | 'cancelled';
export type PaymentMethod = 'cod' | 'virtual_card' | 'stripe';

export interface OrderRecord {
  _id: string;
  items: OrderItem[];
  totalAmount: number;
  deliveryAddress: string;
  status: OrderStatus | string;
  paymentMethod?: PaymentMethod | string;
  paymentStatus?: 'pending' | 'paid' | 'failed' | string;
  isDummy?: boolean;
  customerName?: string;
  customerEmail?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AppUser {
  _id: string;
  name: string;
  email: string;
  photoURL?: string;
  role: 'customer' | 'manager' | 'store_manager' | 'admin' | string;
  branch?: string;
  assignedStore?: string;
  isActive?: boolean;
  isBanned?: boolean;
  createdAt?: string;
}

export interface UserCounts {
  customer: number;
  manager: number;
  total: number;
}

export interface AnnualReportMonth {
  month: string;
  monthNumber: number;
  orders: number;
  revenue: number;
  items: number;
}

export interface AnnualReportCategory {
  category: string;
  orders: number;
  items: number;
  revenue: number;
}

export interface AnnualReport {
  year: number;
  summary: {
    totalOrders: number;
    cancelledOrders: number;
    totalRevenue: number;
    totalItems: number;
  };
  months: AnnualReportMonth[];
  categories: AnnualReportCategory[];
}

/* ------------------------------------------------------------------ */
/* Response normalizers                                                */
/* ------------------------------------------------------------------ */

function toArray(payload: unknown, key: string): never[] | unknown[] {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === 'object' && key in payload) {
    const value = (payload as Record<string, unknown>)[key];
    if (Array.isArray(value)) return value;
  }
  return [];
}

function toOrderList(payload: unknown): OrderRecord[] {
  return toArray(payload, 'orders') as OrderRecord[];
}

function requireRecord<T>(payload: unknown, key: string, endpoint: string): T {
  if (payload && typeof payload === 'object' && key in payload) {
    return (payload as Record<string, T>)[key];
  }
  throw new Error(`Unexpected response from ${endpoint}.`);
}

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

/** GET /api/orders/my — the logged-in buyer's order history. */
export async function fetchMyOrders(): Promise<OrderRecord[]> {
  return toOrderList(await apiRequest<unknown>('/api/orders/my'));
}

/** GET /api/orders/manager — orders that contain this manager's items/store. */
export async function fetchManagerOrders(): Promise<OrderRecord[]> {
  return toOrderList(await apiRequest<unknown>('/api/orders/manager'));
}

/** GET /api/orders — admin: every order in the system. */
export async function fetchAllOrders(): Promise<OrderRecord[]> {
  return toOrderList(await apiRequest<unknown>('/api/orders'));
}

export interface PlaceOrderPayload {
  items: Array<{ productId: string; name: string; price: number; quantity: number }>;
  totalAmount: number;
  deliveryAddress: string;
  paymentMethod?: PaymentMethod;
  isDummy?: boolean;
}

/** POST /api/orders — place an order. */
export async function placeOrder(payload: PlaceOrderPayload): Promise<OrderRecord> {
  const data = await apiRequest<{ order?: OrderRecord }>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return requireRecord<OrderRecord>(data, 'order', 'POST /api/orders');
}

/** PATCH /api/orders/:id/cancel — owner cancels, stock is restored. */
export async function cancelOrder(orderId: string): Promise<OrderRecord> {
  const data = await apiRequest<{ order?: OrderRecord }>(`/api/orders/${orderId}/cancel`, {
    method: 'PATCH',
    body: JSON.stringify({}),
  });
  return requireRecord<OrderRecord>(data, 'order', `PATCH /api/orders/${orderId}/cancel`);
}

/** PATCH /api/orders/:id/status — admin fulfilment status update. */
export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<OrderRecord> {
  const data = await apiRequest<{ order?: OrderRecord }>(`/api/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  return requireRecord<OrderRecord>(data, 'order', `PATCH /api/orders/${orderId}/status`);
}

/** DELETE /api/orders/:id — admin removes an order. */
export async function deleteOrder(orderId: string): Promise<void> {
  await apiDelete(`/api/orders/${orderId}`);
}

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */

export interface UsersResponse {
  users: AppUser[];
  counts: UserCounts;
}

/** GET /api/users — admin: user list + customer/manager counts. */
export async function fetchUsers(): Promise<UsersResponse> {
  const data = await apiRequest<Partial<UsersResponse>>('/api/users');
  const users = Array.isArray(data.users) ? data.users : [];
  const counts = data.counts ?? { customer: 0, manager: 0, total: users.length };
  return { users, counts: { ...counts, total: counts.total ?? users.length } };
}

/** PATCH /api/users/:id/role — admin changes a user's role. */
export async function updateUserRole(
  userId: string,
  role: 'customer' | 'manager' | 'admin',
  assignedStore?: string,
): Promise<AppUser> {
  const data = await apiRequest<{ user?: AppUser }>(`/api/users/${userId}/role`, {
    method: 'PATCH',
    body: JSON.stringify(assignedStore === undefined ? { role } : { role, assignedStore }),
  });
  return requireRecord<AppUser>(data, 'user', `PATCH /api/users/${userId}/role`);
}

/** PATCH /api/users/:id/ban — admin bans a user (never themselves). */
export async function banUser(userId: string): Promise<void> {
  await apiRequest(`/api/users/${userId}/ban`, { method: 'PATCH' });
}

/** DELETE /api/users/:id — admin removes a user (never themselves). */
export async function deleteUser(userId: string): Promise<void> {
  await apiDelete(`/api/users/${userId}`);
}

/** PATCH /api/users/me — any signed-in user updates their own name / photo. */
export async function updateMyProfile(patch: { name?: string; photoURL?: string }): Promise<Partial<AppUser>> {
  const data = await apiRequest<Record<string, unknown>>('/api/users/me', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });

  const nested = data.user && typeof data.user === 'object' ? (data.user as Partial<AppUser>) : null;
  const flat =
    typeof data._id === 'string' || typeof data.email === 'string' ? (data as Partial<AppUser>) : null;

  // Some servers answer `{ success, user }`, others echo the user directly;
  // when neither shape is present the caller falls back to the submitted patch.
  return nested ?? flat ?? patch;
}

/* ------------------------------------------------------------------ */
/* Stripe (test mode) checkout                                          */
/* ------------------------------------------------------------------ */

/**
 * True when the app was built with a Stripe publishable key — the checkout
 * then offers the `stripe` payment method alongside COD / Virtual Card.
 */
export const STRIPE_ENABLED = Boolean(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim());

export interface StripeSessionPayload {
  items: Array<{ productId: string; name: string; price: number; quantity: number }>;
  totalAmount: number;
  deliveryAddress: string;
}

/** POST /api/payments/create-checkout-session — returns Stripe's hosted Checkout URL. */
export async function createStripeCheckoutSession(payload: StripeSessionPayload): Promise<string> {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const data = await apiPost<Record<string, unknown>>('/api/payments/create-checkout-session', {
    ...payload,
    paymentMethod: 'stripe',
    // Stripe expands `{CHECKOUT_SESSION_ID}` on redirect, so the shopper comes
    // back as `/checkout?payment=success&session_id=cs_...` and we can verify.
    successUrl: `${origin}/checkout?payment=success&session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${origin}/checkout?payment=cancelled`,
  });

  const sessionUrl =
    (typeof data.url === 'string' && data.url) ||
    (typeof data.checkoutUrl === 'string' && data.checkoutUrl) ||
    (typeof data.sessionUrl === 'string' && data.sessionUrl) ||
    (data.session && typeof data.session === 'object' && typeof (data.session as { url?: unknown }).url === 'string'
      ? (data.session as { url: string }).url
      : '');

  if (!sessionUrl) {
    throw new Error('Stripe did not return a checkout URL. Please try again.');
  }
  return sessionUrl;
}

/** POST /api/payments/verify-session — confirms the session Stripe sent the shopper back with. */
export async function verifyStripeSession(sessionId: string, orderId?: string): Promise<OrderRecord | null> {
  const data = await apiPost<Record<string, unknown>>('/api/payments/verify-session', {
    sessionId,
    session_id: sessionId,
    ...(orderId ? { orderId } : {}),
  });

  const nested = data.order && typeof data.order === 'object' ? (data.order as OrderRecord) : null;
  const flat = typeof data._id === 'string' ? (data as unknown as OrderRecord) : null;
  return nested ?? flat;
}

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

/** PATCH /api/products/:id/approval — admin approves or rejects a listing. */
export async function setProductApproval(productId: string, approvalStatus: ApprovalStatus): Promise<unknown> {
  return apiPatch(`/api/products/${productId}/approval`, { approvalStatus });
}

/** DELETE /api/products/:id — manager/admin removes a listing. */
export async function deleteProduct(productId: string): Promise<void> {
  await apiDelete(`/api/products/${productId}`);
}

/* ------------------------------------------------------------------ */
/* Admin reporting                                                     */
/* ------------------------------------------------------------------ */

/** GET /api/admin/annual-report — monthly + category revenue breakdown. */
export async function fetchAnnualReport(year?: number): Promise<AnnualReport> {
  const query = year ? `?year=${year}` : '';
  const data = await apiRequest<Partial<AnnualReport>>(`/api/admin/annual-report${query}`);
  return {
    year: data.year ?? (year ?? new Date().getFullYear()),
    summary: data.summary ?? { totalOrders: 0, cancelledOrders: 0, totalRevenue: 0, totalItems: 0 },
    months: Array.isArray(data.months) ? data.months : [],
    categories: Array.isArray(data.categories) ? data.categories : [],
  };
}
