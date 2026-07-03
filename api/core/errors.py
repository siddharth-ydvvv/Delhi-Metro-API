"""Standardized error codes, response models, and error catalog.

Every error the API returns follows the same ``ErrorResponse`` envelope so
clients can reliably parse failures without guessing at structure.
"""

from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum

from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Error code registry
# ---------------------------------------------------------------------------


class ErrorCode(str, Enum):
    """Machine-readable error identifiers grouped by domain.

    Naming convention: ``{DOMAIN}_{NNNN}``
    """

    # Authentication / Authorization (1xxx)
    MISSING_API_KEY = "AUTH_1001"
    INVALID_API_KEY = "AUTH_1002"
    API_KEY_REVOKED = "AUTH_1003"
    API_KEY_EXPIRED = "AUTH_1004"
    RATE_LIMIT_EXCEEDED = "AUTH_1005"
    ADMIN_AUTH_REQUIRED = "AUTH_1006"
    INSUFFICIENT_PERMISSIONS = "AUTH_1007"

    # Validation (2xxx)
    INVALID_STATION_CODE = "VAL_2001"
    INVALID_LINE_CODE = "VAL_2002"
    SAME_ORIGIN_DESTINATION = "VAL_2003"
    INVALID_STATION_ID = "VAL_2004"
    INVALID_PARAMETER = "VAL_2005"
    MISSING_REQUIRED_FIELD = "VAL_2006"

    # Upstream / External service (3xxx)
    UPSTREAM_TIMEOUT = "UPS_3001"
    UPSTREAM_TRANSPORT_ERROR = "UPS_3002"
    UPSTREAM_INVALID_RESPONSE = "UPS_3003"
    UPSTREAM_NOT_FOUND = "UPS_3004"
    UPSTREAM_SERVER_ERROR = "UPS_3005"
    UPSTREAM_RATE_LIMITED = "UPS_3006"

    # Internal (5xxx)
    INTERNAL_ERROR = "INT_5001"
    SERVICE_UNAVAILABLE = "INT_5002"
    CONFIGURATION_ERROR = "INT_5003"


# ---------------------------------------------------------------------------
# Error descriptions — long-form docs for each code
# ---------------------------------------------------------------------------

