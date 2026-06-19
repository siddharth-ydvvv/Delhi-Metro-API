export class DelhiMetroClient {
  constructor(baseUrl?: string);

  getLines(): Promise<any[]>;
  getStationsByLine(lineCode: string): Promise<any[]>;
  searchStations(name: string): Promise<any[]>;
  getStationDetails(stationCode: string): Promise<any>;
  planJourney(fromStationCode: string, toStationCode: string): Promise<any>;
  getNotifications(): Promise<any[]>;

  getNmrcStations(): Promise<any[]>;
  planNmrcJourney(fromStationId: string, toStationId: string): Promise<any>;
}
