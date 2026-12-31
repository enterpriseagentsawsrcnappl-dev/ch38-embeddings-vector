# ch38-embeddings-vector

Book chapter 38: Semantic Memory, Vector Databases and Knowledge Retrieval. A standalone platform component that chooses an embedding provider from configuration, stores and searches vectors in PostgreSQL with pgvector (cosine distance), and refuses any vector whose dimension does not match.

- **PRD:** [PRD-CH38-EMBEDDINGS-VECTOR.md](../../../PRDs/PRD-CH38-EMBEDDINGS-VECTOR.md)
- **Ports:** UI `18038`, API `19038`, Postgres (pgvector) `25038`
- **Managed embeddings:** Amazon Bedrock only (Titan Text Embeddings V2). No Azure services.
- **Offline default:** `offline` provider, a deterministic blake2b feature-hash embedder. It is lexical, not a neural model, and the API says so.

## Architecture and flow

```mermaid
flowchart LR
  Client["Client (sets X-Account-Id)"] --> API["FastAPI /v1/*"]
  API --> Tools["tools.py: mask, embed, check dimensions, write"]
  Tools --> Factory["build_embedder: EMBED_EMBEDDING_PROVIDER"]
  Factory --> Offline["offline: OfflineHashEmbedder"]
  Factory --> Bedrock["bedrock: BedrockEmbedder"]
  Tools --> Store["VectorStore: MemoryVectorStore or PgVectorStore"]
```

Full diagrams (not rendered, syntax checked by eye): [docs/architecture.md](docs/architecture.md), [docs/request-flow.md](docs/request-flow.md), [docs/agentic-flow.md](docs/agentic-flow.md), [docs/mcp-agent-invocations.md](docs/mcp-agent-invocations.md).

## Run with Docker Compose

```bash
docker compose up --build
# React UI:    http://localhost:18038
# Swagger UI:  http://localhost:19038/docs
# OpenAPI:     http://localhost:19038/openapi.json
```

The compose stack runs three services: `postgres` (`pgvector/pgvector:pg16`, host port 25038), `api` (host port 19038) and `ui` (host port 18038, built from `ui/`). The UI waits for the API to be healthy. The database password is a local-only demo value.

## UI

The React UI (`ui/`, Vite + React 18 + TypeScript) runs on port **18038**. Its dev and preview servers forward `/api/*` to the API with the `/api` prefix removed, and forward `/openapi.json` and `/docs` directly. Run it on its own with `cd ui && npm ci && npm run dev` (dev server on 18038; set `API_PROXY_TARGET` to the API, default `http://localhost:19038`).

Left menu, in order:

- **Overview**: provider in use, model, dimensions and store as status cards; an animated pipeline diagram; and an embed form. Enter a text and the UI calls `POST /v1/embed`, then shows the vector summary (norm, non-zero count, energy by slice, first components) and the provider. The provider is `offline` unless `EMBED_EMBEDDING_PROVIDER` is changed.
- **API reference**: every operation in `/openapi.json` with method, path, summary, tags, request and response models, and a link to Swagger (`/docs`).
- **Knowledge Base**: **Term glossary** (17 terms, each with where it appears in the code), **About this Project** (purpose, PRD link, implemented items, the README "Not exercised" list, and the PRD acceptance criteria with status), **Tools & Frameworks** (name, version and role, from `pyproject.toml`, `ui/package-lock.json` and the Dockerfiles), and **Code explainer** (file by file with excerpts, and the request flows).
- **Check My Understanding** (bottom of the left menu): 9 multiple-choice questions, four options each, one correct answer, with explanations.

UI tests run offline with Vitest and no backend: `cd ui && npm test` (see the count below). `npm run build` runs the type check and the production build.

## Screenshots

Captured from the running compose stack (Chrome headless, 1400 by 1000):

![Overview](docs/screenshots/ui-overview.png)
![API reference](docs/screenshots/ui-api-reference.png)
![Term glossary](docs/screenshots/ui-knowledge-glossary.png)
![About this Project](docs/screenshots/ui-knowledge-about.png)
![Tools & Frameworks](docs/screenshots/ui-knowledge-tools.png)
![Code explainer](docs/screenshots/ui-knowledge-code.png)
![Check My Understanding](docs/screenshots/ui-check-my-understanding.png)
![Swagger UI](docs/screenshots/swagger.png)

## Run the unit tests (no Docker, no AWS)

```bash
pip install -e ".[test]"
pytest -q tests/unit --cov=app --cov-report=term-missing
```

## Configuration