ERROR_DESCRIPTIONS: dict[ErrorCode, str] = {
    # Auth
    ErrorCode.MISSING_API_KEY: (
        "The request did not include an API key. Add an 'x-api-key' header "
        "with your issued key. Request one from the admin panel if you don't "
        "have one."
    ),
    ErrorCode.INVALID_API_KEY: (
        "The provided API key is not recognized. Verify the key is correct "
        "and has been approved by an administrator."
    ),
    ErrorCode.API_KEY_REVOKED: (
        "This API key has been revoked by an administrator and can no longer "
        "be used. Contact the API administrator for a new key."
    ),
    ErrorCode.API_KEY_EXPIRED: (
        "This API key has expired. Request a new key from the admin panel."
    ),
    ErrorCode.RATE_LIMIT_EXCEEDED: (
        "You have exceeded the allowed number of requests for your API key. "
        "Wait before retrying. Check the 'X-RateLimit-Reset' header for the "
        "reset time."
    ),
    ErrorCode.ADMIN_AUTH_REQUIRED: (
        "This endpoint requires administrator authentication. Provide a valid "
        "'x-admin-secret' header."
    ),
    ErrorCode.INSUFFICIENT_PERMISSIONS: (
        "Your API key does not have the required permissions for this action."
    ),
    # Validation
    ErrorCode.INVALID_STATION_CODE: (
        "The station code provided is not a valid DMRC station identifier. "
        "Use the /dmrc/stations/search endpoint to find valid station codes."
    ),
    ErrorCode.INVALID_LINE_CODE: (
        "The line code provided is not a valid DMRC line identifier. "
        "Use the /dmrc/lines endpoint to list valid line codes (e.g. LN3, LN10)."
    ),
    ErrorCode.SAME_ORIGIN_DESTINATION: (
        "The origin and destination stations are the same. Provide two "
        "different stations for journey planning."
    ),
    ErrorCode.INVALID_STATION_ID: (
        "The station ID provided is not valid for NMRC. "
        "Station IDs range from 1 to 21 on the Aqua Line."
    ),
    ErrorCode.INVALID_PARAMETER: (
        "One or more request parameters failed validation. Check the error "
        "details for specifics."
    ),
    ErrorCode.MISSING_REQUIRED_FIELD: (
        "A required field is missing from the request. Check the API "
        "documentation for required parameters."
    ),
    # Upstream
    ErrorCode.UPSTREAM_TIMEOUT: (
        "The upstream metro service did not respond in time. This is usually "
        "temporary — retry after a few seconds."
    ),
    ErrorCode.UPSTREAM_TRANSPORT_ERROR: (
        "Could not establish a connection to the upstream metro service. "
        "The service may be undergoing maintenance."
    ),
    ErrorCode.UPSTREAM_INVALID_RESPONSE: (
        "The upstream metro service returned data in an unexpected format. "
        "This may indicate a change in the upstream API."
    ),
    ErrorCode.UPSTREAM_NOT_FOUND: (
        "The requested resource was not found on the upstream metro service. "
        "Verify the station code, line code, or asset ID."
    ),
    ErrorCode.UPSTREAM_SERVER_ERROR: (
        "The upstream metro service returned a server error. This is usually "
        "temporary — retry after a few seconds."
    ),
    ErrorCode.UPSTREAM_RATE_LIMITED: (
        "The upstream metro service is rate-limiting requests. "
        "Retry after a short delay."
    ),
    # Internal
    ErrorCode.INTERNAL_ERROR: (
        "An unexpected internal error occurred. If this persists, contact "
        "the API administrator."
    ),
    ErrorCode.SERVICE_UNAVAILABLE: (
        "The service is temporarily unavailable. This usually resolves within "
        "a few minutes."
    ),
    ErrorCode.CONFIGURATION_ERROR: (
        "The server is misconfigured. Contact the API administrator."
    ),
}


# ---------------------------------------------------------------------------
# Structured error response models
# ---------------------------------------------------------------------------


class ErrorDetail(BaseModel):
    """Inner error detail block returned in all error responses."""

    code: str = Field(
        ...,
        description="Machine-readable error code (e.g. AUTH_1001).",
        examples=["AUTH_1001"],
    )
    message: str = Field(
        ...,
        description="Short human-readable error summary.",
        examples=["Missing API Key"],
    )
    description: str = Field(
        ...,
        description="Detailed explanation and remediation guidance.",
    )
    status: int = Field(
        ...,
        description="HTTP status code.",
        examples=[401],
    )
    timestamp: str = Field(
        ...,
        description="ISO-8601 timestamp of the error occurrence.",
    )
    request_id: str | None = Field(
        default=None,
        description="Unique request identifier for tracing.",
    )
    docs_url: str = Field(
        default="https://github.com/sidd-harth830/Delhi-Metro-API#error-codes",
        description="Link to error code documentation.",
    )


class ErrorResponse(BaseModel):
    """Standard envelope for all API error responses."""

    success: bool = Field(default=False, description="Always false for errors.")
    error: ErrorDetail


def build_error_response(
    *,
    code: ErrorCode,
    message: str,
    status: int,
    request_id: str | None = None,
    description_override: str | None = None,
) -> dict:
    """Build a serializable error response dict.

    Parameters
    ----------
    code:
        The ``ErrorCode`` enum member.
    message:
        Short human-readable summary of what went wrong.
    status:
        HTTP status code to return.
    request_id:
        Optional trace ID from the request middleware.
    description_override:
        If provided, replaces the default description from the catalog.
    """

    description = description_override or ERROR_DESCRIPTIONS.get(
        code, "No additional details available."
    )

    return ErrorResponse(
        success=False,
        error=ErrorDetail(
            code=code.value,
            message=message,
            description=description,
            status=status,
            timestamp=datetime.now(timezone.utc).isoformat(),
            request_id=request_id,
        ),
    ).model_dump()
