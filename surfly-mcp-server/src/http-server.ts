#!/usr/bin/env node
/**
 * HTTP wrapper for the Webfuse MCP Server.
 * Exposes the 6 tools as REST endpoints for testing and direct integration.
 * Also supports SSE transport for MCP clients that prefer HTTP.
 *
 * Endpoints:
 *   POST /tools/:toolName  — call a tool directly (JSON body → JSON response)
 *   GET  /health            — health check
 *   GET  /tools             — list available tools
 */

import http from 'node:http';
import { BrowserEngine } from './browser.js';
import { SurflyClient } from './surfly-client.js';

const PORT = parseInt(process.env.PORT || '8080', 10);
const SPACE_ID = parseInt(process.env.SURFLY_SPACE_ID || '1971', 10);
const API_KEY = process.env.WEBFUSE_API_KEY || '';

const browser = new BrowserEngine();
const surfly = new SurflyClient(API_KEY, SPACE_ID);

type ToolHandler = (params: any) => Promise<any>;

const tools: Record<string, { description: string; handler: ToolHandler }> = {
  navigate: {
    description: 'Navigate to a URL in the browser session',
    handler: async (params) => browser.navigate(params.url),
  },
  click: {
    description: 'Click an element by CSS selector',
    handler: async (params) => browser.click(params.selector),
  },
  extract_text: {
    description: 'Extract visible text from elements matching a CSS selector',
    handler: async (params) => browser.extractText(params.selector),
  },
  fill_form: {
    description: 'Fill form fields (object mapping selectors to values)',
    handler: async (params) => browser.fillForm(params.fields),
  },
  wait_for: {
    description: 'Wait for an element to appear',
    handler: async (params) => browser.waitFor(params.selector, params.timeout),
  },
  get_page_state: {
    description: 'Get current page state: URL, title, visible text',
    handler: async () => browser.getPageState(),
  },
};

function json(res: http.ServerResponse, status: number, data: any) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data, null, 2));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const path = url.pathname;

  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Health check
  if (path === '/health' && req.method === 'GET') {
    json(res, 200, { status: 'ok', tools: Object.keys(tools) });
    return;
  }

  // List tools
  if (path === '/tools' && req.method === 'GET') {
    const toolList = Object.entries(tools).map(([name, t]) => ({
      name,
      description: t.description,
    }));
    json(res, 200, { tools: toolList });
    return;
  }

  // Call tool
  const toolMatch = path.match(/^\/tools\/(\w+)$/);
  if (toolMatch && req.method === 'POST') {
    const toolName = toolMatch[1];
    const tool = tools[toolName];
    if (!tool) {
      json(res, 404, { error: `Unknown tool: ${toolName}` });
      return;
    }

    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', async () => {
      try {
        const params = body ? JSON.parse(body) : {};
        const result = await tool.handler(params);
        json(res, 200, result);
      } catch (e: any) {
        json(res, 500, { success: false, error: e.message });
      }
    });
    return;
  }

  json(res, 404, { error: 'Not found' });
});

async function main() {
  await browser.launch();
  console.log('[webfuse-mcp-http] Browser launched');

  try {
    const space = await surfly.getSpace();
    console.log(`[webfuse-mcp-http] Space: ${space.name} (id=${space.id})`);
  } catch (e: any) {
    console.log(`[webfuse-mcp-http] Warning: Could not verify space: ${e.message}`);
  }

  server.listen(PORT, '127.0.0.1', () => {
    console.log(`[webfuse-mcp-http] HTTP server on http://127.0.0.1:${PORT}`);
    console.log(`[webfuse-mcp-http] Tools: ${Object.keys(tools).join(', ')}`);
  });

  process.on('SIGINT', async () => {
    await browser.close();
    process.exit(0);
  });
  process.on('SIGTERM', async () => {
    await browser.close();
    process.exit(0);
  });
}

main().catch((e) => {
  console.error('[webfuse-mcp-http] Fatal:', e);
  process.exit(1);
});
