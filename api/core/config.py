"""Application configuration and settings.

This module centralizes all runtime settings using pydantic-settings so values
can be safely loaded from environment variables or ``.env`` files.

.. important::

    No secrets or API keys have default values.  In production every secret
    **must** be provided via environment variables.
"""

from pydantic import AnyHttpUrl, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings for the API process.

    All settings can be overridden via environment variables prefixed with
    ``DMRC_`` (case-insensitive).  For example, ``DMRC_DEBUG=true``.
    """

    # ── Application Metadata ──────────────────────────────────────────────
    app_name: str = Field(default="Metro Route API")
    app_version: str = Field(default="2.0.0")
    app_description: str = Field(
        default=(
            "Production-grade FastAPI wrapper for Delhi Metro (DMRC) "
            "and Noida Metro (NMRC) transit data."
        )
    )
    debug: bool = Field(default=False)

    # ── DMRC Upstream ─────────────────────────────────────────────────────
    dmrc_base_url: AnyHttpUrl = Field(
        default="https://backend.delhimetrorail.com/api/v2/en/",
        description="Base URL for upstream DMRC passenger API.",
    )
    dmrc_timeout_seconds: float = Field(default=20.0, ge=1.0, le=60.0)

    dmrc_frontend_base_url: AnyHttpUrl = Field(
        default="https://delhimetrorail.com/",
        description="Base URL for DMRC frontend/static assets.",
    )
    dmrc_frontend_timeout_seconds: float = Field(default=20.0, ge=1.0, le=60.0)

    # ── Appwrite (API Key Database) ───────────────────────────────────────
    appwrite_endpoint: str = Field(default="https://cloud.appwrite.io/v1")
    appwrite_project_id: str = Field(
        default="",
        description="Appwrite project ID. Required for API key validation.",
    )
    appwrite_database_id: str = Field(
        default="",
        description="Appwrite database ID containing the ApiKeys collection.",
    )
    appwrite_api_key: str = Field(
        default="",
        description="Server-side Appwrite API key with database read/write scopes.",
    )

    # ── Authentication ────────────────────────────────────────────────────
    api_master_key: str = Field(
        default="",
        description="Static master API key that bypasses Appwrite validation. Use for the official app.",
    )
    admin_secret: str = Field(
        default="",
        description=(
            "Secret token for admin endpoints. Must be set in production. "
            "Passed via the 'x-admin-secret' request header."
        ),
    )
    api_key_cache_ttl: int = Field(
        default=300,
        ge=30,
        le=3600,
        description="Seconds to cache API key validation results.",
    )

    # ── Rate Limiting ─────────────────────────────────────────────────────
    rate_limit_default: int = Field(
        default=100,
        ge=1,
        description="Default requests per minute per API key.",
    )
    rate_limit_window_seconds: int = Field(
        default=60,
        ge=10,
        le=3600,
        description="Sliding window size in seconds for rate limiting.",
    )

    # ── Keep-Alive ────────────────────────────────────────────────────────
    keep_alive_url: str = Field(
        default="https://metro-routes-api.onrender.com/health",
        description="URL to ping periodically to prevent Render cold starts.",
    )
    keep_alive_interval_seconds: int = Field(
        default=840,
        ge=60,
        le=1800,
        description="Interval between keep-alive pings (default 14 minutes).",
    )

    # ── Production URL ────────────────────────────────────────────────────
    production_url: str = Field(
        default="https://metro-routes-api.onrender.com",
        description="The canonical production URL of this API.",
    )

    # ── Security ──────────────────────────────────────────────────────────
    cors_origins: list[str] | str = Field(
        default=["http://localhost:8081", "http://10.0.2.2:8081"],
        description="Allowed CORS origins (list of strings or comma-separated string).",
    )

    model_config = SettingsConfigDict(
        env_prefix="DMRC_",
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )


settings = Settings()
