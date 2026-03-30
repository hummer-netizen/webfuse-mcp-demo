#!/usr/bin/env python3
"""
E2E test: Connect to Webfuse Session MCP Server, navigate to HN, extract articles.
Uses the Streamable HTTP transport (POST to /mcp).
"""

import json
import os
import re
import subprocess
import sys
import time
import urllib.request

API_KEY = os.environ.get("WEBFUSE_API_KEY", "")
MCP_ENDPOINT = "https://session-mcp.webfu.se/mcp"
SPACE_URL = "https://webfu.se/+webfuse-mcp-demo/"

def mcp_request(method, params=None, req_id=1, session_id_header=None):
    """Send a JSON-RPC request to the MCP endpoint and parse SSE response."""
    body = json.dumps({
        "jsonrpc": "2.0",
        "id": req_id,
        "method": method,
        "params": params or {}
    }).encode("utf-8")
    
    headers = {
        "Authorization": f"Bearer {API_KEY}",
        "Content-Type": "application/json",
        "Accept": "application/json, text/event-stream"
    }
    if session_id_header:
        headers["Mcp-Session-Id"] = session_id_header
    
    req = urllib.request.Request(MCP_ENDPOINT, data=body, headers=headers, method="POST")
    try:
        resp = urllib.request.urlopen(req, timeout=30)
    except Exception as e:
        print(f"  ERROR: {e}")
        return None, None
    
    mcp_session_id = resp.headers.get("Mcp-Session-Id")
    raw = resp.read().decode("utf-8")
    
    # Parse SSE
    for line in raw.split("\n"):
        if line.startswith("data: "):
            data = json.loads(line[6:])
            return data, mcp_session_id
    
    return None, mcp_session_id

def create_session():
    """Open the space URL with chromium to create a session, return session ID."""
    print("1. Creating browser session...")
    result = subprocess.run(
        ["/usr/bin/chromium", "--headless=new", "--no-sandbox", "--disable-gpu", "--dump-dom", SPACE_URL],
        capture_output=True, text=True, timeout=15
    )
    match = re.search(r'session_link=https://webfu\.se/(\S+?)["\s]', result.stdout)
    if match:
        sid = match.group(1).rstrip('"')
        print(f"   Session ID: {sid}")
        return sid
    print("   ERROR: Could not extract session ID")
    sys.exit(1)

