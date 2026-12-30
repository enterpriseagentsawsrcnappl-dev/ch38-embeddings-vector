# MCP and REST invocations

The MCP server (`app/mcp_server.py`, FastMCP, `mcp==1.30.0`) and the REST routes call the same functions in `app/tools.py`.

```mermaid
sequenceDiagram
  participant H as MCP host
  participant M as FastMCP server
  participant T as tools
  participant S as VectorStore
  H->>M: tools/call vectors.search {account_id, query, k}
  M->>T: search(store, embedder, account_id, query, k)
  T->>S: search(account_id, vector, k)
  S-->>T: hits
  T-->>M: list of hits
  M-->>H: tool result
```

Tools exposed: `embeddings.provider`, `vectors.index`, `vectors.search`. The account is passed by the host, which must verify it. The model does not choose the scope.

Run over stdio: `python -m app.mcp_server` (needs the same `EMBED_*` environment as the API).
