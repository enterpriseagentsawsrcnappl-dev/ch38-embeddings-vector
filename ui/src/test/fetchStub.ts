import { vi } from 'vitest';
import fixture from './openapi.fixture.json';

export interface Reply {
  status?: number;
  body: unknown;
}

/**
 * Replaces global fetch with a router keyed on "METHOD /path". Paths are matched after the
 * /api prefix is removed, as the proxy does. Unknown paths reject so a test fails loudly.
 */
export function stubFetch(routes: Record<string, Reply>) {
  const calls: { method: string; path: string; headers: Headers; body: string | null }[] = [];
  const mock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const path = url.replace(/^\/api/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    calls.push({ method, path, headers: new Headers(init?.headers), body: (init?.body as string) ?? null });
    const key = `${method} ${path}`;
    const reply = path === '/openapi.json' ? { status: 200, body: fixture } : routes[key];
    if (!reply) throw new Error(`unmocked request: ${key}`);
    return new Response(JSON.stringify(reply.body), {
      status: reply.status ?? 200,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', mock);
  return { calls, mock };
}

export const PROVIDER_OFFLINE: Reply = {
  body: {
    provider: 'offline',
    model: 'offline-hash-v1',
    dimensions: 256,
    deterministic: true,
    note: 'offline-hash is lexical feature hashing for tests and demos, not a neural model',
  },
};

export const READY_MEMORY: Reply = { body: { status: 'ok', provider: 'offline', store: 'memory' } };

export function embedReply(text: string): Reply {
  return {
    body: {
      masked_text: text,
      provider: 'offline',
      model: 'offline-hash-v1',
      dimensions: 256,
      deterministic: true,
      norm: 1,
      nonzero: 12,
      min_value: -0.31,
      max_value: 0.42,
      head: [0.1, -0.2, 0.3, 0, 0, 0, 0, 0.05],
      buckets: Array.from({ length: 16 }, (_, i) => (i % 4) / 10),
    },
  };
}
