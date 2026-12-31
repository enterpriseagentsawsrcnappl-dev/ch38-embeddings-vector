export interface Question {
  id: string;
  question: string;
  options: string[];
  /** Index into options of the single correct answer. */
  answer: number;
  explanation: string;
}

export const QUESTIONS: Question[] = [
  {
    id: 'q-provider-factory',
    question: 'Which function chooses the embedding provider from configuration?',
    options: ['app/main.py: index_documents', 'app/llm.py: build_embedder', 'app/store.py: build_store', 'app/seed.py: seed'],
    answer: 1,
    explanation: 'build_embedder reads settings.embedding_provider (EMBED_EMBEDDING_PROVIDER) and returns OfflineHashEmbedder or BedrockEmbedder.',
  },
  {
    id: 'q-blake2b',
    question: 'Why does the offline embedder hash features with blake2b instead of Python hash()?',
    options: [
      'blake2b produces longer vectors',
      'Python hash() is salted per process, so vectors would change between runs',
      'pgvector requires blake2b',
      'hash() is slower than blake2b',
    ],
    answer: 1,
    explanation: 'hash() on strings is randomised per process (PYTHONHASHSEED). blake2b is unsalted, so the same text gives the same vector in every process.',
  },
  {
    id: 'q-dimension-check',
    question: 'Where is a wrong-length vector rejected, and when?',
    options: [
      'Only inside the pgvector server, after the write',
      'In tools.index_documents, before store.upsert is called',
      'In the browser, before the request is sent',
      'Only in mcp_server.py',
    ],
    answer: 1,
    explanation: 'index_documents calls check_dimensions on every vector before store.upsert. upsert checks the batch again before writing any row.',
  },
  {
    id: 'q-account-header',
    question: 'Where does the account for a /v1 request come from?',
    options: ['The account_id field of the request body', 'The X-Account-Id header set by the gateway', 'A query string parameter', 'The seed data file'],
    answer: 1,
    explanation: 'get_account_id in app/main.py reads X-Account-Id. The body never sets the scope, so a client cannot search another account.',
  },
  {
    id: 'q-cosine-zero',
    question: 'What does a cosine distance of 0 between two vectors mean?',
    options: ['The vectors are orthogonal', 'The vectors point in the same direction', 'The vectors are opposite', 'The distance was not computed'],
    answer: 1,
    explanation: 'Cosine distance is 1 minus the cosine similarity. Identical direction gives similarity 1 and distance 0.',
  },
  {
    id: 'q-refusal',
    question: 'What does POST /v1/answers return when the closest hit is farther than EMBED_MAX_COSINE_DISTANCE?',
    options: [
      'The closest document anyway',
      'HTTP 500 with a stack trace',
      'answered: false and an empty matches list',
      'The demo seed document',
    ],
    answer: 2,
    explanation: 'RetrievalAgent.handle keeps only hits within max_cosine_distance. If none remain it refuses, so the response has answered false and matches is empty.',
  },
  {
    id: 'q-masked-embed',
    question: 'Which text is embedded by POST /v1/embed?',
    options: ['The raw text from the request', 'The masked text, after emails and card or phone numbers are replaced', 'The account id', 'The SHA-256 of the text'],
    answer: 1,
    explanation: 'embed_text calls mask(text) first and embeds the masked string. The response returns masked_text so the caller can see what was embedded.',
  },
  {
    id: 'q-default-provider',
    question: 'Which provider does the default configuration use?',
    options: [
      'bedrock with Titan Text Embeddings V2',
      'offline, the deterministic blake2b feature hash',
      'a hosted large language model',
      'a local transformer model',
    ],
    answer: 1,
    explanation: 'Config default embedding_provider is "offline". The response says deterministic is true and the note says it is lexical feature hashing, not a neural model.',
  },
  {
    id: 'q-search-operator',
    question: 'Which pgvector operator does PgVectorStore.search use to rank by cosine distance?',
    options: ['<->', '<#>', '<=>', '='],
    answer: 2,
    explanation: 'The search query uses embedding <=> %s::vector, the cosine distance operator, with ORDER BY dist, id LIMIT k.',
  },
];
