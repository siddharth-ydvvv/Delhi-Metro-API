# Metro Route SDK (JavaScript)

The official JavaScript/TypeScript client library for the Delhi & Noida Metro Premium API.

## Installation

```bash
npm install metro-route-sdk
```

## Usage

The SDK uses the native `fetch` API and is fully asynchronous. It works seamlessly in both modern browsers and Node.js environments.

### Example

```javascript
import { MetroRouteClient } from 'metro-route-sdk';

const client = new MetroRouteClient();

async function main() {
    // Get all operating lines
    const lines = await client.getLines();
    console.log(lines);

    // Plan a Delhi Metro journey
    const dmrcJourney = await client.planJourney("RG", "DW21");
    console.log(dmrcJourney);

    // Plan a Noida Metro journey
    const nmrcJourney = await client.planNmrcJourney("1", "16");
    console.log(nmrcJourney);
}

main();
```

## Available Methods
- `getLines()`
- `getStationsByLine(lineCode)`
- `searchStations(name)`
- `getStationDetails(stationCode)`
- `planJourney(fromStationCode, toStationCode)`
- `getNotifications()`
- `getNmrcStations()`
- `planNmrcJourney(fromStationId, toStationId)`
