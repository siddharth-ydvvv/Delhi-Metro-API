"""FastAPI application entrypoint.

This module creates the ASGI app, registers routers, and maps service-level
errors to HTTP errors suitable for client integrations.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse
from fastapi.middleware.cors import CORSMiddleware

from app.api.dependencies import get_dmrc_client
from app.api.dependencies import get_dmrc_frontend_client
from app.api.router import api_router
from app.core.config import settings
from app.core.errors import UpstreamApiError

# --- PREMIUM DOCUMENTATION CONTENT ---
API_DESCRIPTION = """
# 🚇 Delhi Metro & Noida Metro API

Welcome to the official developer documentation for the **Delhi & Noida Metro Premium API**. This RESTful API provides lightning-fast access to network data, optimized for modern web and mobile applications.

---

## ⚡ Core Capabilities

* **Delhi Metro (DMRC)**: Comprehensive data on all lines, colors, station coordinates, journey planning, and real-time passenger notifications.
* **Noida Metro (NMRC)**: Integrated support for the Aqua Line, including station lists and precise fare/route calculations.
* **Map Assets**: Direct endpoints to download high-quality SVG/PDF maps of the entire transit network.

---

## 💻 Quick Start Examples

Here are some common usage examples to get you started quickly.

### 1. Plan a Delhi Metro Journey (Least Distance)
Calculate fare, route, and travel time between Rajiv Chowk (`RG`) and Dwarka Sector 21 (`DW21`).

```bash
curl -X GET "https://siddharth7307-delhi-metro-api.hf.space/api/v2/dmrc/journeys/fare-route/least-distance?from_station_code=RG&to_station_code=DW21" -H "accept: application/json"
```

### 2. Plan a Noida Metro (Aqua Line) Journey
Find the fare and stations between Noida Sector 51 (`1`) and Knowledge Park (`16`).

```javascript
fetch("https://siddharth7307-delhi-metro-api.hf.space/api/v2/nmrc/journeys/plan?from=1&to=16")
  .then(response => response.json())
  .then(data => console.log(data));
```

### 3. Fetch All Operating Lines
Retrieve a full catalog of operating lines, including their hex colors and terminal stations.

```python
import requests
response = requests.get("https://siddharth7307-delhi-metro-api.hf.space/api/v2/dmrc/lines")
print(response.json())
```

---

## 🚀 SDKs & Code Generation

The code snippets generated on the right side of this dashboard are **100% production-ready**. 
1. Click on any endpoint from the sidebar (e.g., `GET /nmrc/stations`).
2. On the right panel, select your preferred environment (e.g., select **JavaScript -> Fetch** or **Python -> Requests**).
3. Copy and paste the snippet directly into your application!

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
    title="Delhi Metro Premium API",
    version="2.0.0",
    description=API_DESCRIPTION,
    debug=settings.debug,
    lifespan=lifespan,
    servers=[
        {"url": "https://siddharth7307-delhi-metro-api.hf.space", "description": "Production Cloud Server"}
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

  You are accessing an older version (v1) of the Delhi Metro API!
  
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


@app.get("/", include_in_schema=False)
def root_redirect():
    return RedirectResponse(url='/docs')


from fastapi.openapi.utils import get_openapi

@app.get("/openapi-v1.json", include_in_schema=False)
def get_openapi_v1():
    routes_v1 = [r for r in app.routes if getattr(r, "path", "").startswith("/api/v1")]
    return get_openapi(
        title="Delhi Metro Premium API",
        version="1.0.0",
        description="**Legacy v1 Endpoints.** Please upgrade to v2 for Noida Metro (Aqua Line) support.",
        routes=routes_v1,
    )

@app.get("/openapi-v2.json", include_in_schema=False)
def get_openapi_v2():
    routes_v2 = [r for r in app.routes if getattr(r, "path", "").startswith("/api/v2")]
    return get_openapi(
        title="Delhi Metro Premium API",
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
        <title>Delhi Metro API - Documentation</title>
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
@app.get("/api/v1")
@app.get("/api/v2")
def health_check():
    return {"status": "healthy", "message": "Delhi Metro API is Live 24/7!"}

# Mount both versions for backwards compatibility
app.include_router(api_router, prefix="/api/v1")
app.include_router(api_router, prefix="/api/v2")