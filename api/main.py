"""FastAPI application entrypoint.

This module creates the ASGI app, registers routers, and maps service-level
errors to HTTP errors suitable for client integrations.
"""

from contextlib import asynccontextmanager
import asyncio
import httpx
import logging

logger = logging.getLogger(__name__)

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from api.api.dependencies import get_dmrc_client
from api.api.dependencies import get_dmrc_frontend_client
from api.api.router import api_router
from api.core.config import settings
from api.core.errors import UpstreamApiError

# --- PREMIUM DOCUMENTATION CONTENT ---
API_DESCRIPTION = """
# 🚇 Metro Route API

Welcome to the official developer documentation for the **Metro Route Premium API**. This RESTful API provides lightning-fast access to network data, optimized for modern web and mobile applications.

---

## ⚡ Core Capabilities

* **Delhi Metro (DMRC)**: Comprehensive data on all lines, colors, station coordinates, journey planning, and real-time passenger notifications.
* **Noida Metro (NMRC)**: Integrated support for the Aqua Line, including station lists and precise fare/route calculations.
* **Map Assets**: Direct endpoints to download high-quality SVG/PDF maps of the entire transit network.

---

## 📦 Official SDKs (New!)

We now offer official **Python** and **JavaScript** SDKs for native integration! The `metro-route-sdk` dramatically simplifies fetching data by providing strongly-typed, native methods.

### 🐍 Python SDK (`metro-route-sdk`)
Supports both synchronous and asynchronous (asyncio) workflows!
```python
# pip install metro-route-sdk
from metro_route import AsyncMetroRouteClient
import asyncio

async def main():
    async with AsyncMetroRouteClient() as client:
        # Plan a DMRC journey
        dmrc_plan = await client.plan_journey(from_station="RG", to_station="DW21")
        
        # Plan a Noida Metro journey
        nmrc_plan = await client.plan_nmrc_journey(from_station_id="1", to_station_id="16")
        
        print(dmrc_plan, nmrc_plan)

asyncio.run(main())
```

### 🟨 JavaScript/TypeScript SDK (`metro-route-sdk`)
Fully typed, native `fetch` wrapper for Node.js and the Browser.
```javascript
// npm install metro-route-sdk
import { MetroRouteClient } from 'metro-route-sdk';

const client = new MetroRouteClient();

async function run() {
    const dmrc = await client.planJourney("RG", "DW21");
    const nmrc = await client.planNmrcJourney("1", "16");
    console.log(dmrc, nmrc);
}
run();
```

---

## 🔒 Authentication & Limits
This API is currently open for public access. No API keys are required for `v2` endpoints. We strongly recommend caching static responses (like station lists) locally to minimize unnecessary network requests.
"""


async def keep_alive_task():
    """Background task to ping the API and prevent Render from sleeping."""
    url = "https://delhi-metro-api.onrender.com/api/v2"
    while True:
        await asyncio.sleep(14 * 60)  # Ping every 14 minutes
        try:
            async with httpx.AsyncClient() as client:
                await client.get(url, timeout=10.0)
                logger.info(f"Keep-alive ping successful to {url}")
        except Exception as e:
            logger.warning(f"Keep-alive ping failed: {e}")


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Ensure async HTTP clients are closed on shutdown."""
    task = asyncio.create_task(keep_alive_task())
    yield
    task.cancel()
    await get_dmrc_client().close()
    await get_dmrc_frontend_client().close()


# Setup FastAPI
app = FastAPI(
    title="Metro Route Premium API",
    version="2.0.0",
    description=API_DESCRIPTION,
    debug=settings.debug,
    lifespan=lifespan,
    servers=[
        {"url": "https://metro-routes-api.onrender.com", "description": "Production Cloud Server"}
    ],
    docs_url=None,  
    redoc_url=None, 
    openapi_url=None,
)

import sys

@app.middleware("http")
async def deprecation_warning_middleware(request: Request, call_next):
    if request.url.path.startswith("/api/v1"):
        warning_msg = """
\033[93m
======================================================================
  ⚠️  DEPRECATION WARNING ⚠️

  You are accessing an older version (v1) of the Metro Route API!
  
   🚀 A new, shiny v2 is available with Noida Metro (Aqua Line) 
      support and better performance!

  Please upgrade your client to use '/api/v2/...' instead.
======================================================================
\033[0m
"""
        print(warning_msg, file=sys.stderr)
        
    response = await call_next(request)
    
    if request.url.path.startswith("/api/v1"):
        response.headers["Deprecation"] = "true"
        response.headers["Warning"] = '299 - "Deprecated API: Please upgrade to v2"'
        
    return response

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(UpstreamApiError)
async def handle_upstream_error(
    _: Request,
    exc: UpstreamApiError,
) -> JSONResponse:
    """Translate upstream failures to API-friendly 502 responses."""

    status_code = 502
    if exc.status_code is not None and 400 <= exc.status_code < 500:
        status_code = exc.status_code

    return JSONResponse(
        status_code=status_code,
        content={
            "detail": exc.message,
            "upstream_status_code": exc.status_code,
        },
    )




# This is the route UptimeRobot will ping!
@app.api_route("/api/v1", methods=["GET", "HEAD"], operation_id="health_check_v1")
def health_check_v1():
    return {"status": "healthy", "message": "Metro Route API v1 is Live 24/7!"}

@app.api_route("/api/v2", methods=["GET", "HEAD"], operation_id="health_check_v2")
def health_check_v2():
    return {"status": "healthy", "message": "Metro Route API v2 is Live 24/7!"}

from fastapi import Depends
from api.api.auth import validate_api_key

# Require API keys for all versions
app.include_router(api_router, prefix="/api/v1", dependencies=[Depends(validate_api_key)])
app.include_router(api_router, prefix="/api/v2", dependencies=[Depends(validate_api_key)])

@app.api_route("/", methods=["GET", "HEAD"], include_in_schema=False)
async def root_redirect():
    """Root status endpoint."""
    return {"status": "API is online", "message": "Access restricted to valid API keys."}

from pydantic import BaseModel
import google.generativeai as genai
import os

class GenerateMessageRequest(BaseModel):
    name: str = "Developer"
    usecase: str
    action: str # "approve" or "reject"
    
@app.post("/api/admin/generate-message", include_in_schema=False)
async def generate_admin_message(req: GenerateMessageRequest):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return {"message": "[Fallback] Backend is missing GEMINI_API_KEY. Default message."}
        
    genai.configure(api_key=api_key)
    model = genai.GenerativeModel("gemini-1.5-flash")
    
    if req.action == "approve":
        prompt = f"Write a very short, polite 1-2 sentence welcome message granting API access to a developer named {req.name}. Their use case is: '{req.usecase}'. Do not include greetings like 'Dear', just a direct welcoming statement acknowledging their use case."
    elif req.action == "reject":
        prompt = f"Write a very short, polite 1-2 sentence rejection message for an API key request from a developer named {req.name}. Their use case was: '{req.usecase}'. Explain politely that we cannot grant access for this use case at this time."
    else:
        # decrease_limit
        prompt = f"Write a very short, polite 1-2 sentence explanation to developer {req.name} that their API request limit has been decreased because of irregular activity or exceeding fair use limits based on their usecase: '{req.usecase}'."
        
    try:
        model = genai.GenerativeModel("gemini-1.5-flash")
        response = model.generate_content(prompt)
        return {"message": response.text.strip()}
    except Exception as e:
        try:
            model = genai.GenerativeModel("gemini-pro")
            response = model.generate_content(prompt)
            return {"message": response.text.strip()}
        except Exception as e2:
            return {"message": f"AI Error: {str(e2)}"}