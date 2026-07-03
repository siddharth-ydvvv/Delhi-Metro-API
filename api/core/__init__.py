"""Core configuration, errors, and infrastructure primitives."""

from api.core.config import settings
from api.core.errors import ErrorCode, ErrorResponse, build_error_response
from api.core.exceptions import (
    AdminAuthError,
    AuthenticationError,
    InternalError,
    MetroApiError,
    RateLimitError,
    ServiceUnavailableError,
    UpstreamApiError,
    ValidationError,
)

__all__ = [
    "settings",
    "ErrorCode",
    "ErrorResponse",
    "build_error_response",
    "MetroApiError",
    "AuthenticationError",
    "AdminAuthError",
    "RateLimitError",
    "ValidationError",
    "UpstreamApiError",
    "InternalError",
    "ServiceUnavailableError",
]
