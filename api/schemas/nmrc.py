from pydantic import BaseModel, Field

class NmrcStation(BaseModel):
    id: str = Field(description="The unique ID of the NMRC station.")
    name: str = Field(description="The name of the NMRC station.")

class NmrcJourneyPlan(BaseModel):
    source: str = Field(description="The source station name.")
    destination: str = Field(description="The destination station name.")
    fare: str = Field(description="The fare for the journey (in Rs.).")
    concessional_fare: str = Field(description="The concessional fare for the journey (in Rs.).", default="0")
    stations: int = Field(description="Total number of stations in the journey.")
    time: str = Field(description="Estimated travel time.")
