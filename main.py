"""Local development entry script.

Run the API locally using::

    uv run uvicorn api.main:app --reload

Or directly::

    uv run python main.py
"""

from api.main import app

__all__ = ["app"]

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        app="api.main:app",
        host="0.0.0.0",
        port=7860,
        reload=True,
    )