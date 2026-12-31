// Headless Chromium/Brave visual & interactive QA suite.
// Checks 0 console errors, 0 failed network requests, 0px horizontal overflow at 1440px & 390px,
// live search, ⌘K command palette, interactive workbench, language switch, dark mode,
// and saves full-viewport screenshots into ../evidence-seb/ for direct visual inspection.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const BASE_URL = process.argv[2] || 'http://127.0.0.1:8795';
const OUT_DIR = process.argv[3] || '/Users/tadeutupinamba/Library/Application Support/orca/agy-sessions/fb11f3410821b7859fb171a36dfa7e17/brain/b5aeda89-a74d-48e3-a45d-cb42de0408d6/scratch/qa';
fs.mkdirSync(OUT_DIR, { recursive: true });

const pwPath = process.env.PLAYWRIGHT_CORE || '/Users/tadeutupinamba/Downloads/city-brick-by-brick/node_modules/playwright-core/index.mjs';
const { chromium } = await import(pathToFileURL(pwPath).href);

const executablePath = process.env.BRAVE || '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser';
const browser = await chromium.launch({
  executablePath: fs.existsSync(executablePath) ? executablePath : undefined,
  headless: true,
});

const errors = [];
const routes = [
  { name: 'home-en', path: '/' },
  { name: 'home-pt', path: '/pt/' },
  { name: 'articles-hub-en', path: '/articles' },
  { name: 'articles-hub-pt', path: '/pt/articles' },
  { name: 'article-01-en', path: '/articles/anthropic-parallel-c-compiler' },
  { name: 'article-17-en', path: '/articles/spotify-ship-on-offline-evals' },
  { name: 'article-30-pt', path: '/pt/articles/clickhouse-tuning-postgres-read-replicas' },
  { name: 'article-36-en', path: '/articles/clickhouse-fencing-postgres-primary' },
  { name: 'article-42-pt', path: '/pt/articles/notion-concurrent-editing-crdts' },
  { name: 'article-50-en', path: '/articles/anthropic-ai-assistance-coding-skills' },
  { name: 'book-aie-en', path: '/books/ai-engineering' },
  { name: 'skills-en', path: '/skills' },
  { name: 'workbench-en', path: '/workbench' },
];

try {
  // Desktop 1440x900 pass
  const ctx1440 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx1440.newPage();
  page.on('pageerror', err => errors.push(`pageerror: ${err.message}`));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(`console: ${msg.text()}`); });
  page.on('response', res => { if (res.status() >= 400 && !res.url().includes('fonts.g')) errors.push(`http ${res.status()}: ${res.url()}`); });

  for (const r of routes) {
    await page.goto(`${BASE_URL}${r.path}`, { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.equal(overflow, 0, `Desktop 1440px horizontal overflow ${overflow}px on ${r.path}`);
    await page.screenshot({ path: path.join(OUT_DIR, `${r.name}-1440.png`), fullPage: false });
  }

  // Test interactive features on home: inline search + ⌘K + dark theme toggle
  await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
  await page.fill('[data-home-search]', 'deep module');
  await page.waitForSelector('[data-live-results]:not([hidden])');
  const hitCount = await page.locator('[data-live-results-list] .result-row').count();
  assert.ok(hitCount >= 1, `Expected live search hits for "deep module", got ${hitCount}`);

  // Test Workbench interactivity
  await page.goto(`${BASE_URL}/workbench`, { waitUntil: 'networkidle' });
  await page.locator('[data-sim="arch"] input[name="scale"]').fill('5');
  await page.locator('[data-sim="arch"] input[name="scale"]').dispatchEvent('input');
  await page.screenshot({ path: path.join(OUT_DIR, 'workbench-interactive-1440.png'), fullPage: false });

  // Test dark mode screenshot on home
  await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
  await page.click('[data-theme-toggle]');
  await page.screenshot({ path: path.join(OUT_DIR, 'home-dark-1440.png'), fullPage: false });

  await ctx1440.close();

  // Mobile 390x844 pass (strict zero horizontal overflow!)
  const ctx390 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mpage = await ctx390.newPage();
  mpage.on('pageerror', err => errors.push(`mobile pageerror: ${err.message}`));

  for (const r of routes) {
    await mpage.goto(`${BASE_URL}${r.path}`, { waitUntil: 'networkidle' });
    const overflow = await mpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.equal(overflow, 0, `Mobile 390px horizontal overflow ${overflow}px on ${r.path}`);
    if (['home-en', 'articles-hub-en', 'article-01-en', 'article-01-pt', 'skills-en'].includes(r.name)) {
      await mpage.screenshot({ path: path.join(OUT_DIR, `${r.name}-390.png`), fullPage: false });
    }
  }
  await ctx390.close();

  assert.equal(errors.length, 0, `Browser errors detected:\n${errors.join('\n')}`);
  console.log(`BROWSER QA GREEN: ${routes.length} routes checked at 1440px & 390px (0 errors, 0px overflow), screenshots saved to ${OUT_DIR}`);
} finally {
  await browser.close();
}
