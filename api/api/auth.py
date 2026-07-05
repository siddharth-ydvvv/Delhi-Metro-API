"""API key authentication and validation.

Validates incoming ``x-api-key`` headers against the Appwrite database
with an in-memory TTL cache to avoid hitting the DB on every request.

Security design
---------------
- **No secrets in source code** — all keys are loaded from environment
  variables or the Appwrite database at runtime.
- **Cache with TTL** — validated keys are cached for
  ``settings.api_key_cache_ttl`` seconds (default 5 min).
- **Rate limiting** — each key is subject to a per-key sliding-window
  rate limit.
- **Admin auth** — admin endpoints use a separate ``x-admin-secret``
  header validated against ``settings.admin_secret``.
"""

from __future__ import annotations

import asyncio
import logging
import time
from typing import Any

from fastapi import Request, Security
from fastapi.security import APIKeyHeader

from api.core.config import settings
from api.core.errors import ErrorCode
from api.core.exceptions import (
    AdminAuthError,
    AuthenticationError,
    RateLimitError,
)
from api.core.rate_limiter import RateLimiter

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Security scheme declarations (visible in OpenAPI)
# ---------------------------------------------------------------------------

api_key_header = APIKeyHeader(name="x-api-key", auto_error=False)
admin_secret_header = APIKeyHeader(name="x-admin-secret", auto_error=False)

# ---------------------------------------------------------------------------
# In-memory caches (application-lifetime singletons)
# ---------------------------------------------------------------------------

# Format: { "api_key_hash": (is_valid, key_doc, timestamp) }
_API_KEY_CACHE: dict[str, tuple[bool, dict[str, Any] | None, float]] = {}

# Single rate-limiter instance shared across all requests
_rate_limiter = RateLimiter(
    default_limit=settings.rate_limit_default,
    window_seconds=settings.rate_limit_window_seconds,
)


def get_rate_limiter() -> RateLimiter:
    """Return the application-level rate limiter instance."""
    return _rate_limiter


# ---------------------------------------------------------------------------
# Appwrite key validation (runs in thread pool)
# ---------------------------------------------------------------------------


def _verify_with_appwrite(api_key: str) -> tuple[bool, dict[str, Any] | None]:
    """Validate an API key against Appwrite.

    Returns ``(is_valid, key_document)`` where ``key_document`` contains
    the full Appwrite document if the key was found and approved.

    This function is synchronous and should be called via
    ``asyncio.to_thread`` to avoid blocking the event loop.
    """

    if not settings.appwrite_project_id or not settings.appwrite_database_id:
        logger.warning(
            "Appwrite configuration incomplete — cannot validate API key."
        )
        return False, None

    try:
        from appwrite.client import Client
        from appwrite.query import Query
        from appwrite.services.databases import Databases
    except ImportError:
        logger.error(
            "appwrite package not installed — cannot validate API key."
        )
        return False, None

    client = Client()
    client.set_endpoint(settings.appwrite_endpoint)
    client.set_project(settings.appwrite_project_id)
    if settings.appwrite_api_key:
        client.set_key(settings.appwrite_api_key)

    databases = Databases(client)

    try:
        response = databases.list_documents(
            database_id=settings.appwrite_database_id,
            collection_id="ApiKeys",
            queries=[
                Query.equal("apiKey", api_key),
                Query.limit(1),
            ],
        )

        if response["total"] == 0:
            return False, None

        doc = response["documents"][0]
        status = doc.get("status", "")

        if status == "approved":
            return True, doc
        elif status == "revoked":
            return False, doc
        else:
            # pending, rejected, etc.
            return False, doc

    except Exception:
        logger.exception("Appwrite API key validation failed")
        return False, None


# ---------------------------------------------------------------------------
# Dependency: API Key validation
# ---------------------------------------------------------------------------


