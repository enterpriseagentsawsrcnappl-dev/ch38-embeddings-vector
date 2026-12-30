"""Vector store. MemoryVectorStore for tests and demos; PgVectorStore for the compose stack.

Both expose the same contract:
  * every write is checked against the configured dimensions before anything is stored
    (`check_dimensions`), so a mismatched vector never reaches the table;
  * writes are idempotent: the key is (account_id, id), so re-indexing replaces the row;
  * every stored row records the provider and model name that produced the vector;
  * search ranks by cosine distance (smaller is closer).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Protocol


class DimensionMismatch(ValueError):
    """A vector's length does not match the store's configured dimensions."""


@dataclass(frozen=True)
class VectorRow:
    id: str
    account_id: str
    content: str
    provider: str
    model: str
    embedding: list[float]


@dataclass(frozen=True)
class Hit:
    id: str
    content: str
    provider: str
    model: str
    cosine_distance: float


def check_dimensions(vector: list[float], expected: int) -> None:
    """Raise before any write or query if the length is wrong."""
    if len(vector) != expected:
        raise DimensionMismatch(f"vector has {len(vector)} dimensions, store expects {expected}")


def vector_literal(vec: list[float]) -> str:
    """pgvector text input format, e.g. [0.10000000,0.20000000]."""
    return "[" + ",".join(f"{x:.8f}" for x in vec) + "]"


def cosine_distance(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    if na == 0.0 or nb == 0.0:
        return 1.0
    return 1.0 - dot / (na * nb)


class VectorStore(Protocol):
    dimensions: int

    def upsert(self, rows: list[VectorRow]) -> int: ...
    def search(self, account_id: str, vector: list[float], k: int) -> list[Hit]: ...
    def count(self, account_id: str) -> int: ...


class MemoryVectorStore:
    def __init__(self, dimensions: int) -> None:
        self.dimensions = dimensions
        self._rows: dict[tuple[str, str], VectorRow] = {}

    def upsert(self, rows: list[VectorRow]) -> int:
        # Validate the whole batch first: one bad vector writes nothing.
        for row in rows:
            check_dimensions(row.embedding, self.dimensions)
        for row in rows:
            self._rows[(row.account_id, row.id)] = row
        return len(rows)

    def search(self, account_id: str, vector: list[float], k: int) -> list[Hit]:
        check_dimensions(vector, self.dimensions)
        scored = [
            Hit(r.id, r.content, r.provider, r.model, cosine_distance(vector, r.embedding))
            for (acc, _), r in self._rows.items()
            if acc == account_id
        ]
        scored.sort(key=lambda h: (h.cosine_distance, h.id))
        return scored[:k]

    def count(self, account_id: str) -> int:
        return sum(1 for acc, _ in self._rows if acc == account_id)


class PgVectorStore:
    """pgvector table. Creates the extension, table and HNSW cosine index on first use."""

    def __init__(self, database_url: str, dimensions: int) -> None:
        import psycopg

        self.dimensions = dimensions
        self._conn = psycopg.connect(database_url, autocommit=True, connect_timeout=5)
        self._conn.execute("CREATE EXTENSION IF NOT EXISTS vector")
        self._conn.execute(
            "CREATE TABLE IF NOT EXISTS embeddings ("
            " account_id text NOT NULL, id text NOT NULL, content text NOT NULL,"
            " provider text NOT NULL, model text NOT NULL,"
            f" embedding vector({int(dimensions)}) NOT NULL,"
            " created_at timestamptz NOT NULL DEFAULT now(),"
            " PRIMARY KEY (account_id, id))"
        )
        self._conn.execute(
            "CREATE INDEX IF NOT EXISTS embeddings_cosine_idx ON embeddings USING hnsw (embedding vector_cosine_ops)"
        )

    def upsert(self, rows: list[VectorRow]) -> int:
        for row in rows:
            check_dimensions(row.embedding, self.dimensions)
        with self._conn.transaction():
            for row in rows:
                self._conn.execute(
                    "INSERT INTO embeddings (account_id, id, content, provider, model, embedding) "
                    "VALUES (%s, %s, %s, %s, %s, %s::vector) "
                    "ON CONFLICT (account_id, id) DO UPDATE SET content = EXCLUDED.content, "
                    "provider = EXCLUDED.provider, model = EXCLUDED.model, embedding = EXCLUDED.embedding",
                    (row.account_id, row.id, row.content, row.provider, row.model, vector_literal(row.embedding)),
                )
        return len(rows)

    def search(self, account_id: str, vector: list[float], k: int) -> list[Hit]:
        check_dimensions(vector, self.dimensions)
        rows = self._conn.execute(
            "SELECT id, content, provider, model, embedding <=> %s::vector AS dist "
            "FROM embeddings WHERE account_id = %s ORDER BY dist, id LIMIT %s",
            (vector_literal(vector), account_id, k),
        ).fetchall()
        return [Hit(r[0], r[1], r[2], r[3], float(r[4])) for r in rows]

    def count(self, account_id: str) -> int:
        return self._conn.execute("SELECT count(*) FROM embeddings WHERE account_id = %s", (account_id,)).fetchone()[0]


def build_store(database_url: str | None, dimensions: int) -> VectorStore:
    return PgVectorStore(database_url, dimensions) if database_url else MemoryVectorStore(dimensions)


__all__ = [
    "DimensionMismatch", "VectorRow", "Hit", "VectorStore", "MemoryVectorStore", "PgVectorStore",
    "build_store", "check_dimensions", "cosine_distance", "vector_literal",
]
