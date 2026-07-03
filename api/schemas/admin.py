"""Pydantic models for admin API endpoints."""

from __future__ import annotations

from enum import Enum

from pydantic import BaseModel, Field


class KeyStatus(str, Enum):
    """Possible states of an API key."""

    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    REVOKED = "revoked"


class ApiKeyRecord(BaseModel):
    """API key record as stored in Appwrite."""

    id: str = Field(description="Document ID.")
    user_id: str = Field(alias="userId", description="User/requester ID.")
    email: str = Field(description="Requester's email.")
    status: KeyStatus = Field(description="Current key status.")
    usecase: str | None = Field(
        default=None,
        description="Stated use case for the API key.",
    )
    api_key: str | None = Field(
        alias="apiKey",
        default=None,
        description="The issued API key (only shown to admins).",
    )
    rate_limit: int | None = Field(
        alias="rateLimit",
        default=None,
        description="Per-key rate limit override.",
    )
    name: str | None = Field(
        default=None,
        description="Developer name.",
    )

    model_config = {"populate_by_name": True}


class ApiKeyListResponse(BaseModel):
    """Paginated list of API keys."""

    total: int = Field(description="Total number of keys.")
    keys: list[ApiKeyRecord] = Field(default_factory=list)


class ApproveKeyRequest(BaseModel):
    """Request body for approving an API key."""

    rate_limit: int | None = Field(
        default=None,
        ge=1,
        le=10000,
        description="Custom rate limit for this key (requests/min).",
    )


class RejectKeyRequest(BaseModel):
    """Request body for rejecting an API key."""

    reason: str | None = Field(
        default=None,
        max_length=500,
        description="Reason for rejection (included in the message).",
    )


class UpdateLimitsRequest(BaseModel):
    """Request body for updating a key's rate limit."""

    rate_limit: int = Field(
        ge=1,
        le=10000,
        description="New rate limit (requests per minute).",
    )


class GenerateMessageRequest(BaseModel):
    """Request body for generating an admin message."""

    name: str = Field(default="Developer", max_length=100)
    usecase: str = Field(max_length=1000)
    action: str = Field(
        description="Action type: approve, reject, decrease_limit, revoke.",
    )


class GenerateMessageResponse(BaseModel):
    """Response containing the generated message."""

    message: str = Field(description="Generated message text.")


class AdminStatsResponse(BaseModel):
    """API usage statistics."""

    total_keys: int = Field(description="Total API keys in the system.")
    approved_keys: int = Field(description="Number of approved keys.")
    pending_keys: int = Field(description="Number of pending requests.")
    rejected_keys: int = Field(description="Number of rejected requests.")
    revoked_keys: int = Field(description="Number of revoked keys.")