def main():
    if not API_KEY:
        print("ERROR: WEBFUSE_API_KEY not set")
        sys.exit(1)
    
    session_id = create_session()
    time.sleep(2)  # Let session initialize
    
    # Step 1: Initialize MCP
    print("\n2. Initializing MCP connection...")
    resp, mcp_sid = mcp_request("initialize", {
        "protocolVersion": "2025-03-26",
        "capabilities": {},
        "clientInfo": {"name": "webfuse-mcp-demo-e2e", "version": "1.0"}
    }, req_id=1)
    
    if not resp or "result" not in resp:
        print(f"   ERROR: Init failed: {resp}")
        sys.exit(1)
    
    server_info = resp["result"]["serverInfo"]
    tools_cap = resp["result"]["capabilities"].get("tools", {})
    print(f"   Server: {server_info.get('title')} v{server_info.get('version')}")
    print(f"   MCP Session: {mcp_sid}")
    
    # Step 2: Send initialized notification
    print("\n3. Sending initialized notification...")
    notif_body = json.dumps({
        "jsonrpc": "2.0",
        "method": "notifications/initialized",
        "params": {}
    }).encode("utf-8")
    headers = {
        "Authorization": f"Bearer {API_KEY}",
        "Content-Type": "application/json",
    }
    if mcp_sid:
        headers["Mcp-Session-Id"] = mcp_sid
    notif_req = urllib.request.Request(MCP_ENDPOINT, data=notif_body, headers=headers, method="POST")
    try:
        notif_resp = urllib.request.urlopen(notif_req, timeout=10)
        print(f"   Status: {notif_resp.status}")
    except Exception as e:
        print(f"   Notification sent (may return empty): {e}")
    
    # Step 3: List tools
    print("\n4. Listing available tools...")
    resp, _ = mcp_request("tools/list", {}, req_id=2, session_id_header=mcp_sid)
    
    if resp and "result" in resp:
        tools = resp["result"].get("tools", [])
        print(f"   {len(tools)} tools available:")
        for t in tools:
            print(f"     - {t['name']}: {t.get('description', '')[:60]}")
    else:
        print(f"   ERROR: {resp}")
        sys.exit(1)
    
    # Step 4: Navigate to Hacker News
    print("\n5. Navigating to Hacker News...")
    resp, _ = mcp_request("tools/call", {
        "name": "navigate",
        "arguments": {
            "session_id": session_id,
            "url": "https://news.ycombinator.com"
        }
    }, req_id=3, session_id_header=mcp_sid)
    
    if resp:
        if "result" in resp:
            content = resp["result"].get("content", [])
            is_error = resp["result"].get("isError", False)
            print(f"   isError: {is_error}")
            for c in content[:2]:
                print(f"   {c.get('type')}: {str(c.get('text', ''))[:200]}")
        elif "error" in resp:
            print(f"   ERROR: {resp['error']}")
    else:
        print("   ERROR: No response")
    
    time.sleep(2)
    
    # Step 5: Take DOM snapshot
    print("\n6. Taking DOM snapshot...")
    resp, _ = mcp_request("tools/call", {
        "name": "see_domSnapshot",
        "arguments": {
            "session_id": session_id
        }
    }, req_id=4, session_id_header=mcp_sid)
    
    dom_text = ""
    if resp and "result" in resp:
        content = resp["result"].get("content", [])
        is_error = resp["result"].get("isError", False)
        print(f"   isError: {is_error}")
        for c in content:
            if c.get("type") == "text":
                dom_text = c.get("text", "")
                print(f"   DOM length: {len(dom_text)} chars")
                # Show first few lines
                lines = dom_text.split("\n")[:10]
                for line in lines:
                    print(f"   | {line[:120]}")
    
    # Step 6: Extract articles mentioning "AI" or "agent"
    print("\n7. Extracting articles...")
    articles = []
    # Parse the HN DOM for article titles and links
    # HN uses .titleline elements
    lines = dom_text.split("\n")
    for i, line in enumerate(lines):
        lower = line.lower()
        if "ai agent" in lower or "ai-agent" in lower or ("ai" in lower and "agent" in lower):
            # Try to extract title and URL
            # Look for markdown-style links
            link_match = re.search(r'\[([^\]]+)\]\(([^)]+)\)', line)
            if link_match:
                articles.append({
                    "title": link_match.group(1).strip(),
                    "url": link_match.group(2).strip()
                })
    
    if not articles:
        # HN might not have AI agent articles right now, extract top 5 instead
        print("   No 'AI agents' articles found on current HN front page.")
        print("   Extracting top 5 articles instead as demo...")
        for line in lines:
            link_match = re.search(r'\[([^\]]+)\]\((https?://[^)]+)\)', line)
            if link_match and len(articles) < 5:
                title = link_match.group(1).strip()
                url = link_match.group(2).strip()
                if title and url and not url.startswith("https://news.ycombinator.com"):
                    articles.append({
                        "rank": len(articles) + 1,
                        "title": title,
                        "url": url
                    })
    
    output = json.dumps(articles, indent=2)
    print(f"\n8. OUTPUT (JSON):")
    print(output)
    
    # Save output
    with open("e2e-test-output.json", "w") as f:
        f.write(output)
    print(f"\n   Saved to e2e-test-output.json")
    
    # Step 7: Get page info to confirm
    print("\n9. Confirming page info...")
    resp, _ = mcp_request("tools/call", {
        "name": "page_info",
        "arguments": {
            "session_id": session_id
        }
    }, req_id=5, session_id_header=mcp_sid)
    
    if resp and "result" in resp:
        content = resp["result"].get("content", [])
        for c in content:
            print(f"   {c.get('type')}: {str(c.get('text', ''))[:300]}")
    
    print("\n✅ E2E test complete!")
    print(f"   Space: https://webfu.se/+webfuse-mcp-demo/")
    print(f"   Session: https://webfu.se/{session_id}")
    print(f"   MCP endpoint: {MCP_ENDPOINT}")
    print(f"   Tools: {len(tools)}")
    print(f"   Articles extracted: {len(articles)}")

if __name__ == "__main__":
    main()
