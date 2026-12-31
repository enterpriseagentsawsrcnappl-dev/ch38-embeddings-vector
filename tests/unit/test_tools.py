import pytest

from app import tools
from app.seed import DEMO_ACCOUNT, DEMO_DOCS
from app.store import DimensionMismatch, MemoryVectorStore
from app.llm import OfflineHashEmbedder

DIMS = 256


class RecordingEmbedder(OfflineHashEmbedder):
    def __init__(self, dims=256):
        super().__init__(dims)
        self.seen = []

    def embed_documents(self, texts):
        self.seen.extend(texts)
        return super().embed_documents(texts)

    def embed_query(self, text):
        self.seen.append(text)
        return super().embed_query(text)


def test_mask_removes_emails_cards_and_phone_numbers():
    text = "Mail jane.doe@example.test, card 4111 1111 1111 1111, phone +1 555 010 0199"
    masked = tools.mask(text)
    assert "jane.doe" not in masked and "4111" not in masked and "555 010" not in masked
    assert "[email]" in masked and "[card]" in masked and "[phone]" in masked


def test_index_masks_text_before_it_is_embedded(store):
    emb = RecordingEmbedder()
    tools.index_documents(store, emb, "ACC-A", [{"id": "d1", "content": "write to ops@example.test"}])
    assert all("ops@example" not in t for t in emb.seen)
    assert store.search("ACC-A", emb.embed_query("write to"), 1)[0].content == "write to [email]"


def test_index_records_provider_and_model_in_the_result(store, embedder):
    out = tools.index_documents(store, embedder, "ACC-A", [{"id": "d1", "content": "one"}])
    assert out == {"indexed": 1, "provider": "offline", "model": "offline-hash-v1"}


def test_index_rejects_empty_and_oversized_batches(store, embedder):
    with pytest.raises(ValueError, match="at least one"):
        tools.index_documents(store, embedder, "ACC-A", [])
    too_many = [{"id": f"d{i}", "content": "x"} for i in range(tools.MAX_DOCS + 1)]
    with pytest.raises(ValueError, match="at most"):
        tools.index_documents(store, embedder, "ACC-A", too_many)


def test_index_with_wrong_embedder_dimension_writes_nothing(store):
    wrong = OfflineHashEmbedder(128)
    with pytest.raises(DimensionMismatch):
        tools.index_documents(store, wrong, "ACC-A", [{"id": "d1", "content": "one"}])
    assert store.count("ACC-A") == 0


def test_search_validates_k_and_returns_provider_metadata(store, embedder):
    tools.index_documents(store, embedder, "ACC-A", [{"id": "d1", "content": "meal allowance"}])
    with pytest.raises(ValueError, match="k must be between"):
        tools.search(store, embedder, "ACC-A", "meal", k=0)
    hits = tools.search(store, embedder, "ACC-A", "meal allowance", k=1)
    assert hits[0]["provider"] == "offline" and hits[0]["model"] == "offline-hash-v1"


def test_provider_info_labels_offline_hash_as_not_neural(embedder):
    info = tools.provider_info(embedder, 256)
    assert info["deterministic"] is True
    assert "not a neural model" in info["note"]


def test_provider_info_for_managed_provider_is_not_deterministic_label(fake_bedrock, settings):
    from app.llm import BedrockEmbedder

    info = tools.provider_info(BedrockEmbedder(settings, fake_bedrock), 256)
    assert info["provider"] == "bedrock"
    assert info["deterministic"] is False
    assert "Amazon Bedrock" in info["note"]


def test_demo_documents_are_synthetic_and_seed_is_idempotent(store, embedder):
    assert DEMO_ACCOUNT.startswith("ACC-DEMO")
    assert all("@" not in d["content"] or "@example.test" in d["content"] for d in DEMO_DOCS)
    from app.seed import seed

    seed(store, embedder)
    seed(store, embedder)
    assert store.count(DEMO_ACCOUNT) == len(DEMO_DOCS)


def test_embed_text_summarises_without_storing(embedder, store):
    from app.tools import embed_text

    out = embed_text(embedder, DIMS, "Visitor badges expire after one day.")
    assert out["provider"] == "offline" and out["dimensions"] == DIMS
    assert len(out["buckets"]) == 16 and abs(sum(out["buckets"]) - out["norm"] ** 2) < 1e-3
    assert out["masked_text"] == "Visitor badges expire after one day."
    assert store.count("ACC-TEST-1") == 0


def test_embed_text_is_deterministic(embedder):
    from app.tools import embed_text

    a = embed_text(embedder, DIMS, "same text")
    b = embed_text(embedder, DIMS, "same text")
    assert a == b


def test_embed_text_rejects_wrong_dimensions(embedder):
    from app.tools import embed_text

    import pytest
    from app.store import DimensionMismatch

    with pytest.raises(DimensionMismatch):
        embed_text(embedder, DIMS + 1, "text")
