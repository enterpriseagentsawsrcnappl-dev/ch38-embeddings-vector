export interface GlossaryTerm {
  term: string;
  definition: string;
  /** Where the term appears in the project: file and symbol. */
  where: string;
}

export const GLOSSARY: GlossaryTerm[] = [
  {
    term: 'Embedding',
    definition: 'A list of floats that represents a text, so that texts with similar words get nearby vectors.',
    where: 'app/llm.py: Embedder protocol (embed_documents, embed_query)',
  },
  {
    term: 'Vector dimension',
    definition: 'The length of an embedding. It must equal the pgvector column size and the provider output.',
    where: 'app/config.py: embedding_dimensions; app/store.py: check_dimensions',
  },
  {
    term: 'Cosine distance',
    definition: '1 minus the cosine similarity of two vectors. A smaller value means the texts point in a closer direction.',
    where: 'app/store.py: cosine_distance (memory store); PgVectorStore.search uses the <=> operator',
  },
  {
    term: 'pgvector',
    definition: 'A PostgreSQL extension that adds the vector type, distance operators and vector indexes.',
    where: 'app/store.py: CREATE EXTENSION IF NOT EXISTS vector; docker-compose.yml: pgvector/pgvector:pg16',
  },
  {
    term: 'HNSW index',
    definition: 'An approximate nearest-neighbour index on the embedding column, built for cosine search.',
    where: 'app/store.py: embeddings_cosine_idx (USING hnsw, vector_cosine_ops)',
  },
  {
    term: 'Offline provider',
    definition: 'The default embedder. It is deterministic and cheap, and it is lexical, not a neural model.',
    where: 'app/llm.py: OfflineHashEmbedder (model_name offline-hash-v1)',
  },
  {
    term: 'Feature hashing',
    definition: 'Maps each word and each word pair to one vector slot by hash. A sign per feature adds or subtracts weight.',
    where: 'app/llm.py: OfflineHashEmbedder._features and _vector',
  },
  {
    term: 'blake2b',
    definition: 'An unsalted hash, so the same text gives the same vector in every process. Python hash() is salted per process.',
    where: 'app/llm.py: OfflineHashEmbedder._vector (hashlib.blake2b)',
  },
  {
    term: 'Amazon Bedrock provider',
    definition: 'A managed embedding model (Amazon Titan Text Embeddings V2) called through the InvokeModel API.',
    where: 'app/llm.py: BedrockEmbedder; app/config.py: bedrock_model_id',
  },
  {
    term: 'Provider factory',
    definition: 'Builds the configured provider from EMBED_EMBEDDING_PROVIDER. Switching provider is configuration only.',
    where: 'app/llm.py: build_embedder',
  },
  {
    term: 'Account scope',
    definition: 'The account is read from the X-Account-Id header set by the gateway, never from the request body.',
    where: 'app/main.py: get_account_id; app/store.py: every query filters on account_id',
  },
  {
    term: 'Masking',
    definition: 'Replaces email addresses, card-like and phone-like numbers before the text is embedded or stored.',
    where: 'app/tools.py: mask (applied in embed_text, index_documents and search)',
  },
  {
    term: 'Dimension mismatch',
    definition: 'A vector whose length differs from the store is rejected with code dimension_mismatch, before any write.',
    where: 'app/store.py: check_dimensions and DimensionMismatch; app/main.py: dimension_error handler',
  },
  {
    term: 'Idempotent upsert',
    definition: 'Writing the same (account_id, id) again replaces the row instead of adding a second one.',
    where: 'app/store.py: PgVectorStore.upsert (ON CONFLICT DO UPDATE) and MemoryVectorStore.upsert',
  },
  {
    term: 'Refusal (deny by default)',
    definition: 'The answers route returns answered false when no hit is within EMBED_MAX_COSINE_DISTANCE.',
    where: 'app/agent.py: RetrievalAgent.handle; app/config.py: max_cosine_distance',
  },
  {
    term: 'MCP tool',
    definition: 'A function exposed over the Model Context Protocol. This project exposes embeddings.provider, vectors.index and vectors.search.',
    where: 'app/mcp_server.py: @mcp.tool(name=...)',
  },
  {
    term: 'FastMCP',
    definition: 'The Python helper in the mcp package that registers tools and runs them over stdio.',
    where: 'app/mcp_server.py: FastMCP("embeddings-vector") and mcp.run()',
  },
];
