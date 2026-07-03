"""NMRC (Noida Metro) domain routes."""

from typing import Annotated
from fastapi import APIRouter, Depends, Query
from api.api.dependencies import get_nmrc_service
from api.schemas.nmrc import NmrcStation, NmrcJourneyPlan
from api.services.nmrc_service import NmrcService

router = APIRouter(prefix="/nmrc", tags=["nmrc"])

@router.get(
    "/stations",
    response_model=list[NmrcStation],
    summary="List Noida Metro stations",
    description="Returns the list of all operational stations on the Noida Metro Aqua Line.",
)
async def get_stations(
    service: Annotated[NmrcService, Depends(get_nmrc_service)],
) -> list[NmrcStation]:
    """Fetch NMRC station catalog."""
    return service.get_stations()

@router.get(
    "/journeys/plan",
    response_model=NmrcJourneyPlan,
    summary="Get Noida Metro journey plan",
    description="Returns fare, travel time, and route distance between two NMRC stations.",
)
async def get_journey_plan(
    service: Annotated[NmrcService, Depends(get_nmrc_service)],
    from_station: Annotated[
        str,
        Query(alias="from", description="Source NMRC station ID (1-21)."),
    ],
    to_station: Annotated[
        str,
        Query(alias="to", description="Destination NMRC station ID (1-21)."),
    ],
) -> NmrcJourneyPlan:
    """Fetch NMRC journey fare and plan."""
    return await service.journey_plan(source_id=from_station, dest_id=to_station)
