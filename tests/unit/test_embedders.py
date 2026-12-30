import hashlib
import math

import pytest

from app import llm
from app.config import Settings
from app.llm import BedrockEmbedder, EmbeddingError, OfflineHashEmbedder, build_embedder
from app.store import vector_literal

GOLDEN_SHA256 = "cafd89b14a2852e6a404c1ee5dc50ce05677515b58246678e45f48d8634bdb7a"


def test_same_text_always_gives_the_same_offline_vector():
    # Acceptance criterion: the same text always gives the same offline vector.
    a = OfflineHashEmbedder(256).embed_query("meal allowance during travel")
    b = OfflineHashEmbedder(256).embed_query("meal allowance during travel")
    assert a == b


def test_offline_vector_matches_golden_digest_across_processes():
    # blake2b is unsalted, so the vector does not depend on PYTHONHASHSEED or the process.
    vec = OfflineHashEmbedder(256).embed_query("meal allowance during travel")
    assert hashlib.sha256(vector_literal(vec).encode()).hexdigest() == GOLDEN_SHA256


def test_offline_vector_is_unit_length_for_nonempty_text():
    vec = OfflineHashEmbedder(128).embed_query("quarterly revenue report")
    assert len(vec) == 128
    assert math.isclose(sum(v * v for v in vec), 1.0, rel_tol=1e-9)


def test_case_punctuation_and_stop_words_do_not_change_the_vector():
    emb = OfflineHashEmbedder(256)
    assert emb.embed_query("Meal, ALLOWANCE!") == emb.embed_query("meal allowance")
    assert emb.embed_query("policy of the company") == emb.embed_query("policy company")


def test_empty_or_stop_word_only_text_gives_zero_vector():
    assert OfflineHashEmbedder(16).embed_query("the a an of") == [0.0] * 16


def test_features_include_unigram_counts_and_bigrams():
    feats = OfflineHashEmbedder(8)._features("Travel travel, policy")
    assert feats["travel"] == 2
    assert feats["travel_travel"] == 1
    assert feats["travel_policy"] == 1


def test_offline_embedder_rejects_tiny_dimensions():
    with pytest.raises(ValueError, match="at least 8"):
        OfflineHashEmbedder(4)


def test_build_embedder_selects_offline_by_default(settings):
    emb = build_embedder(settings)
    assert isinstance(emb, OfflineHashEmbedder)
    assert emb.provider == "offline"
    assert emb.dimensions == 256


def test_unknown_provider_fails_at_build_time(settings):
    bad = Settings(embedding_provider="azure_openai", _env_file=None)
    with pytest.raises(ValueError, match="unknown EMBED_EMBEDDING_PROVIDER"):
        build_embedder(bad)


def test_switching_provider_needs_only_a_configuration_change(monkeypatch, fake_bedrock):
    # Acceptance criterion: switching provider needs only a configuration change (tested).
    monkeypatch.setenv("EMBED_EMBEDDING_PROVIDER", "offline")
    monkeypatch.setenv("EMBED_EMBEDDING_DIMENSIONS", "256")
    offline = build_embedder(Settings(_env_file=None))
    monkeypatch.setenv("EMBED_EMBEDDING_PROVIDER", "bedrock")
    managed = build_embedder(Settings(_env_file=None), bedrock_client=fake_bedrock)
    assert offline.provider == "offline"
    assert managed.provider == "bedrock"
    assert type(offline) is not type(managed)
    assert len(managed.embed_query("hello")) == len(offline.embed_query("hello")) == 256


def test_bedrock_request_asks_for_dimensions_and_normalised_output(settings, fake_bedrock):
    emb = BedrockEmbedder(settings, fake_bedrock)
    emb.embed_query("badge replacement")
    call = fake_bedrock.calls[0]
    assert call["modelId"] == "amazon.titan-embed-text-v2:0"
    assert call["contentType"] == "application/json"
    import json

    body = json.loads(call["body"])
    assert body == {"inputText": "badge replacement", "dimensions": 256, "normalize": True}


def test_bedrock_embed_documents_returns_one_vector_per_text(settings, fake_bedrock):
    emb = BedrockEmbedder(settings, fake_bedrock)
    vectors = emb.embed_documents(["ab", "abcd"])
    assert [v[0] for v in vectors] == [2.0, 4.0]
    assert len(fake_bedrock.calls) == 2


def test_bedrock_failure_is_reported_not_treated_as_success(settings):
    emb = BedrockEmbedder(settings, _failing())
    with pytest.raises(EmbeddingError, match="ConnectionError"):
        emb.embed_query("anything")


def test_bedrock_wrong_dimension_response_is_rejected(settings):
    from tests.unit.conftest import FakeBedrock

    emb = BedrockEmbedder(settings, FakeBedrock(bad_dims=True))
    with pytest.raises(EmbeddingError, match="wrong dimensions"):
        emb.embed_query("anything")


def test_bedrock_client_is_built_with_bounded_timeouts_and_retries(monkeypatch):
    import boto3

    captured = {}

    def fake_client(service, region_name=None, config=None):
        captured.update(service=service, region=region_name, config=config)
        return object()

    monkeypatch.setattr(boto3, "client", fake_client)
    emb = BedrockEmbedder(Settings(embedding_provider="bedrock", aws_region="us-west-2", _env_file=None))
    assert captured["service"] == "bedrock-runtime"
    assert captured["region"] == "us-west-2"
    assert captured["config"].connect_timeout == 3.0
    assert captured["config"].read_timeout == 15.0
    assert captured["config"].retries["max_attempts"] == 3
    assert emb.provider == "bedrock"


def _failing():
    from tests.unit.conftest import FakeBedrock

    return FakeBedrock(fail=True)


def test_llm_module_exposes_no_azure_provider():
    assert not hasattr(llm, "AzureOpenAIEmbedder")
