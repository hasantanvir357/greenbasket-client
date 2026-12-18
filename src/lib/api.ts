/**
 * GreenBasket API client.
 *
 * Everything that talks to the backend goes through here so that:
 *  - the base URL is normalized once (no duplicate/missing slashes),
 *  - non-JSON or error responses produce a clean `Error` message instead of
 *    blowing up inside `JSON.parse` with `Unexpected token '<'`,
 *  - route helpers stay tiny and typed.
 */

/** Trim whitespace + trailing slashes, fall back to the local dev server. */
function normalizeBaseUrl(raw?: string | null): string {
  const value = (raw ?? '').trim().replace(/\/+$/, '');
  return value || 'http://localhost:5000';
}

export const API_BASE_URL = normalizeBaseUrl(process.env.NEXT_PUBLIC_API_URL);

export interface AuthUser {
  _id: string;
  name: string;
  email: string;
  photoURL?: string;
  role: 'customer' | 'store_manager' | 'manager' | 'admin' | string;
  assignedStore?: string;
}

/* ------------------------------------------------------------------ */
/* Session helpers                                                     */
/* ------------------------------------------------------------------ */

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('gb_token');
}

export function setAuthSession(token: string, user: AuthUser) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('gb_token', token);
  localStorage.setItem('gb_user', JSON.stringify(user));
  window.dispatchEvent(new Event('gb-auth-change'));
}

export function clearAuthSession() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('gb_token');
  localStorage.removeItem('gb_user');
  window.dispatchEvent(new Event('gb-auth-change'));
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('gb_user');
  if (!raw) return null;
  try {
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
  return `${API_BASE_URL}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;
}

function extractMessage(data: unknown): string {
  if (data && typeof data === 'object' && 'message' in data) {
    const message = (data as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim()) return message.trim();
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
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(resolveUrl(endpoint), {
      ...options,
      headers,
      cache: 'no-store',
    });
  } catch {
    throw new Error(
      `Could not reach the GreenBasket API at ${API_BASE_URL}. Please make sure the server is running and try again.`,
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
    const serverMessage = extractMessage(data);
    if (serverMessage) throw new Error(serverMessage);
    if (!looksLikeJson) {
      throw new Error(
        `Request to ${endpoint} failed with ${response.status} ${response.statusText || ''}`.trim() +
          ` — the server replied with "${contentType || 'no content-type'}" instead of JSON.`,
      );
    }
    throw new Error(`Request to ${endpoint} failed with ${response.status} ${response.statusText || ''}`.trim());
  }

  if (!looksLikeJson) {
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
  assignedStore?: string;
  isActive?: boolean;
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

/** DELETE /api/users/:id — admin removes a user (never themselves). */
export async function deleteUser(userId: string): Promise<void> {
  await apiDelete(`/api/users/${userId}`);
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
