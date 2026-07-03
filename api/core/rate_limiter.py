"""In-memory sliding-window rate limiter.

Tracks request counts per API key within a configurable time window.
Uses a simple deque-based sliding window — no external dependencies.

Production note
---------------
For multi-process / multi-instance deployments this in-memory limiter
will not share state across workers.  Consider Redis-based rate limiting
(e.g. ``fastapi-limiter``) when scaling horizontally.
"""

from __future__ import annotations

import time
from collections import defaultdict, deque
from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class RateLimitInfo:
    """Snapshot of a key's rate-limit state."""

    allowed: bool
    limit: int
    remaining: int
    reset_after_seconds: int
    window_seconds: int


class RateLimiter:
    """Sliding-window rate limiter keyed by API key string.

    Parameters
    ----------
    default_limit:
        Maximum requests allowed within each window (per key).
    window_seconds:
        Length of the sliding window in seconds.
    """

    def __init__(
        self,
        *,
        default_limit: int = 100,
        window_seconds: int = 60,
    ) -> None:
        self._default_limit = default_limit
        self._window_seconds = window_seconds
        # key → deque of request timestamps
        self._windows: dict[str, deque[float]] = defaultdict(deque)
        # key → per-key limit overrides
        self._key_limits: dict[str, int] = {}

    def set_key_limit(self, api_key: str, limit: int) -> None:
        """Override the rate limit for a specific API key."""
        self._key_limits[api_key] = limit

    def get_key_limit(self, api_key: str) -> int:
        """Return the effective limit for an API key."""
        return self._key_limits.get(api_key, self._default_limit)

    def _prune(self, api_key: str, now: float) -> None:
        """Remove expired timestamps from the window."""
        window = self._windows[api_key]
        cutoff = now - self._window_seconds
        while window and window[0] < cutoff:
            window.popleft()

    def check(self, api_key: str) -> RateLimitInfo:
        """Check and record a request for the given API key.

        Returns a :class:`RateLimitInfo` with the outcome.  The request
        is always recorded (even if over limit) so that repeated calls
        continue to report correctly.  The ``allowed`` field indicates
        whether the request should be served.
        """
        now = time.monotonic()
        self._prune(api_key, now)

        limit = self.get_key_limit(api_key)
        window = self._windows[api_key]
        current_count = len(window)

        if current_count < limit:
            window.append(now)
            return RateLimitInfo(
                allowed=True,
                limit=limit,
                remaining=limit - current_count - 1,
                reset_after_seconds=self._window_seconds,
                window_seconds=self._window_seconds,
            )

        # Over limit — calculate when the oldest request in the window
        # will expire to give the client a useful Retry-After.
        oldest = window[0] if window else now
        reset_after = max(1, int((oldest + self._window_seconds) - now))

        return RateLimitInfo(
            allowed=False,
            limit=limit,
            remaining=0,
            reset_after_seconds=reset_after,
            window_seconds=self._window_seconds,
        )

    def get_usage(self, api_key: str) -> RateLimitInfo:
        """Return current usage without recording a new request."""
        now = time.monotonic()
        self._prune(api_key, now)

        limit = self.get_key_limit(api_key)
        current_count = len(self._windows[api_key])
        remaining = max(0, limit - current_count)

        return RateLimitInfo(
            allowed=remaining > 0,
            limit=limit,
            remaining=remaining,
            reset_after_seconds=self._window_seconds,
            window_seconds=self._window_seconds,
        )
