"""API router package."""

from api.routers.admin import router as admin_router
from api.routers.dmrc import router as dmrc_router
from api.routers.health import router as health_router
from api.routers.nmrc import router as nmrc_router

__all__ = [
    "admin_router",
    "dmrc_router",
    "health_router",
    "nmrc_router",
]
