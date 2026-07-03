"""Pydantic models for NMRC (Noida Metro Aqua Line) data."""

from pydantic import BaseModel, Field


class NmrcStation(BaseModel):
    """A station on the NMRC Aqua Line."""

    id: str = Field(description="Unique station ID (1-21).")
    name: str = Field(description="Station name.")


class NmrcJourneyPlan(BaseModel):
    """Journey plan between two NMRC stations."""

    source: str = Field(description="Source station name.")
    destination: str = Field(description="Destination station name.")
    fare: str = Field(description="Standard fare in INR.")
    concessional_fare: str = Field(
        default="0",
        description="Concessional fare in INR.",
    )
    stations: int = Field(description="Number of stations in the journey.")
    time: str = Field(description="Estimated travel time.")
    distance: str = Field(
        default="N/A",
        description="Route distance.",
    )
