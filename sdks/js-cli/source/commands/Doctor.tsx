import React, { useState, useEffect } from 'react';
import { Box, Text } from 'ink';
import Spinner from 'ink-spinner';
import { MetroRouteClient } from 'metro-route-sdk';
import { theme } from '../theme.js';

const client = new MetroRouteClient();

export function Doctor() {
  const [status, setStatus] = useState<string>('checking');
  const [latency, setLatency] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function checkHealth() {
      const start = Date.now();
      try {
        await client.searchStations('Rajiv');
        setLatency(Date.now() - start);
        setStatus('ok');
      } catch (err: any) {
        setError(err.message);
        setStatus('error');
      }
    }
    checkHealth();
  }, []);

  return (
    <Box flexDirection="column" padding={2} borderStyle="round" borderColor={theme.colors.border}>
      <Text color={theme.colors.primary} bold>🩺 Metro Route SDK Doctor</Text>
      
      <Box marginTop={1} flexDirection="column">
        <Text>
          {status === 'checking' ? <Spinner type="dots" /> : status === 'ok' ? '✅' : '❌'} 
          {' '} API Connectivity: {status === 'checking' ? 'Testing...' : status === 'ok' ? 'Online' : 'Failed'}
        </Text>
        
        {latency !== null && (
          <Text>
            ⚡ API Latency: <Text color={latency < 500 ? theme.colors.success : theme.colors.accent}>{latency}ms</Text>
          </Text>
        )}

        {error && (
          <Text color="red">
            <Text bold>Error Details:</Text> {error}
          </Text>
        )}
      </Box>
    </Box>
  );
}
