import repl from 'repl';
import { MetroRouteClient } from 'metro-route-sdk';

export function startRepl() {
  console.log('\x1b[36m%s\x1b[0m', '🚇 Metro Route SDK Interactive REPL');
  console.log('The \x1b[33mclient\x1b[0m object is already initialized for you.');
  console.log('Example: await client.searchStations("")\n');

  const r = repl.start({ prompt: 'metro-route> ' });
  
  r.context['client'] = new MetroRouteClient();
  r.context['MetroRouteClient'] = MetroRouteClient;
}
