"""Admin API endpoints for API key management.

All endpoints require the ``x-admin-secret`` header matching the
``DMRC_ADMIN_SECRET`` environment variable.

These endpoints are mounted at ``/api/admin/...`` in the main app.
"""

from __future__ import annotations

import asyncio
import logging

from fastapi import APIRouter, Depends, Path, Query

from api.api.auth import validate_admin_secret
from api.core.message_templates import generate_message
from api.schemas.admin import (
    AdminStatsResponse,
    ApproveKeyRequest,
    GenerateMessageRequest,
    GenerateMessageResponse,
    RejectKeyRequest,
    UpdateLimitsRequest,
)
from api.services.admin_service import AdminService

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/admin",
    tags=["admin"],
    dependencies=[Depends(validate_admin_secret)],
    include_in_schema=False,
)

_admin_service = AdminService()


# ---------------------------------------------------------------------------
# API Key CRUD
# ---------------------------------------------------------------------------


@router.get("/keys", summary="List all API keys")
async def list_api_keys(
    status: str | None = Query(
        default=None,
        description="Filter by status: pending, approved, rejected, revoked.",
    ),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
):
    """List all API key records with optional status filter."""

    result = await asyncio.to_thread(
        _admin_service.list_keys,
        status_filter=status,
        limit=limit,
        offset=offset,
    )
    return result


@router.get("/keys/{key_id}", summary="Get API key details")
async def get_api_key(
    key_id: str = Path(description="Appwrite document ID of the key."),
):
    """Get details for a single API key record."""

    return await asyncio.to_thread(_admin_service.get_key, key_id)


@router.post("/keys/{key_id}/approve", summary="Approve an API key request")
async def approve_api_key(
    key_id: str = Path(description="Appwrite document ID of the key."),
    body: ApproveKeyRequest | None = None,
):
    """Approve a pending API key request.

    Generates a new secure API key and sets the status to 'approved'.
    Optionally set a custom rate limit for this key.
    """
    
    # Feature temporarily disabled
    from api.core.exceptions import AdminAuthError
    raise AdminAuthError(
        message="Developer API Key issuance is temporarily disabled.",
    )

    rate_limit = body.rate_limit if body else None
    result = await asyncio.to_thread(
        _admin_service.approve_key,
        key_id,
        rate_limit=rate_limit,
    )
    return {"status": "approved", "document": result}


@router.post("/keys/{key_id}/reject", summary="Reject an API key request")
async def reject_api_key(
    key_id: str = Path(description="Appwrite document ID of the key."),
    body: RejectKeyRequest | None = None,
):
    """Reject a pending API key request."""

    result = await asyncio.to_thread(_admin_service.reject_key, key_id)
    return {"status": "rejected", "document": result}


@router.post("/keys/{key_id}/revoke", summary="Revoke an active API key")
async def revoke_api_key(
    key_id: str = Path(description="Appwrite document ID of the key."),
):
    """Revoke an active API key. The key will no longer be accepted."""

    result = await asyncio.to_thread(_admin_service.revoke_key, key_id)
    return {"status": "revoked", "document": result}


@router.patch(
    "/keys/{key_id}/limits",
    summary="Update rate limit for a key",
)
async def update_key_limits(
    body: UpdateLimitsRequest,
    key_id: str = Path(description="Appwrite document ID of the key."),
):
    """Update the per-key rate limit."""

    result = await asyncio.to_thread(
        _admin_service.update_rate_limit,
        key_id,
        body.rate_limit,
    )
    return {"status": "updated", "document": result}


# ---------------------------------------------------------------------------
# Statistics
# ---------------------------------------------------------------------------


@router.get(
    "/stats",
    response_model=AdminStatsResponse,
    summary="API key statistics",
)
async def get_stats():
    """Get aggregate statistics about API keys."""

    stats = await asyncio.to_thread(_admin_service.get_stats)
    return stats


# ---------------------------------------------------------------------------
# Message generation (replaces Gemini AI)
# ---------------------------------------------------------------------------


@router.post(
    "/generate-message",
    response_model=GenerateMessageResponse,
    summary="Generate admin message from template",
)
async def generate_admin_message(body: GenerateMessageRequest):
    """Generate a template-based message for admin actions.

    Valid actions: ``approve``, ``reject``, ``decrease_limit``, ``revoke``.

    This endpoint replaces the former Gemini AI integration with
    deterministic, zero-latency template-based messages.
    """

    message = generate_message(
        name=body.name,
        usecase=body.usecase,
        action=body.action,
    )
    return GenerateMessageResponse(message=message)
