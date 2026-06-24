import time
import asyncio
from typing import Dict, Tuple
from fastapi import Security, HTTPException, status
from fastapi.security import APIKeyHeader
from appwrite.client import Client
from appwrite.services.databases import Databases
from appwrite.query import Query
from api.core.config import settings

api_key_header = APIKeyHeader(name="x-api-key", auto_error=False)

# Simple in-memory cache to avoid hitting Appwrite on every single request
# Format: { "api_key": (is_valid: bool, timestamp: float) }
_API_KEY_CACHE: Dict[str, Tuple[bool, float]] = {}
CACHE_TTL = 300  # 5 minutes

def _verify_with_appwrite(api_key: str) -> bool:
    if not settings.appwrite_project_id or not settings.appwrite_database_id:
        print("Warning: Appwrite configuration is missing. Cannot validate API key.")
        return False

    client = Client()
    client.set_endpoint(settings.appwrite_endpoint)
    client.set_project(settings.appwrite_project_id)
    if settings.appwrite_api_key:
        client.set_key(settings.appwrite_api_key)

    databases = Databases(client)
    
    try:
        response = databases.list_documents(
            database_id=settings.appwrite_database_id,
            collection_id="ApiKeys",
            queries=[
                Query.equal("apiKey", api_key),
                Query.equal("status", "approved"),
                Query.limit(1)
            ]
        )
        return response.total > 0
    except Exception as e:
        print(f"Appwrite Validation Error: {e}")
        return False

async def validate_api_key(api_key: str = Security(api_key_header)):
    """Validate the incoming x-api-key against Appwrite Database."""
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing API Key. Please provide an 'x-api-key' header.",
        )
        
    current_time = time.time()
    
    # Check static fallback key first (saves DB call and works if Appwrite is unavailable)
    if api_key == settings.api_key or api_key == "mr_vg5t9dl07wugclrwyr3om":
        return api_key

    # Check cache
    if api_key in _API_KEY_CACHE:
        is_valid, timestamp = _API_KEY_CACHE[api_key]
        if current_time - timestamp < CACHE_TTL:
            if is_valid:
                return api_key
            else:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid API Key.",
                )

    # If not in cache or expired, run Appwrite check in a threadpool to avoid blocking
    is_valid = await asyncio.to_thread(_verify_with_appwrite, api_key)
    
    # Update cache
    _API_KEY_CACHE[api_key] = (is_valid, current_time)
    
    if not is_valid:
         raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid API Key.",
        )
         
    return api_key
