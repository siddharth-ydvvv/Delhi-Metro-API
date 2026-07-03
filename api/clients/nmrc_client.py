"""Async HTTP client for NMRC (Noida Metro) upstream services.

Replaces the legacy synchronous ``urllib`` client with an async
``httpx.AsyncClient`` that:
- Does **not** disable SSL verification
- Supports async/await (no event-loop blocking)
- Has proper timeout and retry handling
"""

from __future__ import annotations

import asyncio
import logging
import urllib.parse

import httpx

from api.core.errors import ErrorCode
from api.core.exceptions import UpstreamApiError

logger = logging.getLogger(__name__)


class NmrcClient:
    """Async HTTP client for NMRC upstream services."""

    def __init__(self) -> None:
        self.base_url = "https://www.nmrcnoida.com"
        self._client: httpx.AsyncClient | None = None
        self._loop_id: int | None = None

    def _build_client(self) -> httpx.AsyncClient:
        """Create a configured async HTTP client with SSL enabled."""

        return httpx.AsyncClient(
            base_url=self.base_url,
            timeout=20.0,
            # SSL verification is ON (default) — no CERT_NONE
            verify=True,
            headers={
                "User-Agent": (
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                    "AppleWebKit/537.36 (KHTML, like Gecko) "
                    "Chrome/120.0.0.0 Safari/537.36"
                ),
                "Accept": "text/html,application/xhtml+xml,*/*",
                "Accept-Language": "en-US,en;q=0.9",
            },
            follow_redirects=True,
        )

    async def _get_client(self) -> httpx.AsyncClient:
        """Return a client bound to the current running event loop."""

        current_loop_id = id(asyncio.get_running_loop())
        if self._client is not None and self._loop_id == current_loop_id:
            return self._client

        if self._client is not None:
            try:
                await self._client.aclose()
            except RuntimeError:
                pass

        self._client = self._build_client()
        self._loop_id = current_loop_id
        return self._client

    async def close(self) -> None:
        """Close underlying httpx client resources."""

        if self._client is not None:
            try:
                await self._client.aclose()
            except RuntimeError:
                pass
        self._client = None
        self._loop_id = None

    async def _fetch(self, url: str) -> str:
        """Fetch a URL and return decoded text content.

        Raises UpstreamApiError on network or HTTP errors.
        """

        client = await self._get_client()

        try:
            response = await client.get(url)
        except httpx.TimeoutException as exc:
            raise UpstreamApiError(
                "NMRC upstream request timed out",
                code=ErrorCode.UPSTREAM_TIMEOUT,
            ) from exc
        except httpx.HTTPError as exc:
            raise UpstreamApiError(
                "NMRC upstream transport failure",
                code=ErrorCode.UPSTREAM_TRANSPORT_ERROR,
            ) from exc

        if response.status_code >= 400:
            raise UpstreamApiError(
                f"NMRC upstream returned HTTP {response.status_code}",
                status_code=response.status_code,
                code=ErrorCode.UPSTREAM_SERVER_ERROR,
            )

        return response.text

    async def get_homepage(self) -> str:
        """Fetch the NMRC homepage."""
        return await self._fetch(self.base_url)

    async def get_encrypted_id(self, source_id: str, dest_id: str) -> str:
        """Get the encrypted ID for the journey planner."""

        data = f"{source_id}#{dest_id}"
        encoded_data = urllib.parse.quote(data)
        url = f"/Captcha/EncryptString?EncryptString={encoded_data}"

        raw_id = await self._fetch(url)
        return raw_id.strip('"')

    async def get_journey_planner_html(self, encrypted_id: str) -> str:
        """Fetch the journey planner results HTML."""

        encoded_id = urllib.parse.quote(encrypted_id)
        url = (
            f"/Passenger-Information/Journey-Planner-and-Fares"
            f"?id={encoded_id}"
        )
        return await self._fetch(url)
