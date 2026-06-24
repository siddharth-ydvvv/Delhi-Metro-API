"""Root API router registration."""

from fastapi import APIRouter

from api.routers.dmrc import router as dmrc_router
from api.routers.health import router as health_router
from api.routers.nmrc import router as nmrc_router

api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(dmrc_router)
api_router.include_router(nmrc_router)
