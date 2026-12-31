"""HTTP API for the embeddings and vector helpers. Swagger UI at /docs, OpenAPI at /openapi.json."""

from __future__ import annotations

from contextlib import asynccontextmanager
from typing import Any, AsyncIterator

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from app import mcp_server
from app import tools as embed_tools
from app.agent import RetrievalAgent
from app.config import Settings, get_settings
from app.llm import EmbeddingError, Embedder, build_embedder
from app.seed import seed
from app.store import DimensionMismatch, VectorStore, build_store

_state: dict[str, Any] = {}


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    settings: Settings = get_settings()
    embedder = build_embedder(settings)
    store = build_store(settings.database_url, settings.embedding_dimensions)
    if settings.seed_demo:
        seed(store, embedder)
    _state.update(
        settings=settings,
        embedder=embedder,
        store=store,
        agent=RetrievalAgent(store, embedder, settings),
    )
    mcp_server.bind(store, embedder)
    yield
    _state.clear()


app = FastAPI(
    title="Embeddings and Vector Helpers (ch38)",
    version="0.1.0",
    description="Choose an embedding provider from configuration, store and query vectors in pgvector "
                "with cosine distance, and reject vectors whose dimension does not match the table.",
    lifespan=lifespan,
)


class ErrorOut(BaseModel):
    code: str
    message: str


class DocumentIn(BaseModel):
    id: str = Field(min_length=1, max_length=80, description="Document id, unique per account.", examples=["policy-travel-meals"])
    content: str = Field(min_length=1, max_length=4000, description="Text to embed. Masked before use.")


class IndexIn(BaseModel):
    documents: list[DocumentIn] = Field(min_length=1, max_length=embed_tools.MAX_DOCS)


class IndexOut(BaseModel):
    indexed: int
    provider: str
    model: str


class SearchIn(BaseModel):
    query: str = Field(min_length=1, max_length=2000, examples=["meal allowance on travel"])
    k: int = Field(default=3, ge=1, le=embed_tools.MAX_TOP_K)


class HitOut(BaseModel):
    id: str
    content: str
    provider: str
    model: str
    cosine_distance: float


class SearchOut(BaseModel):
    results: list[HitOut]


class AnswerIn(BaseModel):
    question: str = Field(min_length=1, max_length=2000)


class AnswerOut(BaseModel):
    answered: bool
    answer: str
    matches: list[HitOut]
    provider: str
    model: str
    trace: list[str] = Field(description="Ordered steps taken (no personal data).")


class ProviderOut(BaseModel):
    provider: str
    model: str
    dimensions: int
    deterministic: bool
    note: str


class EmbedIn(BaseModel):
    text: str = Field(min_length=1, max_length=2000, examples=["meal allowance on travel"])


class EmbedOut(BaseModel):
    masked_text: str = Field(description="The text after masking; this is what was embedded.")
    provider: str
    model: str
    dimensions: int
    deterministic: bool
    norm: float = Field(description="L2 norm of the vector (1.0 for normalised vectors).")
    nonzero: int = Field(description="Number of non-zero components.")
    min_value: float
    max_value: float
    head: list[float] = Field(description="First eight components, for display.")
    buckets: list[float] = Field(description="Sum of squares per equal slice of the vector (16 slices).")


class CountOut(BaseModel):
    account_id: str
    vectors: int


def get_account_id(request: Request) -> str:
    """The verified account comes from the X-Account-Id header set by the gateway, never from the body."""
    account_id = request.headers.get("X-Account-Id")
    if not account_id:
        raise HTTPException(status_code=401, detail={"code": "unauthenticated", "message": "X-Account-Id header is required"})
    return account_id


def get_store() -> VectorStore:
    return _state["store"]


def get_embedder() -> Embedder:
    return _state["embedder"]


@app.exception_handler(HTTPException)
async def http_error(request: Request, exc: HTTPException) -> JSONResponse:
    detail = exc.detail if isinstance(exc.detail, dict) else {"code": "error", "message": str(exc.detail)}
    return JSONResponse(status_code=exc.status_code, content=detail)


@app.exception_handler(DimensionMismatch)
async def dimension_error(request: Request, exc: DimensionMismatch) -> JSONResponse:
    return JSONResponse(status_code=422, content={"code": "dimension_mismatch", "message": str(exc)})


