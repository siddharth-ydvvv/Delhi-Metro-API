"""CORS, request-ID, and request logging middleware.

Each middleware is a standalone function that can be registered in the
application factory via :func:`register_middleware`.
"""

from __future__ import annotations

import logging
import time
import uuid

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from api.core.config import settings

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Request ID middleware
# ---------------------------------------------------------------------------


async def request_id_middleware(request: Request, call_next) -> Response:
    """Attach a unique request ID to every request/response cycle.

    The ID is stored on ``request.state.request_id`` for use by
    exception handlers and downstream code.  It is also returned in
    the ``X-Request-ID`` response header.
    """

    request_id = request.headers.get("X-Request-ID") or uuid.uuid4().hex[:16]
    request.state.request_id = request_id

    response: Response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    return response


# ---------------------------------------------------------------------------
# Request logging middleware
# ---------------------------------------------------------------------------


async def request_logging_middleware(request: Request, call_next) -> Response:
    """Log every incoming request with method, path, status, and duration."""

    start = time.monotonic()
    response: Response = await call_next(request)
    duration_ms = (time.monotonic() - start) * 1000

    request_id = getattr(request.state, "request_id", "-")

    logger.info(
        "%s %s → %d (%.1fms) [%s]",
        request.method,
        request.url.path,
        response.status_code,
        duration_ms,
        request_id,
    )

    return response


# ---------------------------------------------------------------------------
# V1 deprecation middleware
# ---------------------------------------------------------------------------


async def v1_deprecation_middleware(request: Request, call_next) -> Response:
    """Add deprecation headers when clients hit /api/v1/* endpoints.

    Instead of printing ANSI escape codes to stderr (which pollutes
    structured logs), this middleware adds standard HTTP headers that
    well-behaved clients can detect.
    """

    response: Response = await call_next(request)

    if request.url.path.startswith("/api/v1"):
        response.headers["Deprecation"] = "true"
        response.headers["Sunset"] = "2026-12-31"
        response.headers["Warning"] = (
            '299 - "Deprecated: /api/v1 endpoints will be removed. '
            'Migrate to /api/v2."'
        )
        response.headers["Link"] = (
            '</api/v2>; rel="successor-version"'
        )

    return response


# ---------------------------------------------------------------------------
# Rate-limit response headers middleware
# ---------------------------------------------------------------------------


async def rate_limit_headers_middleware(request: Request, call_next) -> Response:
    """Inject X-RateLimit-* headers on successful responses.

    This runs *after* the auth dependency has already checked the rate
    limit, so we just read the current state from the rate limiter.
    """

    response: Response = await call_next(request)

    # Only add headers for authenticated API requests
    if not request.url.path.startswith("/api/"):
        return response

    try:
        from api.api.auth import get_rate_limiter

        # Retrieve the API key that was validated (set by auth dependency)
        api_key = request.headers.get("x-api-key")
        if api_key:
            limiter = get_rate_limiter()
            info = limiter.get_usage(api_key)
            response.headers["X-RateLimit-Limit"] = str(info.limit)
            response.headers["X-RateLimit-Remaining"] = str(info.remaining)
            response.headers["X-RateLimit-Window"] = str(info.window_seconds)
    except Exception:
        pass  # Don't break responses if rate limiter has issues

    return response


# ---------------------------------------------------------------------------
# Registration helper
# ---------------------------------------------------------------------------


def register_middleware(app: FastAPI) -> None:
    """Attach all middleware to the FastAPI application.

    Order matters — middleware runs in **reverse** registration order.
    The last registered runs first on incoming requests.
    """

    # CORS — must be added via FastAPI's built-in helper
    # Note: allow_credentials=True with allow_origins=["*"] is invalid
    # per the CORS spec.  Use explicit origins or disable credentials.
    origins = settings.cors_origins
    if isinstance(origins, str):
        origins = [o.strip() for o in origins.split(",")]

    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=[
            "X-Request-ID",
            "X-RateLimit-Limit",
            "X-RateLimit-Remaining",
            "X-RateLimit-Window",
            "X-RateLimit-Reset",
            "Deprecation",
            "Sunset",
        ],
    )

    # App-level middleware (outermost → innermost execution)
    app.middleware("http")(rate_limit_headers_middleware)
    app.middleware("http")(v1_deprecation_middleware)
    app.middleware("http")(request_logging_middleware)
    app.middleware("http")(request_id_middleware)
