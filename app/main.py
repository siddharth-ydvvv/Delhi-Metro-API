"""FastAPI application entrypoint.

This module creates the ASGI app, registers routers, and maps service-level
errors to HTTP errors suitable for client integrations.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.dependencies import get_dmrc_client
from app.api.dependencies import get_dmrc_frontend_client
from app.api.router import api_router
from app.core.config import settings
from app.core.errors import UpstreamApiError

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


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Ensure async HTTP clients are closed on shutdown."""

    yield
    await get_dmrc_client().close()
    await get_dmrc_frontend_client().close()


# Setup FastAPI without the rogue function inside!
app = FastAPI(
    title="Metro Route Premium API",
    version="2.0.0",
    description=API_DESCRIPTION,
    debug=settings.debug,
    lifespan=lifespan,
    servers=[
        {"url": "https://delhi-metro-api.onrender.com", "description": "Production Cloud Server"}
    ],
    contact={
        "name": "API Support",
        "email": "app.details@zohomail.in",
    },
    license_info={
        "name": "MIT License",
        "url": "https://opensource.org/licenses/MIT",
    },
    docs_url=None,  
    redoc_url=None, 
    openapi_tags=[
        {
            "name": "health",
            "description": "Operational probes for the API process.",
        },
        {
            "name": "dmrc",
            "description": "Core routing, fare, and station endpoints.",
        },
        {
            "name": "nmrc",
            "description": "Noida Metro (Aqua Line) station and fare endpoints.",
        },
    ]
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


from fastapi.openapi.utils import get_openapi

@app.get("/openapi-v1.json", include_in_schema=False)
def get_openapi_v1():
    routes_v1 = [r for r in app.routes if getattr(r, "path", "").startswith("/api/v1")]
    return get_openapi(
        title="Metro Route Premium API",
        version="1.0.0",
        description="**Legacy v1 Endpoints.** Please upgrade to v2 for Noida Metro (Aqua Line) support.",
        routes=routes_v1,
    )

@app.get("/openapi-v2.json", include_in_schema=False)
def get_openapi_v2():
    routes_v2 = [r for r in app.routes if getattr(r, "path", "").startswith("/api/v2")]
    return get_openapi(
        title="Metro Route Premium API",
        version="2.0.0",
        description=API_DESCRIPTION,
        routes=routes_v2,
    )

@app.get("/docs", include_in_schema=False)
async def custom_scalar_ui_html():
    """Custom Scalar UI for premium API documentation."""
    return HTMLResponse("""
    <!DOCTYPE html>
    <html>
      <head>
        <title>Metro Route API - Documentation</title>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>
          body { margin: 0; padding: 0; background-color: #0f0f11; color: white; font-family: sans-serif; }
          .header { padding: 12px 20px; display: flex; justify-content: flex-end; align-items: center; background: #151518; border-bottom: 1px solid #2a2a2e; }
          select { padding: 6px 10px; background: #222226; color: white; border: 1px solid #444; border-radius: 4px; outline: none; cursor: pointer; font-size: 14px;}
        </style>
      </head>
      <body>
        <div class="header">
          <label style="margin-right: 12px; font-weight: 500; font-size: 14px; color: #a0a0a0;">API Version:</label>
          <select id="version-selector" onchange="changeVersion(this.value)">
            <option value="/openapi-v2.json">v2 (Latest - Noida Metro Support)</option>
            <option value="/openapi-v1.json">v1 (Legacy)</option>
          </select>
        </div>
        <div id="scalar-container"></div>
        
        <script>
          function loadScalar(url) {
              const container = document.getElementById('scalar-container');
              container.innerHTML = '';
              const script1 = document.createElement('script');
              script1.id = 'api-reference';
              script1.setAttribute('data-url', url);
              script1.setAttribute('data-theme', 'deepSpace');
              container.appendChild(script1);
              
              const script2 = document.createElement('script');
              script2.src = 'https://cdn.jsdelivr.net/npm/@scalar/api-reference';
              container.appendChild(script2);
          }
          function changeVersion(url) { loadScalar(url); }
          loadScalar('/openapi-v2.json');
        </script>
      </body>
    </html>
    """)

# This is the route UptimeRobot will ping!
@app.api_route("/api/v1", methods=["GET", "HEAD"], operation_id="health_check_v1")
def health_check_v1():
    return {"status": "healthy", "message": "Metro Route API v1 is Live 24/7!"}

@app.api_route("/api/v2", methods=["GET", "HEAD"], operation_id="health_check_v2")
def health_check_v2():
    return {"status": "healthy", "message": "Metro Route API v2 is Live 24/7!"}

from fastapi import Depends
from app.api.auth import validate_api_key

# Mount both versions for backwards compatibility
app.include_router(api_router, prefix="/api/v1", dependencies=[Depends(validate_api_key)])
app.include_router(api_router, prefix="/api/v2")

# Developer Portal — served as static SPA
import os
from fastapi.responses import FileResponse
frontend_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend", "dist")

if os.path.isdir(frontend_dir):
    # Mount static assets
    app.mount("/assets", StaticFiles(directory=os.path.join(frontend_dir, "assets")), name="frontend-assets")
    
    # Catch-all route to serve React SPA
    @app.api_route("/{full_path:path}", methods=["GET", "HEAD"], include_in_schema=False)
    async def serve_react_app(full_path: str):
        if full_path.startswith("api/") or full_path.startswith("docs") or full_path.startswith("openapi"):
            return JSONResponse(status_code=404, content={"detail": "Not Found"})
            
        index_path = os.path.join(frontend_dir, "index.html")
        if os.path.exists(index_path):
            return FileResponse(index_path)
        return JSONResponse(status_code=404, content={"detail": "Frontend not built"})