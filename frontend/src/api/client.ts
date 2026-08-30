/**
 * The single axios instance every service uses.
 *
 * Responsibilities:
 *  - prefix requests with VITE_API_BASE_URL
 *  - attach the JWT bearer token
 *  - normalise all failures into ApiError
 *  - broadcast 401s so the auth layer can sign the user out exactly once
 */
import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';

import { normalizeError, ApiError } from './errors';
import { clearSession, getToken, isTokenExpired } from '@/utils/storage';

const rawBase = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000';
/** Trailing slashes would produce `//api/v1/...` once joined with a path. */
export const API_BASE_URL = rawBase.replace(/\/+$/, '');

/* ---------------------------------------------------------------------------
   Unauthorized broadcast
   AuthContext subscribes to this. Using a listener rather than importing the
   context avoids a circular dependency between the client and the provider.
   --------------------------------------------------------------------------- */

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

let lastBroadcast = 0;
function broadcastUnauthorized(): void {
  // A dashboard can fire many parallel queries; one sign-out is enough.
  const now = Date.now();
  if (now - lastBroadcast < 1_000) return;
  lastBroadcast = now;
  clearSession();
  unauthorizedListeners.forEach((listener) => listener());
}

/* ------------------------------- instance -------------------------------- */

export const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60_000, // RAG generation and STT are genuinely slow
  headers: { Accept: 'application/json' },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getToken();

  if (token) {
    // Don't spend a round trip on a token we can already see is expired.
    if (isTokenExpired(token)) {
      broadcastUnauthorized();
      return Promise.reject(
        new ApiError(
          'Your session has expired. Please sign in again.',
          'unauthorized',
          401,
        ),
      );
    }
    config.headers.set('Authorization', `Bearer ${token}`);
  }

  // Let axios pick the right Content-Type for FormData/URLSearchParams bodies
  const body: unknown = config.data;
  const isBrowserManaged =
    typeof FormData !== 'undefined' && body instanceof FormData;
  const isUrlEncoded =
    typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams;

  if (!isBrowserManaged && !isUrlEncoded && body !== undefined) {
    config.headers.set('Content-Type', 'application/json');
  }
  if (isBrowserManaged) {
    // axios sets the multipart boundary itself; a manual value breaks parsing
    config.headers.delete('Content-Type');
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const apiError = normalizeError(error);

    if (apiError.kind === 'unauthorized') {
      broadcastUnauthorized();
    }

    if (import.meta.env.DEV && apiError.kind === 'network') {
      // Surfaced once, deliberately, because this is the #1 setup mistake
      console.warn(
        `[api] Could not reach ${API_BASE_URL}. Is the FastAPI server running?`,
      );
    }

    return Promise.reject(apiError);
  },
);

/* ------------------------------- helpers -------------------------------- */

export async function get<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<T> {
  const { data } = await api.get<T>(url, config);
  return data;
}

export async function post<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const { data } = await api.post<T>(url, body, config);
  return data;
}

export async function patch<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const { data } = await api.patch<T>(url, body, config);
  return data;
}

export async function del<T = void>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<T> {
  const { data } = await api.delete<T>(url, config);
  return data;
}

/**
 * Drops null/undefined/empty-string params so we never send `?subject=` and
 * accidentally filter on an empty value.
 */
export function cleanParams<T extends Record<string, unknown>>(
  params: T,
): Record<string, string | number | boolean> {
  const output: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === '') continue;
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      output[key] = value;
    }
  }
  return output;
}

/** Builds a multipart body, skipping null/undefined fields. */
export function toFormData(
  fields: Record<string, string | number | boolean | Blob | null | undefined>,
): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value === null || value === undefined) continue;
    form.append(key, value instanceof Blob ? value : String(value));
  }
  return form;
}
