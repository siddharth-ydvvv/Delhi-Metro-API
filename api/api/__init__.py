"""API registration package."""

from api.api.auth import validate_api_key, validate_admin_secret, get_rate_limiter, invalidate_api_key_cache
from api.api.dependencies import get_dmrc_client, get_dmrc_frontend_client, get_dmrc_service, get_map_service, get_nmrc_service
from api.api.router import api_router

__all__ = [
    "validate_api_key",
    "validate_admin_secret",
    "get_rate_limiter",
    "invalidate_api_key_cache",
    "get_dmrc_client",
    "get_dmrc_frontend_client",
    "get_dmrc_service",
    "get_map_service",
    "get_nmrc_service",
    "api_router",
]
