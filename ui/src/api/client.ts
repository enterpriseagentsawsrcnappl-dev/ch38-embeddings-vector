import type { ApiErrorBody } from './types';

/** Every /v1 route needs this header. The gateway sets it in production; the demo sends the synthetic demo account. */
export const DEMO_ACCOUNT = 'ACC-DEMO-0001';

/** Browser calls go through the UI origin: /api/* is forwarded to the API with the prefix removed. */
export const API_BASE = '/api';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/** Reads the {code, message} error envelope. Anything else becomes a generic error. */
export function parseErrorBody(status: number, body: unknown): ApiError {
  const env = body as Partial<ApiErrorBody> | null;
  if (env && typeof env.code === 'string' && typeof env.message === 'string') {
    return new ApiError(status, env.code, env.message);
  }
  return new ApiError(status, 'error', `request failed with HTTP ${status}`);
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body !== undefined) headers.set('Content-Type', 'application/json');
  if (path.startsWith('/v1/')) headers.set('X-Account-Id', DEMO_ACCOUNT);
  const response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw parseErrorBody(response.status, body);
  return body as T;
}
