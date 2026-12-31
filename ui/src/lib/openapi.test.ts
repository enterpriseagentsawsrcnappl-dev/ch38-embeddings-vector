import { describe, expect, it } from 'vitest';
import fixture from '../test/openapi.fixture.json';
import { listOperations, modelName, type OpenApiDocument } from './openapi';

const doc = fixture as OpenApiDocument;

// The route list in app/main.py, one entry per method and path.
const ROUTES_IN_MAIN_PY = [
  'GET /health/live',
  'GET /health/ready',
  'GET /v1/meta/provider',
  'POST /v1/embed',
  'POST /v1/documents',
  'GET /v1/documents/count',
  'POST /v1/search',
  'POST /v1/answers',
];

describe('openapi helpers', () => {
  it('lists every operation of the API document', () => {
    const ops = listOperations(doc);
    expect(ops.map((o) => `${o.method} ${o.path}`).sort()).toEqual([...ROUTES_IN_MAIN_PY].sort());
  });

  it('reads request and response model names from $ref', () => {
    const embed = listOperations(doc).find((o) => o.path === '/v1/embed');
    expect(embed?.requestModel).toBe('EmbedIn');
    expect(embed?.responseModel).toBe('EmbedOut');
    expect(embed?.tags).toEqual(['embeddings']);
    expect(embed?.summary).toMatch(/Embed one text/);
  });

  it('marks operations without a body as null', () => {
    const count = listOperations(doc).find((o) => o.path === '/v1/documents/count');
    expect(count?.requestModel).toBeNull();
    expect(count?.statuses).toContain('401');
  });

  it('modelName handles missing and inline schemas', () => {
    expect(modelName(undefined)).toBeNull();
    expect(modelName({})).toBeNull();
    expect(modelName({ $ref: '#/components/schemas/Foo' })).toBe('Foo');
  });

  it('returns an empty list for a document without paths', () => {
    expect(listOperations({})).toEqual([]);
  });
});
