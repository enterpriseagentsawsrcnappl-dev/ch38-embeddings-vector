import pytest
from fastapi.testclient import TestClient

from app import main
from app.config import Settings
from app.llm import EmbeddingError
from tests.unit.conftest import DIMS

ACC = {"X-Account-Id": "ACC-TEST-1"}


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr(main, "get_settings", lambda: Settings(
        embedding_provider="offline", embedding_dimensions=DIMS, seed_demo=True, _env_file=None))
    with TestClient(main.app) as c:
        yield c


def test_liveness_and_readiness(client):
    assert client.get("/health/live").json() == {"status": "ok"}
    ready = client.get("/health/ready").json()
    assert ready["provider"] == "offline" and ready["store"] == "memory"


def test_provider_meta_endpoint_describes_configured_provider(client):
    body = client.get("/v1/meta/provider").json()
    assert body["provider"] == "offline" and body["dimensions"] == DIMS and body["deterministic"] is True


def test_index_then_count_then_search(client):
    r = client.post("/v1/documents", headers=ACC, json={"documents": [
        {"id": "d1", "content": "Parking permits renew each January."},
        {"id": "d2", "content": "Visitor badges expire after one day."},
    ]})
    assert r.status_code == 201
    assert r.json() == {"indexed": 2, "provider": "offline", "model": "offline-hash-v1"}
    assert client.get("/v1/documents/count", headers=ACC).json() == {"account_id": "ACC-TEST-1", "vectors": 2}
    hits = client.post("/v1/search", headers=ACC, json={"query": "parking permits", "k": 1}).json()["results"]
    assert hits[0]["id"] == "d1" and hits[0]["model"] == "offline-hash-v1"


def test_demo_seed_is_visible_only_to_the_demo_account(client):
    demo = {"X-Account-Id": "ACC-DEMO-0001"}
    assert client.get("/v1/documents/count", headers=demo).json()["vectors"] == 5
    assert client.get("/v1/documents/count", headers=ACC).json()["vectors"] == 0


def test_account_header_is_required(client):
    r = client.post("/v1/search", json={"query": "x"})
    assert r.status_code == 401
    assert r.json() == {"code": "unauthenticated", "message": "X-Account-Id header is required"}


def test_validation_errors_use_the_error_envelope(client):
    r = client.post("/v1/search", headers=ACC, json={"query": "x", "k": 99})
    assert r.status_code == 422
    body = r.json()
    assert body["code"] == "invalid_input" and "k" in body["message"]


def test_empty_document_list_is_rejected(client):
    r = client.post("/v1/documents", headers=ACC, json={"documents": []})
    assert r.status_code == 422
    assert r.json()["code"] == "invalid_input"


def test_answer_endpoint_answers_or_refuses(client):
    client.post("/v1/documents", headers=ACC, json={"documents": [
        {"id": "d1", "content": "Meal allowance during travel is capped at 75 USD per day."}]})
    answered = client.post("/v1/answers", headers=ACC, json={"question": "meal allowance during travel"}).json()
    assert answered["answered"] is True and answered["trace"]
    refused = client.post("/v1/answers", headers=ACC, json={"question": "zebra migration patterns"}).json()
    assert refused["answered"] is False  # no shared terms: distance is maximal, so the agent refuses
    assert refused["matches"] == []


def test_embedding_failure_is_reported_as_bad_gateway(client):
    original = main._state["embedder"]

    class Broken:
        provider = "bedrock"
        model_name = "amazon.titan-embed-text-v2:0"
        dimensions = DIMS

        def embed_query(self, text):
            raise EmbeddingError("bedrock embedding call failed: ConnectionError")

        def embed_documents(self, texts):
            raise EmbeddingError("bedrock embedding call failed: ConnectionError")

    main._state["embedder"] = Broken()
    try:
        r = client.post("/v1/search", headers=ACC, json={"query": "anything"})
    finally:
        main._state["embedder"] = original
    assert r.status_code == 502
    assert r.json()["code"] == "embedding_failed"


def test_openapi_documents_every_route_with_summary_and_tags(client):
    spec = client.get("/openapi.json").json()
    for path, methods in spec["paths"].items():
        for method, op in methods.items():
            assert op.get("summary"), f"{method} {path} has no summary"
            assert op.get("tags"), f"{method} {path} has no tags"
    assert "/v1/documents" in spec["paths"] and "/v1/search" in spec["paths"]


def test_swagger_ui_is_served(client):
    assert client.get("/docs").status_code == 200


def test_embed_returns_vector_summary_and_provider(client):
    r = client.post("/v1/embed", headers=ACC, json={"text": "Meal allowance during travel is capped at 75 USD per day."})
    assert r.status_code == 200
    body = r.json()
    assert body["provider"] == "offline" and body["model"] == "offline-hash-v1" and body["deterministic"] is True
    assert body["dimensions"] == DIMS and abs(body["norm"] - 1.0) < 1e-4
    assert len(body["head"]) == 8 and len(body["buckets"]) == 16
    assert body["nonzero"] > 0


def test_embed_masks_personal_data_before_embedding(client):
    body = client.post("/v1/embed", headers=ACC, json={"text": "Mail jane@example.test about it"}).json()
    assert "jane@example.test" not in body["masked_text"] and "[email]" in body["masked_text"]


def test_embed_requires_account_header_and_text(client):
    assert client.post("/v1/embed", json={"text": "x"}).status_code == 401
    r = client.post("/v1/embed", headers=ACC, json={"text": ""})
    assert r.status_code == 422 and r.json()["code"] == "invalid_input"
