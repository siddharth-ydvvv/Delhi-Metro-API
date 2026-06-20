import React, { useState, useEffect } from 'react';
import { Box, Text } from 'ink';
import SelectInput from 'ink-select-input';
import Spinner from 'ink-spinner';
import { MetroRouteClient } from 'metro-route-sdk';
import { theme } from './theme.js';
import { Banner } from './components/Banner.js';
import { SearchableSelect } from './components/SearchableSelect.js';

// Setup SDK
const client = new MetroRouteClient();

type Step = 'network' | 'from' | 'to' | 'loading' | 'result';

export default function App() {
  const [step, setStep] = useState<Step>('network');
  const [network, setNetwork] = useState<'DMRC' | 'NMRC'>('DMRC');
  const [stations, setStations] = useState<any[]>([]);
  
  const [fromStation, setFromStation] = useState<string>('');
  const [toStation, setToStation] = useState<string>('');
  
  const [route, setRoute] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // Load stations when network is selected
  useEffect(() => {
    async function loadStations() {
      try {
        let data;
        if (network === 'DMRC') {
          data = await client.searchStations('');
        } else {
          data = await client.getNmrcStations();
        }
        
        // DMRC returns stations matching search, NMRC returns a list.
        // We will map DMRC using .station_code and NMRC using .id
        const items = data.map((s: any) => ({
          label: network === 'DMRC' ? s.station_name : s.name,
          value: network === 'DMRC' ? s.station_code : s.id
        }));
        setStations(items);
        setStep('from');
      } catch (err: any) {
        setError(err.message);
      }
    }

    if (step === 'loading' && fromStation === '') {
      loadStations();
    }
  }, [step, network, fromStation]);

  // Load route when "to" is selected
  useEffect(() => {
    async function loadRoute() {
      try {
        let normalizedRoute;
        if (network === 'DMRC') {
          const raw = await client.planJourney(fromStation, toStation);
          const pathNodes: any[] = [];
          if (raw.route) {
            raw.route.forEach((segment: any) => {
              if (segment.path) {
                segment.path.forEach((p: any) => {
                  pathNodes.push({ name: p.name, line: segment.line });
                });
              }
            });
          }
          normalizedRoute = {
            source: raw.from || raw.from_station || fromStation,
            destination: raw.to || raw.to_station || toStation,
            fare: raw.weekday_fare || 0,
            time: raw.total_time || '--',
            interchange: raw.route ? Math.max(0, raw.route.length - 1) : 0,
            stations: raw.stations || pathNodes.length,
            path: pathNodes
          };
        } else {
          const raw = await client.planNmrcJourney(fromStation, toStation);
          const pathNodes = (raw.path || []).map((p: any) => ({ name: p, line: 'Aqua Line' }));
          normalizedRoute = {
            source: raw.source || fromStation,
            destination: raw.destination || toStation,
            fare: raw.fare || 0,
            time: raw.time || '--',
            interchange: 0,
            stations: raw.stations || pathNodes.length,
            path: pathNodes
          };
        }
        setRoute(normalizedRoute);
        setStep('result');
      } catch (err: any) {
        setError(err.message);
      }
    }

    if (step === 'loading' && fromStation !== '' && toStation !== '') {
      loadRoute();
    }
  }, [step, fromStation, toStation, network]);

  // View: Network Selection
  if (step === 'network') {
    const items = [
      { label: 'Delhi Metro (DMRC)', value: 'DMRC' },
      { label: 'Noida Metro (NMRC)', value: 'NMRC' }
    ];

    return (
      <Box flexDirection="column" padding={2}>
        <Banner />
        <Box borderStyle="round" borderColor={theme.colors.border} padding={1} width={60} flexDirection="column">
          <Text color={theme.colors.primary} bold>Select Metro Network:</Text>
          <SelectInput 
            items={items} 
            onSelect={(item) => {
              setNetwork(item.value as 'DMRC' | 'NMRC');
              setStep('loading');
            }} 
          />
        </Box>
      </Box>
    );
  }

  // View: Station Selection (From / To)
  if (step === 'from' || step === 'to') {
    return (
      <Box flexDirection="column" padding={2}>
        <Banner />
        <Box borderStyle="round" borderColor={theme.colors.border} padding={1} width={60} flexDirection="column">
          <Text color={theme.colors.primary} bold>
            {step === 'from' ? 'Select Origin Station:' : 'Select Destination Station:'}
          </Text>
          {step === 'to' && (
            <Text color={theme.colors.accent}>From: {fromStation}</Text>
          )}
          <Box marginTop={1}>
            <SearchableSelect 
              items={stations} 
              onSelect={(item) => {
                if (step === 'from') {
                  setFromStation(item.value as string);
                  setStep('to');
                } else {
                  setToStation(item.value as string);
                  setStep('loading');
                }
              }} 
            />
          </Box>
        </Box>
      </Box>
    );
  }

  // View: Loading
  if (step === 'loading') {
    return (
      <Box flexDirection="column" padding={2}>
        <Banner />
        <Box borderStyle="round" borderColor={theme.colors.border} padding={1} width={60}>
          <Text color={theme.colors.accent}>
            <Spinner type="dots" /> Fetching {fromStation ? 'route' : 'stations'} data...
          </Text>
        </Box>
      </Box>
    );
  }

  // View: Result
  if (step === 'result' && route) {
    return (
      <Box flexDirection="column" padding={2}>
        <Banner />
        <Box borderStyle="double" borderColor={theme.colors.success} padding={1} width={80} flexDirection="column">
          <Text color={theme.colors.success} bold>🚄 Journey Details</Text>
          <Box flexDirection="row" justifyContent="space-between" marginTop={1}>
            <Text>From: <Text color={theme.colors.accent} bold>{route.source}</Text></Text>
            <Text>To: <Text color={theme.colors.accent} bold>{route.destination}</Text></Text>
          </Box>

          <Box flexDirection="row" justifyContent="space-between" marginTop={1} paddingBottom={1} borderBottom={false}>
            <Text>💰 Fare: <Text color={theme.colors.primary}>₹{route.fare}</Text></Text>
            <Text>⏱️ Time: <Text color={theme.colors.primary}>{route.time}</Text></Text>
            <Text>🔄 Interchanges: <Text color={theme.colors.primary}>{route.interchange}</Text></Text>
            <Text>🚉 Stations: <Text color={theme.colors.primary}>{route.stations}</Text></Text>
          </Box>

          <Box marginTop={1} flexDirection="column">
            <Text color={theme.colors.secondary} bold>Route Path:</Text>
            {route.path.map((p: any, i: number) => (
              <Text key={i}>
                <Text color={theme.colors.muted}> {i === 0 ? '○' : i === route.path.length - 1 ? '◉' : '↓'} </Text>
                <Text color={theme.colors.text}>{p.name}</Text>
                {p.line && <Text color={theme.colors.muted}> ({p.line})</Text>}
              </Text>
            ))}
          </Box>
          <Box marginTop={2}>
             <Text color={theme.colors.muted}>Press Ctrl+C to exit</Text>
          </Box>
        </Box>
      </Box>
    );
  }

  if (error) {
    return (
      <Box padding={2}>
        <Text color="red">Error: {error}</Text>
      </Box>
    );
  }

  return null;
}
