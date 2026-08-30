/**
 * Turns anything axios throws into a predictable, displayable shape.
 *
 * The backend raises FastAPI HTTPExceptions, so errors arrive as
 * `{ detail: "message" }`, or for 422 as `{ detail: [{ loc, msg, type }, ...] }`.
 */
import { AxiosError } from 'axios';
import type { ApiErrorDetail, ValidationErrorItem } from '@/types/api';

export type ApiErrorKind =
  | 'network'
  | 'timeout'
  | 'unauthorized' // 401 — token missing/expired/invalid
  | 'forbidden' // 403 — authenticated but wrong role
  | 'notFound' // 404
  | 'validation' // 422
  | 'conflict' // 400/409
  | 'server' // 5xx
  | 'unknown';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  /** Per-field messages, keyed by field name, for 422 responses */
  readonly fieldErrors: Record<string, string>;

  constructor(
    message: string,
    kind: ApiErrorKind,
    status: number | null,
    fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

function kindFromStatus(status: number): ApiErrorKind {
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'notFound';
  if (status === 422) return 'validation';
  if (status === 400 || status === 409) return 'conflict';
  if (status >= 500) return 'server';
  return 'unknown';
}

/** Human-readable fallbacks, used when the backend sends no `detail`. */
const FALLBACK: Record<ApiErrorKind, string> = {
  network:
    'Cannot reach the server. Check that the backend is running and that VITE_API_BASE_URL is correct.',
  timeout: 'The server took too long to respond. Please try again.',
  unauthorized: 'Your session has expired. Please sign in again.',
  forbidden: 'Your role does not have permission to do this.',
  notFound: 'We could not find what you were looking for.',
  validation: 'Some of the submitted values were rejected by the server.',
  conflict: 'That request could not be completed.',
  server: 'The server ran into a problem. Please try again shortly.',
  unknown: 'Something went wrong. Please try again.',
};

function isValidationArray(value: unknown): value is ValidationErrorItem[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === 'object' && item !== null && 'msg' in item && 'loc' in item,
    )
  );
}

/**
 * FastAPI's `loc` looks like ["body", "password"] or ["query", "limit"].
 * The last string segment is the field name the UI cares about.
 */
function fieldNameFromLoc(loc: (string | number)[]): string {
  const segments = loc.filter((s): s is string => typeof s === 'string');
  const meaningful = segments.filter(
    (s) => s !== 'body' && s !== 'query' && s !== 'path' && s !== 'header',
  );
  return meaningful.length > 0 ? meaningful.join('.') : (segments.at(-1) ?? 'form');
}

export function normalizeError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (error instanceof AxiosError) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return new ApiError(FALLBACK.timeout, 'timeout', null);
    }

    if (!error.response) {
      return new ApiError(FALLBACK.network, 'network', null);
    }

    const status = error.response.status;
    const kind = kindFromStatus(status);
    const body = error.response.data as ApiErrorDetail | undefined;
    const detail = body?.detail;

    if (isValidationArray(detail)) {
      const fieldErrors: Record<string, string> = {};
      for (const item of detail) {
        const field = fieldNameFromLoc(item.loc);
        // Keep the first message per field — it's the most specific
        if (!fieldErrors[field]) fieldErrors[field] = item.msg;
      }
      const summary =
        detail.length === 1
          ? detail[0].msg
          : `${detail.length} fields need attention.`;
      return new ApiError(summary, 'validation', status, fieldErrors);
    }

    if (typeof detail === 'string' && detail.trim().length > 0) {
      return new ApiError(detail, kind, status);
    }

    return new ApiError(FALLBACK[kind], kind, status);
  }

  if (error instanceof Error && error.message) {
    return new ApiError(error.message, 'unknown', null);
  }

  return new ApiError(FALLBACK.unknown, 'unknown', null);
}

/** True for errors where retrying is pointless (bad input, wrong role, gone). */
export function isTerminalError(error: unknown): boolean {
  const api = normalizeError(error);
  return (
    api.kind === 'unauthorized' ||
    api.kind === 'forbidden' ||
    api.kind === 'notFound' ||
    api.kind === 'validation' ||
    api.kind === 'conflict'
  );
}
