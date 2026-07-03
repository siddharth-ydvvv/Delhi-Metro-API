"""Structured logging configuration.

Call :func:`setup_logging` once at application startup to configure
the root logger with a consistent format suitable for both local
development (human-readable) and production (JSON-capable).
"""

from __future__ import annotations

import logging
import sys


def setup_logging(*, debug: bool = False) -> None:
    """Configure the root logger.

    Parameters
    ----------
    debug:
        When ``True``, sets log level to DEBUG.  Otherwise INFO.
    """

    level = logging.DEBUG if debug else logging.INFO

    formatter = logging.Formatter(
        fmt="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )

    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(formatter)

    root = logging.getLogger()
    root.setLevel(level)

    # Remove any existing handlers to avoid duplicate output
    root.handlers.clear()
    root.addHandler(handler)

    # Quiet down noisy third-party loggers
    logging.getLogger("httpx").setLevel(logging.WARNING)
    logging.getLogger("httpcore").setLevel(logging.WARNING)
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
