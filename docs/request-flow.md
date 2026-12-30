# Request flow

## Index documents (`POST /v1/documents`)

```mermaid
sequenceDiagram
  participant C as Client
  participant A as API
  participant T as tools.index_documents
  participant E as Embedder
  participant S as VectorStore
  C->>A: POST /v1/documents with X-Account-Id
  A->>A: reject missing header (401) or bad body (422)
  A->>T: index_documents(store, embedder, account, docs)
  T->>T: mask emails, cards and phones
  T->>E: embed_documents(masked texts)
  E-->>T: vectors (or EmbeddingError, reported as 502)
  T->>T: check_dimensions on every vector
  alt any dimension wrong
    T-->>A: DimensionMismatch, nothing written (422)
  else all match
    T->>S: upsert rows with provider and model
    S-->>T: count (idempotent on account and id)
    T-->>A: indexed, provider, model
  end
  A-->>C: 201 Created
```

## Search (`POST /v1/search`)

```mermaid
sequenceDiagram
  participant C as Client
  participant T as tools.search
  participant E as Embedder
  participant S as VectorStore
  C->>T: query with account
  T->>T: mask query, embed_query
  T->>T: check_dimensions(query vector)
  T->>S: search(account, vector, k) ordered by cosine distance
  S-->>T: hits with provider, model, distance
  T-->>C: results (200)
```

## Answer (`POST /v1/answers`)

```mermaid
flowchart TD
  Q["question"] --> S["search top 3 for the account"]
  S --> D{"any hit within max_cosine_distance?"}
  D -->|yes| A["answer = closest document, with provider and model"]
  D -->|no| R["refuse: answered = false, no matches"]
```
