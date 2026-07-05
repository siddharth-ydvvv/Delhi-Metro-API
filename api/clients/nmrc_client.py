"""Async HTTP client for NMRC (Noida Metro) upstream services.

Uses urllib.request in a thread pool to avoid httpx's strict parsing
which fails on NMRC's malformed headers (e.g. spaces before colons).
"""

from __future__ import annotations

import asyncio
import logging
import urllib.parse
import urllib.request
import urllib.error

from api.core.errors import ErrorCode
from api.core.exceptions import UpstreamApiError

logger = logging.getLogger(__name__)


class NmrcClient:
    """Async HTTP client for NMRC upstream services."""

    def __init__(self) -> None:
        self.base_url = "https://www.nmrcnoida.com"

    def _sync_fetch(self, url: str) -> str:
        """Fetch URL synchronously using urllib."""
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": (
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                    "AppleWebKit/537.36 (KHTML, like Gecko) "
                    "Chrome/120.0.0.0 Safari/537.36"
                ),
                "Accept": "text/html,application/xhtml+xml,*/*",
                "Accept-Language": "en-US,en;q=0.9",
            }
        )
        try:
            with urllib.request.urlopen(req, timeout=20.0) as response:
                content = response.read()
                return content.decode("utf-8", errors="replace")
        except urllib.error.HTTPError as exc:
            raise UpstreamApiError(
                f"NMRC upstream returned HTTP {exc.code}",
                status_code=exc.code,
                code=ErrorCode.UPSTREAM_SERVER_ERROR,
            ) from exc
        except urllib.error.URLError as exc:
            if isinstance(exc.reason, TimeoutError) or "timeout" in str(exc.reason).lower():
                raise UpstreamApiError(
                    "NMRC upstream request timed out",
                    code=ErrorCode.UPSTREAM_TIMEOUT,
                ) from exc
            raise UpstreamApiError(
                "NMRC upstream transport failure",
                code=ErrorCode.UPSTREAM_TRANSPORT_ERROR,
            ) from exc
        except Exception as exc:
            raise UpstreamApiError(
                "NMRC upstream transport failure",
                code=ErrorCode.UPSTREAM_TRANSPORT_ERROR,
            ) from exc

    async def _fetch(self, url: str) -> str:
        """Fetch a URL and return decoded text content."""
        full_url = url if url.startswith("http") else self.base_url + url
        return await asyncio.to_thread(self._sync_fetch, full_url)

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
        url = f"/Passenger-Information/Journey-Planner-and-Fares?id={encoded_id}"
        return await self._fetch(url)

    async def close(self) -> None:
        """No-op for urllib."""
        pass
