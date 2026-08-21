import { fetchWithTimeout } from './fetch-with-timeout';
import { fetchAllPaginated, normalizeApiList } from './utils';

export { normalizeApiList, fetchAllPaginated };

/** API base URL - browser uses same-origin /api so tenant Host resolves correctly. */
export function getApiBase(): string {
  if (typeof window !== 'undefined') {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    // Always same-origin on tenant subdomains/custom domains so nginx forwards the real Host.
    if (!isLocal) return `${window.location.origin}/api`;
    return `http://${window.location.hostname}:3121/api`;
  }
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (raw) {
    const base = raw.replace(/\/+$/, '');
    // This app always calls paths like `/attendance/...` under `/api`. If env omits `/api`,
    // requests would hit the wrong path and the Express app returns "Route not found".
    return base.endsWith('/api') ? base : `${base}/api`;
  }
  return 'http://localhost:5001/api';
}

const API_TIMEOUT_MS = 20000; // 20 seconds
const API_TIMEOUT_LONG_MS = 120000; // AI generation and other long-running super-admin ops
const API_UPLOAD_TIMEOUT_MS = 300000; // Large PDF/video uploads through the API proxy

/** Cross-tab + same-tab mutex name for refresh (backend rotates refresh token — concurrent refresh invalidates the second). */
const REFRESH_LOCK_NAME = 'scholigo-auth-refresh';

function getJwtExpSec(token: string): number | null {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
    const json = JSON.parse(atob(b64 + pad));
    return typeof json.exp === 'number' ? json.exp : null;
  } catch {
    return null;
  }
}

/** True if access token expires within `withinMs` but is not already expired. */
function accessTokenExpiresWithin(token: string, withinMs: number): boolean {
  const exp = getJwtExpSec(token);
  if (exp == null) return false;
  const msLeft = exp * 1000 - Date.now();
  return msLeft > 0 && msLeft < withinMs;
}

let inMemoryRefreshPromise: Promise<boolean> | null = null;

type FormDataEntry = [string, FormDataEntryValue];

function snapshotFormData(formData: FormData): FormDataEntry[] {
  return Array.from(formData.entries());
}

function rebuildFormData(entries: FormDataEntry[]): FormData {
  const fd = new FormData();
  for (const [key, value] of entries) {
    fd.append(key, value);
  }
  return fd;
}

interface ApiOptions {
  method?: string;
  body?: any;
  headers?: Record<string, string>;
  isFormData?: boolean;
  /** When true, do not redirect to login on 401 + failed refresh (e.g. for uploads where redirect is jarring) */
  skipRedirectOnAuthFailure?: boolean;
  /** When true, do not send Bearer token (login/register/refresh). Avoids stale tokens confusing proxies or refresh logic. */
  skipAuth?: boolean;
  /** Override default request timeout (ms). */
  timeoutMs?: number;
}

class ApiClient {
  private get baseUrl(): string {
    return getApiBase();
  }

