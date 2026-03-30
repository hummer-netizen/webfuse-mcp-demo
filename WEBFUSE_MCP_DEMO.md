# Webfuse MCP Demo

> Give Claude (or any MCP client) a live browser — no code, no server, no build step.

## What This Is

A Webfuse automation space pre-configured for browser control via MCP (Model Context Protocol). Claude Desktop connects directly to the Webfuse Session MCP Server — no local MCP server needed.

**Space URL:** https://webfu.se/+webfuse-mcp-demo/
**MCP Endpoint:** `https://session-mcp.webfu.se/mcp`

## How It Works

1. You open the Webfuse space URL → a browser session starts
2. Claude connects to the MCP endpoint with your API key
3. Claude gets 14 browser tools: navigate, click, type, scroll, read DOM, take screenshots, read accessibility tree, and more
4. You watch Claude control the browser in real time

## Quick Start (5 minutes)

### 1. Get your API key

You need a Webfuse **Automation API key** (starts with `ak_`). This key is required for tool execution — a company key (`ck_`) can authenticate the MCP connection and list tools, but cannot execute tool calls.

Get your `ak_*` key from: Webfuse Studio → Space Settings → API Keys → Automation key.

### 2. Start a browser session

Open this URL in your browser:

```
https://webfu.se/+webfuse-mcp-demo/
```

A live browser session starts. **Copy the session ID** from the URL bar — it's the path after the hostname, e.g. `s20eaet50TPxQCa310OW1B1Trg` from `https://webfu.se/s20eaet50TPxQCa310OW1B1Trg`.

### 3. Connect Claude Desktop

Add this to your Claude Desktop MCP config:

**macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
**Windows:** `%APPDATA%\Claude\claude_desktop_config.json`
**Linux:** `~/.config/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "webfuse": {
      "url": "https://session-mcp.webfu.se/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_API_KEY"
      }
    }
  }
}
```

Replace `YOUR_API_KEY` with your Webfuse API key. Restart Claude Desktop.

### 4. Run the demo task

In Claude Desktop, say:

```
Using the webfuse tools with session ID <your-session-id>:

1. Navigate to https://news.ycombinator.com
2. Find all articles mentioning "AI agents"
3. Extract the top 5 results as JSON with fields: rank, title, url, points, comments
```

Claude will use the MCP tools to browse Hacker News and return clean JSON.

## Demo Task: Expected Output

```json
[
  {
    "rank": 1,
    "title": "Example: Building AI Agents with Tool Use",
    "url": "https://example.com/ai-agents-tool-use",
    "points": 342,
    "comments": 89
  }
]
```

*(Actual results depend on current HN front page content.)*

## Also Works With

| Client | Config |
|--------|--------|
| **Claude Desktop / Claude Code** | See step 3 above |
| **VS Code (Copilot)** | Add to `.vscode/mcp.json` — same `url` and `headers` |
| **Cursor** | Add to Cursor MCP settings — same `url` and `headers` |
| **Python (MCP SDK)** | Use `httpx` with the endpoint URL and Bearer auth |

### VS Code Example

```json
{
  "servers": {
    "webfuse-session": {
      "type": "http",
      "url": "https://session-mcp.webfu.se/mcp",
      "headers": {
        "Authorization": "Bearer ${input:webfuse_api_key}"
      }
    }
  },
  "inputs": [
    {
      "type": "promptString",
      "id": "webfuse_api_key",
      "description": "Webfuse API Key",
      "password": true
    }
  ]
}
```

## The 14 Tools Claude Gets

| Category | Tool | What it does |
|----------|------|-------------|
| **See** | `see_domSnapshot` | Read the page structure (DOM) |
| | `see_guiSnapshot` | Take a screenshot |
| | `see_accessibilityTree` | Read the accessibility tree |
| | `see_textSelection` | Read highlighted text |
| **Act** | `act_click` | Click an element |
| | `act_type` | Type text into fields |
| | `act_keyPress` | Press keyboard keys (Enter, Tab, etc.) |
| | `act_scroll` | Scroll the page |
| | `act_mouseMove` | Move the mouse |
| | `act_select` | Select dropdown options |
| | `act_textSelect` | Highlight text on the page |
| **Navigate** | `navigate` | Go to a URL |
| **Info** | `page_info` | Get current page URL and metadata |
| **Wait** | `wait` | Wait for page changes |

## Troubleshooting

### "No tools available" in Claude Desktop
- Restart Claude Desktop after editing the config
- Check the config file is valid JSON
- Verify the API key is correct

### Tool calls fail with "no active session"
- Open the space URL (`https://webfu.se/+webfuse-mcp-demo/`) to start a session
- Copy the fresh session ID from the URL
- Sessions time out after inactivity — refresh the page for a new one

### "session_id is required"
- Every tool call needs a `session_id` parameter
- Tell Claude your session ID in the conversation

## Links

- [Webfuse](https://webfuse.com) — AI browser actuation platform
- [Session MCP Server Docs](https://dev.webfu.se/session-mcp-server/) — Full tool reference
- [Automation API Docs](https://dev.webfu.se/automation-api/) — Underlying API reference
- [MCP Protocol](https://modelcontextprotocol.io) — Model Context Protocol specification
