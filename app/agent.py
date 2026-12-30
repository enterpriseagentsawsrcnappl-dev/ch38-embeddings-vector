"""Retrieval loop for the demo: embed the question, search the account's vectors, answer or refuse.

This is a plain function-calling loop, not a LangGraph graph: the PRD has no workflow branch
or approval gate. It never invents an answer. If nothing is close enough, it refuses (deny by default).
"""

from __future__ import annotations

from typing import Any

from app.config import Settings
from app.llm import Embedder
from app.store import VectorStore
from app.tools import search


class RetrievalAgent:
    def __init__(self, store: VectorStore, embedder: Embedder, settings: Settings) -> None:
        self._store = store
        self._embedder = embedder
        self._max_distance = settings.max_cosine_distance

    def handle(self, account_id: str, question: str) -> dict[str, Any]:
        trace = ["embed question with the configured provider"]
        hits = search(self._store, self._embedder, account_id, question, k=3)
        trace.append(f"search {len(hits)} candidate(s) by cosine distance")
        close = [h for h in hits if h["cosine_distance"] <= self._max_distance]
        if not close:
            trace.append("no candidate within the distance limit: refuse")
            return {
                "answered": False,
                "answer": "No stored document is close enough to answer this question.",
                "matches": [],
                "provider": self._embedder.provider,
                "model": self._embedder.model_name,
                "trace": trace,
            }
        trace.append("return the closest documents with their provider and model")
        best = close[0]
        return {
            "answered": True,
            "answer": best["content"],
            "matches": close,
            "provider": best["provider"],
            "model": best["model"],
            "trace": trace,
        }
