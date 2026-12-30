import pytest

from app.store import (
    DimensionMismatch,
    MemoryVectorStore,
    VectorRow,
    build_store,
    check_dimensions,
    cosine_distance,
    vector_literal,
)


def _row(i, account="ACC-A", vec=None, provider="offline", model="offline-hash-v1", dims=4):
    return VectorRow(
        id=f"doc-{i}",
        account_id=account,
        content=f"content {i}",
        provider=provider,
        model=model,
        embedding=vec if vec is not None else [1.0] + [0.0] * (dims - 1),
    )


def test_dimension_mismatch_is_rejected_before_any_write():
    # Acceptance criterion: a dimension mismatch is rejected before any write.
    store = MemoryVectorStore(4)
    good = _row(1)
    bad = _row(2, vec=[1.0, 0.0, 0.0])
    with pytest.raises(DimensionMismatch, match="3 dimensions, store expects 4"):
        store.upsert([good, bad])
    assert store.count("ACC-A") == 0  # the good row in the same batch was not written


def test_check_dimensions_accepts_exact_length_only():
    check_dimensions([0.1, 0.2], 2)
    with pytest.raises(DimensionMismatch):
        check_dimensions([0.1], 2)


def test_search_rejects_query_with_wrong_dimension():
    store = MemoryVectorStore(4)
    with pytest.raises(DimensionMismatch):
        store.search("ACC-A", [1.0, 0.0], 3)


def test_stored_vectors_record_provider_and_model():
    # Acceptance criterion: stored vectors record provider and model.
    store = MemoryVectorStore(4)
    store.upsert([_row(1, provider="bedrock", model="amazon.titan-embed-text-v2:0")])
    hit = store.search("ACC-A", [1.0, 0.0, 0.0, 0.0], 1)[0]
    assert hit.provider == "bedrock"
    assert hit.model == "amazon.titan-embed-text-v2:0"


def test_search_orders_by_cosine_distance_and_respects_k():
    store = MemoryVectorStore(4)
    store.upsert([
        _row(1, vec=[1.0, 0.0, 0.0, 0.0]),
        _row(2, vec=[0.0, 1.0, 0.0, 0.0]),
        _row(3, vec=[0.9, 0.1, 0.0, 0.0]),
    ])
    hits = store.search("ACC-A", [1.0, 0.0, 0.0, 0.0], 2)
    assert [h.id for h in hits] == ["doc-1", "doc-3"]
    assert hits[0].cosine_distance == pytest.approx(0.0, abs=1e-9)
    assert hits[0].cosine_distance <= hits[1].cosine_distance


def test_search_is_scoped_to_the_account():
    store = MemoryVectorStore(4)
    store.upsert([_row(1, account="ACC-A"), _row(2, account="ACC-B")])
    assert [h.id for h in store.search("ACC-A", [1.0, 0.0, 0.0, 0.0], 5)] == ["doc-1"]
    assert store.count("ACC-B") == 1


def test_upsert_is_idempotent_on_account_and_id():
    store = MemoryVectorStore(4)
    store.upsert([_row(1)])
    store.upsert([_row(1)])
    assert store.count("ACC-A") == 1


def test_cosine_distance_identical_orthogonal_and_zero_vectors():
    assert cosine_distance([1.0, 0.0], [1.0, 0.0]) == pytest.approx(0.0)
    assert cosine_distance([1.0, 0.0], [0.0, 1.0]) == pytest.approx(1.0)
    assert cosine_distance([0.0, 0.0], [1.0, 0.0]) == 1.0


def test_vector_literal_is_pgvector_text_format():
    assert vector_literal([1.0, 0.123456789]) == "[1.00000000,0.12345679]"


def test_build_store_uses_memory_without_database_url():
    store = build_store(None, 8)
    assert isinstance(store, MemoryVectorStore)
    assert store.dimensions == 8
