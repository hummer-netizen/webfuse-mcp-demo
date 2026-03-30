# Webfuse MCP Demo

> Browser automation through Claude, powered by Webfuse/Surfly.

## What This Is

An MCP (Model Context Protocol) server that lets Claude control a browser. Navigate pages, click elements, extract text, fill forms — all through natural language.

**Space URL:** https://webfu.se/+webfuse-mcp-demo/

## Quick Start (5 minutes)

### 1. Clone and build

```bash
git clone https://github.com/hummer-netizen/webfuse-mcp-demo.git
cd webfuse-mcp-demo/surfly-mcp-server
npm install
npm run build
```

### 2. Set your API token

```bash
export WEBFUSE_API_KEY=<your-webfuse-api-token>
```

### 3. Connect to Claude Desktop

Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "webfuse-browser": {
      "command": "node",
      "args": ["/absolute/path/to/surfly-mcp-server/dist/index.js"],
      "env": {
        "WEBFUSE_API_KEY": "<your-token>",
        "CHROMIUM_PATH": "/usr/bin/chromium"
      }
    }
  }
}
```

Restart Claude Desktop. You'll see "webfuse-browser" in the MCP tools list.

### 4. Try it

In Claude, say:

> "Navigate to Hacker News and find the top 5 articles about AI agents. Return them as JSON with title, URL, and score."

Claude will use the MCP tools to:
1. Navigate to `https://hn.algolia.com/?q=AI+agents`
2. Wait for results to load
3. Extract article titles and scores
4. Return clean JSON

## Available Tools

| Tool | What it does | Example |
|------|-------------|---------|
| `navigate(url)` | Go to a URL | `navigate("https://example.com")` |
| `click(selector)` | Click an element | `click(".submit-button")` |
| `extract_text(selector)` | Get text from elements | `extract_text("h1")` |
| `fill_form(fields)` | Fill form fields | `fill_form({"#email": "me@co.com"})` |
| `wait_for(selector)` | Wait for element to appear | `wait_for(".results", 5000)` |
| `get_page_state()` | Get current page info | Returns URL, title, visible text |

All tools return: `{ success: true/false, data: {...}, error: "..." }`

## Demo Task Evidence

Search Hacker News for "AI agents" → top 5 articles as JSON:

```json
{
  "query": "AI agents",
  "source": "Hacker News (via Algolia)",
  "elapsed_seconds": 1.1,
  "articles": [
    { "rank": 1, "title": "Don't trust AI agents", "score": 344 },
    { "rank": 2, "title": "Show HN: Cq – Stack Overflow for AI coding agents", "score": null },
    { "rank": 3, "title": "A case for Go as the best language for AI agents", "score": 225 },
    { "rank": 4, "title": "You need to rewrite your CLI for AI agents", "score": null },
    { "rank": 5, "title": "Show HN: ProofShot – Give AI coding agents eyes to verify UI", "score": null }
  ]
}
```

Completed in <2 seconds end-to-end.

## Testing the HTTP API (no Claude needed)

```bash
# Start the HTTP server
PORT=8080 node surfly-mcp-server/dist/http-server.js

# In another terminal:
curl -X POST http://localhost:8080/tools/navigate \
  -H "Content-Type: application/json" \
  -d '{"url": "https://news.ycombinator.com"}'

curl -X POST http://localhost:8080/tools/extract_text \
  -H "Content-Type: application/json" \
  -d '{"selector": ".titleline > a"}'
```

## Run the demo script

```bash
cd surfly-mcp-server
PORT=8080 npx tsx demo/hn-search.ts
```

## Architecture

```
Claude Desktop ──stdio──▶ MCP Server ──Playwright──▶ Chromium (headless)
                              │
                              ▼
                    Webfuse/Surfly Space (1971)
                    https://webfu.se/+webfuse-mcp-demo/
```

## Requirements

- Node.js 18+
- Chromium (headless)
- Webfuse API token

## Questions?

Contact the A-Team. This repo is public at https://github.com/hummer-netizen/webfuse-mcp-demo.
