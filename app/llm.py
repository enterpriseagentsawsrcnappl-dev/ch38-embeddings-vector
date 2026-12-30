"""Embedding providers (the model adapter of this project).

Provider is chosen by configuration only (EMBED_EMBEDDING_PROVIDER); no code changes:
  * OfflineHashEmbedder: deterministic feature hashing (blake2b). Default, used by tests and the demo.
    It is lexical, not a neural model, and it says so in /v1/meta/provider.
  * BedrockEmbedder: Amazon Bedrock managed embedding model (Titan Text Embeddings V2) via
    bedrock-runtime InvokeModel. Needs AWS credentials; never used by unit tests.

Every provider returns L2-normalised vectors of `dimensions` length, so cosine search behaves the same.
"""

from __future__ import annotations

import hashlib
import json
import math
import re
from collections import Counter
from typing import Any, Protocol

from app.config import Settings

_TOKEN = re.compile(r"[a-z0-9]+")
_STOP = frozenset(
    "a an and are as at be by for from has have in is it its of on or that the this to was were will with".split()
)


class EmbeddingError(RuntimeError):
    """The provider failed or returned an unusable vector. Never reported as success."""


class Embedder(Protocol):
    provider: str
    model_name: str
    dimensions: int

    def embed_documents(self, texts: list[str]) -> list[list[float]]: ...
    def embed_query(self, text: str) -> list[float]: ...


class OfflineHashEmbedder:
    provider = "offline"
    model_name = "offline-hash-v1"

    def __init__(self, dimensions: int = 256) -> None:
        if dimensions < 8:
            raise ValueError("dimensions must be at least 8")
        self.dimensions = dimensions

    def _features(self, text: str) -> Counter[str]:
        tokens = [t for t in _TOKEN.findall(text.lower()) if t not in _STOP]
        feats: Counter[str] = Counter(tokens)
        feats.update(f"{a}_{b}" for a, b in zip(tokens, tokens[1:]))
        return feats

    def _vector(self, text: str) -> list[float]:
        vec = [0.0] * self.dimensions
        for feature, count in self._features(text).items():
            digest = hashlib.blake2b(feature.encode("utf-8"), digest_size=8).digest()
            index = int.from_bytes(digest[:4], "little") % self.dimensions
            sign = 1.0 if digest[4] & 1 else -1.0
            vec[index] += sign * (1.0 + math.log(count))
        norm = math.sqrt(sum(v * v for v in vec)) or 1.0
        return [v / norm for v in vec]

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return [self._vector(t) for t in texts]

    def embed_query(self, text: str) -> list[float]:
        return self._vector(text)


class BedrockEmbedder:
    """Amazon Bedrock InvokeModel for Titan Text Embeddings V2. Timeouts and retries are bounded."""

    provider = "bedrock"

    def __init__(self, settings: Settings, client: Any | None = None) -> None:
        self.model_name = settings.bedrock_model_id
        self.dimensions = settings.embedding_dimensions
        if client is None:
            import boto3
            from botocore.config import Config

            client = boto3.client(
                "bedrock-runtime",
                region_name=settings.aws_region,
                config=Config(
                    connect_timeout=settings.bedrock_connect_timeout,
                    read_timeout=settings.bedrock_read_timeout,
                    retries={"max_attempts": settings.bedrock_max_attempts, "mode": "standard"},
                ),
            )
        self._client = client

    def _embed_one(self, text: str) -> list[float]:
        body = json.dumps({"inputText": text, "dimensions": self.dimensions, "normalize": True})
        try:
            resp = self._client.invoke_model(
                modelId=self.model_name, body=body, contentType="application/json", accept="application/json"
            )
            payload = json.loads(resp["body"].read())
        except Exception as exc:  # botocore errors, throttling, bad JSON: all reported as failures
            raise EmbeddingError(f"bedrock embedding call failed: {type(exc).__name__}") from exc
        vector = payload.get("embedding")
        if not isinstance(vector, list) or len(vector) != self.dimensions:
            raise EmbeddingError("bedrock returned a vector with the wrong dimensions")
        return [float(x) for x in vector]

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return [self._embed_one(t) for t in texts]

    def embed_query(self, text: str) -> list[float]:
        return self._embed_one(text)


def build_embedder(settings: Settings, bedrock_client: Any | None = None) -> Embedder:
    """Factory: the configured provider. Unknown names fail at start-up, not at first request."""
    provider = settings.embedding_provider
    if provider == "offline":
        return OfflineHashEmbedder(settings.embedding_dimensions)
    if provider == "bedrock":
        return BedrockEmbedder(settings, bedrock_client)
    raise ValueError(f"unknown EMBED_EMBEDDING_PROVIDER: {provider!r} (use 'offline' or 'bedrock')")
