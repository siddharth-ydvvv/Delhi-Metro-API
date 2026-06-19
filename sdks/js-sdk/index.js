export class DelhiMetroClient {
  constructor(baseUrl = "https://siddharth7307-delhi-metro-api.hf.space/api/v2") {
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  async _fetch(endpoint, params = {}) {
    const url = new URL(`${this.baseUrl}${endpoint}`);
    Object.keys(params).forEach(key => {
        if (params[key] !== undefined && params[key] !== null) {
            url.searchParams.append(key, params[key]);
        }
    });

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        "Accept": "application/json"
      }
    });

    if (!response.ok) {
      throw new Error(`Delhi Metro API Error: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  }

  // --- DMRC (Delhi Metro) Endpoints ---

  async getLines() {
    return this._fetch("/dmrc/lines");
  }

  async getStationsByLine(lineCode) {
    return this._fetch(`/dmrc/lines/${lineCode}/stations`);
  }

  async searchStations(name) {
    return this._fetch("/dmrc/stations/search", { name });
  }

  async getStationDetails(stationCode) {
    return this._fetch(`/dmrc/stations/${stationCode}`);
  }

  async planJourney(fromStationCode, toStationCode) {
    return this._fetch("/dmrc/journeys/fare-route", { 
        from_station_code: fromStationCode, 
        to_station_code: toStationCode 
    });
  }

  async getNotifications() {
    return this._fetch("/dmrc/notifications");
  }

  // --- NMRC (Noida Metro) Endpoints ---

  async getNmrcStations() {
    return this._fetch("/nmrc/stations");
  }

  async planNmrcJourney(fromStationId, toStationId) {
    return this._fetch("/nmrc/journeys/plan", { 
        from: fromStationId, 
        to: toStationId 
    });
  }
}
