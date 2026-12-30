from app.agent import RetrievalAgent
from app.config import Settings
from app.tools import index_documents

DOCS = [
    {"id": "policy-travel-meals", "content": "Meal allowance during travel is capped at 75 USD per day."},
    {"id": "policy-badge", "content": "A replacement badge costs fifteen dollars."},
]


def _agent(store, embedder, max_distance=0.9):
    settings = Settings(max_cosine_distance=max_distance, _env_file=None)
    return RetrievalAgent(store, embedder, settings)


def test_agent_answers_from_the_closest_document(store, embedder):
    index_documents(store, embedder, "ACC-A", DOCS)
    out = _agent(store, embedder).handle("ACC-A", "meal allowance on travel")
    assert out["answered"] is True
    assert out["answer"].startswith("Meal allowance")
    assert out["matches"][0]["id"] == "policy-travel-meals"
    assert out["provider"] == "offline" and out["model"] == "offline-hash-v1"
    assert any("return the closest" in step for step in out["trace"])


def test_agent_refuses_when_nothing_is_close_enough(store, embedder):
    # Deny by default: no close match means no answer.
    index_documents(store, embedder, "ACC-A", DOCS)
    out = _agent(store, embedder, max_distance=0.0).handle("ACC-A", "quantum chromodynamics lecture")
    assert out["answered"] is False
    assert out["matches"] == []
    assert "No stored document" in out["answer"]
    assert any("refuse" in step for step in out["trace"])


def test_agent_never_answers_from_another_accounts_documents(store, embedder):
    index_documents(store, embedder, "ACC-B", DOCS)
    out = _agent(store, embedder).handle("ACC-A", "meal allowance on travel")
    assert out["answered"] is False
