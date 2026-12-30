# Architecture

Embedding providers chosen by configuration, and vector helpers that protect pgvector writes and queries.

```mermaid
flowchart LR
  Client["Client or gateway (sets X-Account-Id)"] --> API["FastAPI app (app/main.py)"]
  MCP["MCP host (stdio)"] --> MCPS["FastMCP server (app/mcp_server.py)"]
  API --> Tools["Tools (app/tools.py)"]
  MCPS --> Tools
  API --> Agent["RetrievalAgent (app/agent.py)"]
  Agent --> Tools
  Tools --> Factory["build_embedder (app/llm.py)"]
  Factory -->|"EMBED_EMBEDDING_PROVIDER=offline"| Hash["OfflineHashEmbedder (blake2b, deterministic)"]
  Factory -->|"EMBED_EMBEDDING_PROVIDER=bedrock"| Bedrock["BedrockEmbedder"]
  Bedrock --> BR[("Amazon Bedrock InvokeModel")]
  Tools --> Store["VectorStore (app/store.py)"]
  Store -->|"no EMBED_DATABASE_URL"| Mem["MemoryVectorStore (tests, demo)"]
  Store -->|"EMBED_DATABASE_URL"| PG[("PostgreSQL 16 + pgvector")]
```

## Boundaries

- `main.py` and `mcp_server.py` only parse input, call `tools.py`, and map errors to `{code, message}`.
- `tools.py` is the only layer with side effects (writes). It masks text, embeds it, checks every dimension, then writes.
- `llm.py` holds the provider factory. Switching provider is a configuration change; no call site changes.
- `store.py` holds the vector contract. Both stores reject a wrong dimension before any write.

## AWS services

| Service | Used for | How it is reached |
|---|---|---|
| Amazon Bedrock | Managed embedding model (Titan Text Embeddings V2) | `BedrockEmbedder`, only when `EMBED_EMBEDDING_PROVIDER=bedrock` |
| Aurora PostgreSQL with pgvector | Vector storage and cosine search | `PgVectorStore`, when `EMBED_DATABASE_URL` is set. Compose uses `pgvector/pgvector:pg16` locally |
| Systems Manager Parameter Store | Provider configuration (not wired in this repo) | Would feed the environment; see README "Not exercised" |

No Azure service is used.