| Variable | Default | Meaning |
|---|---|---|
| `EMBED_EMBEDDING_PROVIDER` | `offline` | `offline` or `bedrock`. Switching is configuration only. |
| `EMBED_EMBEDDING_DIMENSIONS` | `256` | Must match the pgvector column and the provider output. |
| `EMBED_DATABASE_URL` | unset | Unset: in-memory store. Set: PostgreSQL with pgvector. |
| `EMBED_BEDROCK_MODEL_ID` | `amazon.titan-embed-text-v2:0` | Bedrock embedding model. |
| `EMBED_AWS_REGION` | `us-east-1` | Bedrock region. |
| `EMBED_BEDROCK_CONNECT_TIMEOUT` / `EMBED_BEDROCK_READ_TIMEOUT` | `3` / `15` s | Bounded timeouts. |
| `EMBED_BEDROCK_MAX_ATTEMPTS` | `3` | Bounded retries. |
| `EMBED_MAX_COSINE_DISTANCE` | `0.9` | `/v1/answers` refuses hits farther than this. |
| `EMBED_SEED_DEMO` | `true` | Index the synthetic demo documents at start-up (idempotent). Set `false` with Bedrock to avoid calls at start-up. |

## Endpoints

Every `/v1/*` route requires the `X-Account-Id` header, set by the gateway. Errors use `{"code", "message"}`.

| Method | Path | Purpose | Success |
|---|---|---|---|
| GET | `/health/live` | Liveness | 200 |
| GET | `/health/ready` | Readiness, provider and store | 200 |
| GET | `/v1/meta/provider` | Provider, model, dimensions, deterministic flag | 200 |
| POST | `/v1/embed` | Embed one text (masked first) and return a summary of the vector; nothing is stored | 200 |
| POST | `/v1/documents` | Mask, embed and store up to 200 documents | 201 |
| GET | `/v1/documents/count` | Stored vectors for the account | 200 |
| POST | `/v1/search` | Nearest documents by cosine distance (`k` 1 to 20) | 200 |
| POST | `/v1/answers` | Answer from the closest document, or refuse | 200 |

Example embed call (the response shows the provider in use):

```bash
curl -s -X POST http://localhost:19038/v1/embed \
  -H "X-Account-Id: ACC-DEMO-0001" -H "Content-Type: application/json" \
  -d '{"text":"Meal allowance on travel"}'
```

Error codes: `unauthenticated` (401), `invalid_input` (422), `dimension_mismatch` (422), `embedding_failed` (502, provider failure is never reported as success).

Example:

```bash
curl -s -X POST http://localhost:19038/v1/search \
  -H "X-Account-Id: ACC-DEMO-0001" -H "Content-Type: application/json" \
  -d '{"query":"meal allowance on travel","k":2}'
```

## Interfaces

- REST: documented in Swagger (`/docs`) and `/openapi.json`. Every route has a summary, tags and typed models.
- MCP: `python -m app.mcp_server` (stdio, FastMCP).

## MCP tools

| Tool | Arguments | Returns |
|---|---|---|
| `embeddings.provider` | none | Provider, model, dimensions |
| `vectors.index` | `account_id`, `documents: [{id, content}]` | Indexed count, provider, model |
| `vectors.search` | `account_id`, `query`, `k` | Hits with provider, model, cosine distance |

## Tests

59 unit tests in `tests/unit/`, run offline. Measured: **59 passed, 94% line coverage of `app/`** (`pytest -q tests/unit --cov=app`). UI tests: `cd ui && npm test` (41 Vitest tests, offline, no backend); `npm run build` passes. Lines not covered are the `PgVectorStore` methods and the uncovered `Settings` branch (they need the compose database), and a few `main.py` and `mcp_server.py` start-up branches.

Acceptance criteria covered by named tests:

| PRD criterion | Test |
|---|---|
| Same text always gives the same offline vector | `test_same_text_always_gives_the_same_offline_vector` |
| Vector is stable across processes | `test_offline_vector_matches_golden_digest_across_processes` |
| Dimension mismatch rejected before any write | `test_dimension_mismatch_is_rejected_before_any_write`, `test_index_with_wrong_embedder_dimension_writes_nothing` |
| Switching provider needs only a configuration change | `test_switching_provider_needs_only_a_configuration_change` |
| Stored vectors record provider and model | `test_stored_vectors_record_provider_and_model`, `test_index_records_provider_and_model_in_the_result` |
| Deterministic offline embedder for tests (FR 2) | `test_offline_vector_is_unit_length_for_nonempty_text` and the embedder tests |
| Cosine distance ranking (FR 4) | `test_search_orders_by_cosine_distance_and_respects_k` |
| Failures reported, never success (reliability) | `test_bedrock_failure_is_reported_not_treated_as_success`, `test_embedding_failure_is_reported_as_bad_gateway` |
| Bounded timeouts and retries | `test_bedrock_client_is_built_with_bounded_timeouts_and_retries` |
| Masking before storage and embedding | `test_index_masks_text_before_it_is_embedded`, `test_mask_removes_emails_cards_and_phone_numbers` |
| Tenant scope | `test_search_is_scoped_to_the_account`, `test_agent_never_answers_from_another_accounts_documents` |
| Idempotent writes | `test_upsert_is_idempotent_on_account_and_id` |
| Swagger and OpenAPI | `test_openapi_documents_every_route_with_summary_and_tags` |

