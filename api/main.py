"""FastAPI application factory.

This module is the single entrypoint for the ASGI application.
It follows the **app-factory** pattern: configuration, middleware,
exception handlers, and routers are assembled in ``create_app()``
so each concern lives in its own module.

Run locally::

    uv run uvicorn api.main:app --reload

Run on Render::

    uvicorn api.main:app --host 0.0.0.0 --port $PORT
"""

from __future__ import annotations

import asyncio
import logging
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import Depends, FastAPI
from fastapi.responses import JSONResponse

from api.api.auth import validate_api_key
from api.api.dependencies import get_dmrc_client, get_dmrc_frontend_client
from api.api.router import api_router
from api.core.config import settings
from api.core.exception_handlers import register_exception_handlers
from api.core.logging_config import setup_logging
from api.core.middleware import register_middleware
from api.core.tasks import keep_alive_task

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# API description (shown in Swagger / ReDoc)
# ---------------------------------------------------------------------------

API_DESCRIPTION = """\
# 🚇 Metro Route API

Production-grade RESTful API providing comprehensive Delhi Metro (DMRC)
and Noida Metro (NMRC) transit data for modern applications.

---

## ⚡ Capabilities

| Feature | Description |
|---------|-------------|
| **DMRC Network** | Lines, stations, coordinates, journey planning, fare calculation, first/last train timings |
| **NMRC Aqua Line** | Station catalog, fare and route calculation |
| **Map Assets** | High-quality SVG/PDF network maps |
| **Interactive Map** | Downloadable SVG map for offline use |

---

## 🔒 Authentication

All API endpoints require an API key passed via the `x-api-key` header.

```bash
curl -H "x-api-key: YOUR_KEY" https://metro-routes-api.onrender.com/api/v2/dmrc/lines
```

Request an API key through the admin dashboard.

## 📦 Official SDKs

### Python
```python
# pip install metro-route-sdk
from metro_route import AsyncMetroRouteClient
import asyncio

async def main():
    async with AsyncMetroRouteClient(api_key="YOUR_KEY") as client:
        plan = await client.plan_journey(from_station="RG", to_station="DW21")
        print(plan)

asyncio.run(main())
```

### JavaScript
```javascript
// npm install metro-route-sdk
import { MetroRouteClient } from 'metro-route-sdk';

const client = new MetroRouteClient({ apiKey: 'YOUR_KEY' });
const route = await client.planJourney('RG', 'DW21');
```

---

## 📊 Rate Limits

Default: **100 requests/minute** per API key.
Check `X-RateLimit-Remaining` response header for current usage.

## ⚠️ Error Responses

All errors follow a consistent JSON envelope:
```json
{
  "success": false,
  "error": {
    "code": "AUTH_1001",
    "message": "Missing API Key",
    "description": "Detailed guidance...",
    "status": 401,
    "timestamp": "2026-07-03T09:00:00Z",
    "request_id": "abc123"
  }
}
```
"""


# ---------------------------------------------------------------------------
# Application lifecycle
# ---------------------------------------------------------------------------

_start_time: datetime | None = None


def get_start_time() -> datetime:
    """Return the application start timestamp (used by health checks)."""
    return _start_time or datetime.now(timezone.utc)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Manage application lifecycle events.

    On startup:
      - Record start time
      - Launch keep-alive background task

    On shutdown:
      - Cancel keep-alive task
      - Close HTTP clients
    """

    global _start_time
    _start_time = datetime.now(timezone.utc)

    logger.info(
        "Metro Route API v%s starting (debug=%s)",
        settings.app_version,
        settings.debug,
    )

    # Start background keep-alive ping
    task = asyncio.create_task(keep_alive_task())

    yield

    # Graceful shutdown
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        pass

    await get_dmrc_client().close()
    await get_dmrc_frontend_client().close()
    logger.info("Shutdown complete — HTTP clients closed.")


# ---------------------------------------------------------------------------
# Application factory
# ---------------------------------------------------------------------------


def create_app() -> FastAPI:
    """Build and configure the FastAPI application."""

    setup_logging(debug=settings.debug)

    app = FastAPI(
        title="Metro Route API",
        version=settings.app_version,
        description=API_DESCRIPTION,
        debug=settings.debug,
        lifespan=lifespan,
        servers=[
            {
                "url": settings.production_url,
                "description": "Production (Render)",
            },
        ],
        # Re-enable developer documentation
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )

    # ── Middleware ─────────────────────────────────────────────────────
    register_middleware(app)

    # ── Exception handlers ────────────────────────────────────────────
    register_exception_handlers(app)

    # ── Public routes (no auth) ───────────────────────────────────────

    @app.api_route(
        "/health",
        methods=["GET", "HEAD"],
        include_in_schema=False,
    )
    async def public_health():
        """Public liveness probe — no authentication required.

        Used by Render health checks and UptimeRobot.
        """
        return {"status": "healthy", "version": settings.app_version}

    @app.api_route(
        "/",
        methods=["GET", "HEAD"],
        include_in_schema=False,
    )
    async def root():
        """Root endpoint — returns API status and documentation links."""
        return {
            "status": "online",
            "api": "Metro Route API",
            "version": settings.app_version,
            "docs": "/docs",
            "health": "/health",
            "endpoints": {
                "v2": "/api/v2",
                "v1": "/api/v1 (deprecated)",
            },
        }

    # ── V2 API (current) ─────────────────────────────────────────────
    app.include_router(
        api_router,
        prefix="/api/v2",
        dependencies=[Depends(validate_api_key)],
    )

    # ── V1 API (deprecated shim — redirects / mirrors v2) ────────────
    app.include_router(
        api_router,
        prefix="/api/v1",
        dependencies=[Depends(validate_api_key)],
        deprecated=True,
    )

    # ── Admin routes ──────────────────────────────────────────────────
    try:
        from api.routers.admin import router as admin_router

        app.include_router(admin_router)
    except ImportError:
        logger.warning("Admin router not available — skipping.")

    return app


# ---------------------------------------------------------------------------
# Module-level app instance (used by uvicorn / Render)
# ---------------------------------------------------------------------------

app = create_app()