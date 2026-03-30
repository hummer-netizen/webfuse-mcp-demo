/**
 * Integration tests for the MCP server tools via HTTP endpoint.
 * Launches the HTTP server, tests all 6 tools, then shuts down.
 */

import { spawn, ChildProcess } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const PORT = 8091;
const BASE = `http://127.0.0.1:${PORT}`;

let server: ChildProcess;

async function startServer(): Promise<void> {
  server = spawn('node', ['dist/http-server.js'], {
    cwd: new URL('..', import.meta.url).pathname,
    env: { ...process.env, PORT: String(PORT) },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  // Wait for server to be ready
  for (let i = 0; i < 20; i++) {
    await sleep(500);
    try {
      const res = await fetch(`${BASE}/health`);
      if (res.ok) return;
    } catch { /* not ready yet */ }
  }
  throw new Error('Server failed to start within 10s');
}

async function stopServer(): Promise<void> {
  if (server) {
    server.kill('SIGTERM');
    await sleep(1000);
    if (!server.killed) server.kill('SIGKILL');
  }
}

async function callTool(name: string, params: any = {}): Promise<any> {
  const res = await fetch(`${BASE}/tools/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return res.json();
}

// Test runner
let passed = 0;
let failed = 0;

function assert(condition: boolean, msg: string): void {
  if (condition) {
    passed++;
    console.log(`  ✅ ${msg}`);
  } else {
    failed++;
    console.error(`  ❌ ${msg}`);
  }
}

async function runTests() {
  console.log('Starting MCP server...');
  await startServer();
  console.log('Server ready.\n');

  // Test 1: health endpoint
  console.log('Test: /health');
  const health = await (await fetch(`${BASE}/health`)).json();
  assert(health.status === 'ok', 'Health returns ok');
  assert(Array.isArray(health.tools) && health.tools.length === 6, 'Health lists 6 tools');

  // Test 2: list tools
  console.log('Test: /tools');
  const toolList = await (await fetch(`${BASE}/tools`)).json();
  assert(toolList.tools.length === 6, 'Lists 6 tools');
  const names = toolList.tools.map((t: any) => t.name);
  for (const expected of ['navigate', 'click', 'extract_text', 'fill_form', 'wait_for', 'get_page_state']) {
    assert(names.includes(expected), `Tool "${expected}" listed`);
  }

  // Test 3: navigate
  console.log('Test: navigate');
  const nav = await callTool('navigate', { url: 'https://news.ycombinator.com' });
  assert(nav.success === true, 'Navigate succeeds');
  assert(nav.data.title === 'Hacker News', 'Correct page title');
  assert(nav.data.status === 200, 'HTTP 200');

  // Test 4: extract_text
  console.log('Test: extract_text');
  const extract = await callTool('extract_text', { selector: '.titleline > a' });
  assert(extract.success === true, 'Extract succeeds');
  assert(extract.data.count >= 10, `Found ${extract.data.count} titles (≥10 expected)`);
  assert(extract.data.texts.length > 0, 'Has text content');

  // Test 5: get_page_state
  console.log('Test: get_page_state');
  const state = await callTool('get_page_state');
  assert(state.success === true, 'Page state succeeds');
  assert(state.data.url.includes('news.ycombinator.com'), 'URL correct');
  assert(state.data.title === 'Hacker News', 'Title correct');
  assert(state.data.visibleText.length > 100, 'Has visible text');

  // Test 6: click
  console.log('Test: click');
  const click = await callTool('click', { selector: '.morelink' });
  assert(click.success === true, 'Click succeeds');
  assert(click.data.currentUrl.includes('p=2'), 'Navigated to page 2');

  // Test 7: wait_for
  console.log('Test: wait_for');
  const wait = await callTool('wait_for', { selector: '.titleline', timeout: 5000 });
  assert(wait.success === true, 'Wait_for succeeds');
  assert(wait.data.found === true, 'Element found');

  // Test 8: wait_for (negative — nonexistent selector)
  console.log('Test: wait_for (timeout)');
  const waitFail = await callTool('wait_for', { selector: '#nonexistent-xyz', timeout: 1000 });
  assert(waitFail.success === false, 'Wait_for fails on missing element');
  assert(waitFail.error?.includes('Timeout'), 'Returns timeout error');

  // Test 9: fill_form
  console.log('Test: fill_form');
  await callTool('navigate', { url: 'https://news.ycombinator.com/login' });
  const fill = await callTool('fill_form', { fields: { 'input[name=acct]': 'testuser123' } });
  assert(fill.success === true, 'Fill_form succeeds');
  assert(fill.data.count === 1, 'Filled 1 field');

  // Test 10: navigate to invalid URL
  console.log('Test: navigate (invalid)');
  const navBad = await callTool('navigate', { url: 'https://this-domain-does-not-exist-abc123xyz.com' });
  assert(navBad.success === false, 'Navigate fails for invalid domain');

  // Test 11: extract_text (no matches)
  console.log('Test: extract_text (no match)');
  await callTool('navigate', { url: 'https://news.ycombinator.com' });
  const noMatch = await callTool('extract_text', { selector: '#nonexistent-element' });
  assert(noMatch.success === false, 'Returns failure for no matches');

  // Test 12: unknown tool
  console.log('Test: unknown tool');
  const unknown = await fetch(`${BASE}/tools/nonexistent`, { method: 'POST' });
  assert(unknown.status === 404, 'Returns 404 for unknown tool');

  console.log(`\n${'='.repeat(40)}`);
  console.log(`Results: ${passed} passed, ${failed} failed, ${passed + failed} total`);

  await stopServer();
  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch((e) => {
  console.error('Test runner error:', e);
  stopServer().finally(() => process.exit(1));
});
