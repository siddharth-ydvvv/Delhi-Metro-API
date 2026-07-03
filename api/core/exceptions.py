"""Custom exception hierarchy for the Metro Route API.

All exceptions inherit from :class:`MetroApiError` so that a single
exception handler can catch every domain error and translate it into a
structured :class:`~api.core.errors.ErrorResponse`.

Upstream-facing code should raise the appropriate subclass rather than
raw ``HTTPException`` so the global handler can attach error codes,
descriptions, and request IDs automatically.
"""

from __future__ import annotations

from api.core.errors import ErrorCode


class MetroApiError(Exception):
    """Base exception for all Metro Route API errors.

    Parameters
    ----------
    code:
        An ``ErrorCode`` enum member identifying the error class.
    message:
        Short human-readable message.
    status_code:
        HTTP status code that the exception handler should return.
    description:
        Optional override for the default error description. When
        ``None`` the catalog description from :mod:`api.core.errors`
        is used.
    """

    def __init__(
        self,
        *,
        code: ErrorCode,
        message: str,
        status_code: int = 500,
        description: str | None = None,
    ) -> None:
        self.code = code
        self.message = message
        self.status_code = status_code
        self.description = description
        super().__init__(message)

    def __repr__(self) -> str:
        return (
            f"{self.__class__.__name__}("
            f"code={self.code.value!r}, "
            f"status_code={self.status_code}, "
            f"message={self.message!r})"
        )


# ---------------------------------------------------------------------------
# Authentication / Authorization
# ---------------------------------------------------------------------------


class AuthenticationError(MetroApiError):
    """Raised when API key authentication fails."""

    def __init__(
        self,
        *,
        code: ErrorCode = ErrorCode.INVALID_API_KEY,
        message: str = "Authentication failed.",
        status_code: int = 401,
        description: str | None = None,
    ) -> None:
        super().__init__(
            code=code,
            message=message,
            status_code=status_code,
            description=description,
        )


class RateLimitError(MetroApiError):
    """Raised when a client exceeds the allowed request rate."""

    def __init__(
        self,
        *,
        message: str = "Rate limit exceeded.",
        retry_after: int = 60,
        description: str | None = None,
    ) -> None:
        self.retry_after = retry_after
        super().__init__(
            code=ErrorCode.RATE_LIMIT_EXCEEDED,
            message=message,
            status_code=429,
            description=description,
        )


class AdminAuthError(MetroApiError):
    """Raised when an admin-only endpoint is accessed without admin creds."""

    def __init__(
        self,
        *,
        message: str = "Administrator authentication required.",
        description: str | None = None,
    ) -> None:
        super().__init__(
            code=ErrorCode.ADMIN_AUTH_REQUIRED,
            message=message,
            status_code=403,
            description=description,
        )


# ---------------------------------------------------------------------------
# Validation
# ---------------------------------------------------------------------------


class ValidationError(MetroApiError):
    """Raised when request parameters fail business-rule validation."""

    def __init__(
        self,
        *,
        code: ErrorCode = ErrorCode.INVALID_PARAMETER,
        message: str = "Validation error.",
        status_code: int = 400,
        description: str | None = None,
    ) -> None:
        super().__init__(
            code=code,
            message=message,
            status_code=status_code,
            description=description,
        )


# ---------------------------------------------------------------------------
# Upstream / External Service
# ---------------------------------------------------------------------------


class UpstreamApiError(MetroApiError):
    """Raised when an upstream metro service call fails.

    This replaces the legacy ``UpstreamApiError`` dataclass and integrates
    with the structured error system.
    """

    def __init__(
        self,
        message: str,
        *,
        status_code: int | None = None,
        code: ErrorCode = ErrorCode.UPSTREAM_SERVER_ERROR,
        description: str | None = None,
    ) -> None:
        # Determine proper HTTP status:  if upstream gave us a 4xx, pass it
        # through.  Otherwise default to 502 Bad Gateway.
        if status_code is not None and 400 <= status_code < 500:
            http_status = status_code
        else:
            http_status = 502

        # Keep the upstream status available for introspection
        self.upstream_status_code = status_code

        super().__init__(
            code=code,
            message=message,
            status_code=http_status,
            description=description,
        )


# ---------------------------------------------------------------------------
# Internal
# ---------------------------------------------------------------------------


class InternalError(MetroApiError):
    """Raised for unexpected server-side errors."""

    def __init__(
        self,
        *,
        message: str = "Internal server error.",
        description: str | None = None,
    ) -> None:
        super().__init__(
            code=ErrorCode.INTERNAL_ERROR,
            message=message,
            status_code=500,
            description=description,
        )


class ServiceUnavailableError(MetroApiError):
    """Raised when the service is temporarily unable to handle requests."""

    def __init__(
        self,
        *,
        message: str = "Service temporarily unavailable.",
        description: str | None = None,
    ) -> None:
        super().__init__(
            code=ErrorCode.SERVICE_UNAVAILABLE,
            message=message,
            status_code=503,
            description=description,
        )
