# Webfuse MCP Demo

MCP (Model Context Protocol) server for browser automation via Claude, powered by Webfuse/Surfly.

**→ [Full setup guide: WEBFUSE_MCP_DEMO.md](./WEBFUSE_MCP_DEMO.md)**

## What's in this repo

| Directory | Description |
|-----------|-------------|
| `surfly-mcp-server/` | MCP server — 6 browser automation tools for Claude |
| `WEBFUSE_MCP_DEMO.md` | Setup guide + demo instructions (for Suresh) |
| `webfuse-mcp-demo-space-config.json` | Surfly space configuration (token redacted) |

## Quick Start

```bash
cd surfly-mcp-server
npm install && npm run build

# Run MCP server (for Claude Desktop)
WEBFUSE_API_KEY=<token> npm start

# Or run HTTP server (for testing)
WEBFUSE_API_KEY=<token> PORT=8080 node dist/http-server.js

# Run demo task
PORT=8080 npx tsx demo/hn-search.ts
```

## Space

- **URL:** https://webfu.se/+webfuse-mcp-demo/
- **ID:** 1971
- **Type:** Solo | **Access:** Public

## Tools

`navigate` · `click` · `extract_text` · `fill_form` · `wait_for` · `get_page_state`

30 integration tests. All passing.
