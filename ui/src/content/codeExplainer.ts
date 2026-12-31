// Excerpts are copied from the real files (leading indentation removed).
// scripts-free check: each excerpt line appears verbatim in its file.

export interface FileExplanation {
  file: string;
  role: string;
  excerpt: string;
  note: string;
}

export const LAYOUT: FileExplanation[] = [
  {
    file: 'app/config.py',
    role: 'Settings read from EMBED_* environment variables.',
    excerpt: 'embedding_provider: str = "offline"       # "offline" (deterministic hash) or "bedrock"',
    note: 'Provider, dimensions, database URL and Bedrock timeouts all come from here. Nothing is hard-coded in the routes.',
  },
  {
    file: 'app/llm.py',
    role: 'The embedding providers and the factory.',
    excerpt: 'def build_embedder(settings: Settings, bedrock_client: Any | None = None) -> Embedder:',
    note: 'OfflineHashEmbedder hashes words and word pairs with blake2b. BedrockEmbedder calls InvokeModel and reports failures as EmbeddingError.',
  },
  {
    file: 'app/store.py',
    role: 'The vector store contract and two stores.',
    excerpt: 'raise DimensionMismatch(f"vector has {len(vector)} dimensions, store expects {expected}")',
    note: 'check_dimensions runs before every write and every query. MemoryVectorStore is used when EMBED_DATABASE_URL is unset; PgVectorStore uses pgvector.',
  },
  {
    file: 'app/tools.py',
    role: 'The only layer with side effects. REST and MCP both call it.',
    excerpt: 'vectors = embedder.embed_documents([content for _, content in masked])',
    note: 'index_documents masks, embeds, checks every vector, builds rows that record provider and model, then calls store.upsert once.',
  },
  {
    file: 'app/agent.py',
    role: 'Retrieval loop for /v1/answers.',
    excerpt: 'if not close:',
    note: 'A plain loop, not a LangGraph graph. Hits farther than the limit are dropped, and the agent refuses when none remain.',
  },
  {
    file: 'app/main.py',
    role: 'FastAPI routes, models and error envelope.',
    excerpt: 'account_id = request.headers.get("X-Account-Id")',
    note: 'get_account_id reads the gateway header. Every /v1 route depends on it. Errors are {code, message}.',
  },
  {
    file: 'app/mcp_server.py',
    role: 'MCP tools over stdio.',
    excerpt: '@mcp.tool(name="vectors.search")',
    note: 'The MCP tools call the same tools.py functions as the REST routes.',
  },
  {
    file: 'app/seed.py',
    role: 'Synthetic demo documents for the demo account.',
    excerpt: 'DEMO_ACCOUNT = "ACC-DEMO-0001"',
    note: 'Indexed at start-up when EMBED_SEED_DEMO is true. Re-running is safe because the upsert is idempotent.',
  },
  {
    file: 'tests/unit/',
    role: 'Offline tests for each module and for the API and MCP server.',
    excerpt: 'def test_same_text_always_gives_the_same_offline_vector',
    note: 'No network, no AWS credentials and no Docker are needed. PgVectorStore is not covered here (see About this Project).',
  },
];

export interface FlowStep {
  label: string;
  detail: string;
}

export const REQUEST_FLOW: FlowStep[] = [
  { label: 'Route', detail: 'POST /v1/embed in app/main.py receives EmbedIn. get_account_id reads X-Account-Id.' },
  { label: 'Mask', detail: 'tools.embed_text calls mask(text): emails, card-like and phone-like values become placeholders.' },
  { label: 'Embed', detail: 'embedder.embed_query returns a vector from the provider chosen by build_embedder.' },
  { label: 'Check', detail: 'check_dimensions compares the length with store.dimensions. A mismatch raises DimensionMismatch.' },
  { label: 'Summarise', detail: 'The route returns norm, non-zero count, a few components and 16 bucket sums. Nothing is stored.' },
];

export const INDEX_FLOW: FlowStep[] = [
  { label: 'Route', detail: 'POST /v1/documents: IndexIn holds up to 200 documents.' },
  { label: 'Mask and embed', detail: 'index_documents masks every content string, then calls embed_documents once.' },
  { label: 'Check all', detail: 'check_dimensions runs on every vector before the first write.' },
  { label: 'Write', detail: 'store.upsert validates the batch again, then writes each row keyed by (account_id, id).' },
];
