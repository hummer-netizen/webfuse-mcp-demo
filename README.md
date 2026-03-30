# Webfuse MCP Demo

Demo MCP server showing Webfuse/Surfly co-browsing integration, built for Suresh (Talkdesk).

## Space Configuration

- **Space ID:** 1971
- **Space URL:** https://webfu.se/+webfuse-mcp-demo/
- **Type:** Solo (single-user browsing sessions)
- **Access:** Public (no auth required to visit)
- **API Base:** https://webfu.se/api

## Setup

```bash
# Set environment variable
export WEBFUSE_API_KEY=<your-token>

# Install dependencies
npm install

# Run the MCP server
npm start
```

## API Token

The API token is stored as `WEBFUSE_API_KEY` environment variable. Do not commit tokens to this repo.

On the dev machine, the token is in `~/.env.dev`.

## Project Structure

```
webfuse-mcp-demo-space-config.json  # Space configuration (token redacted)
README.md                            # This file
```

## Part of

Webfuse MCP Demo for Suresh (Talkdesk) — Issue 1 of 3 from ateam-tasks.
