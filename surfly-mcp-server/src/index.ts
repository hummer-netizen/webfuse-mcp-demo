#!/usr/bin/env node
/**
 * Webfuse MCP Server
 *
 * Exposes Surfly/Webfuse browser automation as MCP tools callable from Claude.
 * Tools: navigate, click, extract_text, fill_form, wait_for, get_page_state
 *
 * Transport: stdio (standard MCP transport for Claude Desktop / CLI)
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { BrowserEngine } from './browser.js';
import { SurflyClient } from './surfly-client.js';

const SPACE_ID = parseInt(process.env.SURFLY_SPACE_ID || '1971', 10);
const API_KEY = process.env.WEBFUSE_API_KEY || '';

const browser = new BrowserEngine();
const surfly = new SurflyClient(API_KEY, SPACE_ID);

const server = new McpServer({
  name: 'webfuse-mcp',
  version: '1.0.0',
});

// Tool: navigate
server.tool(
  'navigate',
  'Navigate to a URL in the Webfuse/Surfly browser session',
  { url: z.string().url().describe('URL to navigate to') },
  async ({ url }) => {
    const result = await browser.navigate(url);
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
  }
);

// Tool: click
server.tool(
  'click',
  'Click an element by CSS selector',
  { selector: z.string().describe('CSS selector of element to click') },
  async ({ selector }) => {
    const result = await browser.click(selector);
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
  }
);

// Tool: extract_text
server.tool(
  'extract_text',
  'Extract visible text from elements matching a CSS selector',
  { selector: z.string().describe('CSS selector to extract text from') },
  async ({ selector }) => {
    const result = await browser.extractText(selector);
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
  }
);

// Tool: fill_form
server.tool(
  'fill_form',
  'Fill form fields. Pass an object mapping CSS selectors to values.',
  {
    fields: z.record(z.string(), z.string()).describe(
      'Object mapping CSS selectors to values, e.g. {"#email": "test@example.com", "#password": "secret"}'
    ),
  },
  async ({ fields }) => {
    const result = await browser.fillForm(fields);
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
  }
);

// Tool: wait_for
server.tool(
  'wait_for',
  'Wait for an element to appear on the page',
  {
    selector: z.string().describe('CSS selector to wait for'),
    timeout: z.number().optional().default(10000).describe('Timeout in milliseconds (default: 10000)'),
  },
  async ({ selector, timeout }) => {
    const result = await browser.waitFor(selector, timeout);
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
  }
);

// Tool: get_page_state
server.tool(
  'get_page_state',
  'Get current page state: URL, title, and visible text summary',
  {},
  async () => {
    const result = await browser.getPageState();
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    };
  }
);

async function main() {
  // Launch browser
  await browser.launch();
  console.error('[webfuse-mcp] Browser launched');

  // Verify space is accessible
  try {
    const space = await surfly.getSpace();
    console.error(`[webfuse-mcp] Space verified: ${space.name} (id=${space.id}, paused=${space.is_paused})`);
  } catch (e: any) {
    console.error(`[webfuse-mcp] Warning: Could not verify space: ${e.message}`);
  }

  // Start MCP server via stdio
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('[webfuse-mcp] MCP server running on stdio');

  // Graceful shutdown
  process.on('SIGINT', async () => {
    console.error('[webfuse-mcp] Shutting down...');
    await browser.close();
    process.exit(0);
  });
  process.on('SIGTERM', async () => {
    console.error('[webfuse-mcp] Shutting down...');
    await browser.close();
    process.exit(0);
  });
}

main().catch((e) => {
  console.error('[webfuse-mcp] Fatal error:', e);
  process.exit(1);
});