@app.exception_handler(EmbeddingError)
async def embedding_error(request: Request, exc: EmbeddingError) -> JSONResponse:
    return JSONResponse(status_code=502, content={"code": "embedding_failed", "message": str(exc)})


@app.exception_handler(RequestValidationError)
async def request_validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
    first = exc.errors()[0] if exc.errors() else {"msg": "invalid request"}
    location = ".".join(str(p) for p in first.get("loc", ()) if p != "body")
    return JSONResponse(status_code=422, content={"code": "invalid_input", "message": f"{location}: {first.get('msg')}"})


@app.exception_handler(ValueError)
async def value_error(request: Request, exc: ValueError) -> JSONResponse:
    return JSONResponse(status_code=422, content={"code": "invalid_input", "message": str(exc)})


@app.get("/health/live", tags=["health"], summary="Liveness probe")
def live() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/health/ready", tags=["health"], summary="Readiness probe")
def ready() -> dict[str, Any]:
    settings: Settings = _state["settings"]
    return {
        "status": "ok",
        "provider": settings.embedding_provider,
        "store": "pgvector" if settings.database_url else "memory",
    }


@app.get("/v1/meta/provider", response_model=ProviderOut, tags=["embeddings"],
         summary="The configured embedding provider, model and dimensions")
def provider_meta(embedder: Embedder = Depends(get_embedder), store: VectorStore = Depends(get_store)) -> ProviderOut:
    return ProviderOut(**embed_tools.provider_info(embedder, store.dimensions))


@app.post("/v1/embed", response_model=EmbedOut, tags=["embeddings"],
          summary="Embed one text with the configured provider and return a summary of the vector (nothing is stored)",
          responses={401: {"model": ErrorOut}, 422: {"model": ErrorOut}, 502: {"model": ErrorOut}})
def embed_text(body: EmbedIn, account_id: str = Depends(get_account_id),
               store: VectorStore = Depends(get_store), embedder: Embedder = Depends(get_embedder)) -> EmbedOut:
    return EmbedOut(**embed_tools.embed_text(embedder, store.dimensions, body.text))


@app.post("/v1/documents", response_model=IndexOut, status_code=201, tags=["vectors"],
          summary="Mask, embed and store documents for the verified account",
          responses={401: {"model": ErrorOut}, 422: {"model": ErrorOut}, 502: {"model": ErrorOut}})
def index_documents(body: IndexIn, account_id: str = Depends(get_account_id),
                    store: VectorStore = Depends(get_store), embedder: Embedder = Depends(get_embedder)) -> IndexOut:
    docs = [{"id": d.id, "content": d.content} for d in body.documents]
    return IndexOut(**embed_tools.index_documents(store, embedder, account_id, docs))


@app.get("/v1/documents/count", response_model=CountOut, tags=["vectors"],
         summary="Number of stored vectors for the verified account", responses={401: {"model": ErrorOut}})
def count_documents(account_id: str = Depends(get_account_id), store: VectorStore = Depends(get_store)) -> CountOut:
    return CountOut(account_id=account_id, vectors=embed_tools.collection_size(store, account_id))


@app.post("/v1/search", response_model=SearchOut, tags=["vectors"],
          summary="Nearest stored documents by cosine distance",
          responses={401: {"model": ErrorOut}, 422: {"model": ErrorOut}, 502: {"model": ErrorOut}})
def search_documents(body: SearchIn, account_id: str = Depends(get_account_id),
                     store: VectorStore = Depends(get_store), embedder: Embedder = Depends(get_embedder)) -> SearchOut:
    hits = embed_tools.search(store, embedder, account_id, body.query, body.k)
    return SearchOut(results=[HitOut(**h) for h in hits])


@app.post("/v1/answers", response_model=AnswerOut, tags=["agent"],
          summary="Answer from the closest stored document, or refuse if none is close enough",
          responses={401: {"model": ErrorOut}, 422: {"model": ErrorOut}, 502: {"model": ErrorOut}})
def answer(body: AnswerIn, account_id: str = Depends(get_account_id)) -> AnswerOut:
    result = _state["agent"].handle(account_id, body.question)
    return AnswerOut(**{**result, "matches": [HitOut(**m) for m in result["matches"]]})
