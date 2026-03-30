#!/usr/bin/env npx tsx
/**
 * Demo task: Search Hacker News for "AI agents" → extract top 5 articles → return as clean JSON.
 *
 * This script demonstrates the MCP server tools by using the HTTP endpoint directly.
 * For Suresh: this is the kind of task Claude would automate via the MCP tools.
 */

const BASE = `http://127.0.0.1:${process.env.PORT || '8080'}`;

async function callTool(name: string, params: any = {}): Promise<any> {
  const res = await fetch(`${BASE}/tools/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return res.json();
}

async function main() {
  const start = Date.now();

  console.log('🔍 Searching Hacker News for "AI agents"...\n');

  // Step 1: Navigate to HN search
  const nav = await callTool('navigate', {
    url: 'https://hn.algolia.com/?q=AI+agents&type=story&sort=byPopularity&dateRange=pastMonth',
  });
  if (!nav.success) {
    console.error('❌ Navigation failed:', nav.error);
    process.exit(1);
  }
  console.log(`✅ Navigated to: ${nav.data.title}`);

  // Step 2: Wait for results to load
  await callTool('wait_for', { selector: '.Story', timeout: 10000 });

  // Step 3: Extract article titles
  const titles = await callTool('extract_text', { selector: '.Story_title span' });

  // Step 4: Extract points/scores
  const points = await callTool('extract_text', { selector: '.Story_meta span:first-child' });

  // Step 5: Get page state for URLs
  const state = await callTool('get_page_state');

  // Build clean JSON output
  const articles: any[] = [];
  const titleTexts = titles.success ? titles.data.texts : [];
  const pointTexts = points.success ? points.data.texts : [];

  for (let i = 0; i < Math.min(5, titleTexts.length); i++) {
    const scoreMatch = pointTexts[i]?.match(/(\d+)\s*points?/);
    articles.push({
      rank: i + 1,
      title: titleTexts[i],
      score: scoreMatch ? parseInt(scoreMatch[1]) : null,
    });
  }

  const elapsed = ((Date.now() - start) / 1000).toFixed(1);

  const result = {
    query: 'AI agents',
    source: 'Hacker News (via Algolia)',
    timestamp: new Date().toISOString(),
    elapsed_seconds: parseFloat(elapsed),
    articles,
  };

  console.log('\n📋 Results:\n');
  console.log(JSON.stringify(result, null, 2));
  console.log(`\n⏱️  Completed in ${elapsed}s`);

  return result;
}

main().catch((e) => {
  console.error('Fatal:', e.message);
  process.exit(1);
});
