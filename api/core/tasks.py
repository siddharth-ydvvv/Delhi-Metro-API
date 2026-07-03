"""Background tasks for the API application.

Currently contains the keep-alive ping task that prevents Render's free
tier from sleeping the service.
"""

from __future__ import annotations

import asyncio
import logging

import httpx

from api.core.config import settings

logger = logging.getLogger(__name__)


async def keep_alive_task() -> None:
    """Periodically ping the production health endpoint.

    Uses exponential backoff on failures (up to 5 minutes) and resets
    the backoff after a successful ping.

    The URL and interval are configurable via environment variables:
    - ``DMRC_KEEP_ALIVE_URL``
    - ``DMRC_KEEP_ALIVE_INTERVAL_SECONDS``
    """

    url = settings.keep_alive_url
    base_interval = settings.keep_alive_interval_seconds
    max_backoff = 300  # 5 minutes max between retries on failure
    consecutive_failures = 0

    logger.info(
        "Keep-alive task started (url=%s, interval=%ds)",
        url,
        base_interval,
    )

    while True:
        # Sleep first — let the app start up before the first ping
        if consecutive_failures == 0:
            await asyncio.sleep(base_interval)
        else:
            backoff = min(base_interval * (2 ** consecutive_failures), max_backoff)
            logger.info("Keep-alive backoff: waiting %ds before retry", backoff)
            await asyncio.sleep(backoff)

        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(url, timeout=15.0)
                if response.status_code < 400:
                    logger.info(
                        "Keep-alive ping OK (url=%s, status=%d)",
                        url,
                        response.status_code,
                    )
                    consecutive_failures = 0
                else:
                    consecutive_failures += 1
                    logger.warning(
                        "Keep-alive ping returned %d (url=%s, failures=%d)",
                        response.status_code,
                        url,
                        consecutive_failures,
                    )
        except httpx.TimeoutException:
            consecutive_failures += 1
            logger.warning(
                "Keep-alive ping timed out (url=%s, failures=%d)",
                url,
                consecutive_failures,
            )
        except Exception:
            consecutive_failures += 1
            logger.exception(
                "Keep-alive ping failed (url=%s, failures=%d)",
                url,
                consecutive_failures,
            )