async def validate_api_key(
    request: Request,
    api_key: str = Security(api_key_header),
) -> str:
    """FastAPI dependency that validates the ``x-api-key`` header.

    On success, returns the validated API key string.  On failure,
    raises a structured :class:`AuthenticationError` or
    :class:`RateLimitError`.
    """

    # 1. Check presence
    if not api_key:
        raise AuthenticationError(
            code=ErrorCode.MISSING_API_KEY,
            message="Missing API Key. Provide an 'x-api-key' header.",
        )

    # 1.5. Check static master key (Bypass Appwrite and Cache)
    if settings.api_master_key and api_key == settings.api_master_key:
        return api_key

    now = time.time()

    # 2. Check cache
    if api_key in _API_KEY_CACHE:
        is_valid, key_doc, cached_at = _API_KEY_CACHE[api_key]
        if now - cached_at < settings.api_key_cache_ttl:
            if not is_valid:
                # Check if it was revoked
                status = (key_doc or {}).get("status", "")
                if status == "revoked":
                    raise AuthenticationError(
                        code=ErrorCode.API_KEY_REVOKED,
                        message="This API key has been revoked.",
                    )
                raise AuthenticationError(
                    code=ErrorCode.INVALID_API_KEY,
                    message="Invalid API Key.",
                )

            # Valid and cached — check rate limit
            _check_rate_limit(api_key)
            return api_key

    # 3. Validate against Appwrite (in thread pool to avoid blocking)
    is_valid, key_doc = await asyncio.to_thread(_verify_with_appwrite, api_key)

    # 4. Update cache
    _API_KEY_CACHE[api_key] = (is_valid, key_doc, now)

    if not is_valid:
        status = (key_doc or {}).get("status", "")
        if status == "revoked":
            raise AuthenticationError(
                code=ErrorCode.API_KEY_REVOKED,
                message="This API key has been revoked.",
            )
        raise AuthenticationError(
            code=ErrorCode.INVALID_API_KEY,
            message="Invalid API Key.",
        )

    # 5. Apply per-key rate limit from the key document if present
    if key_doc and "rateLimit" in key_doc:
        try:
            _rate_limiter.set_key_limit(api_key, int(key_doc["rateLimit"]))
        except (ValueError, TypeError):
            pass

    # 6. Rate limit check
    _check_rate_limit(api_key)

    return api_key


def _check_rate_limit(api_key: str) -> None:
    """Enforce rate limit for the given API key."""

    info = _rate_limiter.check(api_key)
    if not info.allowed:
        raise RateLimitError(
            message=(
                f"Rate limit exceeded. Limit: {info.limit} requests "
                f"per {info.window_seconds}s."
            ),
            retry_after=info.reset_after_seconds,
        )


# ---------------------------------------------------------------------------
# Dependency: Admin authentication
# ---------------------------------------------------------------------------


async def validate_admin_secret(
    admin_secret: str = Security(admin_secret_header),
) -> str:
    """FastAPI dependency that validates the ``x-admin-secret`` header.

    The admin secret is loaded from the ``DMRC_ADMIN_SECRET`` environment
    variable and is never committed to source code.
    """

    if not settings.admin_secret:
        raise AdminAuthError(
            message="Admin endpoints are disabled (no admin secret configured).",
        )

    if not admin_secret:
        raise AdminAuthError(
            message="Missing admin secret. Provide an 'x-admin-secret' header.",
        )

    if admin_secret != settings.admin_secret:
        raise AdminAuthError(
            message="Invalid admin secret.",
        )

    return admin_secret


# ---------------------------------------------------------------------------
# Cache management helpers
# ---------------------------------------------------------------------------


def invalidate_api_key_cache(api_key: str | None = None) -> None:
    """Remove entries from the API key cache.

    When ``api_key`` is ``None``, the entire cache is cleared.
    """

    if api_key is None:
        _API_KEY_CACHE.clear()
    else:
        _API_KEY_CACHE.pop(api_key, None)
