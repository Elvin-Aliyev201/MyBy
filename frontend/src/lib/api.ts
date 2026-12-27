import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/stores/authStore';
import { generateUuid, safeGetItem, safeSetItem } from '@/lib/safeStorage';
import type { AuthResponse } from '@/types/api';

const baseURL = import.meta.env.VITE_API_BASE_URL ?? '';

export const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

const PUBLIC_AUTH_PATHS = ['/api/v1/auth/login', '/api/v1/auth/register', '/api/v1/auth/refresh'];

let refreshPromise: Promise<string | null> | null = null;

async function performTokenRefresh(): Promise<string | null> {
  const { refreshToken, setSession, clearSession } = useAuthStore.getState();
  if (!refreshToken) {
    clearSession();
    return null;
  }

  try {
    const response = await axios.post<AuthResponse>(
      `${baseURL}/api/v1/auth/refresh`,
      { refreshToken },
      { headers: { 'Content-Type': 'application/json' } },
    );
    const data = response.data;
    setSession({
      user: {
        userId: data.userId,
        email: data.email,
        fullName: data.fullName,
        avatarUrl: data.avatarUrl ?? null,
        platformRole: data.platformRole ?? null,
      },
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    });
    return data.accessToken;
  } catch {
    clearSession();
    return null;
  }
}

apiClient.interceptors.request.use((config) => {
  const isStorefrontRequest = (config.url ?? '').includes('/api/v1/storefront/');
  if (!isStorefrontRequest) {
    const token = useAuthStore.getState().accessToken;
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;
    const url = originalRequest?.url ?? '';
    const isStorefrontRequest = url.includes('/api/v1/storefront/');

    const isPublicAuth = PUBLIC_AUTH_PATHS.some((path) => url.includes(path));
    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isPublicAuth &&
      !isStorefrontRequest
    ) {
      originalRequest._retry = true;
      if (!refreshPromise) {
        refreshPromise = performTokenRefresh().finally(() => {
          refreshPromise = null;
        });
      }
      const nextToken = await refreshPromise;
      if (nextToken) {
        originalRequest.headers.Authorization = `Bearer ${nextToken}`;
        return apiClient(originalRequest);
      }
      if (
        window.location.pathname.startsWith('/admin') ||
        window.location.pathname.startsWith('/superadmin')
      ) {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  },
);

export function getCartSessionToken(storeSlug: string): string {
  const key = `hps_cart_session_${storeSlug}`;
  const existing = safeGetItem(key);
  if (existing && existing.trim().length > 0) {
    return existing;
  }
  const generated = generateUuid();
  safeSetItem(key, generated);
  return generated;
}
