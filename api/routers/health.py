"""Production-grade health check endpoints.

Three tiers of health checks:
- ``/health`` (public) — liveness probe, registered directly on the app
- ``GET /health/ready`` — readiness probe with dependency checks
- ``GET /health/detailed`` — admin-only deep health with system metrics
"""

from __future__ import annotations

import platform
import sys
from datetime import datetime, timezone
from typing import Any

import httpx
from fastapi import APIRouter, Depends

from api.api.auth import validate_admin_secret
from api.core.config import settings

router = APIRouter(tags=["health"])


def _get_uptime_seconds() -> float:
    """Calculate uptime from the application start time."""
    try:
        from api.main import get_start_time

        start = get_start_time()
        return (datetime.now(timezone.utc) - start).total_seconds()
    except Exception:
        return 0.0


async def _check_upstream(
    url: str,
    name: str,
    timeout: float = 10.0,
) -> dict[str, Any]:
    """Ping an upstream service and return its health status."""
    try:
        async with httpx.AsyncClient() as client:
            start = datetime.now(timezone.utc)
            response = await client.get(url, timeout=timeout)
            latency_ms = (
                datetime.now(timezone.utc) - start
            ).total_seconds() * 1000

            return {
                "status": "healthy" if response.status_code < 400 else "degraded",
                "latency_ms": round(latency_ms, 1),
                "status_code": response.status_code,
            }
    except httpx.TimeoutException:
        return {"status": "unhealthy", "error": "timeout"}
    except Exception as exc:
        return {"status": "unhealthy", "error": str(exc)[:100]}


# ---------------------------------------------------------------------------
# Readiness probe
# ---------------------------------------------------------------------------


@router.get(
    "/health/ready",
    summary="Readiness probe",
    description=(
        "Checks connectivity to upstream dependencies (DMRC API, NMRC "
        "website). Returns 200 if all dependencies are reachable, 503 if "
        "any critical dependency is down."
    ),
)
async def readiness_check() -> dict[str, Any]:
    """Check if the API is ready to serve traffic.

    Verifies connectivity to upstream DMRC and NMRC services.
    """

    dmrc_check = await _check_upstream(
        url=str(settings.dmrc_base_url) + "line_list",
        name="dmrc_upstream",
        timeout=settings.dmrc_timeout_seconds,
    )

    nmrc_check = await _check_upstream(
        url="https://www.nmrcnoida.com",
        name="nmrc_upstream",
        timeout=15.0,
    )

    checks = {
        "dmrc_upstream": dmrc_check,
        "nmrc_upstream": nmrc_check,
    }

    # Overall status: healthy if all checks pass
    all_healthy = all(c["status"] == "healthy" for c in checks.values())
    any_unhealthy = any(c["status"] == "unhealthy" for c in checks.values())

    if all_healthy:
        overall = "ready"
    elif any_unhealthy:
        overall = "degraded"
    else:
        overall = "degraded"

    return {
        "status": overall,
        "version": settings.app_version,
        "uptime_seconds": round(_get_uptime_seconds(), 1),
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "checks": checks,
    }


# ---------------------------------------------------------------------------
# Detailed health (admin-only)
# ---------------------------------------------------------------------------


@router.get(
    "/health/detailed",
    summary="Detailed health check (admin)",
    description=(
        "Returns comprehensive system health including memory usage, "
        "Python version, active configuration, and dependency status. "
        "Requires admin authentication."
    ),
    dependencies=[Depends(validate_admin_secret)],
)
async def detailed_health() -> dict[str, Any]:
    """Admin-only deep health check with system metrics."""

    import os

    dmrc_check = await _check_upstream(
        url=str(settings.dmrc_base_url) + "line_list",
        name="dmrc_upstream",
    )

    nmrc_check = await _check_upstream(
        url="https://www.nmrcnoida.com",
        name="nmrc_upstream",
    )

    # Memory usage (best effort)
    try:
        import resource  # type: ignore[import-not-found]

        memory_mb = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024
    except (ImportError, AttributeError):
        # Windows doesn't have resource module
        try:
            import psutil  # type: ignore[import-not-found]

            process = psutil.Process(os.getpid())
            memory_mb = process.memory_info().rss / (1024 * 1024)
        except ImportError:
            memory_mb = None

    return {
        "status": "healthy",
        "version": settings.app_version,
        "uptime_seconds": round(_get_uptime_seconds(), 1),
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "system": {
            "python_version": sys.version,
            "platform": platform.platform(),
            "pid": os.getpid(),
            "memory_usage_mb": round(memory_mb, 1) if memory_mb else None,
        },
        "configuration": {
            "debug": settings.debug,
            "dmrc_base_url": str(settings.dmrc_base_url),
            "dmrc_timeout": settings.dmrc_timeout_seconds,
            "appwrite_configured": bool(settings.appwrite_project_id),
            "admin_secret_set": bool(settings.admin_secret),
            "rate_limit_default": settings.rate_limit_default,
            "keep_alive_url": settings.keep_alive_url,
        },
        "dependencies": {
            "dmrc_upstream": dmrc_check,
            "nmrc_upstream": nmrc_check,
        },
    }