  private getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('lms_token');
  }

  /** Recursively replace {id, name}, {id, title} objects with display string to avoid React render errors */
  private flattenIdNameObjects(obj: any, inArray = false): any {
    if (obj === null || obj === undefined) return obj;
    if (typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) return obj.map((item) => this.flattenIdNameObjects(item, true));
    const keys = Object.keys(obj);
    if (!inArray) {
      const hasIdName = keys.includes('id') && keys.includes('name');
      const isRefLike = hasIdName && (keys.length === 2 || (keys.length === 3 && keys.includes('email')));
      if (isRefLike) return (typeof obj.name === 'string' ? obj.name : '') || '';
      const hasIdTitle = keys.includes('id') && keys.includes('title');
      const isTitleRefLike = hasIdTitle && (keys.length === 2 || (keys.length === 3 && keys.includes('titleAr')));
      if (isTitleRefLike) return (typeof obj.titleAr === 'string' ? obj.titleAr : null) ?? (typeof obj.title === 'string' ? obj.title : null) ?? '';
    }
    const result: Record<string, any> = {};
    for (const k of keys) result[k] = this.flattenIdNameObjects(obj[k], false);
    return result;
  }

  private getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('lms_refresh_token');
  }

  private setTokens(accessToken: string, refreshToken: string) {
    if (typeof window === 'undefined') return;
    localStorage.setItem('lms_token', accessToken);
    localStorage.setItem('lms_refresh_token', refreshToken);
  }

  clearTokens() {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('lms_token');
    localStorage.removeItem('lms_refresh_token');
    // Keep UI auth state in sync — leaving lms_user alone makes dashboards think
    // the user is logged in while API calls fail with "No token provided".
    localStorage.removeItem('lms_user');
  }

  /**
   * One refresh at a time (same tab + other tabs via Web Locks API).
   * Backend deletes the old refresh token on each refresh — parallel calls would log users out.
   */
  private async refreshAccessToken(): Promise<boolean> {
    const locks =
      typeof navigator !== 'undefined' &&
      navigator.locks &&
      typeof navigator.locks.request === 'function'
        ? navigator.locks
        : null;
    if (locks) {
      return locks.request(REFRESH_LOCK_NAME, { mode: 'exclusive' }, () => this.performTokenRefresh());
    }
    if (inMemoryRefreshPromise) return inMemoryRefreshPromise;
    inMemoryRefreshPromise = this.performTokenRefresh().finally(() => {
      inMemoryRefreshPromise = null;
    });
    return inMemoryRefreshPromise;
  }

  private async performTokenRefresh(): Promise<boolean> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) return false;

    try {
      const res = await fetchWithTimeout(`${this.baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
        timeout: API_TIMEOUT_MS,
      });

      if (!res.ok) return false;

      const data = await res.json();
      if (data.success && data.data?.accessToken && data.data?.refreshToken) {
        this.setTokens(data.data.accessToken, data.data.refreshToken);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  private notifySessionExpired() {
    if (typeof window === 'undefined') return;
    try {
      window.dispatchEvent(new CustomEvent('lms_session_expired'));
    } catch {
      /* ignore */
    }
  }

  async request<T = any>(endpoint: string, options: ApiOptions = {}): Promise<{ success: boolean; data?: T; message?: string; pagination?: any }> {
    const {
      method = 'GET',
      body,
      headers = {},
      isFormData = false,
      skipRedirectOnAuthFailure = false,
      skipAuth = false,
      timeoutMs,
    } = options;
    const requestTimeout = timeoutMs ?? API_TIMEOUT_MS;

    const token = skipAuth ? null : this.getToken();
    const requestHeaders: Record<string, string> = {
      ...headers,
    };

    // Multi-tenant: even when API is hit via fixed URL/proxy, resolve tenant from the page host.
    if (typeof window !== 'undefined' && !requestHeaders['X-Tenant-Host']) {
      requestHeaders['X-Tenant-Host'] = window.location.host;
    }

    let effectiveToken = token;
    if (effectiveToken) {
      requestHeaders['Authorization'] = `Bearer ${effectiveToken}`;
      // X-Authorization fallback: some proxies strip Authorization; backend checks both
      requestHeaders['X-Authorization'] = `Bearer ${effectiveToken}`;
    }

    if (!isFormData) {
      requestHeaders['Content-Type'] = 'application/json';
    }

    const config: RequestInit = {
      method,
      headers: requestHeaders,
    };

    if (body) {
      config.body = isFormData ? body : JSON.stringify(body);
    }

    const formSnapshot =
      isFormData && body instanceof FormData ? snapshotFormData(body) : null;
    const resolveBody = () => {
      if (!body) return undefined;
      if (formSnapshot) return rebuildFormData(formSnapshot);
      if (isFormData) return body;
      return JSON.stringify(body);
    };

    try {
      // Proactive refresh before access JWT expires to avoid bursts of 401 + refresh races.
      if (!skipAuth && effectiveToken && accessTokenExpiresWithin(effectiveToken, 120_000)) {
        const ok = await this.refreshAccessToken();
        if (ok) {
          effectiveToken = this.getToken();
          if (effectiveToken) {
            requestHeaders['Authorization'] = `Bearer ${effectiveToken}`;
            requestHeaders['X-Authorization'] = `Bearer ${effectiveToken}`;
          }
        }
      }

      let res = await fetchWithTimeout(`${this.baseUrl}${endpoint}`, {
        ...config,
        body: resolveBody(),
        timeout: requestTimeout,
      });

      if (res.status === 401 && effectiveToken && !skipAuth) {
        const refreshed = await this.refreshAccessToken();
        if (refreshed) {
          const newToken = this.getToken();
          if (newToken) {
            requestHeaders['Authorization'] = `Bearer ${newToken}`;
            requestHeaders['X-Authorization'] = `Bearer ${newToken}`;
          }
          res = await fetchWithTimeout(`${this.baseUrl}${endpoint}`, {
            method,
            headers: requestHeaders,
            body: resolveBody(),
            timeout: requestTimeout,
          });
        } else {
          // Keep token for non-redirect flows (uploads/editors) so the UI can surface
          // auth errors without immediately forcing a local logout state.
          if (!skipRedirectOnAuthFailure) {
            this.clearTokens();
            this.notifySessionExpired();
            if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
              window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`;
            }
          }
        }
      }

      const contentType = res.headers.get('content-type');
      const data = contentType?.includes('application/json')
        ? await res.json()
        : { success: false, message: res.statusText || 'Request failed' };

      // Surface backend error message for 4xx/5xx
      if (!res.ok && data && typeof data === 'object' && 'message' in data) {
        return { success: false, message: data.message as string, ...data };
      }

      // Flatten {id, name} objects to strings to prevent React "Objects are not valid as React child"
      if (data && typeof data === 'object') {
        return this.flattenIdNameObjects(data);
      }
      return data;
    } catch (error) {
      console.error('API Error:', error);
      if (error instanceof Error && error.name === 'AbortError') {
        return { success: false, message: 'Request timed out. Please try again.' };
      }
      return { success: false, message: 'Network error. Please try again.' };
    }
  }

  /** Multipart upload with token refresh + fresh FormData on retry (body streams are single-use). */
  private async uploadMultipart<T = { url?: string; name?: string; type?: string }>(
    endpoint: string,
    formData: FormData,
  ): Promise<{ success: boolean; data?: T; message?: string }> {
    const entries = snapshotFormData(formData);
    const buildHeaders = (token: string | null): Record<string, string> => {
      const h: Record<string, string> = {};
      if (typeof window !== 'undefined') {
        h['X-Tenant-Host'] = window.location.host;
      }
      if (token) {
        h.Authorization = `Bearer ${token}`;
        h['X-Authorization'] = `Bearer ${token}`;
      }
      return h;
    };
    const send = (token: string | null) =>
      fetchWithTimeout(`${this.baseUrl}${endpoint}`, {
        method: 'POST',
        headers: buildHeaders(token),
        body: rebuildFormData(entries),
        timeout: API_UPLOAD_TIMEOUT_MS,
      });

    try {
      let token = this.getToken();
      if (token && accessTokenExpiresWithin(token, 120_000)) {
        const ok = await this.refreshAccessToken();
        if (ok) token = this.getToken();
      }

      let res = await send(token);
      if (res.status === 401 && token) {
        const refreshed = await this.refreshAccessToken();
        if (refreshed) {
          token = this.getToken();
          res = await send(token);
        }
      }

      const contentType = res.headers.get('content-type');
      const data = contentType?.includes('application/json')
        ? await res.json()
        : { success: false, message: res.statusText || 'Upload failed' };

      if (!res.ok && data && typeof data === 'object' && 'message' in data) {
        return { success: false, message: data.message as string, ...data };
      }
      if (data && typeof data === 'object') {
        return this.flattenIdNameObjects(data);
      }
      return data;
    } catch (error) {
      console.error('Upload error:', error);
      if (error instanceof Error && error.name === 'AbortError') {
        return { success: false, message: 'Upload timed out. Please try again.' };
      }
      return { success: false, message: 'Network error. Please try again.' };
    }
  }

  private get(endpoint: string) {
    return this.request(endpoint);
  }
  private post(endpoint: string, body?: any) {
    return this.request(endpoint, { method: 'POST', body });
  }
  private put(endpoint: string, body?: any) {
    return this.request(endpoint, { method: 'PUT', body });
  }
  private delete(endpoint: string) {
    return this.request(endpoint, { method: 'DELETE' });
  }

  // Auth
  async login(identifier: string, password: string) {
    const isPhone = /^[\d+\s()-]{8,20}$/.test(identifier.trim()) && !identifier.includes('@');
    const body: Record<string, string> = { password };
    if (isPhone) body.phone = identifier.trim();
    else body.email = identifier;
    const res = await this.request<{ user: any; accessToken: string; refreshToken: string }>('/auth/login', {
      method: 'POST',
      body,
      skipAuth: true,
    });
    if (res.success && res.data) {
      this.setTokens(res.data.accessToken, res.data.refreshToken);
    }
    return res;
  }

  async lookupStudent(emailOrPhone: string) {
    const q = encodeURIComponent(emailOrPhone.trim());
    return this.request(`/auth/lookup-student?q=${q}`, { skipAuth: true }) as Promise<{ success: boolean; data?: { id: string; name: string; email: string } | null }>;
  }

  async register(
    name: string,
    email: string,
    password: string,
    role: string,
    extra?: { phone?: string; childContact?: string; grade?: string; parentPhone?: string; enrollmentToken?: string; cvFile?: File | null }
  ) {
    const roleUpper = (role || '').toUpperCase();
    const isTeacherOrInstructor = roleUpper === 'TEACHER' || roleUpper === 'INSTRUCTOR';

    let body: any = { name, password, role: roleUpper };
    let isFormData = false;

    if (extra?.cvFile) {
      const form = new FormData();
      form.append('name', name);
      form.append('password', password);
      form.append('role', roleUpper);
      if (email) form.append('email', email);
      if (extra?.phone) form.append('phone', extra.phone);
      if (extra?.childContact) form.append('childContact', extra.childContact);
      if (extra?.grade) form.append('grade', extra.grade);
      if (extra?.parentPhone) form.append('parentPhone', extra.parentPhone);
      if (extra?.enrollmentToken) form.append('enrollmentToken', extra.enrollmentToken);
      form.append('cv', extra.cvFile);
      body = form;
      isFormData = true;
    } else {
      const json: Record<string, string> = { name, password, role: roleUpper };
      if (email) json.email = email;
      if (extra?.phone) json.phone = extra.phone;
      if (extra?.childContact) json.childContact = extra.childContact;
      if (extra?.grade) json.grade = extra.grade;
      if (extra?.parentPhone) json.parentPhone = extra.parentPhone;
      if (extra?.enrollmentToken) json.enrollmentToken = extra.enrollmentToken;
      body = json;
    }

    const res = await this.request<{ user: any; accessToken: string; refreshToken: string; hasEnrollment?: boolean }>('/auth/register', {
      method: 'POST',
      body,
      isFormData,
      skipAuth: true,
    });
    if (res.success && res.data) {
      this.setTokens(res.data.accessToken, res.data.refreshToken);
    }
    return res;
  }

  async getMe() {
    return this.request('/auth/me');
  }

  async updateProfile(data: any) {
    return this.request('/auth/me', { method: 'PUT', body: data });
  }

  async uploadAvatar(file: File) {
    const formData = new FormData();
    formData.append('image', file);
    return this.request('/auth/me/avatar', { method: 'POST', body: formData, isFormData: true, skipRedirectOnAuthFailure: true });
  }

  async changePassword(currentPassword: string, newPassword: string) {
    return this.request('/auth/me/password', {
      method: 'PUT',
      body: { currentPassword, newPassword },
    });
  }

  async forgotPassword(email: string) {
    return this.request('/auth/forgot-password', {
      method: 'POST',
      body: { email },
      skipAuth: true,
    });
  }

  async logout() {
    const refreshToken = this.getRefreshToken();
    if (refreshToken) {
      await this.request('/auth/logout', {
        method: 'POST',
        body: { refreshToken },
        skipAuth: true,
      });
    }
    this.clearTokens();
  }

  // Courses
  async getCourses(params?: {
    page?: number;
    limit?: number;
    search?: string;
    instructorId?: string;
    year?: number;
    /** Comma-separated slugs; server uses IN (...). Preferred for parent-category browsing. */
    categoryIn?: string;
    category?: string;
    /** Match category slug only (no subcategories). */
    categoryExact?: boolean;
    sort?: string;
    status?: string;
  }) {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.search) query.set('search', params.search);
    if (params?.instructorId) query.set('instructorId', params.instructorId);
    if (params?.year) query.set('year', String(params.year));
    if (params?.categoryIn) query.set('categoryIn', params.categoryIn);
    if (params?.category) query.set('category', params.category);
    if (params?.categoryExact === true) query.set('categoryExact', 'true');
    // Public listing: explicitly request only PUBLISHED courses
    query.set('status', params?.status || 'PUBLISHED');
    if (params?.sort) query.set('sort', params.sort);
    return this.request(`/courses?${query.toString()}`, { skipAuth: true });
  }

  async getFeaturedCourses() {
    return this.request('/courses/featured');
  }

  async getHomepageBanners() {
    return this.request(`/banners/homepage`);
  }

  async getBannerPricing() {
    return this.request('/banners/pricing');
  }

  async getTeacherBannerRequests() {
    return this.request('/banners/requests/my');
  }

  async createTeacherBannerRequest(formData: FormData) {
    return this.request('/banners/requests', { method: 'POST', body: formData, isFormData: true, skipRedirectOnAuthFailure: true });
  }

  async updateTeacherBannerRequest(id: string, formData: FormData) {
    return this.request(`/banners/requests/${id}`, { method: 'PUT', body: formData, isFormData: true, skipRedirectOnAuthFailure: true });
  }

  async getCourse(id: string) {
    return this.request(`/courses/${id}`);
  }

  async deleteCourse(id: string) {
    return this.request(`/courses/${id}`, { method: 'DELETE' });
  }

  async getCourseCurriculum(id: string) {
    return this.request(`/courses/${id}/curriculum`);
  }

  /** Short-lived VdoCipher iframe credentials (requires enrollment / preview rules on the server). */
  async getVdocipherOtp(courseId: string, lessonId: string) {
    return this.request<{ otp: string; playbackInfo: string }>(
      `/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}/vdocipher-otp`
    );
  }

  async getCourseReviews(courseId: string) {
    return this.request(`/reviews/course/${courseId}`);
  }

  async getFeaturedReviews(limit = 6, homePageOnly = false) {
    const q = new URLSearchParams({ limit: String(limit) });
    if (homePageOnly) q.set('homePageOnly', 'true');
    return this.request(`/reviews/featured?${q.toString()}`);
  }

  async listInstructors(params?: { role?: string; limit?: number }) {
    const q = new URLSearchParams();
    if (params?.role) q.set('role', params.role);
    if (params?.limit) q.set('limit', String(params.limit));
    return this.request(`/courses/instructors?${q.toString()}`);
  }

  async getFeaturedInstructors(limit = 6) {
    return this.request(`/courses/instructors/featured?limit=${limit}`);
  }

  async getInstructorsStatus() {
    return this.request<{ enabled: boolean }>('/settings/instructors-status');
  }

  async getVideoWatermarkStatus() {
    return this.request<{ enabled: boolean }>('/settings/video-watermark-status');
  }

  async getChatStatus() {
    return this.request<{ enabled: boolean }>('/settings/chat-status');
  }

  async createReview(courseId: string, rating: number, comment: string) {
    return this.request(`/reviews/course/${courseId}`, {
      method: 'POST',
      body: { rating, comment },
    });
  }

  // Cart
  async getCart() {
    return this.request('/payments/cart');
  }

  async addToCart(item: { courseId?: string; productId?: string; quantity?: number }) {
    return this.request('/payments/cart', {
      method: 'POST',
      body: item,
    });
  }

  async removeFromCart(id: string) {
    return this.request(`/payments/cart/${id}`, { method: 'DELETE' });
  }

  async applyCoupon(code: string) {
    return this.request('/payments/cart/coupon', {
      method: 'POST',
      body: { code },
    });
  }

  async createPaymentRequest(items: Array<{ courseId?: string; productId?: string }>) {
    return this.request('/payments/payment-request', {
      method: 'POST',
      body: { items },
    });
  }

  async checkoutWithCoupon(code: string, items?: Array<{ courseId?: string; productId?: string; quantity?: number }>) {
    return this.request('/payments/checkout-coupon', {
      method: 'POST',
      body: items && items.length > 0 ? { code, items } : { code },
    });
  }

  async getPaymentMethods() {
    return this.request<{
      region?: string;
      countryCode?: string;
      stripe?: boolean;
      fawaterak?: boolean;
      paypal?: boolean;
      tap?: boolean;
      adminApproval?: boolean;
      coupon?: boolean;
      stripeFeePercent?: number;
      stripeFeeFixed?: number;
    }>('/settings/payment-methods');
  }

  async getMyOrders(params?: { page?: number; limit?: number }) {
    const q = new URLSearchParams()
    if (params?.page != null) q.set('page', String(params.page))
    if (params?.limit != null) q.set('limit', String(params.limit))
    const query = q.toString()
    return this.request(`/payments/my-orders${query ? `?${query}` : ''}`);
  }

  async getOrderById(orderId: string) {
    return this.request(`/payments/orders/${orderId}`);
  }

  async getOrderBySessionId(sessionId: string) {
    return this.request(`/payments/order-by-session?session_id=${encodeURIComponent(sessionId)}`);
  }

  // Checkout
  async createCheckoutSession(items: any[], couponCode?: string, successUrl?: string) {
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    const mapped = items.map((i) => {
      if (typeof i !== 'object') return i;
      if (i.courseId) return { courseId: i.courseId, quantity: i.quantity ?? 1 };
      if (i.productId) return { productId: i.productId, quantity: i.quantity ?? 1 };
      return i;
    });
    return this.request('/payments/create-checkout-session', {
      method: 'POST',
      body: {
        items: mapped,
        successUrl: successUrl ?? `${base}/checkout/success`,
        cancelUrl: `${base}/checkout`,
        couponCode,
      },
    });
  }

  async createFawaterakSession(items: any[], couponCode?: string, successUrl?: string) {
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    const mapped = items.map((i) => {
      if (typeof i !== 'object') return i;
      if (i.courseId) return { courseId: i.courseId, quantity: i.quantity ?? 1 };
      if (i.productId) return { productId: i.productId, quantity: i.quantity ?? 1 };
      return i;
    });
    return this.request('/payments/create-fawaterak-session', {
      method: 'POST',
      body: {
        items: mapped,
        successUrl: successUrl ?? `${base}/checkout/success`,
        cancelUrl: `${base}/checkout`,
        couponCode,
      },
    });
  }

  // Wishlist
  async toggleWishlist(courseId: string) {
    return this.request('/users/wishlist/toggle', {
      method: 'POST',
      body: { courseId },
    });
  }

  async getWishlist() {
    return this.request('/users/wishlist');
  }

  // Student Dashboard
  async getDashboardStats() {
    return this.request('/users/dashboard/stats');
  }

  async getWeeklyActivity(weekStart?: string) {
    const query = weekStart ? `?weekStart=${encodeURIComponent(weekStart)}` : '';
    return this.request(`/users/dashboard/weekly-activity${query}`);
  }

  async getAssessmentResults() {
    return this.request('/users/assessment-results');
  }

  async getEnrolledCourses() {
    return this.request('/users/courses');
  }

  /** Student cancels their own enrollment (PUT /enrollments/:id/cancel). */
  async cancelMyEnrollment(enrollmentId: string) {
    return this.request(`/enrollments/${enrollmentId}/cancel`, { method: 'PUT' });
  }

  async getCourseProgress(courseId: string) {
    return this.request(`/users/courses/${courseId}/progress`);
  }

  async getBillingSummary() {
    return this.request('/users/billing/summary');
  }

  async getBillingTransactions(params?: { page?: number; limit?: number }) {
    const q = new URLSearchParams();
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    if (!params?.limit) q.set('limit', '100');
    return this.request(`/users/billing/transactions?${q.toString()}`);
  }

  async getPurchaseHistory() {
    return this.request('/users/purchases');
  }

  async getRecordedSessions() {
    return this.request('/enrollments/recorded-sessions');
  }

  async getStudentHomeworkQuizzes() {
    return this.request('/enrollments/homework-quizzes');
  }

  async getEducatorHomeworkQuizzes(scope: 'admin' | 'instructor' = 'instructor') {
    return this.request(`/${scope}/homework-quizzes`);
  }

  async getHomeworkQuizDetail(lessonId: string, scope: 'admin' | 'instructor' = 'instructor') {
    return this.request(`/${scope}/homework-quizzes/${lessonId}`);
  }

  async updateHomeworkQuiz(
    lessonId: string,
    data: Record<string, unknown>,
    scope: 'admin' | 'instructor' = 'instructor',
  ) {
    return this.request(`/${scope}/homework-quizzes/${lessonId}`, { method: 'PUT', body: data });
  }

  async cloneHomeworkQuiz(
    lessonId: string,
    data: Record<string, unknown>,
    scope: 'admin' | 'instructor' = 'instructor',
  ) {
    return this.request(`/${scope}/homework-quizzes/${lessonId}/clone`, { method: 'POST', body: data });
  }

  async getHomeworkQuizAssignees(lessonId: string, scope: 'admin' | 'instructor' = 'instructor') {
    return this.request(`/${scope}/homework-quizzes/${lessonId}/assignees`);
  }

  async setHomeworkQuizAssignees(
    lessonId: string,
    data: { studentIds: string[]; assignedOnly: boolean },
    scope: 'admin' | 'instructor' = 'instructor',
  ) {
    return this.request(`/${scope}/homework-quizzes/${lessonId}/assignees`, { method: 'PUT', body: data });
  }

  async getStudentAssignmentReminders() {
    return this.request('/assignments/student/reminders');
  }

  async getGamificationProfile() {
    return this.request('/gamification/profile');
  }

  async getGamificationBadges() {
    return this.request('/gamification/badges');
  }

  async getGamificationLeaderboard(params?: {
    period?: 'all' | 'week' | 'month';
    limit?: number;
    courseId?: string;
  }) {
    const q = new URLSearchParams();
    if (params?.period) q.set('period', params.period);
    if (params?.limit) q.set('limit', String(params.limit));
    if (params?.courseId) q.set('courseId', params.courseId);
    const query = q.toString();
    return this.request(`/gamification/leaderboard${query ? `?${query}` : ''}`);
  }

  async getGamificationChallenges() {
    return this.request('/gamification/challenges');
  }

  async claimGamificationChallenge(id: string) {
    return this.request(`/gamification/challenges/${id}/claim`, { method: 'POST' });
  }

  async getGamificationRewards() {
    return this.request('/gamification/rewards');
  }

  async redeemGamificationReward(id: string) {
    return this.request(`/gamification/rewards/${id}/redeem`, { method: 'POST' });
  }

  async getGamificationXpRules() {
    return this.request('/gamification/xp-rules');
  }

  async claimGamificationAction(actionType: string, referenceId?: string) {
    return this.request('/gamification/claim-action', {
      method: 'POST',
      body: { action: actionType, referenceId },
    });
  }

  async getAdminPointsLeaderboard(params?: { search?: string; limit?: number }) {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.limit) q.set('limit', String(params.limit));
    const query = q.toString();
    return this.request(`/admin/points/leaderboard${query ? `?${query}` : ''}`);
  }

  async getAdminGamificationSettings() {
    return this.request('/admin/gamification/settings');
  }

  async updateAdminGamificationSettings(settings: Record<string, string>) {
    return this.request('/admin/gamification/settings', { method: 'PUT', body: settings });
  }

  async getInstructorGamificationSettings() {
    return this.request('/instructor/gamification/settings');
  }

  async updateInstructorGamificationSettings(settings: Record<string, string>) {
    return this.request('/instructor/gamification/settings', { method: 'PUT', body: settings });
  }

  async getAdminGamificationBadges() {
    return this.request('/admin/gamification/badges');
  }

  async createAdminGamificationBadge(data: Record<string, unknown>) {
    return this.request('/admin/gamification/badges', { method: 'POST', body: data });
  }

  async updateAdminGamificationBadge(id: string, data: Record<string, unknown>) {
    return this.request(`/admin/gamification/badges/${id}`, { method: 'PUT', body: data });
  }

  async deleteAdminGamificationBadge(id: string) {
    return this.request(`/admin/gamification/badges/${id}`, { method: 'DELETE' });
  }

  async getAdminGamificationChallenges() {
    return this.request('/admin/gamification/challenges');
  }

  async createAdminGamificationChallenge(data: Record<string, unknown>) {
    return this.request('/admin/gamification/challenges', { method: 'POST', body: data });
  }

  async updateAdminGamificationChallenge(id: string, data: Record<string, unknown>) {
    return this.request(`/admin/gamification/challenges/${id}`, { method: 'PUT', body: data });
  }

  async deleteAdminGamificationChallenge(id: string) {
    return this.request(`/admin/gamification/challenges/${id}`, { method: 'DELETE' });
  }

  async getAdminGamificationRewards() {
    return this.request('/admin/gamification/rewards');
  }

  async createAdminGamificationReward(data: Record<string, unknown>) {
    return this.request('/admin/gamification/rewards', { method: 'POST', body: data });
  }

  async updateAdminGamificationReward(id: string, data: Record<string, unknown>) {
    return this.request(`/admin/gamification/rewards/${id}`, { method: 'PUT', body: data });
  }

  async deleteAdminGamificationReward(id: string) {
    return this.request(`/admin/gamification/rewards/${id}`, { method: 'DELETE' });
  }

  async getAdminGamificationLeaderboard(params?: { period?: string; limit?: number }) {
    const q = new URLSearchParams();
    if (params?.period) q.set('period', params.period);
    if (params?.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return this.request(`/admin/gamification/leaderboard${qs ? `?${qs}` : ''}`);
  }

  async awardStudentPoints(userId: string, points: number, reason: string) {
    return this.request(`/admin/gamification/users/${userId}/points`, {
      method: 'POST',
      body: { points, reason },
    });
  }

  // Learning
  async completeLesson(lessonId: string) {
    return this.request(`/lessons/${lessonId}/complete`, { method: 'POST' });
  }

  async getLessonNotes(lessonId: string) {
    return this.request(`/lessons/${lessonId}/notes`);
  }

  async saveLessonNotes(lessonId: string, content: string) {
    return this.request(`/lessons/${lessonId}/notes`, {
      method: 'POST',
      body: { content },
    });
  }

  async getLessonQuiz(lessonId: string) {
    return this.request(`/lessons/${lessonId}/quiz`);
  }

  async getLessonQuizAttemptStatus(lessonId: string) {
    return this.request(`/lessons/${lessonId}/quiz/attempt-status`);
  }

  async finishLessonQuizAttempt(
    lessonId: string,
    scorePercent: number,
    extras?: {
      answers?: Record<string, string>;
      startedAt?: number | string | null;
      questionTimings?: Record<string, number>;
      correctCount?: number;
      totalQuestions?: number;
    },
  ) {
    return this.request(`/lessons/${lessonId}/quiz/finish`, {
      method: 'POST',
      body: {
        scorePercent,
        ...(extras?.answers ? { answers: extras.answers } : {}),
        ...(extras?.startedAt != null ? { startedAt: extras.startedAt } : {}),
        ...(extras?.questionTimings ? { questionTimings: extras.questionTimings } : {}),
        ...(extras?.correctCount != null ? { correctCount: extras.correctCount } : {}),
        ...(extras?.totalQuestions != null ? { totalQuestions: extras.totalQuestions } : {}),
      },
    });
  }

  async submitQuizAnswer(lessonId: string, quizId: string, answer: string) {
    return this.request(`/lessons/${lessonId}/quiz/submit`, {
      method: 'POST',
      body: { quizId, answer },
    });
  }

  async getPublicTests() {
    return this.request('/content/tests');
  }

  async getPublicTrainers() {
    return this.request('/content/trainers');
  }

  async getPublicTrainerBySlug(slug: string) {
    return this.request(`/content/trainers/${encodeURIComponent(slug)}`);
  }

  async getPublicTest(id: string) {
    return this.request(`/content/tests/${id}`);
  }

  async submitPublicTest(id: string, answers: Array<{ questionId: string; answer: string }>) {
    return this.request(`/content/tests/${id}/submit`, {
      method: 'POST',
      body: { answers },
    });
  }

  /** Watermarked lesson PDF bytes (same as download endpoint). */
  async fetchLessonWatermarkedPdfBlob(lessonId: string): Promise<Blob> {
    if (typeof window === 'undefined') throw new Error('Unavailable');
    const token = this.getToken();
    if (!token) throw new Error('Unauthorized');
    const res = await fetch(`${this.baseUrl}/lessons/${lessonId}/download-watermarked?kind=pdf`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Authorization': `Bearer ${token}`,
      },
    });
    if (!res.ok) throw new Error('Download failed');
    return res.blob();
  }

  async downloadLessonWatermarkedPdf(lessonId: string, filename?: string): Promise<void> {
    if (typeof window === 'undefined') return;
    const blob = await this.fetchLessonWatermarkedPdfBlob(lessonId);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `lesson-${lessonId}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async downloadLessonWatermarkedAttachment(
    lessonId: string,
    attachmentId: string,
    filename?: string
  ): Promise<void> {
    if (typeof window === 'undefined') return;
    const token = this.getToken();
    if (!token) throw new Error('Unauthorized');
    const res = await fetch(
      `${this.baseUrl}/lessons/${lessonId}/attachments/${attachmentId}/download-watermarked?kind=attachment`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Authorization': `Bearer ${token}`,
        },
      }
    );
    if (!res.ok) throw new Error('Download failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `attachment-${attachmentId}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Certificates
  async getMyCertificates() {
    return this.request('/certificates/my');
  }

  async verifyCertificate(certNo: string) {
    return this.request(`/certificates/verify/${certNo}`);
  }

  async downloadCertificate(id: string, filename?: string): Promise<void> {
    if (typeof window === 'undefined') return;
    const token = localStorage.getItem('lms_token');
    const res = await fetch(`${getApiBase()}/certificates/${id}/download`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Download failed');
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/pdf')) {
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || `certificate-${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else {
      const data = await res.json();
      const certNo = data?.data?.certificateNo ?? data?.certificateNo;
      if (certNo) window.open(`${window.location.origin}/verify-certificate/${certNo}`, '_blank');
      else throw new Error('Download failed');
    }
  }

  // Messages
  async getChatEnabled() {
    return this.request('/messages/chat-enabled');
  }

  async getEnrolledInstructors() {
    return this.request('/messages/enrolled-instructors');
  }

  async getEnrolledStudents() {
    return this.request('/messages/enrolled-students');
  }

  async getEnrolledStudentsParents() {
    return this.request('/messages/enrolled-students-parents');
  }

  async getInstructorEnrolledStudents() {
    return this.request('/instructor/enrolled-students');
  }

  async getInstructorEnrolledStudentsParents() {
    return this.request('/instructor/enrolled-students-parents');
  }

  async getConversations() {
    return this.request('/messages/conversations');
  }

  async getAdminConversations() {
    return this.request('/admin/messages/conversations');
  }

  async getAdminMessages(conversationId: string) {
    return this.request(`/admin/messages/conversations/${conversationId}/messages`);
  }

  async getMessages(conversationId: string) {
    return this.request(`/messages/conversations/${conversationId}/messages`);
  }

  async sendMessage(conversationId: string, content: string, attachmentUrl?: string, attachmentType?: 'image' | 'audio') {
    return this.request(`/messages/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: { content: content || '', attachmentUrl, attachmentType },
    });
  }

  async createConversation(userId: string, title?: string) {
    return this.request('/messages/conversations', {
      method: 'POST',
      body: { userId, title },
    });
  }

  async uploadMessageAttachment(file: File): Promise<{ url: string; attachmentType?: string }> {
    const form = new FormData();
    form.append('file', file);
    const res = await this.request('/messages/upload-attachment', {
      method: 'POST',
      body: form,
      isFormData: true,
      skipRedirectOnAuthFailure: true,
    });
    return (res as any).data;
  }

  // Communities
  async getCommunities() {
    return this.request('/messages/communities');
  }

  async createCommunity(title: string, memberIds: string[]) {
    return this.request('/messages/communities', {
      method: 'POST',
      body: { title, memberIds },
    });
  }

  async addCommunityMembers(communityId: string, memberIds: string[]) {
    return this.request(`/messages/communities/${communityId}/members`, {
      method: 'POST',
      body: { memberIds },
    });
  }

  async removeCommunityMember(communityId: string, userId: string) {
    return this.request(`/messages/communities/${communityId}/members/${userId}`, {
      method: 'DELETE',
    });
  }

  // Notifications
  async getNotifications(params?: { page?: number; limit?: number }) {
    const q = new URLSearchParams();
    if (params?.page) q.set('page', String(params.page));
    q.set('limit', String(params?.limit ?? 50));
    return this.request(`/notifications?${q.toString()}`);
  }

  async getUnreadCount() {
    return this.request('/notifications/unread-count');
  }

  async markNotificationRead(id: string) {
    return this.request(`/notifications/${id}/read`, { method: 'PUT' });
  }

  async markAllNotificationsRead() {
    return this.request('/notifications/read-all', { method: 'PUT' });
  }

  // Contact
  async sendContactMessage(data: { name: string; email: string; subject: string; message: string }) {
    return this.request('/messages/contact', {
      method: 'POST',
      body: data,
      skipAuth: true,
    });
  }

  // Enrollments
  async getMyEnrollments() {
    return this.request('/enrollments');
  }

  /** Student: live sessions tied to my enrollments (legacy path). */
  async getEnrollmentLiveSessions() {
    return this.request('/enrollments/live-sessions');
  }

  async enrollFree(courseId: string) {
    const id = typeof courseId === 'string' ? courseId.trim() : ''
    if (!id) return { success: false, message: 'Course ID is required' }
    return this.request('/enrollments', {
      method: 'POST',
      body: { courseId: id, source: 'free' },
    });
  }

  // Enrollment invitations (teacher/instructor invite students by email)
  async verifyEnrollmentToken(token: string) {
    return this.request<{ valid: boolean; enrollment?: any; error?: string }>(`/enrollments/verify/${token}`);
  }

  async enrollStudentByEmail(teacherId: string, data: { studentEmail: string; studentName: string; courses: { courseId: string; chapterIds?: string[] }[]; message?: string }) {
    const direct = await this.request(`/teachers/${teacherId}/students/enroll`, { method: 'POST', body: data, skipRedirectOnAuthFailure: true });
    if (direct?.success) return direct;
    return this.request(`/enrollments/teachers/${teacherId}/students/enroll`, { method: 'POST', body: data, skipRedirectOnAuthFailure: true });
  }

  async searchPlatformStudentsForTeacher(teacherId: string, params?: { search?: string; limit?: number }) {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.limit != null) q.set('limit', String(params.limit));
    return this.request(`/enrollments/teachers/${teacherId}/students/search?${q.toString()}`);
  }

  async downloadTeacherEnrollmentTemplate(teacherId: string): Promise<{ success: boolean; data?: Blob; message?: string }> {
    const token = this.getToken();
    if (!token) return { success: false, message: 'Unauthorized' };
    try {
      const res = await fetch(`${this.baseUrl}/enrollments/teachers/${teacherId}/students/enroll/template`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return { success: false, message: err.message || 'Failed to download template' };
      }
      return { success: true, data: await res.blob() };
    } catch (e) {
      return { success: false, message: e instanceof Error ? e.message : 'Failed to download template' };
    }
  }

  async uploadTeacherEnrollmentSheet(
    teacherId: string,
    file: File,
    defaultCourseIds?: string[]
  ): Promise<{ success: boolean; data?: any; message?: string }> {
    const formData = new FormData();
    formData.append('file', file);
    if (defaultCourseIds && defaultCourseIds.length > 0) {
      defaultCourseIds.forEach((id) => formData.append('defaultCourseIds[]', id));
    }
    return this.request(`/enrollments/teachers/${teacherId}/students/enroll/upload`, {
      method: 'POST',
      body: formData,
      isFormData: true,
      skipRedirectOnAuthFailure: true,
    });
  }

  async exportTeacherCourseStudents(
    teacherId: string,
    courseId: string
  ): Promise<{ success: boolean; data?: Blob; message?: string }> {
    const token = this.getToken();
    if (!token) return { success: false, message: 'Unauthorized' };
    try {
      const res = await fetch(`${this.baseUrl}/enrollments/teachers/${teacherId}/courses/${courseId}/enrolled-students/export`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return { success: false, message: err.message || 'Export failed' };
      }
      return { success: true, data: await res.blob() };
    } catch (e) {
      return { success: false, message: e instanceof Error ? e.message : 'Export failed' };
    }
  }

  async enrollStudentByEmailAsInstructor(instructorId: string, data: { studentEmail: string; studentName: string; courses: { courseId: string; chapterIds?: string[] }[]; message?: string }) {
    const direct = await this.request(`/instructors/${instructorId}/students/enroll`, { method: 'POST', body: data, skipRedirectOnAuthFailure: true });
    if (direct?.success) return direct;
    return this.request(`/enrollments/instructors/${instructorId}/students/enroll`, { method: 'POST', body: data, skipRedirectOnAuthFailure: true });
  }

  async getPendingEnrollmentInvitations() {
    const mounted = await this.request<{ success: boolean; count: number; enrollments: any[] }>('/enrollments/students/enrollments/pending');
    if (mounted?.success) return mounted;
    // Backward compatibility with deployments exposing top-level students routes
    const legacy = await this.request<{ success: boolean; count: number; enrollments: any[] }>('/students/enrollments/pending');
    return legacy?.success ? legacy : mounted;
  }

  async acceptEnrollmentInvitation(enrollmentId: string) {
    const mounted = await this.request(`/enrollments/students/enrollments/${enrollmentId}/accept`, { method: 'POST' });
    if (mounted?.success) return mounted;
    const legacy = await this.request(`/students/enrollments/${enrollmentId}/accept`, { method: 'POST' });
    return legacy?.success ? legacy : mounted;
  }

  async rejectEnrollmentInvitation(enrollmentId: string, reason?: string) {
    const mounted = await this.request(`/enrollments/students/enrollments/${enrollmentId}/reject`, { method: 'POST', body: { reason } });
    if (mounted?.success) return mounted;
    const legacy = await this.request(`/students/enrollments/${enrollmentId}/reject`, { method: 'POST', body: { reason } });
    return legacy?.success ? legacy : mounted;
  }

  async getSentEnrollmentInvitations() {
    return this.request<{ success: boolean; data?: { invitations: any[] } }>('/enrollments/invitations/sent');
  }

  // ==================== INSTRUCTOR ====================
  async getInstructorDashboardStats() {
    return this.request('/instructor/dashboard/stats');
  }

  async getInstructorRevenueMonthly() {
    return this.request('/instructor/dashboard/revenue-monthly');
  }

  async getInstructorRecentEnrollments() {
    return this.request('/instructor/dashboard/enrollments-recent');
  }

  async getInstructorTopCourses() {
    return this.request('/instructor/dashboard/top-courses');
  }

  async getInstructorCourses(params?: { page?: number; limit?: number }) {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (!params?.limit) query.set('limit', '100'); // Get all courses by default
    return this.request(`/instructor/courses?${query.toString()}`);
  }

  async getInstructorCourseChapters(courseId: string) {
    return this.request(`/instructor/courses/${courseId}/chapters`);
  }

  /** Instructor / teacher: ACTIVE enrollments for a course they may manage (permission-checked). */
  async getInstructorAttendanceEnrollments(courseId: string) {
    return this.request(`/instructor/attendance/courses/${courseId}/enrollments`);
  }

  async getInstructorEnrollmentAttendanceRecords(enrollmentId: string, month?: string) {
    const q = month ? `?month=${encodeURIComponent(month)}` : '';
    return this.request(`/instructor/attendance/enrollments/${enrollmentId}/records${q}`);
  }

  /** Flat attendance rows for one student in a course (matches admin shape for the report tab). */
  async getInstructorStudentAttendance(courseId: string, studentId: string) {
    const enrollments = await this.getInstructorAttendanceEnrollments(courseId);
    if (!enrollments?.success || !Array.isArray(enrollments.data)) {
      return enrollments as { success: boolean; data?: unknown[]; message?: string };
    }
    const enrollment = enrollments.data.find(
      (e: { userId?: string; user?: { id?: string } }) =>
        e.userId === studentId || e.user?.id === studentId
    ) as { id?: string } | undefined;
    if (!enrollment?.id) {
      return { success: true, data: [] as unknown[] };
    }
    const modern = await this.getInstructorEnrollmentAttendanceRecords(enrollment.id);
    if (!modern?.success) return modern;
    const pack = modern.data as { attendance?: unknown[] } | undefined;
    return {
      success: true,
      data: Array.isArray(pack?.attendance) ? pack.attendance : [],
    };
  }

  async syncInstructorCourseContent(
    courseId: string,
    chapters: Array<{
      id?: string;
      title: string;
      titleAr?: string;
      isPublished?: boolean;
      lessons: Array<{
        id?: string;
        title: string;
        titleAr?: string;
        description?: string;
        type?: string;
        duration?: number;
        isFree?: boolean;
        isPublished?: boolean;
        videoUrl?: string;
        content?: string;
      }>;
    }>,
    options?: { allowDeletes?: boolean }
  ) {
    return this.request(`/instructor/courses/${courseId}/content`, {
      method: 'POST',
      body: { chapters, allowDeletes: options?.allowDeletes !== false },
    });
  }

  async getInstructorStudents(params?: { search?: string; status?: string; courseId?: string }) {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.status) query.set('status', params.status);
    if (params?.courseId) query.set('courseId', params.courseId);
    return this.request(`/instructor/students?${query.toString()}`);
  }

  async getInstructorStudentsExport() {
    return this.request('/instructor/students/export');
  }

  async getInstructorRevenueSummary() {
    return this.request('/instructor/revenue/summary');
  }

  async getInstructorRevenueByCourse() {
    return this.request('/instructor/revenue/by-course');
  }

  async getInstructorWalletSummary() {
    return this.request('/instructor/wallet/summary');
  }

  async getInstructorPayouts(params?: { page?: number; limit?: number }) {
    const q = new URLSearchParams();
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    return this.request(`/instructor/payouts?${q.toString()}`);
  }

  async requestInstructorPayout(amount?: number) {
    return this.request('/instructor/payouts/request', { method: 'POST', body: amount ? { amount } : {} });
  }

  async getInstructorAnalyticsMetrics() {
    return this.request('/instructor/analytics/metrics');
  }

  async getInstructorAnalyticsEnrollments() {
    return this.request('/instructor/analytics/enrollments');
  }

  async getInstructorAnalyticsCourses() {
    return this.request('/instructor/analytics/courses');
  }

  async getInstructorPopularLessons() {
    return this.request('/instructor/analytics/lessons-popular');
  }

  async getInstructorReviews() {
    return this.request('/instructor/reviews');
  }

  async getInstructorReviewsSummary() {
    return this.request('/instructor/reviews/summary');
  }

  async replyToReview(reviewId: string, reply: string) {
    return this.request(`/instructor/reviews/${reviewId}/reply`, {
      method: 'POST',
      body: { reply },
    });
  }

  async getInstructorConversations() {
    return this.request('/instructor/conversations');
  }

  async getInstructorMessages(conversationId: string) {
    return this.request(`/instructor/conversations/${conversationId}/messages`);
  }

  async sendInstructorMessage(conversationId: string, content: string, attachmentUrl?: string, attachmentType?: 'image' | 'audio') {
    return this.request(`/instructor/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: { content: content || '', attachmentUrl, attachmentType },
    });
  }

  async getInstructorProfile() {
    return this.request('/instructor/profile');
  }

  async getInstructorCommissionSettings() {
    return this.request('/instructor/commission-settings');
  }

  async updateInstructorProfile(data: any) {
    return this.request('/instructor/profile', { method: 'PUT', body: data });
  }

  async updateInstructorPayment(data: any) {
    return this.request('/instructor/payment', { method: 'PUT', body: data });
  }

  async getInstructorNotificationSettings() {
    return this.request<{ email?: boolean; push?: boolean; inApp?: boolean; settings?: Record<string, boolean> }>('/instructor/notification-settings');
  }

  async updateInstructorNotificationSettings(data: { email?: boolean; push?: boolean; inApp?: boolean; settings?: Record<string, boolean> }) {
    return this.request('/instructor/notification-settings', { method: 'PUT', body: data });
  }

  async getInstructorAssignments(params?: { page?: number; limit?: number; courseId?: string }) {
    const q = new URLSearchParams();
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    if (params?.courseId) q.set('courseId', params.courseId);
    return this.request(`/instructor/assignments?${q.toString()}`);
  }

  async getInstructorLessonHomework(params?: { courseId?: string; lessonId?: string }) {
    const q = new URLSearchParams();
    if (params?.courseId) q.set('courseId', params.courseId);
    if (params?.lessonId) q.set('lessonId', params.lessonId);
    const qs = q.toString();
    return this.request(`/instructor/lesson-homework${qs ? `?${qs}` : ''}`);
  }

  async createInstructorAssignment(data: {
    title: string
    titleAr?: string
    description?: string
    courseId: string
    kind?: string
    opensAt?: string
    closesAt?: string
    dueDate?: string
    totalPoints?: number
    rewardPoints?: number
    answerFileUrl?: string | null
    questionBankItemIds?: string[]
    sourceTestId?: string
    maxAttempts?: number
    randomizeQuestions?: boolean
    randomizeOptions?: boolean
  }) {
    return this.request('/instructor/assignments', { method: 'POST', body: data });
  }

  async getInstructorAssignmentQuestions(assignmentId: string) {
    return this.request(`/instructor/assignments/${assignmentId}/questions`);
  }

  async addInstructorAssignmentQuestion(assignmentId: string, data: Record<string, unknown>) {
    return this.request(`/instructor/assignments/${assignmentId}/questions`, { method: 'POST', body: data });
  }

  async deleteInstructorAssignmentQuestion(assignmentId: string, questionId: string) {
    return this.request(`/instructor/assignments/${assignmentId}/questions/${questionId}`, { method: 'DELETE' });
  }

  async cancelEnrollmentById(enrollmentId: string) {
    return this.request(`/instructor/enrollments/${enrollmentId}/cancel`, { method: 'PUT' });
  }

  async getInstructorAssignment(id: string) {
    return this.request(`/instructor/assignments/${id}`);
  }

  async updateInstructorAssignment(id: string, data: any) {
    return this.request(`/instructor/assignments/${id}`, { method: 'PUT', body: data });
  }

  async deleteInstructorAssignment(id: string) {
    return this.request(`/instructor/assignments/${id}`, { method: 'DELETE' });
  }

  async gradeInstructorAssignmentSubmission(assignmentId: string, studentId: string, data: { grade?: number; feedback?: string }) {
    return this.request(`/instructor/assignments/${assignmentId}/submissions/${studentId}/grade`, { method: 'POST', body: data });
  }

  // ==================== TEACHER ====================
  async getTeacherDashboardStats() {
    return this.request('/teacher/dashboard/stats');
  }

  async getTeacherScheduleToday() {
    return this.request('/teacher/dashboard/schedule');
  }

  async getTeacherRecentSubmissions() {
    return this.request('/teacher/dashboard/recent-submissions');
  }

  async getTeacherClasses(params?: { page?: number; limit?: number }) {
    const q = new URLSearchParams();
    q.set('limit', String(params?.limit ?? 100));
    if (params?.page) q.set('page', String(params.page));
    return this.request(`/teacher/classes?${q.toString()}`);
  }

  async getTeacherAssignedCourses() {
    return this.request('/teacher/attendance/courses');
  }

  async getCourseChapters(courseId: string) {
    return this.request(`/courses/${courseId}/chapters`);
  }

  async createTeacherClass(data: any) {
    return this.request('/teacher/classes', { method: 'POST', body: data });
  }

  async getTeacherClass(id: string) {
    return this.request(`/teacher/classes/${id}`);
  }

  async addStudentToTeacherClass(classId: string, studentId: string) {
    return this.request(`/teacher/classes/${classId}/students`, { method: 'POST', body: { studentId } });
  }

  async removeStudentFromTeacherClass(classId: string, studentId: string) {
    return this.request(`/teacher/classes/${classId}/students/${studentId}`, { method: 'DELETE' });
  }

  async getTeacherStudents(params?: { search?: string; classId?: string }) {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.classId) query.set('classId', params.classId);
    return this.request(`/teacher/students?${query.toString()}`);
  }

  async getTeacherAssignments(params?: { courseId?: string }) {
    const q = new URLSearchParams();
    if (params?.courseId) q.set('courseId', params.courseId);
    return this.request(`/teacher/assignments?${q.toString()}`);
  }

  async getTeacherAssignmentSubmissionStats(params?: { courseId?: string }) {
    const q = new URLSearchParams();
    if (params?.courseId) q.set('courseId', params.courseId);
    const suffix = q.toString() ? `?${q.toString()}` : '';
    return this.request(`/teacher/assignments/submission-stats${suffix}`);
  }

  async getTeacherAssignment(id: string) {
    return this.request(`/teacher/assignments/${id}`);
  }

  async updateTeacherAssignment(id: string, data: any) {
    return this.request(`/teacher/assignments/${id}`, { method: 'PUT', body: data });
  }

  async deleteTeacherAssignment(id: string) {
    return this.request(`/teacher/assignments/${id}`, { method: 'DELETE' });
  }

  // ==================== STUDENT ASSIGNMENTS ====================
  async getStudentAssignments(params?: { page?: number; limit?: number; type?: string; courseId?: string; classId?: string }) {
    const q = new URLSearchParams();
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    if (params?.type) q.set('type', params.type);
    if (params?.courseId) q.set('courseId', params.courseId);
    if (params?.classId) q.set('classId', params.classId);
    return this.request(`/assignments/student?${q.toString()}`);
  }

  async getStudentAssignmentFilters() {
    return this.request('/assignments/student/filters');
  }

  async submitCourseAssignment(assignmentId: string, data: {
    content?: string;
    fileUrl?: string;
    answers?: Record<string, string>;
    startedAt?: string;
  }) {
    return this.request(`/assignments/course/${assignmentId}/submit`, { method: 'POST', body: data });
  }

  async submitTeacherAssignment(assignmentId: string, data: { content?: string; fileUrl?: string }) {
    return this.request(`/assignments/teacher/${assignmentId}/submit`, { method: 'POST', body: data });
  }

  async createTeacherAssignment(data: {
    title: string;
    courseId: string;
    chapterId?: string | null;
    lessonId?: string | null;
    dueDate?: string;
    totalPoints?: number;
    description?: string;
  }) {
    const courseId = String(data?.courseId ?? '').trim();
    if (!courseId) {
      return {
        success: false,
        message: 'courseId is required',
        errors: [{ field: 'courseId', message: 'Required' }],
      };
    }
    const body: Record<string, unknown> = {
      title: String(data.title ?? '').trim(),
      courseId,
    };
    if (data.description != null && String(data.description).trim() !== '') {
      body.description = String(data.description).trim();
    }
    if (data.dueDate != null && String(data.dueDate).trim() !== '') {
      body.dueDate = String(data.dueDate).trim();
    }
    if (data.totalPoints != null && !Number.isNaN(Number(data.totalPoints))) {
      body.totalPoints = Number(data.totalPoints);
    }
    if (data.chapterId != null && String(data.chapterId).trim() !== '') {
      body.chapterId = String(data.chapterId).trim();
    }
    if (data.lessonId != null && String(data.lessonId).trim() !== '') {
      body.lessonId = String(data.lessonId).trim();
    }
    // Never send legacy classId — old servers mis-validate; new API uses courseId only.
    return this.request('/teacher/assignments', { method: 'POST', body });
  }

  async getTeacherExams() {
    return this.request('/teacher/exams');
  }

  async createTeacherExam(data: any) {
    return this.request('/teacher/exams', { method: 'POST', body: data });
  }

  async getTeacherSchedule() {
    return this.request('/teacher/schedule');
  }

  async getTeacherProfile() {
    return this.request('/teacher/profile');
  }

  async getTeacherCommissionSettings() {
    return this.request('/teacher/commission-settings');
  }

  async updateTeacherProfile(data: any) {
    return this.request('/teacher/profile', { method: 'PUT', body: data });
  }

  async getTeacherNotificationSettings() {
    return this.request<{ email?: boolean; push?: boolean; inApp?: boolean; settings?: Record<string, boolean> }>('/teacher/notification-settings');
  }

  async updateTeacherNotificationSettings(data: { email?: boolean; push?: boolean; inApp?: boolean; settings?: Record<string, boolean> }) {
    return this.request('/teacher/notification-settings', { method: 'PUT', body: data, skipRedirectOnAuthFailure: true });
  }

  async getTeacherAttendanceForStudent(classStudentId: string) {
    return this.request(`/teacher/attendance/${classStudentId}`);
  }

  async getCourseAttendanceStudents(courseId: string) {
    return this.request(`/attendance/course/${courseId}/students`);
  }

  async markCourseAttendanceBulk(data: {
    lesson_id: string;
    course_id: string;
    section_id?: string;
    students: Array<{ student_id: string; status: string; student_type?: string; notes?: string }>;
  }) {
    return this.request('/attendance/mark', { method: 'POST', body: data });
  }

  async registerAttendanceByCode(data: { session_code: string; device_fingerprint?: string }) {
    return this.request('/attendance/register', { method: 'POST', body: data });
  }

  async registerAttendanceByStudentCode(data: {
    student_code: string;
    course_id?: string;
    class_id?: string;
    lesson_id?: string;
    chapter_id?: string;
    status?: string;
  }) {
    return this.request('/attendance/register/manual', { method: 'POST', body: data });
  }

  async createAttendanceSession(data: { lesson_id: string; duration?: number }) {
    return this.request('/attendance/session/create', { method: 'POST', body: data });
  }

  /** Student: all LMS attendance rows (optional course/chapter filter). */
  async getAttendanceMyRecords(params?: { course_id?: string; chapter_id?: string }) {
    const q = new URLSearchParams();
    if (params?.course_id) q.set('course_id', params.course_id);
    if (params?.chapter_id) q.set('chapter_id', params.chapter_id);
    const qs = q.toString() ? `?${q.toString()}` : '';
    let res = await this.request(`/attendance/me/all${qs}`);
    if (!res.success && res.message === 'Route not found') {
      res = await this.request(`/attendance/records/me${qs}`);
    }
    if (!res.success && res.message === 'Route not found') {
      return { success: true, data: { attendance: [] as unknown[] } };
    }
    return res;
  }

  /** Teacher / Instructor: LMS attendance for courses they teach. */
  async getAttendanceTeachingRecords(params?: {
    course_id?: string;
    chapter_id?: string;
    lesson_id?: string;
    student_id?: string;
  }) {
    const q = new URLSearchParams();
    if (params?.course_id) q.set('course_id', params.course_id);
    if (params?.chapter_id) q.set('chapter_id', params.chapter_id);
    if (params?.lesson_id) q.set('lesson_id', params.lesson_id);
    if (params?.student_id) q.set('student_id', params.student_id);
    const s = q.toString();
    return this.request(`/attendance/records/teaching${s ? `?${s}` : ''}`);
  }

  async getTeacherAttendanceForUser(studentId: string) {
    return this.request(`/teacher/attendance/user/${studentId}`);
  }

  async recordTeacherAttendance(data: { classStudentId: string; date: string; status?: string }) {
    return this.request('/teacher/attendance', { method: 'POST', body: data });
  }

  async recordTeacherAttendanceForUser(data: { studentId: string; date: string; status?: string }) {
    return this.request('/teacher/attendance/user', { method: 'POST', body: data });
  }

  // ==================== PARENT ====================
  async getParentChildren(withStats?: boolean) {
    const q = withStats ? '?withStats=true' : '';
    return this.request('/parent/children' + q);
  }

  async linkChild(data: { email?: string; code?: string; categoryId?: string }) {
    return this.request('/parent/children/link', { method: 'POST', body: data });
  }

  async getParentChildPendingEnrollments(childId: string) {
    return this.request(`/parent/children/${childId}/enrollments/pending`);
  }

  async getChildProgress(childId: string) {
    return this.request(`/parent/children/${childId}/progress`);
  }

  async getChildGrades(childId: string) {
    return this.request(`/parent/children/${childId}/grades`);
  }

  async getChildAttendance(childId: string, month?: string) {
    const query = month ? `?month=${month}` : '';
    return this.request(`/parent/children/${childId}/attendance${query}`);
  }

  async getChildAchievements(childId: string) {
    return this.request(`/parent/children/${childId}/achievements`);
  }

  async getChildCompletedLessons(childId: string, limit?: number) {
    const q = limit ? `?limit=${limit}` : '';
    return this.request(`/parent/children/${childId}/completed-lessons${q}`);
  }

  async getChildWeeklyStudyTime(childId: string) {
    return this.request(`/parent/children/${childId}/weekly-study-time`);
  }

  async getChildFullReport(childId: string) {
    return this.request(`/parent/children/${childId}/report`);
  }

  async exportParentChildReport(
    childId: string,
    type: 'progress' | 'attendance' | 'grades' | 'summary'
  ): Promise<{ success: boolean; message?: string }> {
    const token = this.getToken();
    if (!token) return { success: false, message: 'Unauthorized' };
    try {
      const res = await fetchWithTimeout(
        `${this.baseUrl}/parent/children/${childId}/reports/${type}`,
        { headers: { Authorization: `Bearer ${token}` }, timeout: 60000 }
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return { success: false, message: (err as { message?: string }).message || 'Export failed' };
      }
      const blob = await res.blob();
      const disposition = res.headers.get('Content-Disposition') || '';
      const match = disposition.match(/filename="?([^";]+)"?/);
      const filename = match?.[1] || `${type}-${childId}.csv`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      return { success: true };
    } catch (e) {
      return { success: false, message: e instanceof Error ? e.message : 'Export failed' };
    }
  }

  async getParentDashboardStats() {
    return this.request('/parent/dashboard/stats');
  }

  async getParentRecentActivity() {
    return this.request('/parent/activity/recent');
  }

  async getParentUpcomingEvents() {
    return this.request('/parent/events/upcoming');
  }

  async getParentConversations() {
    return this.request('/parent/conversations');
  }

  async getParentChildrenInstructors() {
    return this.request('/parent/children/instructors');
  }

  async createParentConversation(instructorId: string, childId?: string) {
    return this.request('/parent/conversations/create', {
      method: 'POST',
      body: { instructorId, childId },
    });
  }

  async getParentConversationMessages(conversationId: string) {
    return this.request(`/parent/conversations/${conversationId}/messages`);
  }

  async sendParentMessage(conversationId: string, content: string) {
    return this.request(`/parent/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: { content },
    });
  }

  async getParentProfile() {
    return this.request('/parent/profile');
  }

  async updateParentProfile(data: { name?: string; phone?: string; city?: string; country?: string; relationship?: string; address?: string }) {
    return this.request('/parent/profile', { method: 'PUT', body: data });
  }

  async getParentNotificationSettings() {
    return this.request<{ email?: boolean; push?: boolean; inApp?: boolean; settings?: Record<string, boolean> }>('/notifications/settings');
  }

  async updateParentNotificationSettings(data: { email?: boolean; push?: boolean; inApp?: boolean; settings?: Record<string, boolean> }) {
    return this.request('/parent/notification-settings', { method: 'PUT', body: data });
  }

  // ==================== ADMIN ====================
  async getAdminDashboardStats() {
    return this.request('/admin/dashboard/stats');
  }

  async getAdminAccessEndingSoon(params?: { page?: number; limit?: number }) {
    const q = new URLSearchParams();
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return this.request(`/admin/dashboard/access-ending-soon${qs ? `?${qs}` : ''}`);
  }

  async getAdminRevenue() {
    return this.request('/admin/dashboard/revenue');
  }

  async getAdminUserGrowth() {
    return this.request('/admin/dashboard/user-growth');
  }

  async getAdminTopCourses() {
    return this.request('/admin/dashboard/top-courses');
  }

  async getAdminRecentActivity() {
    return this.request('/admin/dashboard/recent-activity');
  }

  async getAdminEnrollmentsByCourse(limit = 6) {
    return this.request(`/admin/dashboard/enrollments-by-course?limit=${limit}`);
  }

  async getAdminEnrollmentsByCategory(limit = 6) {
    return this.request(`/admin/dashboard/enrollments-by-category?limit=${limit}`);
  }

  async getAdminStudentsProgress(params?: { search?: string; limit?: number; page?: number }) {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.limit != null) q.set('limit', String(params.limit));
    if (params?.page != null) q.set('page', String(params.page));
    const qs = q.toString();
    return this.request(`/admin/students-progress${qs ? `?${qs}` : ''}`);
  }

  async getAdminStudentProgressDetail(id: string) {
    return this.request(`/admin/students-progress/${id}`);
  }

  // ==================== STUDENT REPORT (admin / teacher / instructor) ====================
  /** Full aggregated report for one student: grades, videos watched, homework, exam entry, attendance. */
  async getStudentReport(studentId: string) {
    return this.request(`/student-report/${studentId}`);
  }

  async getStudentReportAttendance(studentId: string) {
    return this.request(`/student-report/${studentId}/attendance`);
  }

  /** Manually record (upsert) per-lesson attendance for a student. */
  async recordStudentAttendance(
    studentId: string,
    data: { lessonId: string; status: 'present' | 'absent' | 'late' | 'excused'; date?: string; notes?: string }
  ) {
    return this.request(`/student-report/${studentId}/attendance`, { method: 'POST', body: data });
  }

  async deleteStudentAttendance(studentId: string, recordId: string) {
    return this.request(`/student-report/${studentId}/attendance/${recordId}`, { method: 'DELETE' });
  }

  async getAdminAssessmentResults(params?: {
    page?: number;
    limit?: number;
    type?: string;
    search?: string;
    courseId?: string;
    studentId?: string;
    includeAnswers?: boolean | number | string;
  }) {
    const q = new URLSearchParams();
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    if (params?.type) q.set('type', params.type);
    if (params?.search) q.set('search', params.search);
    if (params?.courseId) q.set('courseId', params.courseId);
    if (params?.studentId) q.set('studentId', params.studentId);
    if (params?.includeAnswers != null && params.includeAnswers !== false && params.includeAnswers !== 0 && params.includeAnswers !== '0') {
      q.set('includeAnswers', '1');
    }
    const qs = q.toString();
    return this.request(`/admin/assessment-results${qs ? `?${qs}` : ''}`);
  }

  async getAdminAssessmentAnalysisCatalog(params?: { search?: string }) {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    const qs = q.toString();
    return this.request(`/admin/assessment-results/analysis-catalog${qs ? `?${qs}` : ''}`);
  }

  async getAdminAssessmentQuestionAnalysis(params: { referenceType: string; referenceId: string }) {
    const q = new URLSearchParams();
    q.set('referenceType', params.referenceType);
    q.set('referenceId', params.referenceId);
    return this.request(`/admin/assessment-results/question-analysis?${q.toString()}`);
  }

  async getAdminAssignments(params?: { page?: number; limit?: number; type?: string; courseId?: string; classId?: string; creatorId?: string; teacherId?: string; instructorId?: string }) {
    const q = new URLSearchParams();
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    if (params?.type) q.set('type', params.type);
    if (params?.courseId) q.set('courseId', params.courseId);
    if (params?.classId) q.set('classId', params.classId);
    if (params?.creatorId) q.set('creatorId', params.creatorId);
    if (params?.teacherId) q.set('teacherId', params.teacherId);
    if (params?.instructorId) q.set('instructorId', params.instructorId);
    return this.request(`/admin/assignments?${q.toString()}`);
  }

  async updateAdminCourseAssignment(id: string, data: Record<string, unknown>) {
    return this.request(`/admin/assignments/course/${id}`, { method: 'PUT', body: data });
  }

  async createAdminCourseAssignment(data: Record<string, unknown>) {
    return this.request('/admin/assignments/course', { method: 'POST', body: data });
  }

  async deleteAdminCourseAssignment(id: string) {
    return this.request(`/admin/assignments/course/${id}`, { method: 'DELETE' });
  }

  async getAdminCourseAssignmentAssignees(id: string) {
    return this.request(`/admin/assignments/course/${id}/assignees`);
  }

  async setAdminCourseAssignmentAssignees(id: string, data: { studentIds: string[]; assignedOnly: boolean }) {
    return this.request(`/admin/assignments/course/${id}/assignees`, { method: 'PUT', body: data });
  }

  async setAdminCourseAssignmentRewardPoints(id: string, rewardPoints: number) {
    return this.request(`/admin/assignments/course/${id}/reward-points`, { method: 'PUT', body: { rewardPoints } });
  }

  async getAdminCourseAssignmentQuestions(assignmentId: string) {
    return this.request(`/admin/assignments/course/${assignmentId}/questions`);
  }

  async addAdminCourseAssignmentQuestion(assignmentId: string, data: Record<string, unknown>) {
    return this.request(`/admin/assignments/course/${assignmentId}/questions`, { method: 'POST', body: data });
  }

  async deleteAdminCourseAssignmentQuestion(assignmentId: string, questionId: string) {
    return this.request(`/admin/assignments/course/${assignmentId}/questions/${questionId}`, { method: 'DELETE' });
  }

  async getAdminAssignment(id: string, type: 'teacher' | 'instructor') {
    return this.request(`/admin/assignments/${id}?type=${type}`);
  }

  async getAdminLessonHomework(params?: { courseId?: string; lessonId?: string }) {
    const q = new URLSearchParams();
    if (params?.courseId) q.set('courseId', params.courseId);
    if (params?.lessonId) q.set('lessonId', params.lessonId);
    const qs = q.toString();
    return this.request(`/admin/lesson-homework${qs ? `?${qs}` : ''}`);
  }

  async getAdminAssignmentFilters() {
    return this.request('/admin/assignments/filters');
  }

  async getAdminUsersStats() {
    return this.request('/admin/users/stats');
  }

  async getAdminUserDetail(id: string) {
    return this.request(`/admin/users/${id}`);
  }

  async getAdminUsers(params?: { page?: number; search?: string; role?: string; status?: string; limit?: number }) {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.search) query.set('search', params.search);
    if (params?.role) query.set('role', (params.role || '').toUpperCase());
    if (params?.status) query.set('status', (params.status || '').toUpperCase());
    if (params?.limit) query.set('limit', String(params.limit));
    return this.request(`/admin/users?${query.toString()}`);
  }

  async createAdminUser(data: any) {
    const body = data && typeof data === 'object' ? { ...data } : data;
    if (body && typeof body === 'object' && typeof body.role === 'string') {
      body.role = body.role.trim().toUpperCase();
    }
    return this.request('/admin/users', { method: 'POST', body });
  }

  async updateAdminUser(id: string, data: any) {
    const body = data && typeof data === 'object' ? { ...data } : data;
    if (body && typeof body === 'object' && typeof body.role === 'string') {
      body.role = body.role.trim().toUpperCase();
    }
    return this.request(`/admin/users/${id}`, { method: 'PUT', body });
  }

  async deleteAdminUser(id: string) {
    return this.request(`/admin/users/${id}`, { method: 'DELETE' });
  }

  async resetUserPassword(id: string, newPassword: string) {
    return this.request(`/admin/users/${id}/reset-password`, { method: 'POST', body: { newPassword } });
  }

  async updateUserStatus(id: string, status: string) {
    const normalized = String(status || "").trim().toUpperCase()
    return this.request(`/admin/users/${id}/status`, { method: 'PUT', body: { status: normalized } });
  }

  async getAdminStudents(params?: { search?: string; status?: string; limit?: number }) {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.status) query.set('status', params.status);
    query.set('limit', String(params?.limit ?? 500));
    return this.request(`/admin/students?${query.toString()}`);
  }

  async getAdminInstructors() {
    return this.request('/admin/instructors');
  }

  async getPendingInstructors() {
    return this.request('/admin/instructors/pending');
  }

  async approveInstructor(id: string) {
    return this.request(`/admin/instructors/${id}/approve`, { method: 'POST' });
  }

  async rejectInstructor(id: string) {
    return this.request(`/admin/instructors/${id}/reject`, { method: 'POST' });
  }

  async getPendingTeachers() {
    return this.request('/admin/teachers/pending');
  }

  async approveTeacher(id: string) {
    return this.request(`/admin/teachers/${id}/approve`, { method: 'POST' });
  }

  async rejectTeacher(id: string) {
    return this.request(`/admin/teachers/${id}/reject`, { method: 'POST' });
  }

  async getAdminInstructorApplications(params?: { status?: string; search?: string; page?: number; limit?: number }) {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.search) q.set('search', params.search);
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return this.request(`/admin/instructor-applications${qs ? `?${qs}` : ''}`);
  }

  async updateAdminInstructorApplicationStatus(id: string, status: string) {
    return this.request(`/admin/instructor-applications/${id}/status`, {
      method: 'PUT',
      body: { status },
    });
  }

  async setRevenueShare(id: string, revenueShare: number) {
    return this.request(`/admin/instructors/${id}/revenue-share`, {
      method: 'PUT',
      body: { revenueShare },
    });
  }

  async setUserCommissionConfig(userId: string, config: { type: string; percentage?: number; amountPerStudent?: number; tiers?: Array<{ from: number; to: number | null; amount: number }> }) {
    return this.request(`/admin/users/${userId}/commission-config`, {
      method: 'PUT',
      body: config,
    });
  }

  async getAdminParents() {
    return this.request('/admin/parents');
  }

  async linkParentStudent(parentId: string, studentId: string) {
    return this.request(`/admin/parents/${parentId}/link-student/${studentId}`, { method: 'POST' });
  }

  async getAdminCourses(params?: { search?: string; status?: string; limit?: number }) {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.status) query.set('status', params.status);
    if (params?.limit != null) query.set('limit', String(params.limit));
    return this.request(`/admin/courses?${query.toString()}`);
  }

  async getAdminCourseChapters(courseId: string) {
    return this.request(`/admin/courses/${courseId}/chapters`);
  }

  async getAdminCourseEnrolledStudents(courseId: string) {
    return this.request(`/admin/courses/${courseId}/enrolled-students`);
  }

  async getCourseAnalytics(courseId: string) {
    return this.request<{
      course: { id: string; title: string; titleAr?: string; thumbnail?: string; category?: string; instructor?: string; hours?: number };
      stats: { revenue: number; students: number; completionRate: number; lessonsCount: number; quizzesCount: number; rating: number; reviewsCount: number };
      monthlyData: { month: string; monthAr: string; revenue: number; students: number }[];
      students: { id: string; name: string; email: string; progress: number; date: string }[];
    }>(`/admin/courses/${courseId}/analytics`);
  }

  async syncCourseContent(
    courseId: string,
    chapters: Array<{
      id?: string;
      title: string;
      titleAr?: string;
      isPublished?: boolean;
      lessons: Array<{
        id?: string;
        title: string;
        titleAr?: string;
        description?: string;
        type?: string;
        duration?: number;
        isFree?: boolean;
        isPublished?: boolean;
        videoUrl?: string;
        content?: string;
        attachments?: Array<{ id?: string; name: string; url: string; type: string }>;
      }>;
    }>,
    options?: { allowDeletes?: boolean }
  ) {
    return this.request(`/admin/courses/${courseId}/content`, {
      method: 'POST',
      body: { chapters, allowDeletes: options?.allowDeletes !== false },
    });
  }

  async updateCourseStatus(id: string, status: string) {
    return this.request(`/admin/courses/${id}/status`, { method: 'PUT', body: { status } });
  }

  async updateAdminCourse(id: string, data: Partial<{ title: string; titleAr: string; description: string; thumbnail: string; category: string; level: string; price: number; status: string; featured: boolean; certificateTemplateId: string | null }>) {
    return this.request(`/admin/courses/${id}`, { method: 'PUT', body: data });
  }

  async getAdminEnrollments(params?: { search?: string; status?: string }) {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.status) query.set('status', params.status);
    return this.request(`/admin/enrollments?${query.toString()}`);
  }

  async getAdminEnrollmentInvitations(params?: { page?: number; limit?: number }) {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    return this.request(`/enrollments/admin/invitations?${query.toString()}`);
  }

  async manualEnroll(userId: string, courseId: string) {
    return this.request('/admin/enrollments', {
      method: 'POST',
      body: { userId, courseId },
    });
  }

  async assignEnrollment(studentId: string, courseId: string) {
    return this.request('/enrollments/assign', {
      method: 'POST',
      body: { studentId, courseId },
    });
  }

  async assignEnrollmentByEmail(email: string, courseId: string) {
    return this.request('/enrollments/assign', {
      method: 'POST',
      body: { email, courseId },
    });
  }

  async getPendingCourseEnrollmentRequests() {
    return this.request('/enrollments/pending-course-requests');
  }

  async approveCourseEnrollmentRequest(id: string) {
    return this.request(`/enrollments/pending-course-requests/${id}/approve`, {
      method: 'POST',
    });
  }

  async rejectCourseEnrollmentRequest(id: string, notes?: string) {
    return this.request(`/enrollments/pending-course-requests/${id}/reject`, {
      method: 'POST',
      body: notes ? { notes } : undefined,
    });
  }

  async cancelEnrollment(id: string) {
    return this.request(`/admin/enrollments/${id}/cancel`, { method: 'PUT' });
  }

  async getAdminSettings(group?: string) {
    const endpoint = group ? `/admin/settings/${group}` : '/admin/settings';
    return this.request(endpoint);
  }

  async getAdminBannerSettings() {
    const normalize = (row: Record<string, unknown>) => ({
      success: true as const,
      data: {
        heroBannerPrice: Number(row.heroBannerPrice ?? row.hero_banner_price ?? 0),
        featuredCoursePrice: Number(row.featuredCoursePrice ?? row.featured_course_price ?? 0),
        vodafoneCashNumber: String(row.vodafoneCashNumber ?? row.vodafone_cash_number ?? ''),
        instapayNumber: String(row.instapayNumber ?? row.instapay_number ?? ''),
        maxHeroSlots: Number(row.maxHeroSlots ?? row.max_hero_slots ?? 5),
        maxFeaturedSlots: Number(row.maxFeaturedSlots ?? row.max_featured_slots ?? 6),
      },
    });

    // Canonical: BannerSetting row via banners module (not platform Setting groups — "banners" is not a SETTING_GROUPS key).
    const primary = await this.request('/banners/admin/settings');
    const row = (primary as { data?: Record<string, unknown> }).data;
    if (primary.success && row && typeof row === 'object' && !Array.isArray(row)) {
      return normalize(row as Record<string, unknown>);
    }

    const fallback = await this.request('/admin/settings/banners');
    if (!fallback.success) return fallback;

    const settingsObj = ((fallback as { data?: Record<string, unknown> }).data ?? fallback) as Record<string, unknown>;
    return normalize(settingsObj);
  }

  async updateAdminBannerSettings(data: any) {
    const body: Record<string, unknown> = { ...data };
    for (const k of Object.keys(body)) {
      if (body[k] === null || body[k] === undefined) delete body[k];
    }
    const primary = await this.request('/banners/admin/settings', { method: 'PUT', body });
    if (primary.success) return primary;
    if ((primary as { message?: string }).message === 'Route not found') {
      return this.request('/admin/settings/banners', { method: 'PUT', body: { settings: body } });
    }
    return primary;
  }

  async getAdminBannerRequests(params?: { status?: string; bannerType?: string; page?: number; limit?: number }) {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.bannerType) q.set('bannerType', params.bannerType);
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    const res = await this.request(`/banners/admin/requests?${q.toString()}`);
    if (res.success || res.message !== 'Route not found') return res;
    // Compatibility fallback: older backends have no banner requests support.
    return { success: true, data: [] };
  }

  async getAdminBannerPendingCount() {
    const res = await this.request('/banners/admin/requests/pending-count');
    if (res.success || res.message !== 'Route not found') return res;
    return { success: true, data: { count: 0 } };
  }

  async approveAdminBannerRequest(
    id: string,
    options?: { expiresAt?: string; slot?: number; bannerImageFile?: File | null }
  ) {
    // Multipart only when uploading a new image; otherwise JSON so Authorization survives all proxies/CDNs.
    if (options?.bannerImageFile) {
      const formData = new FormData();
      if (options?.expiresAt) formData.append('expiresAt', options.expiresAt);
      if (options?.slot != null) formData.append('slot', String(options.slot));
      formData.append('bannerImage', options.bannerImageFile);

      const res = await this.request(`/banners/admin/requests/${id}/approve`, {
        method: 'POST',
        body: formData,
        isFormData: true,
        skipRedirectOnAuthFailure: true,
      });
      if (res.success || res.message !== 'Route not found') return res;
      return { success: true, data: null, message: 'Banner requests endpoint is not available on this backend yet.' };
    }

    const body: Record<string, unknown> = {};
    if (options?.expiresAt) body.expiresAt = options.expiresAt;
    if (options?.slot != null) body.slot = options.slot;

    const res = await this.request(`/banners/admin/requests/${id}/approve`, {
      method: 'POST',
      body,
      skipRedirectOnAuthFailure: true,
    });
    if (res.success || res.message !== 'Route not found') return res;
    return { success: true, data: null, message: 'Banner requests endpoint is not available on this backend yet.' };
  }

  async rejectAdminBannerRequest(id: string, adminNotes?: string) {
    const res = await this.request(`/banners/admin/requests/${id}/reject`, { method: 'POST', body: adminNotes ? { adminNotes } : {} });
    if (res.success || res.message !== 'Route not found') return res;
    // Graceful no-op on older backend builds that don't include banner request workflows.
    return { success: true, data: null, message: 'Banner requests endpoint is not available on this backend yet.' };
  }

  async updateAdminSettings(group: string, data: Record<string, string>) {
    return this.request(`/admin/settings/${group}`, { method: 'PUT', body: { settings: data } });
  }

  async getTeamsIntegrationStatus() {
    return this.request('/admin/integrations/teams/status');
  }

  async connectTeamsIntegration() {
    return this.request('/admin/integrations/teams/connect');
  }

  async disconnectTeamsIntegration() {
    return this.request('/admin/integrations/teams/disconnect', { method: 'POST' });
  }

  async getAdminPermissions(module?: string) {
    const q = module ? `?module=${encodeURIComponent(module)}` : '';
    return this.request(`/admin/permissions${q}`);
  }

  async getAdminRoles() {
    return this.request('/admin/roles');
  }

  async getAdminContent(type?: string) {
    const query = type ? `?type=${type}` : '';
    return this.request(`/admin/content${query}`);
  }

  async createAdminContent(data: any) {
    return this.request('/admin/content', { method: 'POST', body: data });
  }

  async updateAdminContent(id: string, data: any) {
    return this.request(`/admin/content/${id}`, { method: 'PUT', body: data });
  }

  async deleteAdminContent(id: string) {
    return this.request(`/admin/content/${id}`, { method: 'DELETE' });
  }

  async getPublicContentPage(slug: string) {
    return this.request(`/content/pages/${encodeURIComponent(slug)}`);
  }

  /** Alias used by landing pages and TMC Edu contact CMS fetch. */
  async getPublicPageBySlug(slug: string) {
    return this.getPublicContentPage(slug);
  }

  async getAdminFiles(params?: { type?: string; search?: string; limit?: number }) {
    const query = new URLSearchParams();
    if (params?.type) query.set('type', params.type);
    if (params?.search) query.set('search', params.search);
    if (params?.limit != null) query.set('limit', String(params.limit));
    return this.request(`/admin/files?${query.toString()}`);
  }

  async getStorageStats() {
    return this.request('/admin/files/storage-stats');
  }

  async deleteAdminFile(id: string) {
    return this.request(`/admin/files/${id}`, { method: 'DELETE' });
  }

  /** Admin library file: PDF / image / video / text — server watermarks then streams download. */
  async downloadAdminFileWatermarked(fileId: string, filename?: string): Promise<void> {
    if (typeof window === 'undefined') return;
    const token = this.getToken();
    if (!token) throw new Error('Unauthorized');
    const res = await fetch(`${this.baseUrl}/admin/files/${fileId}/download-watermarked`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Authorization': `Bearer ${token}`,
      },
    });
    if (!res.ok) throw new Error('Download failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `file-${fileId}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async getAdminExams() {
    return this.request('/admin/exams?limit=100');
  }

  async getAdminExam(id: string) {
    return this.request(`/admin/exams/${id}`);
  }

  async getAdminExamResults() {
    return this.request('/admin/exams/results');
  }

  async createAdminExam(data: {
    title: string
    courseId: string
    timeLimit?: number
    maxAttempts?: number
    passingScore?: number
    showCorrectAnswer?: boolean
    randomizeQuestions?: boolean
    randomizeOptions?: boolean
  }) {
    return this.request('/admin/exams', { method: 'POST', body: data });
  }

  async updateAdminExam(
    id: string,
    data: {
      title?: string
      courseId?: string
      timeLimit?: number
      maxAttempts?: number
      passingScore?: number
      showCorrectAnswer?: boolean
      randomizeQuestions?: boolean
      randomizeOptions?: boolean
    }
  ) {
    return this.request(`/admin/exams/${id}`, { method: 'PUT', body: data });
  }

  async deleteAdminExam(id: string) {
    return this.request(`/admin/exams/${id}`, { method: 'DELETE' });
  }

  async addAdminExamQuestion(
    examId: string,
    data: { question: string; questionAr?: string; type?: string; options: string; correctAnswer?: string; points?: number }
  ) {
    return this.request(`/admin/exams/${examId}/questions`, { method: 'POST', body: data });
  }

  async updateAdminExamQuestion(
    examId: string,
    questionId: string,
    data: Partial<{ question: string; questionAr: string; type: string; options: string; correctAnswer: string; points: number }>
  ) {
    return this.request(`/admin/exams/${examId}/questions/${questionId}`, { method: 'PUT', body: data });
  }

  async deleteAdminExamQuestion(examId: string, questionId: string) {
    return this.request(`/admin/exams/${examId}/questions/${questionId}`, { method: 'DELETE' });
  }

  async reorderAdminExamQuestions(examId: string, questionIds: string[]) {
    return this.request(`/admin/exams/${examId}/questions/reorder`, {
      method: 'PUT',
      body: { questionIds },
    });
  }

  async importAdminExamQuestionsFromBank(examId: string, questionBankItemIds: string[]) {
    return this.request(`/admin/exams/${examId}/questions/import-bank`, {
      method: 'POST',
      body: { questionBankItemIds },
    });
  }

  async getAdminQuestionBank() {
    return fetchAllPaginated((page, limit) =>
      this.request(`/admin/question-bank?limit=${limit}&page=${page}`),
    );
  }

  async createAdminQuestionBankItem(data: Record<string, unknown>) {
    return this.request('/admin/question-bank', { method: 'POST', body: data });
  }

  async updateAdminQuestionBankItem(id: string, data: Record<string, unknown>) {
    return this.request(`/admin/question-bank/${id}`, { method: 'PUT', body: data });
  }

  async deleteAdminQuestionBankItem(id: string) {
    return this.request(`/admin/question-bank/${id}`, { method: 'DELETE' });
  }

  async reorderAdminQuestionBank(category: string | null, itemIds: string[], folderId?: string | null) {
    return this.request('/admin/question-bank/reorder', {
      method: 'PUT',
      body: { category, itemIds, ...(folderId !== undefined ? { folderId } : {}) },
    });
  }

  async getAdminQuestionBankFolders() {
    return this.request('/admin/question-bank/folders');
  }

  async createAdminQuestionBankFolder(data: { name: string; parentId?: string | null }) {
    return this.request('/admin/question-bank/folders', { method: 'POST', body: data });
  }

  async updateAdminQuestionBankFolder(
    id: string,
    data: { name?: string; parentId?: string | null; order?: number },
  ) {
    return this.request(`/admin/question-bank/folders/${id}`, { method: 'PUT', body: data });
  }

  async deleteAdminQuestionBankFolder(id: string) {
    return this.request(`/admin/question-bank/folders/${id}`, { method: 'DELETE' });
  }

  async moveAdminQuestionsToFolder(folderId: string | null, questionIds: string[]) {
    return this.request('/admin/question-bank/move', {
      method: 'POST',
      body: { folderId, questionIds },
    });
  }

  async bulkImportAdminQuestionBank(file: File, category?: string) {
    const formData = new FormData();
    formData.append('file', file);
    if (category) formData.append('category', category);
    return this.uploadMultipart('/admin/question-bank/bulk-import', formData);
  }

  // ==================== MATHAPEX BOOKS & TESTS (admin) ====================
  async getAdminBooks(params?: { limit?: number; page?: number; status?: string; search?: string }) {
    const q = new URLSearchParams();
    if (params?.limit) q.set('limit', String(params.limit));
    if (params?.page) q.set('page', String(params.page));
    if (params?.status) q.set('status', params.status);
    if (params?.search) q.set('search', params.search);
    const qs = q.toString();
    return this.request(`/admin/books${qs ? `?${qs}` : ''}`);
  }

  async createAdminBook(data: Record<string, unknown>) {
    return this.request('/admin/books', { method: 'POST', body: data });
  }

  async updateAdminBook(id: string, data: Record<string, unknown>) {
    return this.request(`/admin/books/${id}`, { method: 'PUT', body: data });
  }

  async deleteAdminBook(id: string) {
    return this.request(`/admin/books/${id}`, { method: 'DELETE' });
  }

  async getAdminTests(params?: { limit?: number; page?: number; status?: string; search?: string }) {
    const q = new URLSearchParams();
    if (params?.limit) q.set('limit', String(params.limit));
    if (params?.page) q.set('page', String(params.page));
    if (params?.status) q.set('status', params.status);
    if (params?.search) q.set('search', params.search);
    const qs = q.toString();
    return this.request(`/admin/tests${qs ? `?${qs}` : ''}`);
  }

  async getAdminTest(id: string) {
    return this.request(`/admin/tests/${id}`);
  }

  async createAdminTest(data: Record<string, unknown>) {
    return this.request('/admin/tests', { method: 'POST', body: data });
  }

  async updateAdminTest(id: string, data: Record<string, unknown>) {
    return this.request(`/admin/tests/${id}`, { method: 'PUT', body: data });
  }

  async deleteAdminTest(id: string) {
    return this.request(`/admin/tests/${id}`, { method: 'DELETE' });
  }

  async seedAdminDemoTests() {
    return this.request('/admin/tests/seed-demo', { method: 'POST' });
  }

  async addAdminTestQuestion(testId: string, data: Record<string, unknown>) {
    return this.request(`/admin/tests/${testId}/questions`, { method: 'POST', body: data });
  }

  async updateAdminTestQuestion(testId: string, questionId: string, data: Record<string, unknown>) {
    return this.request(`/admin/tests/${testId}/questions/${questionId}`, { method: 'PUT', body: data });
  }

  async addInstructorTestQuestion(testId: string, data: Record<string, unknown>) {
    return this.request(`/instructor/tests/${testId}/questions`, { method: 'POST', body: data });
  }

  async updateInstructorTestQuestion(testId: string, questionId: string, data: Record<string, unknown>) {
    return this.request(`/instructor/tests/${testId}/questions/${questionId}`, { method: 'PUT', body: data });
  }

  async importAdminTestQuestionsFromBank(testId: string, questionBankItemIds: string[]) {
    return this.request(`/admin/tests/${testId}/questions/import-bank`, {
      method: 'POST',
      body: { questionBankItemIds },
    });
  }

  async deleteAdminTestQuestion(testId: string, questionId: string) {
    return this.request(`/admin/tests/${testId}/questions/${questionId}`, { method: 'DELETE' });
  }

  async reorderAdminTestQuestions(testId: string, questionIds: string[]) {
    return this.request(`/admin/tests/${testId}/questions/reorder`, {
      method: 'PUT',
      body: { questionIds },
    });
  }

  async reorderInstructorTestQuestions(testId: string, questionIds: string[]) {
    return this.request(`/instructor/tests/${testId}/questions/reorder`, {
      method: 'PUT',
      body: { questionIds },
    });
  }

  async getInstructorTests(params?: { limit?: number; page?: number; status?: string; search?: string }) {
    const q = new URLSearchParams();
    if (params?.limit) q.set('limit', String(params.limit));
    if (params?.page) q.set('page', String(params.page));
    if (params?.status) q.set('status', params.status);
    if (params?.search) q.set('search', params.search);
    const qs = q.toString();
    return this.request(`/instructor/tests${qs ? `?${qs}` : ''}`);
  }

  async getInstructorTest(id: string) {
    return this.request(`/instructor/tests/${id}`);
  }

  async createInstructorTest(data: Record<string, unknown>) {
    return this.request('/instructor/tests', { method: 'POST', body: data });
  }

  async updateInstructorTest(id: string, data: Record<string, unknown>) {
    return this.request(`/instructor/tests/${id}`, { method: 'PUT', body: data });
  }

  async deleteInstructorTest(id: string) {
    return this.request(`/instructor/tests/${id}`, { method: 'DELETE' });
  }

  async importInstructorTestQuestionsFromBank(testId: string, questionBankItemIds: string[]) {
    return this.request(`/instructor/tests/${testId}/questions/import-bank`, {
      method: 'POST',
      body: { questionBankItemIds },
    });
  }

  async deleteInstructorTestQuestion(testId: string, questionId: string) {
    return this.request(`/instructor/tests/${testId}/questions/${questionId}`, { method: 'DELETE' });
  }

  async getAdminContentBank() {
    return this.request('/admin/content-bank?limit=200');
  }

  async createAdminContentBankItem(data: { title: string; titleAr?: string; type?: string; content?: string; videoUrl?: string; pdfUrl?: string; duration?: number }) {
    return this.request('/admin/content-bank', { method: 'POST', body: data });
  }

  async deleteAdminContentBankItem(id: string) {
    return this.request(`/admin/content-bank/${id}`, { method: 'DELETE' });
  }

  async getAdminComprehensiveExams() {
    return this.request('/admin/comprehensive-exams?limit=100');
  }

  async getAdminComprehensiveExam(id: string) {
    return this.request(`/admin/comprehensive-exams/${id}`);
  }

  async createAdminComprehensiveExam(data: {
    courseId: string;
    title: string;
    titleAr?: string;
    duration?: number;
    passingScore?: number;
    maxAttempts?: number;
    retakeUntilPass?: boolean;
    showCorrectAnswer?: boolean;
    randomizeQuestions?: boolean;
    randomizeOptions?: boolean;
    startDate?: string;
    endDate?: string;
    status?: string;
    hasCertificate?: boolean;
    passingScoreForCertificate?: number | null;
    certificateTemplateId?: string | null;
    rewardPoints?: number;
  }) {
    return this.request('/admin/comprehensive-exams', { method: 'POST', body: data, skipRedirectOnAuthFailure: true });
  }

  async updateAdminComprehensiveExam(
    id: string,
    data: Partial<{
      courseId: string;
      title: string;
      titleAr: string;
      duration: number;
      passingScore: number;
      maxAttempts: number;
      retakeUntilPass: boolean;
      showCorrectAnswer: boolean;
      randomizeQuestions: boolean;
      randomizeOptions: boolean;
      startDate: string;
      endDate: string;
      status: string;
      hasCertificate: boolean;
      passingScoreForCertificate: number | null;
      certificateTemplateId: string | null;
      rewardPoints: number;
    }>
  ) {
    return this.request(`/admin/comprehensive-exams/${id}`, { method: 'PUT', body: data, skipRedirectOnAuthFailure: true });
  }

  async deleteAdminComprehensiveExam(id: string) {
    return this.request(`/admin/comprehensive-exams/${id}`, { method: 'DELETE', skipRedirectOnAuthFailure: true });
  }

  async getAdminComprehensiveExamAssignments(examId: string) {
    return this.request(`/admin/comprehensive-exams/${examId}/assignments`, { skipRedirectOnAuthFailure: true });
  }

  async setAdminComprehensiveExamAssignments(
    examId: string,
    data: { studentIds: string[]; assignedOnly: boolean },
  ) {
    return this.request(`/admin/comprehensive-exams/${examId}/assignments`, {
      method: 'PUT',
      body: data,
      skipRedirectOnAuthFailure: true,
    });
  }

  async addAdminComprehensiveExamQuestion(examId: string, data: Record<string, unknown>) {
    return this.request(`/admin/comprehensive-exams/${examId}/questions`, { method: 'POST', body: data });
  }

  async updateAdminComprehensiveExamQuestion(examId: string, questionId: string, data: Record<string, unknown>) {
    return this.request(`/admin/comprehensive-exams/${examId}/questions/${questionId}`, { method: 'PUT', body: data });
  }

  async importAdminComprehensiveExamQuestionsFromBank(examId: string, questionBankItemIds: string[]) {
    return this.request(`/admin/comprehensive-exams/${examId}/questions/import-bank`, {
      method: 'POST',
      body: { questionBankItemIds },
    });
  }

  async reorderAdminComprehensiveExamQuestions(examId: string, questionIds: string[]) {
    return this.request(`/admin/comprehensive-exams/${examId}/questions/reorder`, {
      method: 'PUT',
      body: { questionIds },
    });
  }

  async deleteAdminComprehensiveExamQuestion(examId: string, questionId: string) {
    return this.request(`/admin/comprehensive-exams/${examId}/questions/${questionId}`, { method: 'DELETE' });
  }

  async getAdminComprehensiveExamResults(examId?: string) {
    const q = examId ? `?examId=${examId}` : '';
    return this.request(`/admin/comprehensive-exams/results${q}`);
  }

  async getComprehensiveExams() {
    return this.request('/users/comprehensive-exams');
  }

  async getComprehensiveExam(id: string) {
    return this.request(`/users/comprehensive-exams/${id}`);
  }

  async completeComprehensiveExam(
    id: string,
    answers: Array<{ questionId: string; answer: string }>,
    extras?: { startedAt?: number | string | null; questionTimings?: Record<string, number> },
  ) {
    return this.request(`/users/comprehensive-exams/${id}/complete`, {
      method: 'POST',
      body: {
        answers,
        ...(extras?.startedAt != null ? { startedAt: extras.startedAt } : {}),
        ...(extras?.questionTimings ? { questionTimings: extras.questionTimings } : {}),
      },
    });
  }

  async getMyComprehensiveExamResults() {
    return this.request('/users/comprehensive-exams/results');
  }

  async impersonateUser(id: string) {
    return this.request<{ accessToken: string; refreshToken: string }>(`/admin/users/${id}/impersonate`, { method: 'POST' });
  }

  async updateInstructorStatus(id: string, status: string) {
    const normalized = String(status || "").trim().toUpperCase()
    return this.request(`/admin/instructors/${id}/status`, { method: 'PUT', body: { status: normalized } });
  }

  async testAdminEmail(to?: string) {
    return this.request('/admin/settings/email/test', { method: 'POST', body: to ? { to } : {} });
  }

  async uploadAdminFile(formData: FormData) {
    return this.uploadMultipart('/admin/files', formData);
  }

  async getAdminSiteLogos() {
    return this.request('/admin/branding/site-logos');
  }

  async updateAdminSiteLogos(data: {
    navbar_logo_url?: string;
    navbar_logo_url_en?: string;
    footer_logo_url?: string;
    footer_logo_url_en?: string;
    navbar_logo_size?: string;
    footer_logo_size?: string;
  }) {
    return this.request('/admin/branding/site-logos', { method: 'PUT', body: data });
  }

  // ==================== FREE WORKSHOP (TMC Edu) ====================
  async getFreeWorkshopSlots() {
    return this.request('/free-workshop/slots', { skipAuth: true });
  }

  async bookFreeWorkshop(data: {
    slotId: string;
    name: string;
    age: number;
    email: string;
    phone: string;
    timezone: string;
    hasPcCamera: boolean;
  }) {
    return this.request('/free-workshop/book', { method: 'POST', body: data, skipAuth: true });
  }

  async getAdminFreeWorkshopSlots() {
    return this.request('/admin/free-workshop/slots');
  }

  async createAdminFreeWorkshopSlot(data: {
    startsAt: string;
    endsAt: string;
    capacity?: number;
    meetingUrl?: string | null;
  }) {
    return this.request('/admin/free-workshop/slots', { method: 'POST', body: data });
  }

  async cancelAdminFreeWorkshopSlot(id: string) {
    return this.request(`/admin/free-workshop/slots/${id}`, { method: 'DELETE' });
  }

  async getAdminFreeWorkshopBookings(params?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.search) q.set('search', params.search);
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return this.request(`/admin/free-workshop/bookings${qs ? `?${qs}` : ''}`);
  }

  async updateAdminFreeWorkshopBooking(
    id: string,
    data: { status?: string; notes?: string | null }
  ) {
    return this.request(`/admin/free-workshop/bookings/${id}`, { method: 'PATCH', body: data });
  }

  /** Upload lesson/PDF attachments for instructor or teacher accounts. */
  async uploadInstructorFile(formData: FormData) {
    return this.uploadMultipart('/instructor/files', formData);
  }

  /** Upload image for course thumbnail etc. Works for admin, instructor, teacher. */
  async uploadImage(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return this.request('/upload/image', {
      method: 'POST',
      body: formData,
      isFormData: true,
      skipRedirectOnAuthFailure: true,
      timeoutMs: API_UPLOAD_TIMEOUT_MS,
    });
  }

  /** Course video upload (VdoCipher when configured). Admin, instructor, or teacher JWT. Field name must be `video`. */
  async uploadCourseVideo(file: File) {
    const formData = new FormData();
    formData.append('video', file);
    return this.request<{ id: string; name: string; url: string; size: number }>('/upload/video', {
      method: 'POST',
      body: formData,
      isFormData: true,
      skipRedirectOnAuthFailure: true,
      timeoutMs: API_UPLOAD_TIMEOUT_MS,
    });
  }

  async getAdminReviews(params?: { status?: string; page?: number; limit?: number }) {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    return this.request(`/admin/reviews?${q.toString()}`);
  }

  async approveAdminReview(id: string) {
    return this.request(`/admin/reviews/${id}/approve`, { method: 'POST' });
  }

  async rejectAdminReview(id: string) {
    return this.request(`/admin/reviews/${id}/reject`, { method: 'POST' });
  }

  async setAdminReviewShowOnHomepage(id: string, showOnHomepage: boolean) {
    return this.request(`/admin/reviews/${id}/show-on-homepage`, {
      method: 'PUT',
      body: { showOnHomepage },
    });
  }

  async getAdminCertificates() {
    return this.request('/admin/certificates');
  }

  async getAdminCertificateTemplates() {
    return this.request('/admin/certificates/templates');
  }

  async createAdminCertificateTemplate(data: { name: string; nameAr?: string; imageUrl?: string; overlayFields?: string | object; isDefault?: boolean }) {
    return this.request('/admin/certificates/templates', { method: 'POST', body: data, skipRedirectOnAuthFailure: true });
  }

  async updateAdminCertificateTemplate(id: string, data: { name?: string; nameAr?: string; imageUrl?: string; overlayFields?: string | object; isDefault?: boolean }) {
    return this.request(`/admin/certificates/templates/${id}`, { method: 'PUT', body: data, skipRedirectOnAuthFailure: true });
  }

  async deleteAdminCertificateTemplate(id: string) {
    return this.request(`/admin/certificates/templates/${id}`, { method: 'DELETE', skipRedirectOnAuthFailure: true });
  }

  async getAdminNotificationStats() {
    return this.request('/admin/notifications/stats');
  }

  async getAdminNotificationHistory() {
    return this.request('/admin/notifications/history?limit=100');
  }

  async sendAdminNotification(data: { target: string; targetEmail?: string; channels?: string[]; title: string; message: string; userIds?: string[] }) {
    const body: Record<string, unknown> = { target: data.target, title: data.title, message: data.message };
    if (data.userIds?.length) body.userIds = data.userIds;
    if (data.targetEmail) body.targetEmail = data.targetEmail;
    if (data.channels?.length) body.channels = data.channels;
    return this.request('/admin/notifications/send', { method: 'POST', body });
  }

  async getAdminReport(type: string, dateRange?: string) {
    const query = dateRange ? `?dateRange=${dateRange}` : '';
    return this.request(`/admin/reports/${type}${query}`);
  }

  async exportAdminReport(type: string, format: string, dateRange?: string): Promise<{ success: boolean; data?: Blob; message?: string }> {
    const q = new URLSearchParams({ format });
    if (dateRange) q.set('dateRange', dateRange);
    const token = this.getToken();
    if (!token) return { success: false, message: 'Unauthorized' };
    try {
      const res = await fetch(`${this.baseUrl}/admin/reports/${type}/export?${q}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return { success: false, message: err.message || 'Export failed' };
      }
      const blob = await res.blob();
      return { success: true, data: blob };
    } catch (e) {
      return { success: false, message: e instanceof Error ? e.message : 'Export failed' };
    }
  }

  // ==================== ADMIN ATTENDANCE ====================
  async getAdminAttendanceAllRecords(params?: {
    course_id?: string;
    chapter_id?: string;
    lesson_id?: string;
    student_id?: string;
    instructor_id?: string;
    teacher_id?: string;
    page?: string;
    limit?: string;
  }) {
    const q = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v != null && v !== '') q.set(k, String(v));
      }
    }
    const s = q.toString();
    return this.request(`/admin/attendance/records${s ? `?${s}` : ''}`);
  }

  async getAdminAttendanceCourses() {
    return this.request('/admin/attendance/courses');
  }

  async getAdminAttendanceEnrollments(courseId: string) {
    return this.request(`/admin/attendance/courses/${courseId}/enrollments`);
  }

  async getAdminAttendanceChapters(courseId: string) {
    return this.request(`/admin/attendance/courses/${courseId}/chapters`);
  }

  async getAdminStudentAttendance(courseId: string, studentId: string) {
    const legacy = await this.request(`/admin/attendance/courses/${courseId}/students/${studentId}`);
    if (legacy?.success) return legacy;

    const enrollments = await this.getAdminAttendanceEnrollments(courseId);
    if (!enrollments?.success || !Array.isArray(enrollments.data)) return legacy;
    const enrollment = enrollments.data.find((e: any) => e.userId === studentId || e.user?.id === studentId);
    if (!enrollment?.id) return legacy;

    const modern = await this.request(`/admin/attendance/enrollments/${enrollment.id}/records`);
    if (!modern?.success) return modern;
    return {
      success: true,
      data: Array.isArray((modern as any).data?.attendance) ? (modern as any).data.attendance : [],
    } as any;
  }

  async getAdminLessonAttendance(lessonId: string) {
    return this.request(`/admin/attendance/lessons/${lessonId}`);
  }

  async recordAdminAttendance(data: { studentId: string; lessonId: string; courseId: string; chapterId?: string; status: string; notes?: string }) {
    return this.request('/admin/attendance/record', { method: 'POST', body: data });
  }

  async bulkRecordAdminAttendance(data: { lessonId?: string; courseId: string; chapterId?: string; records: Array<{ studentId: string; status: string; notes?: string }> }) {
    if (!data.lessonId) {
      return { success: false, message: 'lesson_id is required' };
    }
    return this.markCourseAttendanceBulk({
      lesson_id: data.lessonId,
      course_id: data.courseId,
      section_id: data.chapterId,
      students: (data.records || []).map((r) => ({
        student_id: r.studentId,
        status: r.status,
        notes: r.notes,
      })),
    });
  }

  async getAdminPaymentRequests(params?: { status?: string; page?: number; limit?: number }) {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    return this.request(`/admin/payment-requests?${q.toString()}`);
  }

  async approvePaymentRequest(id: string) {
    return this.request(`/admin/payment-requests/${id}/approve`, { method: 'POST' });
  }

  async rejectPaymentRequest(id: string, notes?: string) {
    return this.request(`/admin/payment-requests/${id}/reject`, { method: 'POST', body: { notes } });
  }

  async getAdminCoupons(params?: { used?: boolean; page?: number; limit?: number }) {
    const q = new URLSearchParams();
    if (params?.used === true) q.set('used', 'true');
    else if (params?.used === false) q.set('used', 'false');
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    return this.request(`/admin/coupons?${q.toString()}`);
  }

  async createAdminCoupon(data: { code: string; discount: number; discountType?: string; maxUses?: number; minPurchase?: number; expiresAt?: string; courseIds?: string[] }) {
    return this.request('/admin/coupons', { method: 'POST', body: data });
  }

  async bulkCreateAdminCoupons(data: { count: number; discount: number; discountType?: string; maxUses?: number; minPurchase?: number; expiresAt?: string; courseIds?: string[] }) {
    return this.request('/admin/coupons/bulk', { method: 'POST', body: data });
  }

  async updateAdminCoupon(id: string, data: { isActive?: boolean; expiresAt?: string | null; maxUses?: number }) {
    return this.request(`/admin/coupons/${id}`, { method: 'PUT', body: data });
  }

  async deleteAdminCoupon(id: string) {
    return this.request(`/admin/coupons/${id}`, { method: 'DELETE' });
  }

  async getAdminAccessCodes(params?: { search?: string; page?: number; limit?: number }) {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return this.request(`/admin/access-codes${qs ? `?${qs}` : ''}`);
  }

  async lookupStudentByAccessCode(code: string) {
    const q = new URLSearchParams();
    q.set('code', code.trim());
    return this.request(`/admin/access-codes/lookup?${q.toString()}`);
  }

  async createAdminAccessCode(data: { code?: string; label?: string; maxUses?: number; expiresAt?: string; categoryIds?: string[]; courseIds?: string[] }) {
    return this.request('/admin/access-codes', { method: 'POST', body: data });
  }

  async bulkCreateAdminAccessCodes(data: { count: number; label?: string; maxUses?: number; expiresAt?: string; categoryIds?: string[]; courseIds?: string[] }) {
    return this.request('/admin/access-codes/bulk', { method: 'POST', body: data });
  }

  async updateAdminAccessCode(id: string, data: { label?: string; isActive?: boolean; expiresAt?: string | null; maxUses?: number; categoryIds?: string[]; courseIds?: string[] }) {
    return this.request(`/admin/access-codes/${id}`, { method: 'PUT', body: data });
  }

  async deleteAdminAccessCode(id: string) {
    return this.request(`/admin/access-codes/${id}`, { method: 'DELETE' });
  }

  // ==================== ADMIN PAYOUTS (طلبات السحب) ====================
  async getAdminPayouts(params?: { status?: string; page?: number; limit?: number }) {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    return this.request(`/admin/payouts?${q.toString()}`);
  }

  async getAdminPayoutDetail(id: string) {
    return this.request(`/admin/payouts/${id}`);
  }

  async approveAdminPayout(id: string) {
    return this.request(`/admin/payouts/${id}/approve`, { method: 'POST' });
  }

  async rejectAdminPayout(id: string, notes?: string) {
    return this.request(`/admin/payouts/${id}/reject`, { method: 'POST', body: { notes } });
  }

  // ==================== COMMISSION CONFIG ====================
  async getCommissionConfig() {
    return this.request('/admin/commission');
  }

  async updateCommissionConfig(config: any) {
    return this.request('/admin/commission', { method: 'PUT', body: config });
  }

  async previewCommission(
    config: any,
    exampleRevenue: number,
    exampleManualStudents: number,
    examplePlatformStudents: number
  ) {
    return this.request('/admin/commission/preview', {
      method: 'POST',
      body: { config, exampleRevenue, exampleManualStudents, examplePlatformStudents },
    });
  }

  // ==================== MULTI-TYPE COMMISSION SYSTEM ====================
  async getTeachersCommissionConfig(params?: { page?: number; limit?: number; search?: string }) {
    const q = new URLSearchParams();
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    if (params?.search) q.set('search', params.search);
    return this.request(`/admin/teachers/commission-config?${q.toString()}`);
  }

  async getTeacherCommissionConfig(teacherId: string) {
    return this.request(`/admin/teachers/${teacherId}/commission-config`);
  }

  async updateTeacherCommissionConfig(teacherId: string, config: any) {
    return this.request(`/admin/teachers/${teacherId}/commission-config`, {
      method: 'PUT',
      body: config,
    });
  }

  async bulkUpdateTeachersCommission(teacherIds: string[], config: any) {
    return this.request('/admin/teachers/commission-config/bulk-update', {
      method: 'POST',
      body: { teacher_ids: teacherIds, ...config },
    });
  }

  async getDefaultCommissionConfig() {
    return this.request('/admin/commission-config/default');
  }

  async updateDefaultCommissionConfig(config: any) {
    return this.request('/admin/commission-config/default', {
      method: 'PUT',
      body: config,
    });
  }

  async calculateTeacherCommission(teacherId: string, month: string) {
    return this.request(`/admin/teachers/${teacherId}/calculate-commission/${month}`, {
      method: 'POST',
    });
  }

  // ==================== REPORTS ====================
  async getInstructorStudentReports(params?: { month?: string }) {
    const query = params?.month ? `?month=${params.month}` : '';
    return this.request(`/reports/instructor/students${query}`);
  }

  async getInstructorFinancialReports(params?: { month?: string }) {
    const query = params?.month ? `?month=${params.month}` : '';
    return this.request(`/reports/instructor/financial${query}`);
  }

  async exportInstructorReport(type: string) {
    return this.request(`/reports/instructor/export/${type}`);
  }

  // ==================== MARKETPLACE ====================
  async getProducts(params?: { type?: string; category?: string; search?: string }) {
    const query = new URLSearchParams();
    if (params?.type) query.set('type', params.type);
    if (params?.category) query.set('category', params.category);
    if (params?.search) query.set('search', params.search);
    return this.request(`/marketplace/products?${query.toString()}`);
  }

  async getProduct(id: string) {
    return this.request(`/marketplace/products/${id}`);
  }

  async createProduct(data: any) {
    return this.request('/marketplace/products', { method: 'POST', body: data });
  }

  async orderProduct(productId: string, quantity: number) {
    return this.request(`/marketplace/products/${productId}/order`, {
      method: 'POST',
      body: { quantity },
    });
  }

  // Pricing tiers
  async getPricingTiers() {
    return this.request('/billing/pricing-tiers');
  }

  // Platform branding (public - no auth)
  async getPlatformBranding() {
    return this.request('/settings/branding');
  }

  // ==================== INSTRUCTOR CONTENT BANK ====================
  async getInstructorContentBank() { return this.get('/instructor/content-bank?limit=200'); }
  async createInstructorContentBankItem(data: any) { return this.post('/instructor/content-bank', data); }
  async deleteInstructorContentBankItem(id: string) { return this.delete(`/instructor/content-bank/${id}`); }

  // ==================== INSTRUCTOR QUESTION BANK ====================
  async getInstructorQuestionBank() {
    return fetchAllPaginated((page, limit) =>
      this.request(`/instructor/question-bank?limit=${limit}&page=${page}`),
    );
  }
  async createInstructorQuestionBankItem(data: any) { return this.post('/instructor/question-bank', data); }
  async updateInstructorQuestionBankItem(id: string, data: any) { return this.put(`/instructor/question-bank/${id}`, data); }
  async deleteInstructorQuestionBankItem(id: string) { return this.delete(`/instructor/question-bank/${id}`); }
  async reorderInstructorQuestionBank(category: string | null, itemIds: string[], folderId?: string | null) {
    return this.request('/instructor/question-bank/reorder', {
      method: 'PUT',
      body: { category, itemIds, ...(folderId !== undefined ? { folderId } : {}) },
    });
  }

  async getInstructorQuestionBankFolders() {
    return this.request('/instructor/question-bank/folders');
  }

  async createInstructorQuestionBankFolder(data: { name: string; parentId?: string | null }) {
    return this.request('/instructor/question-bank/folders', { method: 'POST', body: data });
  }

  async updateInstructorQuestionBankFolder(
    id: string,
    data: { name?: string; parentId?: string | null; order?: number },
  ) {
    return this.request(`/instructor/question-bank/folders/${id}`, { method: 'PUT', body: data });
  }

  async deleteInstructorQuestionBankFolder(id: string) {
    return this.request(`/instructor/question-bank/folders/${id}`, { method: 'DELETE' });
  }

  async moveInstructorQuestionsToFolder(folderId: string | null, questionIds: string[]) {
    return this.request('/instructor/question-bank/move', {
      method: 'POST',
      body: { folderId, questionIds },
    });
  }

  async bulkImportInstructorQuestionBank(file: File, category?: string) {
    const formData = new FormData();
    formData.append('file', file);
    if (category) formData.append('category', category);
    return this.uploadMultipart('/instructor/question-bank/bulk-import', formData);
  }

  // ==================== INSTRUCTOR EXAMS ====================
  async getInstructorExams() { return this.get('/instructor/exams?limit=100'); }
  async getInstructorExamById(id: string) { return this.get(`/instructor/exams/${id}`); }
  async createInstructorExam(data: any) { return this.post('/instructor/exams', data); }
  async updateInstructorExam(id: string, data: any) { return this.put(`/instructor/exams/${id}`, data); }
  async deleteInstructorExam(id: string) { return this.delete(`/instructor/exams/${id}`); }
  async getInstructorExamQuestions(id: string) { return this.get(`/instructor/exams/${id}/questions`); }
  async addInstructorExamQuestion(examId: string, data: any) { return this.post(`/instructor/exams/${examId}/questions`, data); }
  async updateInstructorExamQuestion(examId: string, qId: string, data: any) { return this.put(`/instructor/exams/${examId}/questions/${qId}`, data); }
  async deleteInstructorExamQuestion(examId: string, qId: string) { return this.delete(`/instructor/exams/${examId}/questions/${qId}`); }
  async reorderInstructorExamQuestions(examId: string, questionIds: string[]) {
    return this.request(`/instructor/exams/${examId}/questions/reorder`, { method: 'PUT', body: { questionIds } });
  }
  async importInstructorExamQuestionsFromBank(examId: string, questionBankItemIds: string[]) {
    return this.request(`/instructor/exams/${examId}/questions/import-bank`, {
      method: 'POST',
      body: { questionBankItemIds },
    });
  }
  async getInstructorExamResults() { return this.get('/instructor/exams-results'); }

  // ==================== INSTRUCTOR COMPREHENSIVE EXAMS ====================
  async getInstructorComprehensiveExams() { return this.get('/instructor/comprehensive-exams?limit=100'); }
  async getInstructorComprehensiveExamById(id: string) { return this.get(`/instructor/comprehensive-exams/${id}`); }
  async createInstructorComprehensiveExam(data: any) { return this.post('/instructor/comprehensive-exams', data); }
  async updateInstructorComprehensiveExam(id: string, data: any) { return this.put(`/instructor/comprehensive-exams/${id}`, data); }
  async deleteInstructorComprehensiveExam(id: string) { return this.delete(`/instructor/comprehensive-exams/${id}`); }
  async addInstructorComprehensiveExamQuestion(examId: string, data: Record<string, unknown>) { return this.post(`/instructor/comprehensive-exams/${examId}/questions`, data); }
  async updateInstructorComprehensiveExamQuestion(examId: string, qId: string, data: Record<string, unknown>) {
    return this.request(`/instructor/comprehensive-exams/${examId}/questions/${qId}`, { method: 'PUT', body: data });
  }
  async importInstructorComprehensiveExamQuestionsFromBank(examId: string, questionBankItemIds: string[]) {
    return this.request(`/instructor/comprehensive-exams/${examId}/questions/import-bank`, {
      method: 'POST',
      body: { questionBankItemIds },
    });
  }
  async deleteInstructorComprehensiveExamQuestion(examId: string, qId: string) { return this.delete(`/instructor/comprehensive-exams/${examId}/questions/${qId}`); }
  async reorderInstructorComprehensiveExamQuestions(examId: string, questionIds: string[]) {
    return this.request(`/instructor/comprehensive-exams/${examId}/questions/reorder`, { method: 'PUT', body: { questionIds } });
  }
  async getInstructorComprehensiveExamResults() { return this.get('/instructor/comprehensive-exams-results'); }
  async getInstructorAssessmentResults(params?: {
    page?: number;
    limit?: number;
    type?: string;
    search?: string;
    courseId?: string;
    studentId?: string;
    includeAnswers?: boolean | number | string;
  }) {
    const q = new URLSearchParams();
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    if (params?.type) q.set('type', params.type);
    if (params?.search) q.set('search', params.search);
    if (params?.courseId) q.set('courseId', params.courseId);
    if (params?.studentId) q.set('studentId', params.studentId);
    if (params?.includeAnswers != null && params.includeAnswers !== false && params.includeAnswers !== 0 && params.includeAnswers !== '0') {
      q.set('includeAnswers', '1');
    }
    const qs = q.toString();
    return this.get(`/instructor/assessment-results${qs ? `?${qs}` : ''}`);
  }

  async getInstructorAssessmentAnalysisCatalog(params?: { search?: string }) {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    const qs = q.toString();
    return this.get(`/instructor/assessment-results/analysis-catalog${qs ? `?${qs}` : ''}`);
  }

  async getInstructorAssessmentQuestionAnalysis(params: { referenceType: string; referenceId: string }) {
    const q = new URLSearchParams();
    q.set('referenceType', params.referenceType);
    q.set('referenceId', params.referenceId);
    return this.get(`/instructor/assessment-results/question-analysis?${q.toString()}`);
  }

  // ==================== LIVE SESSIONS ====================
  async getLiveSessions(params?: { status?: string; courseId?: string; upcoming?: boolean; page?: number; limit?: number }) {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.courseId) q.set('courseId', params.courseId);
    if (params?.upcoming) q.set('upcoming', 'true');
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    return this.request(`/live-sessions?${q.toString()}`);
  }
  async getLiveSession(id: string) { return this.get(`/live-sessions/${id}`); }
  async createLiveSession(data: any) { return this.post('/live-sessions', data); }
  async updateLiveSession(id: string, data: any) { return this.put(`/live-sessions/${id}`, data); }
  async cancelLiveSession(id: string) { return this.delete(`/live-sessions/${id}`); }
  async registerLiveSession(id: string, parentId?: string) {
    return this.post(`/live-sessions/${id}/register`, parentId ? { parentId } : {});
  }
  async getMyUpcomingLiveSessions() { return this.get('/live-sessions/my-upcoming'); }
  async getMyPastLiveSessions(page?: number) {
    return this.get(`/live-sessions/my-past${page ? `?page=${page}` : ''}`);
  }
  async getInstructorAvailability(instructorId?: string) {
    return this.get(`/live-sessions/availability/slots${instructorId ? `?instructorId=${instructorId}` : ''}`);
  }
  async addInstructorAvailability(data: { dayOfWeek: number; startTime: string; endTime: string }) {
    return this.post('/live-sessions/availability/slots', data);
  }
  async removeInstructorAvailability(id: string) { return this.delete(`/live-sessions/availability/slots/${id}`); }
  async toggleInstructorAvailability(id: string) {
    return this.request(`/live-sessions/availability/slots/${id}/toggle`, { method: 'PATCH' });
  }
  async getAdminLiveSessionStats() { return this.get('/live-sessions/admin/stats'); }
  async getChildLiveSessions(childId?: string) {
    return this.get(`/live-sessions/child-sessions${childId ? `?childId=${childId}` : ''}`);
  }

  // ==================== SUPER ADMIN ====================
  async getSuperAdminDashboard() {
    return this.request('/super-admin/dashboard');
  }

  async getSuperAdminTenants(params?: { page?: number; limit?: number; search?: string; status?: string }) {
    const q = new URLSearchParams();
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    if (params?.search) q.set('search', params.search);
    if (params?.status) q.set('status', params.status);
    return this.request(`/super-admin/tenants?${q.toString()}`);
  }

  async getSuperAdminTenant(id: string) {
    return this.request(`/super-admin/tenants/${id}`);
  }

  async getSuperAdminTenantPurchasePolicy(tenantId: string) {
    return this.request(`/super-admin/tenants/${tenantId}/purchase-policy`);
  }

  async updateSuperAdminTenantPurchasePolicy(tenantId: string, policy: Record<string, unknown>) {
    return this.request(`/super-admin/tenants/${tenantId}/purchase-policy`, { method: 'PUT', body: policy });
  }

  async getSuperAdminTenantSessionSecurity(tenantId: string) {
    return this.request(`/super-admin/tenants/${tenantId}/session-security`);
  }

  async updateSuperAdminTenantSessionSecurity(tenantId: string, settings: Record<string, unknown>) {
    return this.request(`/super-admin/tenants/${tenantId}/session-security`, { method: 'PUT', body: settings });
  }

  async getSuperAdminTenantPaymentSettings(tenantId: string) {
    return this.request(`/super-admin/tenants/${tenantId}/payment-settings`);
  }

  async updateSuperAdminTenantPaymentSettings(tenantId: string, settings: Record<string, unknown>) {
    return this.request(`/super-admin/tenants/${tenantId}/payment-settings`, { method: 'PUT', body: settings });
  }

  async createSuperAdminTenantAdmin(
    tenantId: string,
    data: { name: string; email: string; password: string },
  ) {
    return this.request(`/super-admin/tenants/${tenantId}/admins`, { method: 'POST', body: data });
  }

  async getSuperAdminTenantWhatsApp(tenantId: string) {
    return this.request(`/super-admin/tenants/${tenantId}/whatsapp`);
  }

  async updateSuperAdminTenantWhatsApp(tenantId: string, settings: Record<string, string | boolean>) {
    return this.request(`/super-admin/tenants/${tenantId}/whatsapp`, { method: 'PUT', body: { settings } });
  }

  async sendSuperAdminTenantWhatsAppTest(tenantId: string, to: string, message?: string) {
    return this.request(`/super-admin/tenants/${tenantId}/whatsapp/test`, {
      method: 'POST',
      body: { to, message },
    });
  }

  async createTenant(data: Record<string, any>) {
    return this.request('/super-admin/tenants', { method: 'POST', body: data });
  }

  async uploadSuperAdminLogo(formData: FormData) {
    return this.request<{ url: string; path: string }>('/super-admin/upload-logo', {
      method: 'POST',
      body: formData,
      isFormData: true,
    });
  }

  async updateTenant(id: string, data: Record<string, any>) {
    return this.request(`/super-admin/tenants/${id}`, { method: 'PUT', body: data });
  }

  async toggleTenantStatus(id: string) {
    return this.request(`/super-admin/tenants/${id}/toggle-status`, { method: 'PUT' });
  }

  async deleteTenant(id: string) {
    return this.request(`/super-admin/tenants/${id}`, { method: 'DELETE' });
  }

  async downloadTenantHandoff(tenantId: string): Promise<{ success: boolean; message?: string }> {
    const token = this.getToken();
    if (!token) return { success: false, message: 'Unauthorized' };
    try {
      const res = await fetchWithTimeout(
        `${this.baseUrl}/super-admin/tenants/${tenantId}/export-handoff`,
        {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 600000,
        },
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return { success: false, message: err.message || 'Export failed' };
      }
      const blob = await res.blob();
      const disposition = res.headers.get('Content-Disposition');
      const filenameMatch = disposition?.match(/filename="([^"]+)"/);
      const filename = filenameMatch?.[1] || `tenant-handoff-${tenantId}.zip`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      return { success: true };
    } catch (e) {
      const name = e instanceof Error ? e.name : '';
      const msg = e instanceof Error ? e.message : 'Export failed';
      if (name === 'AbortError' || /aborted/i.test(msg)) {
        return {
          success: false,
          message: 'Export timed out. Keep this tab open and try again.',
        };
      }
      if (/Failed to fetch|NetworkError|ERR_/i.test(msg) || name === 'TypeError') {
        return {
          success: false,
          message:
            'Download interrupted (network closed). Keep this tab open — do not refresh — and try again.',
        };
      }
      return { success: false, message: msg || 'Export failed' };
    }
  }

  async getTenantSiteContent(id: string) {
    return this.request(`/super-admin/tenants/${id}/site-content`);
  }

  async updateTenantSiteContent(id: string, content: Record<string, string>) {
    return this.request(`/super-admin/tenants/${id}/site-content`, { method: 'PUT', body: content });
  }

  async generateTenantAIContent(id: string, openaiKey?: string) {
    return this.request(`/super-admin/tenants/${id}/generate-content`, {
      method: 'POST',
      body: { openaiKey },
      timeoutMs: API_TIMEOUT_LONG_MS,
    });
  }

  async generateTenantAICourses(id: string, openaiKey?: string) {
    return this.request(`/super-admin/tenants/${id}/generate-courses`, {
      method: 'POST',
      body: { openaiKey },
      timeoutMs: API_TIMEOUT_LONG_MS,
    });
  }

  async getTenantCategories(id: string) {
    return this.request(`/super-admin/tenants/${id}/categories`);
  }

  async addTenantCategory(id: string, name: string) {
    return this.request(`/super-admin/tenants/${id}/categories`, { method: 'POST', body: { name } });
  }

  async deleteTenantCategory(tenantId: string, categoryId: string) {
    return this.request(`/super-admin/tenants/${tenantId}/categories/${categoryId}`, { method: 'DELETE' });
  }

  async getSuperAdminPackages() {
    return this.request('/super-admin/packages');
  }

  async getSuperAdminPackage(id: string) {
    return this.request(`/super-admin/packages/${id}`);
  }

  async createSuperAdminPackage(data: Record<string, unknown>) {
    return this.request('/super-admin/packages', { method: 'POST', body: data });
  }

  async updateSuperAdminPackage(id: string, data: Record<string, unknown>) {
    return this.request(`/super-admin/packages/${id}`, { method: 'PUT', body: data });
  }

  async deleteSuperAdminPackage(id: string) {
    return this.request(`/super-admin/packages/${id}`, { method: 'DELETE' });
  }

  async getSuperAdminPointsTenants(search?: string) {
    const q = search ? `?search=${encodeURIComponent(search)}` : '';
    return this.request(`/super-admin/points/tenants${q}`);
  }

  async allocateSuperAdminPoints(tenantId: string, data: { amount: number; note?: string }) {
    return this.request(`/super-admin/points/tenants/${tenantId}/allocate`, { method: 'POST', body: data });
  }

  async updateSuperAdminPointsLimits(tenantId: string, data: Record<string, number>) {
    return this.request(`/super-admin/points/tenants/${tenantId}/limits`, { method: 'PUT', body: data });
  }

  async getSuperAdminPointsLeaderboard() {
    return this.request('/super-admin/points/leaderboard');
  }

  async getSuperAdminPointsRewards() {
    return this.request('/super-admin/points/rewards');
  }

  async createSuperAdminPointsReward(data: Record<string, unknown>) {
    return this.request('/super-admin/points/rewards', { method: 'POST', body: data });
  }

  async updateSuperAdminPointsReward(id: string, data: Record<string, unknown>) {
    return this.request(`/super-admin/points/rewards/${id}`, { method: 'PUT', body: data });
  }

  async deleteSuperAdminPointsReward(id: string) {
    return this.request(`/super-admin/points/rewards/${id}`, { method: 'DELETE' });
  }

  async getSuperAdminPartners() {
    return this.request('/super-admin/partners');
  }

  async createSuperAdminPartner(data: Record<string, unknown>) {
    return this.request('/super-admin/partners', { method: 'POST', body: data });
  }

  async updateSuperAdminPartner(id: string, data: Record<string, unknown>) {
    return this.request(`/super-admin/partners/${id}`, { method: 'PUT', body: data });
  }

  async deleteSuperAdminPartner(id: string) {
    return this.request(`/super-admin/partners/${id}`, { method: 'DELETE' });
  }

  // ==================== SUBSCRIPTIONS ====================
  async getGlobalPlans() {
    return this.request('/subscriptions/global-plans');
  }

  async createGlobalPlan(data: Record<string, unknown>) {
    return this.request('/subscriptions/admin/global-plans', { method: 'POST', body: data });
  }

  async updateGlobalPlan(id: string, data: Record<string, unknown>) {
    return this.request(`/subscriptions/admin/global-plans/${id}`, { method: 'PUT', body: data });
  }

  async deleteGlobalPlan(id: string) {
    return this.request(`/subscriptions/admin/global-plans/${id}`, { method: 'DELETE' });
  }

  async assignGlobalPlan(planId: string, data: Record<string, unknown>) {
    return this.request(`/subscriptions/admin/global-plans/${planId}/assign`, { method: 'POST', body: data });
  }

  async subscribeToGlobalPlan(planId: string) {
    return this.request(`/subscriptions/global-plans/${planId}/subscribe`, { method: 'POST' });
  }

  async getGlobalPlanSubscribers(planId: string) {
    return this.request(`/subscriptions/admin/global-plans/${planId}/subscribers`);
  }

  async getCoursePlans(courseId: string) {
    return this.request(`/subscriptions/course-plans/${courseId}`);
  }

  async getAllCoursePlans() {
    return this.request('/subscriptions/admin/course-plans');
  }

  async createCoursePlan(data: Record<string, unknown>) {
    return this.request('/subscriptions/admin/course-plans', { method: 'POST', body: data });
  }

  async updateCoursePlan(id: string, data: Record<string, unknown>) {
    return this.request(`/subscriptions/admin/course-plans/${id}`, { method: 'PUT', body: data });
  }

  async deleteCoursePlan(id: string) {
    return this.request(`/subscriptions/admin/course-plans/${id}`, { method: 'DELETE' });
  }

  async assignCoursePlan(planId: string, data: Record<string, unknown>) {
    return this.request(`/subscriptions/admin/course-plans/${planId}/assign`, { method: 'POST', body: data });
  }

  async getCoursePlanSubscribers(planId: string) {
    return this.request(`/subscriptions/admin/course-plans/${planId}/subscribers`);
  }

  async subscribeToCoursePlan(planId: string) {
    return this.request(`/subscriptions/course-plans/${planId}/subscribe`, { method: 'POST' });
  }

  async getMySubscriptionStatus(courseId?: string) {
    const query = courseId ? `?courseId=${encodeURIComponent(courseId)}` : '';
    return this.request(`/subscriptions/my-status${query}`);
  }
}

export const api = new ApiClient();
export default api;
