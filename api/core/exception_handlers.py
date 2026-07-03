"""Centralized exception-to-HTTP-response handlers.

Registered once in the application factory so every error — from
validation to upstream failures — produces the same structured
``ErrorResponse`` envelope.
"""

from __future__ import annotations

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from api.core.errors import ErrorCode, build_error_response
from api.core.exceptions import MetroApiError, RateLimitError

logger = logging.getLogger(__name__)


def _get_request_id(request: Request) -> str | None:
    """Extract request ID injected by the request-ID middleware."""
    return getattr(request.state, "request_id", None)


# ---------------------------------------------------------------------------
# Handler implementations
# ---------------------------------------------------------------------------


async def handle_metro_api_error(
    request: Request,
    exc: MetroApiError,
) -> JSONResponse:
    """Handle all domain exceptions raised by services and routers."""

    request_id = _get_request_id(request)

    logger.warning(
        "MetroApiError %s: %s [request_id=%s, path=%s]",
        exc.code.value,
        exc.message,
        request_id,
        request.url.path,
    )

    headers: dict[str, str] = {}
    if isinstance(exc, RateLimitError):
        headers["Retry-After"] = str(exc.retry_after)
        headers["X-RateLimit-Reset"] = str(exc.retry_after)

    return JSONResponse(
        status_code=exc.status_code,
        content=build_error_response(
            code=exc.code,
            message=exc.message,
            status=exc.status_code,
            request_id=request_id,
            description_override=exc.description,
        ),
        headers=headers or None,
    )


async def handle_http_exception(
    request: Request,
    exc: StarletteHTTPException,
) -> JSONResponse:
    """Catch stray HTTPExceptions and wrap them in the standard envelope."""

    request_id = _get_request_id(request)

    # Map common HTTP statuses to error codes
    code_map: dict[int, ErrorCode] = {
        400: ErrorCode.INVALID_PARAMETER,
        401: ErrorCode.INVALID_API_KEY,
        403: ErrorCode.INSUFFICIENT_PERMISSIONS,
        404: ErrorCode.UPSTREAM_NOT_FOUND,
        429: ErrorCode.RATE_LIMIT_EXCEEDED,
        500: ErrorCode.INTERNAL_ERROR,
        502: ErrorCode.UPSTREAM_SERVER_ERROR,
        503: ErrorCode.SERVICE_UNAVAILABLE,
    }
    error_code = code_map.get(exc.status_code, ErrorCode.INTERNAL_ERROR)

    detail = exc.detail if isinstance(exc.detail, str) else str(exc.detail)

    return JSONResponse(
        status_code=exc.status_code,
        content=build_error_response(
            code=error_code,
            message=detail,
            status=exc.status_code,
            request_id=request_id,
        ),
    )


async def handle_validation_error(
    request: Request,
    exc: RequestValidationError,
) -> JSONResponse:
    """Catch pydantic / FastAPI request validation errors."""

    request_id = _get_request_id(request)

    # Build a human-readable summary from pydantic errors
    errors = exc.errors()
    messages = []
    for err in errors:
        loc = " → ".join(str(l) for l in err.get("loc", []))
        msg = err.get("msg", "Invalid value")
        messages.append(f"{loc}: {msg}")

    combined = "; ".join(messages) if messages else "Request validation failed."

    return JSONResponse(
        status_code=422,
        content=build_error_response(
            code=ErrorCode.INVALID_PARAMETER,
            message="Request validation failed.",
            status=422,
            request_id=request_id,
            description_override=combined,
        ),
    )


async def handle_unhandled_exception(
    request: Request,
    exc: Exception,
) -> JSONResponse:
    """Last-resort handler for unexpected exceptions.

    Logs the full traceback but returns a safe generic message to clients.
    """

    request_id = _get_request_id(request)

    logger.exception(
        "Unhandled exception [request_id=%s, path=%s]",
        request_id,
        request.url.path,
    )

    return JSONResponse(
        status_code=500,
        content=build_error_response(
            code=ErrorCode.INTERNAL_ERROR,
            message="An unexpected internal error occurred.",
            status=500,
            request_id=request_id,
        ),
    )


# ---------------------------------------------------------------------------
# Registration helper
# ---------------------------------------------------------------------------


def register_exception_handlers(app: FastAPI) -> None:
    """Attach all exception handlers to the FastAPI application instance."""

    app.add_exception_handler(MetroApiError, handle_metro_api_error)  # type: ignore[arg-type]
    app.add_exception_handler(StarletteHTTPException, handle_http_exception)  # type: ignore[arg-type]
    app.add_exception_handler(RequestValidationError, handle_validation_error)  # type: ignore[arg-type]
    app.add_exception_handler(Exception, handle_unhandled_exception)  # type: ignore[arg-type]
