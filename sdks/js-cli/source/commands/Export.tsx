import React, { useState, useEffect } from 'react';
import { Box, Text } from 'ink';
import Spinner from 'ink-spinner';
import fs from 'fs';
import { MetroRouteClient } from 'metro-route-sdk';
import { theme } from '../theme.js';

const client = new MetroRouteClient();

export function Export({ network, out }: { network: string, out: string }) {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function exportData() {
      try {
        let data;
        if (network.toUpperCase() === 'DMRC') {
          data = await client.searchStations('');
        } else {
          data = await client.getNmrcStations();
        }
        
        fs.writeFileSync(out, JSON.stringify(data, null, 2), 'utf-8');
        setStatus('success');
      } catch (err: any) {
        setError(err.message);
        setStatus('error');
      }
    }
    exportData();
  }, [network, out]);

  return (
    <Box flexDirection="column" padding={2} borderStyle="round" borderColor={theme.colors.border}>
      <Text color={theme.colors.primary} bold>💾 Export Stations ({network})</Text>
      <Box marginTop={1}>
        {status === 'loading' && (
          <Text><Spinner type="dots" /> Fetching and saving to <Text color={theme.colors.accent}>{out}</Text>...</Text>
        )}
        {status === 'success' && (
          <Text color={theme.colors.success}>✅ Successfully exported data to {out}!</Text>
        )}
        {status === 'error' && (
          <Text color="red">❌ Export failed: {error}</Text>
        )}
      </Box>
    </Box>
  );
}
