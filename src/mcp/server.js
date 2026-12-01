'use strict';

const readline = require('readline');
const { createStore } = require('../store');
const { createHandlers, TOOL_DEFINITIONS } = require('./handlers');

const PROTOCOL_VERSION = '2024-11-05';
const SERVER_NAME = 'GoldDust';
const SERVER_VERSION = '1.0.0';

function jsonLine(obj, stream) {
  stream.write(JSON.stringify(obj) + '\n');
}

function toolResultText(data, isError = false) {
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 0) }],
    isError: !!isError,
  };
}

function toolErrorText(message) {
  return toolResultText({ error: message }, true);
}

function runMcpServer(store) {
  const handlers = createHandlers(store);
  let initialized = false;

  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

  function handleMessage(raw) {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      if (typeof raw === 'string' && raw.trim()) {
        jsonLine(
          {
            jsonrpc: '2.0',
            id: null,
            error: { code: -32700, message: 'Parse error' },
          },
          process.stdout
        );
      }
      return;
    }

    if (!msg || msg.jsonrpc !== '2.0') return;

    const { id, method, params } = msg;

    if (method && method.startsWith('notifications/')) {
      return;
    }

    if (method === 'initialize') {
      initialized = true;
      jsonLine(
        {
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: PROTOCOL_VERSION,
            capabilities: { tools: {} },
            serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
          },
        },
        process.stdout
      );
      return;
    }

    if (!initialized && method !== 'initialize') {
      jsonLine(
        {
          jsonrpc: '2.0',
          id,
          error: { code: -32002, message: 'Server not initialized' },
        },
        process.stdout
      );
      return;
    }

    if (method === 'tools/list') {
      jsonLine(
        {
          jsonrpc: '2.0',
          id,
          result: { tools: TOOL_DEFINITIONS },
        },
        process.stdout
      );
      return;
    }

    if (method === 'tools/call') {
      const name = params && params.name;
      const args = (params && params.arguments) || {};
      const fn = handlers[name];
      if (!fn) {
        jsonLine(
          {
            jsonrpc: '2.0',
            id,
            result: toolErrorText(`unknown tool: ${name}`),
          },
          process.stdout
        );
        return;
      }
      try {
        const data = fn(args);
        jsonLine(
          {
            jsonrpc: '2.0',
            id,
            result: toolResultText(data, false),
          },
          process.stdout
        );
      } catch (e) {
        const text = e && e.message ? e.message : String(e);
        jsonLine(
          {
            jsonrpc: '2.0',
            id,
            result: toolErrorText(text),
          },
          process.stdout
        );
      }
      return;
    }

    if (method === 'ping') {
      jsonLine({ jsonrpc: '2.0', id, result: {} }, process.stdout);
      return;
    }

    if (id !== undefined && id !== null) {
      jsonLine(
        {
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Method not found: ${method}` },
        },
        process.stdout
      );
    }
  }

  rl.on('line', handleMessage);

  rl.on('close', () => {
    try {
      store.close();
    } catch {
      /* ignore */
    }
    process.exit(0);
  });

  process.on('SIGINT', () => {
    try {
      store.close();
    } catch {
      /* ignore */
    }
    process.exit(0);
  });
}

function main() {
  const store = createStore({});
  runMcpServer(store);
}

if (require.main === module) {
  main();
}

module.exports = {
  runMcpServer,
  PROTOCOL_VERSION,
  SERVER_NAME,
  main,
};