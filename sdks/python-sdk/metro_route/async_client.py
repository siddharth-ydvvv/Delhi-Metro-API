import httpx
from typing import Optional, Dict, Any, List

class AsyncMetroRouteClient:
    """Asynchronous Client for the Metro Route Premium API."""
    
    def __init__(self, base_url: str = "https://siddharth7307-delhi-metro-api.hf.space/api/v2"):
        self.base_url = base_url.rstrip("/")
        self.client = httpx.AsyncClient(base_url=self.base_url)

    async def _get(self, endpoint: str, params: Optional[Dict[str, Any]] = None) -> Any:
        response = await self.client.get(endpoint, params=params)
        response.raise_for_status()
        return response.json()

    # --- DMRC (Delhi Metro) Endpoints ---

    async def get_lines(self) -> List[Dict[str, Any]]:
        """Get all Delhi Metro lines."""
        return await self._get("/dmrc/lines")

    async def get_stations_by_line(self, line_code: str) -> List[Dict[str, Any]]:
        """Get all stations for a specific Delhi Metro line."""
        return await self._get(f"/dmrc/lines/{line_code}/stations")

    async def search_stations(self, name: str) -> List[Dict[str, Any]]:
        """Search for Delhi Metro stations by name."""
        return await self._get("/dmrc/stations/search", params={"name": name})

    async def get_station_details(self, station_code: str) -> Dict[str, Any]:
        """Get details for a specific Delhi Metro station."""
        return await self._get(f"/dmrc/stations/{station_code}")

    async def plan_journey(self, from_station: str, to_station: str) -> Dict[str, Any]:
        """Plan a journey between two Delhi Metro stations (default route)."""
        return await self._get("/dmrc/journeys/fare-route", params={"from_station_code": from_station, "to_station_code": to_station})

    async def get_notifications(self) -> List[Dict[str, Any]]:
        """Fetch latest DMRC notifications."""
        return await self._get("/dmrc/notifications")

    # --- NMRC (Noida Metro) Endpoints ---

    async def get_nmrc_stations(self) -> List[Dict[str, Any]]:
        """Get all Noida Metro (Aqua Line) stations."""
        return await self._get("/nmrc/stations")

    async def plan_nmrc_journey(self, from_station_id: str, to_station_id: str) -> Dict[str, Any]:
        """Plan a journey on the Noida Metro Aqua Line."""
        return await self._get("/nmrc/journeys/plan", params={"from": from_station_id, "to": to_station_id})

    async def close(self):
        """Close the underlying HTTP client."""
        await self.client.aclose()

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        await self.close()
