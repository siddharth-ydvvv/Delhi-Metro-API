"""Business logic for API key management via Appwrite.

All database operations go through this service.  The service handles
key generation, CRUD operations, and cache invalidation.
"""

from __future__ import annotations

import logging
import secrets
import string
from typing import Any

from api.core.config import settings
from api.core.errors import ErrorCode
from api.core.exceptions import InternalError, UpstreamApiError

logger = logging.getLogger(__name__)


def _generate_api_key() -> str:
    """Generate a cryptographically secure API key.

    Format: ``mr_`` prefix + 24 random alphanumeric characters.
    Example: ``mr_a1b2c3d4e5f6g7h8i9j0k1l2``
    """

    alphabet = string.ascii_lowercase + string.digits
    random_part = "".join(secrets.choice(alphabet) for _ in range(24))
    return f"mr_{random_part}"


class AdminService:
    """Service for managing API keys in Appwrite."""

    def __init__(self) -> None:
        self._databases = None

    def _get_databases(self):
        """Lazily initialize the Appwrite databases client."""

        if self._databases is not None:
            return self._databases

        if not settings.appwrite_project_id or not settings.appwrite_api_key:
            raise InternalError(
                message="Appwrite not configured. Cannot manage API keys.",
                description=(
                    "Set DMRC_APPWRITE_PROJECT_ID, DMRC_APPWRITE_DATABASE_ID, "
                    "and DMRC_APPWRITE_API_KEY environment variables."
                ),
            )

        try:
            from appwrite.client import Client
            from appwrite.services.databases import Databases
        except ImportError:
            raise InternalError(
                message="Appwrite SDK not installed.",
                description="Install the 'appwrite' package.",
            )

        client = Client()
        client.set_endpoint(settings.appwrite_endpoint)
        client.set_project(settings.appwrite_project_id)
        client.set_key(settings.appwrite_api_key)

        self._databases = Databases(client)
        return self._databases

    def _collection_id(self) -> str:
        return "ApiKeys"

    def _db_id(self) -> str:
        return settings.appwrite_database_id

    def list_keys(
        self,
        *,
        status_filter: str | None = None,
        limit: int = 100,
        offset: int = 0,
    ) -> dict[str, Any]:
        """List API key records from Appwrite."""

        databases = self._get_databases()

        try:
            from appwrite.query import Query

            queries = [
                Query.limit(limit),
                Query.offset(offset),
                Query.order_desc("$createdAt"),
            ]
            if status_filter:
                queries.append(Query.equal("status", status_filter))

            response = databases.list_documents(
                database_id=self._db_id(),
                collection_id=self._collection_id(),
                queries=queries,
            )
            return {
                "total": response["total"],
                "keys": response["documents"],
            }
        except Exception as exc:
            logger.exception("Failed to list API keys from Appwrite")
            raise InternalError(
                message="Failed to retrieve API keys.",
            ) from exc

    def get_key(self, document_id: str) -> dict[str, Any]:
        """Get a single API key record by document ID."""

        databases = self._get_databases()

        try:
            return databases.get_document(
                database_id=self._db_id(),
                collection_id=self._collection_id(),
                document_id=document_id,
            )
        except Exception as exc:
            logger.exception("Failed to get API key document: %s", document_id)
            raise UpstreamApiError(
                f"API key record not found: {document_id}",
                status_code=404,
                code=ErrorCode.UPSTREAM_NOT_FOUND,
            ) from exc

    def approve_key(
        self,
        document_id: str,
        *,
        rate_limit: int | None = None,
    ) -> dict[str, Any]:
        """Approve a pending API key request.

        Generates a new API key and sets the status to 'approved'.
        """

        databases = self._get_databases()
        new_key = _generate_api_key()

        update_data: dict[str, Any] = {
            "status": "approved",
            "apiKey": new_key,
        }
        if rate_limit is not None:
            update_data["rateLimit"] = rate_limit

        try:
            result = databases.update_document(
                database_id=self._db_id(),
                collection_id=self._collection_id(),
                document_id=document_id,
                data=update_data,
            )

            # Invalidate cache for this key
            self._invalidate_cache(new_key)

            return result
        except Exception as exc:
            logger.exception("Failed to approve API key: %s", document_id)
            raise InternalError(
                message="Failed to approve API key.",
            ) from exc

    def reject_key(self, document_id: str) -> dict[str, Any]:
        """Reject a pending API key request."""

        databases = self._get_databases()

        try:
            return databases.update_document(
                database_id=self._db_id(),
                collection_id=self._collection_id(),
                document_id=document_id,
                data={"status": "rejected"},
            )
        except Exception as exc:
            logger.exception("Failed to reject API key: %s", document_id)
            raise InternalError(
                message="Failed to reject API key.",
            ) from exc

    def revoke_key(self, document_id: str) -> dict[str, Any]:
        """Revoke an active API key."""

        databases = self._get_databases()

        # Get the current key first so we can invalidate its cache
        try:
            doc = databases.get_document(
                database_id=self._db_id(),
                collection_id=self._collection_id(),
                document_id=document_id,
            )
            old_key = doc.get("apiKey")
        except Exception:
            old_key = None

        try:
            result = databases.update_document(
                database_id=self._db_id(),
                collection_id=self._collection_id(),
                document_id=document_id,
                data={"status": "revoked"},
            )

            if old_key:
                self._invalidate_cache(old_key)

            return result
        except Exception as exc:
            logger.exception("Failed to revoke API key: %s", document_id)
            raise InternalError(
                message="Failed to revoke API key.",
            ) from exc

    def update_rate_limit(
        self, document_id: str, rate_limit: int
    ) -> dict[str, Any]:
        """Update the rate limit for a specific API key."""

        databases = self._get_databases()

        try:
            result = databases.update_document(
                database_id=self._db_id(),
                collection_id=self._collection_id(),
                document_id=document_id,
                data={"rateLimit": rate_limit},
            )

            # Update rate limiter if the key is active
            api_key = result.get("apiKey")
            if api_key:
                from api.api.auth import get_rate_limiter

                get_rate_limiter().set_key_limit(api_key, rate_limit)

            return result
        except Exception as exc:
            logger.exception(
                "Failed to update rate limit: %s", document_id
            )
            raise InternalError(
                message="Failed to update rate limit.",
            ) from exc

    def get_stats(self) -> dict[str, int]:
        """Get aggregate statistics about API keys."""

        databases = self._get_databases()

        try:
            from appwrite.query import Query

            stats = {"total_keys": 0, "approved_keys": 0, "pending_keys": 0, "rejected_keys": 0, "revoked_keys": 0}

            for status, key in [
                ("approved", "approved_keys"),
                ("pending", "pending_keys"),
                ("rejected", "rejected_keys"),
                ("revoked", "revoked_keys"),
            ]:
                response = databases.list_documents(
                    database_id=self._db_id(),
                    collection_id=self._collection_id(),
                    queries=[
                        Query.equal("status", status),
                        Query.limit(1),
                    ],
                )
                stats[key] = response["total"]

            stats["total_keys"] = sum([
                stats["approved_keys"],
                stats["pending_keys"],
                stats["rejected_keys"],
                stats["revoked_keys"],
            ])

            return stats
        except Exception as exc:
            logger.exception("Failed to get API key stats")
            raise InternalError(
                message="Failed to retrieve API key statistics.",
            ) from exc

    @staticmethod
    def _invalidate_cache(api_key: str) -> None:
        """Invalidate the auth cache for a specific key."""
        try:
            from api.api.auth import invalidate_api_key_cache

            invalidate_api_key_cache(api_key)
        except Exception:
            pass
