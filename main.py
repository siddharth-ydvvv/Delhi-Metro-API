"""Local entry script.

Run the API using:

    uv run uvicorn api.main:app --reload
"""

from api.main import app

__all__ = ["app"]

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        app=app,
        host="0.0.0.0",
        port=7860
    )