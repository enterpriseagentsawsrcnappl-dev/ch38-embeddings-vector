"""Plain-Python tools. The only place side effects happen: writes to the vector store.

REST routes (main.py) and MCP tools (mcp_server.py) both call these functions.
The account comes from the gateway header (X-Account-Id), never from the request body.
Text is masked before it is embedded or stored, so raw personal data never reaches the provider.
"""

from __future__ import annotations

import math
import re
from typing import Any

from app.llm import Embedder
from app.store import Hit, VectorRow, VectorStore, check_dimensions

_EMAIL = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
_CARD = re.compile(r"\b(?:\d[ -]?){13,16}\b")
_PHONE = re.compile(r"\+?\d[\d -]{8,}\d")
MAX_DOCS = 200
MAX_TOP_K = 20


def mask(text: str) -> str:
    """Mask email addresses, card-like and phone-like numbers. Applied before storage and embedding."""
    text = _EMAIL.sub("[email]", text)
    text = _CARD.sub("[card]", text)
    return _PHONE.sub("[phone]", text)


def provider_info(embedder: Embedder, dimensions: int) -> dict[str, Any]:
    return {
        "provider": embedder.provider,
        "model": embedder.model_name,
        "dimensions": dimensions,
        "deterministic": embedder.provider == "offline",
        "note": (
            "offline-hash is lexical feature hashing for tests and demos, not a neural model"
            if embedder.provider == "offline"
            else "managed embedding model on Amazon Bedrock"
        ),
    }


def index_documents(
    store: VectorStore, embedder: Embedder, account_id: str, docs: list[dict[str, str]]
) -> dict[str, Any]:
    """Mask, embed and store documents. Every vector is dimension-checked before the first write."""
    if not docs:
        raise ValueError("at least one document is required")
    if len(docs) > MAX_DOCS:
        raise ValueError(f"at most {MAX_DOCS} documents per call")
    masked = [(d["id"], mask(d["content"])) for d in docs]
    vectors = embedder.embed_documents([content for _, content in masked])
    for vector in vectors:
        check_dimensions(vector, store.dimensions)  # raises before any write
    rows = [
        VectorRow(
            id=doc_id,
            account_id=account_id,
            content=content,
            provider=embedder.provider,
            model=embedder.model_name,
            embedding=vector,
        )
        for (doc_id, content), vector in zip(masked, vectors)
    ]
    written = store.upsert(rows)
    return {"indexed": written, "provider": embedder.provider, "model": embedder.model_name}


def embed_text(embedder: Embedder, dimensions: int, text: str, buckets: int = 16) -> dict[str, Any]:
    """Embed one text (masked first) and return a summary of the vector. Nothing is stored."""
    masked = mask(text)
    vector = embedder.embed_query(masked)
    check_dimensions(vector, dimensions)
    size = len(vector) // buckets
    bins = [round(sum(v * v for v in vector[i * size:(i + 1) * size]), 6) for i in range(buckets)]
    return {
        "masked_text": masked,
        "provider": embedder.provider,
        "model": embedder.model_name,
        "dimensions": dimensions,
        "deterministic": embedder.provider == "offline",
        "norm": round(math.sqrt(sum(v * v for v in vector)), 6),
        "nonzero": sum(1 for v in vector if abs(v) > 1e-12),
        "min_value": round(min(vector), 6),
        "max_value": round(max(vector), 6),
        "head": [round(v, 6) for v in vector[:8]],
        "buckets": bins,
    }


def search(store: VectorStore, embedder: Embedder, account_id: str, query: str, k: int = 3) -> list[dict[str, Any]]:
    """Nearest documents by cosine distance, scoped to the verified account."""
    if not 1 <= k <= MAX_TOP_K:
        raise ValueError(f"k must be between 1 and {MAX_TOP_K}")
    vector = embedder.embed_query(mask(query))
    check_dimensions(vector, store.dimensions)
    return [_hit_out(h) for h in store.search(account_id, vector, k)]


def _hit_out(hit: Hit) -> dict[str, Any]:
    return {
        "id": hit.id,
        "content": hit.content,
        "provider": hit.provider,
        "model": hit.model,
        "cosine_distance": round(hit.cosine_distance, 6),
    }


def collection_size(store: VectorStore, account_id: str) -> int:
    return store.count(account_id)
