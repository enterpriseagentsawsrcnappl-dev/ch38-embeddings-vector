import json
from io import BytesIO

import pytest

from app.config import Settings
from app.llm import OfflineHashEmbedder
from app.store import MemoryVectorStore

DIMS = 256


@pytest.fixture
def settings():
    return Settings(embedding_provider="offline", embedding_dimensions=DIMS, seed_demo=False, _env_file=None)


@pytest.fixture
def embedder():
    return OfflineHashEmbedder(DIMS)


@pytest.fixture
def store():
    return MemoryVectorStore(DIMS)


class FakeBedrock:
    """Stands in for the bedrock-runtime client. Returns a deterministic vector per input text."""

    def __init__(self, dims=DIMS, fail=False, bad_dims=False):
        self.dims = dims
        self.fail = fail
        self.bad_dims = bad_dims
        self.calls = []

    def invoke_model(self, **kwargs):
        self.calls.append(kwargs)
        if self.fail:
            raise ConnectionError("simulated outage")
        body = json.loads(kwargs["body"])
        n = self.dims + 1 if self.bad_dims else self.dims
        base = float(len(body["inputText"]))
        vector = [base if i == 0 else 0.5 for i in range(n)]
        return {"body": BytesIO(json.dumps({"embedding": vector}).encode())}


@pytest.fixture
def fake_bedrock():
    return FakeBedrock()
