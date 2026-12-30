"""MCP server exposing the embedding tools (Model Context Protocol, official Python SDK / FastMCP).

Run over stdio for an MCP client:  python -m app.mcp_server
Each tool takes the verified account_id from the host; the model never chooses the scope.
"""

from __future__ import annotations

from typing import Any

from mcp.server.fastmcp import FastMCP

from app import tools as embed_tools
from app.config import get_settings
from app.llm import Embedder, build_embedder
from app.store import VectorStore, build_store

mcp = FastMCP("embeddings-vector")
_store: VectorStore | None = None
_embedder: Embedder | None = None


def bind(store: VectorStore, embedder: Embedder) -> None:
    global _store, _embedder
    _store, _embedder = store, embedder


def _deps() -> tuple[VectorStore, Embedder]:
    global _store, _embedder
    if _store is None or _embedder is None:
        settings = get_settings()
        bind(build_store(settings.database_url, settings.embedding_dimensions), build_embedder(settings))
    assert _store is not None and _embedder is not None
    return _store, _embedder


@mcp.tool(name="embeddings.provider")
def provider() -> dict[str, Any]:
    """The configured embedding provider, model and dimensions."""
    store, embedder = _deps()
    return embed_tools.provider_info(embedder, store.dimensions)


@mcp.tool(name="vectors.index")
def index(account_id: str, documents: list[dict[str, str]]) -> dict[str, Any]:
    """Mask, embed and store documents ({id, content}) for a verified account."""
    store, embedder = _deps()
    return embed_tools.index_documents(store, embedder, account_id, documents)


@mcp.tool(name="vectors.search")
def search(account_id: str, query: str, k: int = 3) -> list[dict[str, Any]]:
    """Nearest stored documents by cosine distance for a verified account."""
    store, embedder = _deps()
    return embed_tools.search(store, embedder, account_id, query, k)


if __name__ == "__main__":
    mcp.run()
