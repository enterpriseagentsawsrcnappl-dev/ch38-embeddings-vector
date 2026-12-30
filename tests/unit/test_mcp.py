import asyncio

from app import mcp_server
from app.tools import index_documents


def _names():
    tools = asyncio.run(mcp_server.mcp.list_tools())
    return {t.name for t in tools}


def test_mcp_exposes_the_three_embedding_tools():
    assert {"embeddings.provider", "vectors.index", "vectors.search"} <= _names()


def test_mcp_search_tool_returns_scoped_results(store, embedder):
    mcp_server.bind(store, embedder)
    index_documents(store, embedder, "ACC-M", [{"id": "m1", "content": "Expense claims close monthly."}])
    hits = mcp_server.search("ACC-M", "expense claims", 1)
    assert hits[0]["id"] == "m1"
    assert mcp_server.search("ACC-OTHER", "expense claims", 1) == []


def test_mcp_provider_tool_reports_configuration(store, embedder):
    mcp_server.bind(store, embedder)
    info = mcp_server.provider()
    assert info["provider"] == "offline" and info["dimensions"] == store.dimensions


def test_mcp_tool_call_round_trip(store, embedder):
    mcp_server.bind(store, embedder)
    result = asyncio.run(mcp_server.mcp.call_tool("embeddings.provider", {}))
    assert "offline" in str(result)
