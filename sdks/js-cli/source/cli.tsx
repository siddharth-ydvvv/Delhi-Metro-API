#!/usr/bin/env node
import React from 'react';
import { render } from 'ink';
import meow from 'meow';
import App from './app.js';
import { Doctor } from './commands/Doctor.js';
import { Export } from './commands/Export.js';
import { startRepl } from './commands/Repl.js';

const cli = meow(
  `
  Usage
    $ metro-route <command>

  Commands
    plan     Interactive terminal journey planner
    doctor   Run API health and latency checks
    export   Export all station data to a local JSON file
    repl     Launch an interactive REPL with the SDK pre-loaded

  Options
    --network  Network to use (DMRC/NMRC) for export
    --out      Output file path for export

  Examples
    $ metro-route plan
    $ metro-route doctor
    $ metro-route export --network DMRC --out ./stations.json
    $ metro-route repl
  `,
  {
    importMeta: import.meta,
    flags: {
      network: {
        type: 'string',
        default: 'DMRC',
      },
      out: {
        type: 'string',
        default: 'stations.json',
      },
    },
  },
);

const command = cli.input[0] || 'plan';

switch (command) {
  case 'plan':
    render(<App />);
    break;
  case 'doctor':
    render(<Doctor />);
    break;
  case 'export':
    render(<Export network={cli.flags.network as string} out={cli.flags.out as string} />);
    break;
  case 'repl':
    startRepl();
    break;
  default:
    console.error(`Unknown command: ${command}`);
    cli.showHelp();
}
