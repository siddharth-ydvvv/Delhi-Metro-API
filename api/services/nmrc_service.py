import re
from fastapi import HTTPException
from api.clients.nmrc_client import NmrcClient
from api.schemas.nmrc import NmrcStation, NmrcJourneyPlan

class NmrcService:
    def __init__(self):
        self.client = NmrcClient()
        # NMRC has a fixed set of stations on the Aqua Line
        # They can also be scraped, but hardcoding the 21 stations is robust
        self.stations = {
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
            "21": "Depot"
        }

    def get_stations(self) -> list[NmrcStation]:
        """Returns the list of all NMRC stations."""
        return [NmrcStation(id=k, name=v) for k, v in self.stations.items()]

    def journey_plan(self, source_id: str, dest_id: str) -> NmrcJourneyPlan:
        """Calculates journey plan between two NMRC stations."""
        if source_id not in self.stations or dest_id not in self.stations:
            raise HTTPException(status_code=400, detail="Invalid source or destination station ID")
        
        if source_id == dest_id:
            raise HTTPException(status_code=400, detail="From and To Journey should not be same.")

        try:
            encrypted_id = self.client.get_encrypted_id(source_id, dest_id)
            html_content = self.client.get_journey_planner_html(encrypted_id)
            
            stations_match = re.search(r'Between Stations : <span[^>]*>\s*\(\s*(\d+)\s*Stations\s*\)\s*</span>', html_content, re.IGNORECASE)
            timing_match = re.search(r'<strong>\s*Timing:\s*</strong>\s*([^\n<]+)', html_content, re.IGNORECASE)
            distance_match = re.search(r'<strong>\s*Distance:\s*</strong>\s*([^\n<]+)', html_content, re.IGNORECASE)
            fare_match = re.search(r'ticket-fare-card text-center bg-blue-dark mb-4.*?<p class="text-white"><i class="bi bi-currency-rupee"></i>\s*(\d+)/-</p>', html_content, re.DOTALL | re.IGNORECASE)
            concessional_match = re.search(r'ticket-fare-card text-center bg-pink.*?<p class="text-white"><i class="bi bi-currency-rupee"></i>\s*(\d+)/-</p>', html_content, re.DOTALL | re.IGNORECASE)

            stations_count = int(stations_match.group(1)) if stations_match else 0
            timing = timing_match.group(1).strip() if timing_match else "Unknown"
            distance = distance_match.group(1).strip() if distance_match else "Unknown"
            fare = fare_match.group(1) if fare_match else "0"
            concessional_fare = concessional_match.group(1) if concessional_match else "0"

            return NmrcJourneyPlan(
                source=self.stations[source_id],
                destination=self.stations[dest_id],
                fare=fare,
                concessional_fare=concessional_fare,
                stations=stations_count,
                time=timing
            )

        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to fetch journey plan from NMRC: {str(e)}")
