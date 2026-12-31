// Turns the FastAPI OpenAPI document into a flat list of operations for the API reference page.

export interface Operation {
  method: string;
  path: string;
  summary: string;
  tags: string[];
  requestModel: string | null;
  responseModel: string | null;
  statuses: string[];
}

interface SchemaRef {
  $ref?: string;
}

interface OpenApiOperation {
  summary?: string;
  tags?: string[];
  requestBody?: { content?: Record<string, { schema?: SchemaRef }> };
  responses?: Record<string, { content?: Record<string, { schema?: SchemaRef }> }>;
}

export interface OpenApiDocument {
  info?: { title?: string; version?: string; description?: string };
  paths?: Record<string, Record<string, OpenApiOperation>>;
}

const METHODS = ['get', 'post', 'put', 'patch', 'delete'] as const;

/** "#/components/schemas/IndexIn" -> "IndexIn". Inline schemas have no name, so they return null. */
export function modelName(schema: SchemaRef | undefined): string | null {
  if (!schema?.$ref) return null;
  return schema.$ref.split('/').pop() ?? null;
}

export function listOperations(doc: OpenApiDocument): Operation[] {
  const out: Operation[] = [];
  for (const [path, item] of Object.entries(doc.paths ?? {})) {
    for (const method of METHODS) {
      const op = item[method];
      if (!op) continue;
      const json = (content?: Record<string, { schema?: SchemaRef }>) => content?.['application/json']?.schema;
      const okCode = Object.keys(op.responses ?? {}).find((c) => c.startsWith('2')) ?? '200';
      out.push({
        method: method.toUpperCase(),
        path,
        summary: op.summary ?? '',
        tags: op.tags ?? [],
        requestModel: modelName(json(op.requestBody?.content)),
        responseModel: modelName(json(op.responses?.[okCode]?.content)),
        statuses: Object.keys(op.responses ?? {}),
      });
    }
  }
  return out;
}
