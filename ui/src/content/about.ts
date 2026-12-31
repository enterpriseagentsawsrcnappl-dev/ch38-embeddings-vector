// Facts about this project. Each claim was checked against the code, the README and the PRD.

export const PRD_FILE = 'PRD-CH38-EMBEDDINGS-VECTOR.md';
export const PRD_PATH = `PRDs/${PRD_FILE}`;

export const PURPOSE =
  'Choose an embedding provider from configuration, keep offline tests deterministic, and store and query vectors in PostgreSQL with pgvector safely. A dimension mismatch is rejected before any write.';

export const IMPLEMENTED: string[] = [
  'Provider factory: EMBED_EMBEDDING_PROVIDER selects offline or bedrock (app/llm.py build_embedder).',
  'Deterministic offline embedder (blake2b feature hashing, 256 dimensions by default).',
  'Amazon Bedrock embedder (Titan Text Embeddings V2) with bounded connect and read timeouts and bounded retries, behind the same interface.',
  'Dimension check before every write and every query (app/store.py check_dimensions).',
  'PostgreSQL with pgvector store: table with an HNSW cosine index, idempotent upsert, search with the <=> operator.',
  'Each stored row records provider and model.',
  'REST API (FastAPI) with /v1/embed, /v1/documents, /v1/documents/count, /v1/search and /v1/answers, plus Swagger at /docs.',
  'MCP server (FastMCP) exposing embeddings.provider, vectors.index and vectors.search.',
  'Masking of email, card-like and phone-like text before embedding or storage.',
  'Docker Compose stack: this API, pgvector/pgvector:pg16, and this React UI.',
];

/** The README "Not exercised" list, quoted as written. */
export const NOT_IMPLEMENTED_OR_NOT_EXERCISED: string[] = [
  'Amazon Bedrock live calls. BedrockEmbedder is tested with a fake client only. The real invoke_model response shape and IAM permissions are not verified here.',
  'PostgreSQL / pgvector store. PgVectorStore (extension, table, HNSW index, upsert, <=> search) is not covered by unit tests. It needs the compose database.',
  'Live compose stack. See "Docker check" in the README.',
  'Aurora PostgreSQL (the PRD\'s production store). Only the local pgvector image is used.',
  'Systems Manager Parameter Store configuration loading. Not implemented; configuration comes from environment variables.',
  'Dashboards, runbook, traces and metrics (PRD week 3). Not built.',
  'Production readiness. Local tests are not evidence of it (PRD section 10).',
];

export type CriterionStatus = 'met (offline test)' | 'not exercised';

export interface Criterion {
  criterion: string;
  status: CriterionStatus;
  evidence: string;
}

/** PRD section 8 acceptance criteria, with the offline test that covers each one. */
export const ACCEPTANCE: Criterion[] = [
  {
    criterion: 'The same text always gives the same offline vector.',
    status: 'met (offline test)',
    evidence: 'tests/unit/test_embedders.py: test_same_text_always_gives_the_same_offline_vector',
  },
  {
    criterion: 'A dimension mismatch is rejected before any write.',
    status: 'met (offline test)',
    evidence: 'tests/unit/test_store.py: test_dimension_mismatch_is_rejected_before_any_write',
  },
  {
    criterion: 'Switching provider needs only a configuration change (tested).',
    status: 'met (offline test)',
    evidence: 'tests/unit/test_embedders.py: test_switching_provider_needs_only_a_configuration_change',
  },
  {
    criterion: 'Stored vectors record provider and model.',
    status: 'met (offline test)',
    evidence: 'tests/unit/test_store.py: test_stored_vectors_record_provider_and_model',
  },
];
