---
title: Delhi Metro API
emoji: 🚇
colorFrom: green
colorTo: blue
sdk: docker
app_port: 7860
pinned: false
---

<div align="center">
  <h1>🚇 Delhi Metro Premium API</h1>
  <p><i>A modern, strongly-typed, and modular FastAPI wrapper over Delhi Metro Rail Corporation (DMRC) passenger APIs, optimized for cloud production.</i></p>

  [![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
  [![Python](https://img.shields.io/badge/python-3670A0?style=for-the-badge&logo=python&logoColor=ffdd54)](https://www.python.org/)
  [![Hugging Face](https://img.shields.io/badge/%F0%9F%A4%97%20Hugging%20Face-Cloud%20Live-blue?style=for-the-badge)](https://huggingface.co/spaces/siddharth7307/Delhi-Metro-API)
  [![CI/CD](https://img.shields.io/badge/GitHub_Actions-Auto_Deploy-2088FF?style=for-the-badge&logo=github-actions&logoColor=white)]()
  [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)
</div>

<br />

## 📖 Table of Contents
- [✨ Premium Features](#-premium-features)
- [☁️ Live Cloud API & Documentation](#-live-cloud-api--documentation)
- [🏗️ Codebase & Architecture Overview](#️-codebase--architecture-overview)
- [🛠️ Tech Stack](#️-tech-stack)
- [🚀 Local Development](#-local-development)
- [🌐 API Endpoints](#-api-endpoints)
- [⚙️ Configuration](#️-configuration)
- [📝 Notes](#-notes)

---

## ✨ Premium Features
- **☁️ Cloud Native**: Containerized with Docker and hosted 24/7 on Hugging Face Spaces for zero-downtime availability.
- **🎨 Modern Developer UI**: Ditch standard Swagger for a custom, glassmorphic **Scalar** dashboard with integrated dark mode and real-time request testing.
- **⚡ Fully Asynchronous**: Built entirely on async components (`httpx`, `asyncio`, and `FastAPI`) for non-blocking I/O and high concurrency.
- **🛡️ Strongly Typed**: Uses strict `Pydantic v2` models guaranteeing data validation, serialization, and explicit API contracts.
- **🔄 Auto-Deploy Pipeline**: GitHub Actions CI/CD automatically syncs repository changes directly to the Hugging Face production server.
- **🧩 Modular Design**: Domain-driven API design grouping related endpoints intelligently.
- **🛠️ Modern Tooling**: Dependency and environment management powered by `uv` for blazing-fast setups.

---

## ☁️ Live Cloud API & Documentation

The API is deployed and accessible globally. No authentication is required for `v1` endpoints.

* **Base Live URL:** `https://siddharth7307-delhi-metro-api.hf.space/api/v1`
* **Interactive Scalar Dashboard:** `https://siddharth7307-delhi-metro-api.hf.space/docs`
* **Alternative ReDoc UI:** `https://siddharth7307-delhi-metro-api.hf.space/redoc`

### Quick Test (cURL)
```bash
curl -X GET "https://siddharth7307-delhi-metro-api.hf.space/api/v1/dmrc/lines" -H "accept: application/json"
```

## 🏗️ Codebase & Architecture Overview
This wrapper acts as a robust middle-layer over DMRC passenger APIs, adding type safety and improved domain structure.

- **`app.main` (Entry Point)**: Houses the FastAPI application instance (`app`), handles CORS setup, binds exception handlers, and mounts domain routers.
- **API Routers (`/api/v1/...`)**: Code is divided logically by entity:
  - `Journeys`: Handles train timings, complete journeys, and fare-route calculators.
  - `Stations & Lines`: Exposes core network topology including lines, stations, and search mechanisms.
  - `Maps`: Manages assets like network images/PDFs across different metro families.
- **Async Clients**: Uses asynchronous `httpx.AsyncClient` HTTP sessions natively, managing persistent connections and efficiently pooling API requests to upstream DMRC servers.
- **Pydantic Schemas**: Responses from raw DMRC APIs are parsed, validated, and sometimes normalized into cleaner formats before sending them to clients.

## 🛠️ Tech Stack
| Component | Technology | Description |
| :--- | :--- | :--- |
| **Framework** | FastAPI | High-performance asynchronous framework for APIs. |
| **Validation**| Pydantic v2 | Standardized data validation using Python type hints. |
| **HTTP** | HTTPX | Next-generation async HTTP client for DMRC requests. |
| **Runtime** | uv | An extremely fast Python package manager and resolver. |

## 🚀 Local Development

Ensure you have uv installed.

```bash
# 1. Sync dependencies
uv sync

# 2. Start the development server
uv run uvicorn app.main:app --reload
```

**Explore the Documentation:**
- **Swagger UI**: http://127.0.0.1:8000/docs
- **ReDoc**: http://127.0.0.1:8000/redoc
- **OpenAPI JSON**: http://127.0.0.1:8000/openapi.json

---

## 🌐 API Endpoints

*Base Route Prefix: `/api/v1`*

### 🏥 Core & Network
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Application health check status |
| `GET` | `/dmrc/lines` | Get all metro lines |
| `GET` | `/dmrc/notifications` | Fetch latest DMRC notifications |
| `GET` | `/dmrc/stations/search` | Search for stations |
| `GET` | `/dmrc/lines/{line_code}/stations` | Get stations for a specific line |
| `GET` | `/dmrc/stations/{station_code}` | Get specific station details |

### 🛤️ Journeys
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/dmrc/journeys/fare-route` | Default fare and route calculation |
| `GET` | `/dmrc/journeys/fare-route/least-distance` | Route optimized for least distance |
| `GET` | `/dmrc/journeys/fare-route/minimum-interchange` | Route optimized for minimum interchanges |
| `GET` | `/dmrc/journeys/first-last-train` | First/last train timings (default route) |
| `GET` | `/dmrc/journeys/first-last-train/least-distance`| First/last timings (least distance route) |
| `GET` | `/dmrc/journeys/first-last-train/minimum-interchange`| First/last timings (min interchange route) |
| `GET` | `/dmrc/journeys/complete` | Complete journey breakdown |

### 🗺️ Maps & Assets
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/dmrc/maps/assets` | List all available map assets |
| `GET` | `/dmrc/maps/assets/{asset_id}` | Fetch a specific asset by ID |
| `GET` | `/dmrc/maps/{family}` | Get map metadata for a specific family |
| `GET` | `/dmrc/maps/{family}/assets` | List map assets (supports `?format=image\|pdf\|any`) |
| `GET` | `/dmrc/maps/{family}/download`| Download map (supports `?format=image\|pdf\|any`) |
| `GET` | `/dmrc/maps/{family}/file` | Get raw file map (supports `?format=image\|pdf\|any`) |

---

## ⚙️ Configuration

Environment variables can be overridden for custom environments:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `DMRC_DEBUG` | `false` | Enable/disable debug mode |
| `DMRC_DMRC_BASE_URL` | `https://backend.delhimetrorail.com/api/v2/en/` | Official DMRC backend API URL |
| `DMRC_DMRC_TIMEOUT_SECONDS` | `20.0` | Timeout threshold for backend API calls |
| `DMRC_DMRC_FRONTEND_BASE_URL` | `https://delhimetrorail.com/` | Official DMRC frontend base URL |
| `DMRC_DMRC_FRONTEND_TIMEOUT_SECONDS`| `20.0` | Timeout threshold for frontend assets |

---

## 📝 Notes

- **Family Values:** Valid parameters for `{family}` path parameters include `network`, `airport-express`, and `rapid-metro`.
- **PDF Availability:** If DMRC does not currently publish a PDF for a family (e.g., `airport-express` or `rapid-metro` in the observed build), the relevant PDF fields will return `null` and file-specific endpoints will return a `404 Not Found`.
