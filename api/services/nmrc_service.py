"""Business service for NMRC (Noida Metro Aqua Line) data.

This service provides station catalog and journey planning by scraping
the NMRC website.  All methods are async and return structured errors
via the exception hierarchy.
"""

from __future__ import annotations

import logging
import re

from api.clients.nmrc_client import NmrcClient
from api.core.errors import ErrorCode
from api.core.exceptions import UpstreamApiError, ValidationError
from api.schemas.nmrc import NmrcJourneyPlan, NmrcStation

logger = logging.getLogger(__name__)


class NmrcService:
    """Service abstraction over NMRC upstream resources."""

    # NMRC has a fixed set of 21 stations on the Aqua Line.
    # Hardcoding is deliberate — the station list is static and
    # scraping it from HTML is fragile and slow.
    STATIONS: dict[str, str] = {
        "1": "Noida Sector 51",
        "2": "Noida Sector 50",
        "3": "Noida Sector 76",
        "4": "Noida Sector 101",
        "5": "Noida Sector 81",
        "6": "NSEZ",
        "7": "Noida Sector 83",
        "8": "Noida Sector 137",
        "9": "Noida Sector 142",
        "10": "Noida Sector 143",
        "11": "Noida Sector 144",
        "12": "Noida Sector 145",
        "13": "Noida Sector 146",
        "14": "Noida Sector 147",
        "15": "Noida Sector 148",
        "16": "Knowledge Park",
        "17": "Pari Chowk",
        "18": "ALPHA 1",
        "19": "DELTA 1",
        "20": "GNOIDA Office",
        "21": "Depot",
    }

    def __init__(self) -> None:
        self.client = NmrcClient()

    def get_stations(self) -> list[NmrcStation]:
        """Return the catalog of all NMRC Aqua Line stations."""

        return [
            NmrcStation(id=k, name=v) for k, v in self.STATIONS.items()
        ]

    def _validate_station_ids(
        self, source_id: str, dest_id: str
    ) -> None:
        """Validate station IDs and raise structured errors."""

        if source_id not in self.STATIONS:
            raise ValidationError(
                code=ErrorCode.INVALID_STATION_ID,
                message=f"Invalid source station ID: '{source_id}'.",
                description=(
                    f"Station ID '{source_id}' is not a valid NMRC station. "
                    f"Valid IDs range from 1 to {len(self.STATIONS)}."
                ),
            )

        if dest_id not in self.STATIONS:
            raise ValidationError(
                code=ErrorCode.INVALID_STATION_ID,
                message=f"Invalid destination station ID: '{dest_id}'.",
                description=(
                    f"Station ID '{dest_id}' is not a valid NMRC station. "
                    f"Valid IDs range from 1 to {len(self.STATIONS)}."
                ),
            )

        if source_id == dest_id:
            raise ValidationError(
                code=ErrorCode.SAME_ORIGIN_DESTINATION,
                message="Source and destination stations must be different.",
            )

    async def journey_plan(
        self, source_id: str, dest_id: str
    ) -> NmrcJourneyPlan:
        """Calculate journey details between two NMRC stations.

        This method:
        1. Validates station IDs
        2. Fetches an encrypted ID from NMRC
        3. Fetches the journey planner HTML
        4. Parses fare, timing, and distance from the HTML
        """

        self._validate_station_ids(source_id, dest_id)

        try:
            encrypted_id = await self.client.get_encrypted_id(
                source_id, dest_id
            )
            html_content = await self.client.get_journey_planner_html(
                encrypted_id
            )
        except UpstreamApiError:
            raise  # Re-raise structured upstream errors
        except Exception as exc:
            logger.exception("NMRC journey planning failed")
            raise UpstreamApiError(
                "Failed to fetch journey plan from NMRC.",
                code=ErrorCode.UPSTREAM_TRANSPORT_ERROR,
            ) from exc

        # Parse the HTML response
        return self._parse_journey_html(
            html_content=html_content,
            source_id=source_id,
            dest_id=dest_id,
        )

    def _parse_journey_html(
        self,
        *,
        html_content: str,
        source_id: str,
        dest_id: str,
    ) -> NmrcJourneyPlan:
        """Extract journey details from NMRC HTML response.

        If individual fields fail to parse, they get safe defaults
        rather than crashing the entire response.
        """

        # Station count
        stations_match = re.search(
            r"Between Stations : <span[^>]*>\s*\(\s*(\d+)\s*Stations\s*\)\s*</span>",
            html_content,
            re.IGNORECASE,
        )
        stations_count = int(stations_match.group(1)) if stations_match else 0

        # Timing
        timing_match = re.search(
            r"<strong>\s*Timing:\s*</strong>\s*([^\n<]+)",
            html_content,
            re.IGNORECASE,
        )
        timing = timing_match.group(1).strip() if timing_match else "N/A"

        # Distance
        distance_match = re.search(
            r"<strong>\s*Distance:\s*</strong>\s*([^\n<]+)",
            html_content,
            re.IGNORECASE,
        )
        distance = distance_match.group(1).strip() if distance_match else "N/A"

        # Standard fare
        fare_match = re.search(
            r"ticket-fare-card text-center bg-blue-dark mb-4.*?"
            r'<p class="text-white"><i class="bi bi-currency-rupee">'
            r"</i>\s*(\d+)/-</p>",
            html_content,
            re.DOTALL | re.IGNORECASE,
        )
        fare = fare_match.group(1) if fare_match else "0"

        # Concessional fare
        concessional_match = re.search(
            r"ticket-fare-card text-center bg-pink.*?"
            r'<p class="text-white"><i class="bi bi-currency-rupee">'
            r"</i>\s*(\d+)/-</p>",
            html_content,
            re.DOTALL | re.IGNORECASE,
        )
        concessional_fare = (
            concessional_match.group(1) if concessional_match else "0"
        )

        # Log if we failed to parse critical fields
        if stations_count == 0 or fare == "0":
            logger.warning(
                "NMRC HTML parsing may be incomplete: "
                "stations=%d, fare=%s, timing=%s (route: %s→%s)",
                stations_count,
                fare,
                timing,
                source_id,
                dest_id,
            )

        return NmrcJourneyPlan(
            source=self.STATIONS[source_id],
            destination=self.STATIONS[dest_id],
            fare=fare,
            concessional_fare=concessional_fare,
            stations=stations_count,
            time=timing,
            distance=distance,
        )
