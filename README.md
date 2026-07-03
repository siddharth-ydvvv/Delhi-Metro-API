<div align="center">

# 🚇 Metro Route API

**Production-grade REST API for Delhi Metro (DMRC) & Noida Metro (NMRC) transit data**

[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![Python 3.12+](https://img.shields.io/badge/Python-3.12+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Render](https://img.shields.io/badge/Render-Live-46E3B7?style=for-the-badge&logo=render&logoColor=white)](https://metro-routes-api.onrender.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

[**Live API**](https://metro-routes-api.onrender.com) · [**Swagger Docs**](https://metro-routes-api.onrender.com/docs) · [**ReDoc**](https://metro-routes-api.onrender.com/redoc)

</div>

---

## Table of Contents

- [Features](#-features)
- [Architecture](#-architecture)
- [Quick Start](#-quick-start)
- [Authentication](#-authentication)
- [API Reference](#-api-reference)
- [Error Codes](#-error-codes)
- [Rate Limiting](#-rate-limiting)
- [SDKs](#-official-sdks)
- [Local Development](#-local-development)
- [Configuration](#-configuration)
- [Deployment](#-deployment)
- [Project Structure](#-project-structure)
- [Contributing](#-contributing)

---

## ✨ Features

- **🔐 API Key Authentication** — Appwrite-backed key validation with in-memory TTL cache
- **⚡ Fully Async** — Built on `httpx` + `asyncio` + `FastAPI` for non-blocking I/O
- **🛡️ Structured Error Responses** — Every error returns a consistent JSON envelope with error codes, descriptions, and request IDs
- **📊 Rate Limiting** — Per-key sliding-window rate limiter (100 req/min default, configurable)
- **🏥 Health Checks** — Multi-tier: `/health` (liveness), `/health/ready` (readiness), `/health/detailed` (admin)
- **📝 Auto-Generated Docs** — Swagger UI at `/docs`, ReDoc at `/redoc`
- **🔄 24/7 Uptime** — Background keep-alive task + GitHub Actions cron prevent Render cold starts
- **🧩 Modular Architecture** — Clean separation: routers → services → clients → schemas
- **🚇 DMRC + NMRC** — Delhi Metro network data + Noida Metro Aqua Line
- **🗺️ Map Assets** — High-quality SVG/PDF metro network maps
- **🔑 Admin Panel** — API key management (approve/reject/revoke/rate-limit)

---

## 🏗️ Architecture

```mermaid
graph TB
    Client["Client App"] -->|x-api-key| API["FastAPI Gateway"]
    
    subgraph API["API Layer"]
        MW["Middleware<br/>CORS · Request ID · Logging · Rate Limit"]
        Auth["Auth<br/>API Key Validation"]
        Router["Routers<br/>DMRC · NMRC · Health · Admin"]
    end
    
    subgraph Services["Service Layer"]
        DMRC_S["DMRC Service"]
        NMRC_S["NMRC Service"]
        Map_S["Map Service"]
        Admin_S["Admin Service"]
    end
    
    subgraph Clients["HTTP Clients"]
        DMRC_C["DMRC Client<br/>httpx async"]
        NMRC_C["NMRC Client<br/>httpx async"]
        FE_C["Frontend Client<br/>httpx async"]
    end
    
    subgraph External["External Services"]
        DMRC_API["DMRC API<br/>backend.delhimetrorail.com"]
        NMRC_API["NMRC Website<br/>nmrcnoida.com"]
        AW["Appwrite<br/>API Key Database"]
    end
    
    Router --> DMRC_S & NMRC_S & Map_S & Admin_S
    DMRC_S --> DMRC_C
    NMRC_S --> NMRC_C
    Map_S --> FE_C
    Admin_S --> AW
    Auth --> AW
    DMRC_C --> DMRC_API
    NMRC_C --> NMRC_API
    FE_C --> DMRC_API
```

---

## 🚀 Quick Start

```bash
# Health check (no auth required)
curl https://metro-routes-api.onrender.com/health

# Fetch DMRC lines (requires API key)
curl -H "x-api-key: YOUR_KEY" \
  https://metro-routes-api.onrender.com/api/v2/dmrc/lines

# Plan a journey
curl -H "x-api-key: YOUR_KEY" \
  "https://metro-routes-api.onrender.com/api/v2/dmrc/journeys/complete?from_station_code=RG&to_station_code=VASI"

# NMRC Aqua Line stations
curl -H "x-api-key: YOUR_KEY" \
  https://metro-routes-api.onrender.com/api/v2/nmrc/stations
```

---

## 🔒 Authentication

All `/api/v2/*` endpoints require an API key passed via the `x-api-key` header.

| Header | Required | Description |
|--------|----------|-------------|
| `x-api-key` | Yes (API endpoints) | Your issued API key |
| `x-admin-secret` | Yes (Admin endpoints) | Admin secret for `/api/admin/*` |

**Unauthenticated endpoints:** `/health`, `/health/ready`, `/`, `/docs`, `/redoc`

### Getting an API Key

1. Request a key through the admin dashboard
2. An administrator will review and approve your request
3. Your key will be delivered with a welcome message
4. Include `x-api-key: YOUR_KEY` in all API requests

---

## 📡 API Reference

**Base URL:** `https://metro-routes-api.onrender.com`

### Health & Status

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/health` | ❌ | Liveness probe |
| `GET` | `/health/ready` | ❌ | Readiness probe with dependency checks |
| `GET` | `/health/detailed` | 🔑 Admin | Deep health with system metrics |

### DMRC — Lines & Stations

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v2/dmrc/lines` | List all metro lines |
| `GET` | `/api/v2/dmrc/notifications` | Current passenger notifications |
| `GET` | `/api/v2/dmrc/stations/search?query=...&filter=...` | Search stations by keyword |
| `GET` | `/api/v2/dmrc/lines/{line_code}/stations` | Stations on a specific line |
| `GET` | `/api/v2/dmrc/stations/{station_code}` | Detailed station info |
| `GET` | `/api/v2/dmrc/service-information` | Raw service information |
| `GET` | `/api/v2/dmrc/line-list` | Raw line list |

### DMRC — Journey Planning

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v2/dmrc/journeys/fare-route` | Fare and route (configurable strategy) |
| `GET` | `/api/v2/dmrc/journeys/fare-route/least-distance` | Shortest route |
| `GET` | `/api/v2/dmrc/journeys/fare-route/minimum-interchange` | Fewest line changes |
| `GET` | `/api/v2/dmrc/journeys/first-last-train` | First/last train timings |
| `GET` | `/api/v2/dmrc/journeys/first-last-train/least-distance` | First/last (shortest route) |
| `GET` | `/api/v2/dmrc/journeys/first-last-train/minimum-interchange` | First/last (fewest changes) |
| `GET` | `/api/v2/dmrc/journeys/complete` | Combined fare + timings for both strategies |

### DMRC — Maps

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v2/dmrc/maps/assets` | List all map assets |
| `GET` | `/api/v2/dmrc/maps/assets/{asset_id}` | Get asset by ID |
| `GET` | `/api/v2/dmrc/maps/{family}` | Primary maps for a family |
| `GET` | `/api/v2/dmrc/maps/{family}/assets?format=...` | Assets by family + format |
| `GET` | `/api/v2/dmrc/maps/{family}/download?format=...` | Redirect to map file |
| `GET` | `/api/v2/dmrc/maps/{family}/file?format=...` | Proxy map file bytes |
| `GET` | `/api/v2/dmrc/interactive-map` | Interactive SVG map |

> **Map families:** `network`, `airport-express`, `rapid-metro`
> **Format filter:** `image`, `pdf`, `any`

### NMRC — Noida Metro (Aqua Line)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v2/nmrc/stations` | All 21 Aqua Line stations |
| `GET` | `/api/v2/nmrc/journeys/plan?from=1&to=16` | Journey fare, time, distance |

### Admin (requires `x-admin-secret`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/admin/keys` | List API keys |
| `GET` | `/api/admin/keys/{id}` | Get key details |
| `POST` | `/api/admin/keys/{id}/approve` | Approve a key request |
| `POST` | `/api/admin/keys/{id}/reject` | Reject a key request |
| `POST` | `/api/admin/keys/{id}/revoke` | Revoke an active key |
| `PATCH` | `/api/admin/keys/{id}/limits` | Update per-key rate limit |
| `GET` | `/api/admin/stats` | API key statistics |
| `POST` | `/api/admin/generate-message` | Generate admin message |

---

## ❌ Error Codes

Every error response follows this format:

```json
{
  "success": false,
  "error": {
    "code": "AUTH_1001",
    "message": "Missing API Key",
    "description": "The request did not include an API key. Add an 'x-api-key' header...",
    "status": 401,
    "timestamp": "2026-07-03T09:00:00+00:00",
    "request_id": "a1b2c3d4e5f6",
    "docs_url": "https://github.com/sidd-harth830/Delhi-Metro-API#error-codes"
  }
}
```

### Authentication Errors

| Code | HTTP | Description |
|------|------|-------------|
| `AUTH_1001` | 401 | Missing API key header |
| `AUTH_1002` | 401 | Invalid/unrecognized API key |
| `AUTH_1003` | 401 | API key has been revoked |
| `AUTH_1004` | 401 | API key has expired |
| `AUTH_1005` | 429 | Rate limit exceeded |
| `AUTH_1006` | 403 | Admin authentication required |
| `AUTH_1007` | 403 | Insufficient permissions |

### Validation Errors

| Code | HTTP | Description |
|------|------|-------------|
| `VAL_2001` | 400 | Invalid DMRC station code |
| `VAL_2002` | 400 | Invalid DMRC line code |
| `VAL_2003` | 400 | Same origin and destination |
| `VAL_2004` | 400 | Invalid NMRC station ID |
| `VAL_2005` | 422 | Invalid request parameter |
| `VAL_2006` | 400 | Missing required field |

### Upstream Errors

| Code | HTTP | Description |
|------|------|-------------|
| `UPS_3001` | 502 | DMRC/NMRC service timeout |
| `UPS_3002` | 502 | Cannot connect to upstream |
| `UPS_3003` | 502 | Upstream returned unexpected data |
| `UPS_3004` | 404 | Resource not found upstream |
| `UPS_3005` | 502 | Upstream server error |
| `UPS_3006` | 502 | Upstream rate-limited our request |

### Internal Errors

| Code | HTTP | Description |
|------|------|-------------|
| `INT_5001` | 500 | Unexpected internal error |
| `INT_5002` | 503 | Service temporarily unavailable |
| `INT_5003` | 500 | Server misconfiguration |

---

## 📊 Rate Limiting

Default: **100 requests per minute** per API key.

Response headers on every API request:

| Header | Description |
|--------|-------------|
| `X-RateLimit-Limit` | Maximum requests allowed in the window |
| `X-RateLimit-Remaining` | Requests remaining in the current window |
| `X-RateLimit-Window` | Window size in seconds |
| `X-RateLimit-Reset` | Seconds until the limit resets (on 429 only) |
| `Retry-After` | Seconds to wait before retrying (on 429 only) |

---

## 📦 Official SDKs

### Python (`metro-route-sdk`)

```bash
pip install metro-route-sdk
```

```python
from metro_route import AsyncMetroRouteClient
import asyncio

async def main():
    async with AsyncMetroRouteClient(api_key="YOUR_KEY") as client:
        # Delhi Metro
        lines = await client.get_lines()
        journey = await client.plan_journey(from_station="RG", to_station="DW21")
        
        # Noida Metro
        nmrc = await client.plan_nmrc_journey(from_station_id="1", to_station_id="16")

asyncio.run(main())
```

### JavaScript (`metro-route-sdk`)

```bash
npm install metro-route-sdk
```

```javascript
import { MetroRouteClient } from 'metro-route-sdk';

const client = new MetroRouteClient({ apiKey: 'YOUR_KEY' });

const lines = await client.getLines();
const journey = await client.planJourney('RG', 'DW21');
const nmrc = await client.planNmrcJourney('1', '16');
```

---

## 🛠️ Local Development

### Prerequisites

- Python 3.12+
- [uv](https://github.com/astral-sh/uv) (recommended) or pip

### Setup

```bash
# Clone the repository
git clone https://github.com/sidd-harth830/Delhi-Metro-API.git
cd Delhi-Metro-API

# Copy and configure environment variables
cp .env.example .env
# Edit .env with your Appwrite credentials and admin secret

# Install dependencies
uv sync

# Start the development server
uv run uvicorn api.main:app --reload
```

### Local URLs

| URL | Description |
|-----|-------------|
| http://127.0.0.1:8000 | Root status |
| http://127.0.0.1:8000/docs | Swagger UI |
| http://127.0.0.1:8000/redoc | ReDoc |
| http://127.0.0.1:8000/health | Health check |
| http://127.0.0.1:8000/openapi.json | OpenAPI spec |

---

## ⚙️ Configuration

All settings are loaded from environment variables prefixed with `DMRC_`.

| Variable | Default | Description |
|----------|---------|-------------|
| `DMRC_DEBUG` | `false` | Enable debug mode |
| `DMRC_DMRC_BASE_URL` | `https://backend.delhimetrorail.com/api/v2/en/` | DMRC upstream API |
| `DMRC_DMRC_TIMEOUT_SECONDS` | `20.0` | DMRC request timeout |
| `DMRC_DMRC_FRONTEND_BASE_URL` | `https://delhimetrorail.com/` | DMRC frontend URL |
| `DMRC_APPWRITE_ENDPOINT` | `https://cloud.appwrite.io/v1` | Appwrite endpoint |
| `DMRC_APPWRITE_PROJECT_ID` | *(required)* | Appwrite project ID |
| `DMRC_APPWRITE_DATABASE_ID` | *(required)* | Appwrite database ID |
| `DMRC_APPWRITE_API_KEY` | *(required)* | Appwrite server API key |
| `DMRC_ADMIN_SECRET` | *(required)* | Admin endpoint secret |
| `DMRC_RATE_LIMIT_DEFAULT` | `100` | Default req/min per key |
| `DMRC_RATE_LIMIT_WINDOW_SECONDS` | `60` | Rate limit window |
| `DMRC_KEEP_ALIVE_URL` | `https://metro-routes-api.onrender.com/health` | Keep-alive ping URL |
| `DMRC_KEEP_ALIVE_INTERVAL_SECONDS` | `840` | Keep-alive interval (14 min) |

---

## 🚀 Deployment

### Render

The API is configured for one-click deployment on [Render](https://render.com):

1. Connect your GitHub repository
2. Render will auto-detect `render.yaml`
3. Set the required environment variables in the Render dashboard
4. Deploy

The `render.yaml` configures:
- Python 3.12 runtime
- Health check at `/health` (public, no auth)
- Auto-generated admin secret
- All required env vars declared

### Keep-Alive

Two mechanisms prevent Render cold starts:
1. **In-app background task** — pings `/health` every 14 minutes
2. **GitHub Actions cron** — pings every 13 minutes as a fallback

---

## 📁 Project Structure

```
Delhi-Metro-API/
├── api/                          # FastAPI backend
│   ├── main.py                   # App factory (create_app)
│   ├── api/                      # API wiring
│   │   ├── auth.py               # API key + admin auth
│   │   ├── dependencies.py       # FastAPI dependency injection
│   │   └── router.py             # Root router registration
│   ├── core/                     # Infrastructure
│   │   ├── config.py             # Settings (pydantic-settings)
│   │   ├── errors.py             # Error codes + response models
│   │   ├── exceptions.py         # Exception hierarchy
│   │   ├── exception_handlers.py # Global exception handlers
│   │   ├── middleware.py         # CORS, request ID, logging
│   │   ├── rate_limiter.py       # Sliding-window rate limiter
│   │   ├── tasks.py              # Background tasks (keep-alive)
│   │   ├── logging_config.py     # Structured logging
│   │   └── message_templates.py  # Admin message templates
│   ├── routers/                  # Route handlers
│   │   ├── dmrc.py               # DMRC endpoints
│   │   ├── nmrc.py               # NMRC endpoints
│   │   ├── health.py             # Health checks
│   │   └── admin.py              # Admin API
│   ├── services/                 # Business logic
│   │   ├── dmrc_service.py       # DMRC data processing
│   │   ├── nmrc_service.py       # NMRC data processing
│   │   ├── map_service.py        # Map asset discovery
│   │   └── admin_service.py      # API key management
│   ├── clients/                  # HTTP clients
│   │   ├── dmrc_client.py        # DMRC upstream (httpx async)
│   │   ├── dmrc_frontend_client.py # DMRC frontend assets
│   │   └── nmrc_client.py        # NMRC upstream (httpx async)
│   ├── schemas/                  # Pydantic models
│   │   ├── common.py             # Shared models
│   │   ├── dmrc.py               # DMRC response models
│   │   ├── nmrc.py               # NMRC response models
│   │   ├── map_assets.py         # Map asset models
│   │   └── admin.py              # Admin API models
│   └── assets/                   # Static files
│       └── dmrc_interactive_map.svg
├── frontend/                     # Admin dashboard (Vite + React)
├── sdks/                         # Official SDKs
│   ├── python-sdk/               # Python SDK
│   ├── js-sdk/                   # JavaScript SDK
│   └── js-cli/                   # CLI tool
├── scripts/                      # Tooling
│   └── init_appwrite.py          # Appwrite collection setup
├── .github/workflows/            # CI/CD
│   └── keep-alive.yml            # Keep-alive cron
├── .env.example                  # Environment template
├── pyproject.toml                # Python project config
├── requirements.txt              # Pip dependencies (Render)
├── render.yaml                   # Render deployment config
└── README.md                     # This file
```

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Copy `.env.example` to `.env` and configure
4. Install dev dependencies: `uv sync --extra dev`
5. Make your changes
6. Run linting: `uv run ruff check .`
7. Submit a pull request

---

## 📄 License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

---

<div align="center">

**Built with ❤️ using FastAPI, Pydantic, and httpx**

</div>
