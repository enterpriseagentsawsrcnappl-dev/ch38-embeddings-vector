"""Runtime settings, read from environment variables (12-factor). Prefix: EMBED_."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="EMBED_", extra="ignore")

    database_url: str | None = None           # None: in-memory vector store (tests, local demo)
    embedding_provider: str = "offline"       # "offline" (deterministic hash) or "bedrock"
    embedding_dimensions: int = 256           # must match the pgvector column and the provider
    bedrock_model_id: str = "amazon.titan-embed-text-v2:0"
    aws_region: str = "us-east-1"
    bedrock_connect_timeout: float = 3.0      # seconds
    bedrock_read_timeout: float = 15.0        # seconds
    bedrock_max_attempts: int = 3             # bounded retries
    seed_demo: bool = True                    # index synthetic demo documents at start-up (idempotent)
    max_cosine_distance: float = 0.9          # answers farther than this are refused (deny by default)


@lru_cache
def get_settings() -> Settings:
    return Settings()
