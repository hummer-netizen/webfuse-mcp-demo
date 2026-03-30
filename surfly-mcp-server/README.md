# Surfly MCP Server

MCP (Model Context Protocol) server that exposes Webfuse/Surfly browser automation as Claude-callable tools.

## Tools

| Tool | Description |
|------|-------------|
| `navigate(url)` | Navigate to a URL in the browser session |
| `click(selector)` | Click an element by CSS selector |
| `extract_text(selector)` | Extract visible text from matching elements |
| `fill_form(fields)` | Fill form fields (object mapping selectors → values) |
| `wait_for(selector, timeout)` | Wait for an element to appear |
| `get_page_state()` | Get current URL, title, and visible text summary |

All tools return JSON: `{success, data, error}`

## Quick Start

```bash
cd surfly-mcp-server

# Install dependencies
npm install

# Build TypeScript
npm run build

# Run via stdio (for Claude Desktop / MCP clients)
WEBFUSE_API_KEY=<your-token> npm start

# Or run HTTP server for direct REST testing
WEBFUSE_API_KEY=<your-token> PORT=8080 node dist/http-server.js
```

## Claude Desktop Configuration

Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "webfuse": {
      "command": "node",
      "args": ["/path/to/surfly-mcp-server/dist/index.js"],
      "env": {
        "WEBFUSE_API_KEY": "<your-token>",
        "SURFLY_SPACE_ID": "1971"
      }
    }
  }
}
```

## HTTP API (for testing)

When running the HTTP server:

```bash
# Health check
curl http://localhost:8080/health

# List tools
curl http://localhost:8080/tools

# Call a tool
curl -X POST http://localhost:8080/tools/navigate \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com"}'

curl -X POST http://localhost:8080/tools/extract_text \
  -H "Content-Type: application/json" \
  -d '{"selector": "h1"}'
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `WEBFUSE_API_KEY` | Yes | Surfly/Webfuse API token |
| `SURFLY_SPACE_ID` | No | Space ID (default: 1971) |
| `PORT` | No | HTTP server port (default: 8080) |
| `CHROMIUM_PATH` | No | Path to Chromium (default: `/usr/bin/chromium`) |

## Running Tests

```bash
npm run build
npx tsx test/tools.test.ts
```

30 integration tests covering all 6 tools, error handling, and edge cases.

## Architecture

- **Transport:** stdio (standard MCP) + optional HTTP wrapper
- **Browser engine:** Playwright with headless Chromium
- **Stateless:** Server can restart between runs; browser state is ephemeral
- **Space integration:** Connects to Surfly space via REST API for session metadata

## Part of

Webfuse MCP Demo for Suresh (Talkdesk) — Issue 2 of 3.
