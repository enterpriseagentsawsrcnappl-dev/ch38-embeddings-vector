import { describe, expect, it } from 'vitest';
import { apiRequest, ApiError, DEMO_ACCOUNT, parseErrorBody } from './client';
import { stubFetch, PROVIDER_OFFLINE } from '../test/fetchStub';

describe('api client', () => {
  it('parses the {code, message} error envelope', () => {
    const err = parseErrorBody(422, { code: 'invalid_input', message: 'text: too short' });
    expect(err).toBeInstanceOf(ApiError);
    expect(err.code).toBe('invalid_input');
    expect(err.status).toBe(422);
  });

  it('falls back to a generic error when the body is not the envelope', () => {
    const err = parseErrorBody(500, 'boom');
    expect(err.code).toBe('error');
    expect(err.message).toContain('500');
  });

  it('sends the demo account header on /v1 routes only', async () => {
    const { calls } = stubFetch({ 'GET /v1/meta/provider': PROVIDER_OFFLINE });
    await apiRequest('/v1/meta/provider');
    expect(calls[0].path).toBe('/v1/meta/provider');
    expect(calls[0].headers.get('X-Account-Id')).toBe(DEMO_ACCOUNT);
  });

  it('does not send the account header to health routes', async () => {
    const { calls } = stubFetch({ 'GET /health/ready': { body: { status: 'ok' } } });
    await apiRequest('/health/ready');
    expect(calls[0].headers.get('X-Account-Id')).toBeNull();
  });

  it('throws ApiError with the server code on failure', async () => {
    stubFetch({ 'GET /v1/meta/provider': { status: 502, body: { code: 'embedding_failed', message: 'down' } } });
    await expect(apiRequest('/v1/meta/provider')).rejects.toMatchObject({ code: 'embedding_failed', status: 502 });
  });
});