## Not exercised

- **Amazon Bedrock live calls.** `BedrockEmbedder` is tested with a fake client only. The real `invoke_model` response shape and IAM permissions are not verified here.
- **PostgreSQL / pgvector store.** `PgVectorStore` (extension, table, HNSW index, upsert, `<=>` search) is not covered by unit tests. It needs the compose database.
- **Live compose stack.** See "Docker check" below.
- **Aurora PostgreSQL** (the PRD's production store). Only the local pgvector image is used.
- **Systems Manager Parameter Store** configuration loading. Not implemented; configuration comes from environment variables.
- **Dashboards, runbook, traces and metrics** (PRD week 3). Not built.
- **Production readiness.** Local tests are not evidence of it (PRD section 10).

## Docker check

Docker was not running when this project was built, so `docker compose up` was not run. The compose file was checked with `docker compose config` only, which needs no daemon.

## Check My Understanding

1. **Why does the offline embedder use blake2b and not Python's built-in `hash()`?**
   Python salts `hash()` for strings per process (PYTHONHASHSEED), so vectors would change between runs. blake2b is unsalted, so the same text gives the same vector in every process. The golden-digest test guards this.

2. **Where is a dimension mismatch caught, and why before the write?**
   `tools.index_documents` checks every vector with `check_dimensions` before calling `store.upsert`. `upsert` checks the whole batch again before writing any row. A bad vector therefore never reaches pgvector, and a partial batch is not written.

3. **How do you switch from the offline provider to Bedrock?**
   Set `EMBED_EMBEDDING_PROVIDER=bedrock` (and region, model id, dimensions). `build_embedder` in `app/llm.py` returns a different class. No route, tool or store code changes. The test `test_switching_provider_needs_only_a_configuration_change` checks this.

4. **Why does each stored row carry `provider` and `model`?**
   Vectors from different models are not comparable. Recording the provider and model lets a reader see which model produced a hit, and lets a later migration find rows that need re-embedding.

5. **Why is the account taken from `X-Account-Id` and not from the request body?**
   The gateway verifies the caller and sets the header. A client that can edit the body could otherwise search another account's vectors. Search and count are filtered by the account from the header, and the test `test_search_is_scoped_to_the_account` checks this.

6. **Why does `/v1/answers` refuse instead of returning the nearest document?**
   Deny by default. A hit farther than `EMBED_MAX_COSINE_DISTANCE` is not evidence for an answer, so the agent returns `answered: false`. Otherwise a question about an unrelated topic would get an unrelated document as its answer.

7. **Why is the offline embedder not a production retrieval model?**
   It hashes words and word pairs. It captures shared vocabulary, not meaning, so "car" and "automobile" are unrelated. It exists so tests are deterministic and cheap. Production uses Bedrock, and retrieval quality needs evaluation with real data.

8. **Why is `PgVectorStore` not part of the unit tests?**
   Unit tests must run without credentials or Docker. The PostgreSQL branch needs a live pgvector database, so it is covered by the compose check and listed under "Not exercised".

## Namespace and layout

```
app/
  config.py       Settings (env prefix EMBED_)
  store.py        VectorStore protocol, MemoryVectorStore, PgVectorStore, dimension check, cosine distance
  llm.py          Embedder protocol, OfflineHashEmbedder, BedrockEmbedder, build_embedder
  tools.py        mask, index_documents, search (the only side effects)
  agent.py        RetrievalAgent: plain loop, answer or refuse
  mcp_server.py   FastMCP tools
  seed.py         synthetic demo documents
  main.py         FastAPI app
tests/unit/       offline tests
ui/               React UI (Vite, Vitest), port 18038
docs/             Mermaid architecture and flow docs, screenshots
```

**Compose verification (31 Dec 2026):** `docker compose up --build` started the API and PostgreSQL containers, and `GET http://localhost:19038/health/live` returned HTTP 200. Statements elsewhere in this README that say the stack was not run describe the original build pass; this check ran afterwards.
