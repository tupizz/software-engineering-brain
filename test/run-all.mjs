// Comprehensive build, knowledge, bilingual purity, link integrity, and agentskills.io test suite.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BOOK_ORDER, ROOT, loadBrain } from '../src/synthesis.js';

const PUB = path.join(ROOT, 'public');
const brain = loadBrain();

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

// 1. Verify all 6 books exist, non-empty, and all HyperFrames explainers exist
ok(brain.books.length === 6, `Expected 6 books, got ${brain.books.length}`);
for (const slug of BOOK_ORDER) {
  ok(brain.bookMap[slug], `Book ${slug} loaded`);
  ok(fs.existsSync(path.join(PUB, 'books', slug, 'index.html')), `EN HTML missing for ${slug}`);
  ok(fs.existsSync(path.join(PUB, 'pt', 'books', slug, 'index.html')), `PT HTML missing for ${slug}`);
  ok(fs.existsSync(path.join(PUB, 'books', `${slug}.md`)), `EN Markdown missing for ${slug}`);
  ok(fs.existsSync(path.join(PUB, 'pt', 'books', `${slug}.md`)), `PT Markdown missing for ${slug}`);
  for (const chEntry of brain.bookMap[slug].extractedChapters || []) {
    ok(fs.existsSync(path.join(PUB, 'books', slug, chEntry.slug, 'index.html')), `EN HTML missing for deepened ${slug}/${chEntry.slug}`);
    ok(fs.existsSync(path.join(PUB, 'pt', 'books', slug, chEntry.slug, 'index.html')), `PT HTML missing for deepened ${slug}/${chEntry.slug}`);
    ok(fs.existsSync(path.join(PUB, 'books', slug, `${chEntry.slug}.md`)), `EN MD missing for deepened ${slug}/${chEntry.slug}`);
    ok(fs.existsSync(path.join(PUB, 'pt', 'books', slug, `${chEntry.slug}.md`)), `PT MD missing for deepened ${slug}/${chEntry.slug}`);
    for (const d of chEntry.diagramsAndVisuals || []) {
      const svgOut = path.join(PUB, 'media', 'figures', slug, `${d.id}.svg`);
      ok(fs.existsSync(svgOut) && fs.statSync(svgOut).size > 200, `Deepened figure SVG missing/tiny: ${svgOut}`);
    }
  }
}

// 1b. Verify modular ledger-tracked books (e.g. DLWP3 + Pilot Chapter 5 + 22 SVGs + Cross-Book Map)
ok((brain.modularBooks || []).length >= 1, 'Expected >=1 modular ledger-tracked book');
for (const entry of brain.modularBooks || []) {
  const slug = entry.book.id;
  ok(fs.existsSync(path.join(PUB, 'books', slug, 'index.html')), `EN HTML missing for modular book ${slug}`);
  ok(fs.existsSync(path.join(PUB, 'pt', 'books', slug, 'index.html')), `PT HTML missing for modular book ${slug}`);
  ok(fs.existsSync(path.join(PUB, 'books', `${slug}.md`)), `EN Markdown missing for modular book ${slug}`);
  ok(fs.existsSync(path.join(PUB, 'pt', 'books', `${slug}.md`)), `PT Markdown missing for modular book ${slug}`);
  for (const chEntry of entry.extractedChapters || []) {
    ok(fs.existsSync(path.join(PUB, 'books', slug, chEntry.slug, 'index.html')), `EN HTML missing for ${slug}/${chEntry.slug}`);
    ok(fs.existsSync(path.join(PUB, 'pt', 'books', slug, chEntry.slug, 'index.html')), `PT HTML missing for ${slug}/${chEntry.slug}`);
    ok(fs.existsSync(path.join(PUB, 'books', slug, `${chEntry.slug}.md`)), `EN MD missing for ${slug}/${chEntry.slug}`);
    ok(fs.existsSync(path.join(PUB, 'pt', 'books', slug, `${chEntry.slug}.md`)), `PT MD missing for ${slug}/${chEntry.slug}`);
    for (const d of chEntry.diagramsAndVisuals || []) {
      const svgOut = path.join(PUB, 'media', 'figures', slug, `${d.id}.svg`);
      ok(fs.existsSync(svgOut) && fs.statSync(svgOut).size > 200, `Figure SVG missing/tiny: ${svgOut}`);
    }
  }
}
ok((brain.crossBookMap?.clusters || []).length >= 5, 'Expected >=5 cross-book concept clusters');

for (const ex of brain.explainers) {
  const mp4 = path.join(PUB, ex.video.replace(/^\//, ''));
  const png = path.join(PUB, ex.poster.replace(/^\//, ''));
  ok(fs.existsSync(mp4) && fs.statSync(mp4).size > 20000, `HyperFrames MP4 missing/tiny: ${mp4}`);
  ok(fs.existsSync(png) && fs.statSync(png).size > 5000, `HyperFrames poster missing/tiny: ${png}`);
}

// 2. Verify all core routes in EN + PT
for (const r of ['index.html', 'articles/index.html', 'concepts/index.html', 'skills/index.html', 'workbench/index.html']) {
  ok(fs.existsSync(path.join(PUB, r)), `EN route missing: ${r}`);
  ok(fs.existsSync(path.join(PUB, 'pt', r)), `PT route missing: pt/${r}`);
}

// 2b. Verify all extracted 2026 articles in EN + PT (HTML + Markdown)
ok(brain.articles.length >= 1, `Expected >=1 verified 2026 article, got ${brain.articles.length}`);
for (const entry of brain.articles) {
  const slug = entry.article.id;
  ok(fs.existsSync(path.join(PUB, 'articles', slug, 'index.html')), `EN HTML missing for article ${slug}`);
  ok(fs.existsSync(path.join(PUB, 'pt', 'articles', slug, 'index.html')), `PT HTML missing for article ${slug}`);
  ok(fs.existsSync(path.join(PUB, 'articles', `${slug}.md`)), `EN Markdown missing for article ${slug}`);
  ok(fs.existsSync(path.join(PUB, 'pt', 'articles', `${slug}.md`)), `PT Markdown missing for article ${slug}`);
  ok((entry.verification?.testScore || 0) >= 9, `Article ${slug} failed >=9/10 verification gate`);
}

// 3. Verify all LLM-native endpoints & agentskills.io contracts
for (const f of ['llms.txt', 'llms-full.txt', 'articles.md', 'pt/articles.md', 'concepts.md', 'pt/concepts.md', 'search-index.json', 'knowledge/brain.json', 'skills/manifest.json']) {
  const fp = path.join(PUB, f);
  ok(fs.existsSync(fp) && fs.statSync(fp).size > 200, `LLM artifact missing/empty: ${f}`);
}

const manifest = JSON.parse(fs.readFileSync(path.join(PUB, 'skills', 'manifest.json'), 'utf8'));
ok(manifest.count === brain.allSkills.length && manifest.count >= 40, `Expected >=40 Agent Skills, got ${manifest.count}`);
for (const sk of manifest.skills) {
  const smd = path.join(PUB, 'skills', sk.name, 'SKILL.md');
  const refName = sk.sourceType === 'article' ? 'article.md' : 'chapter.md';
  const cref = path.join(PUB, 'skills', sk.name, 'references', refName);
  ok(fs.existsSync(smd), `SKILL.md missing for ${sk.name}`);
  ok(fs.existsSync(cref), `references/${refName} missing for ${sk.name}`);
  const raw = fs.readFileSync(smd, 'utf8');
  ok(raw.startsWith('---\nname: ' + sk.name), `SKILL.md invalid frontmatter for ${sk.name}`);
  ok(raw.includes('## Workflow checklist') && raw.includes('## Gotchas'), `SKILL.md missing sections for ${sk.name}`);
  ok(fs.existsSync(path.join(PUB, 'skills', sk.name, 'index.html')), `EN skill page missing for ${sk.name}`);
  ok(fs.existsSync(path.join(PUB, 'pt', 'skills', sk.name, 'index.html')), `PT skill page missing for ${sk.name}`);
}

// 4. Verify search-index.json & internal link integrity
const searchIdx = JSON.parse(fs.readFileSync(path.join(PUB, 'search-index.json'), 'utf8'));
ok(searchIdx.length >= brain.stats.books + brain.stats.chapters + brain.stats.skills, `Search index too small: ${searchIdx.length}`);

// Walk every generated HTML file and check:
// - valid lang attribute
// - hreflang alternates & markdown alternate
// - zero broken local hrefs
// - zero European Portuguese leaks ("caraterísticas", "ficheiros", "equipa") on PT pages
function walkHtml(dir, acc = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkHtml(full, acc);
    else if (ent.name.endsWith('.html')) acc.push(full);
  }
  return acc;
}

const htmlFiles = walkHtml(PUB);
const euPtPattern = /\b(?:caraterísticas?|ficheiros?|(?:a|da|na|pela|uma)\s+equipa|equipas|arquitectos?|arquitectónicas?)\b/i;

for (const hf of htmlFiles) {
  const rel = path.relative(PUB, hf);
  const isPt = rel.startsWith('pt' + path.sep);
  const html = fs.readFileSync(hf, 'utf8');

  ok(html.includes(isPt ? '<html lang="pt-BR">' : '<html lang="en">'), `Wrong html lang in ${rel}`);
  ok(html.includes('type="text/markdown"'), `Missing markdown alternate link in ${rel}`);
  ok(html.includes('hreflang="pt-BR"') && html.includes('hreflang="en"'), `Missing hreflang in ${rel}`);

  if (isPt) {
    const m = html.match(euPtPattern);
    ok(!m, `European Portuguese slip "${m?.[0]}" found in ${rel}`);
  }

  // Check local absolute hrefs resolve to files in public/
  const hrefs = [...html.matchAll(/href="(\/[^"#?]*)"/g)].map(m => m[1]);
  for (const href of hrefs) {
    const clean = href.replace(/^\//, '');
    const exists =
      fs.existsSync(path.join(PUB, clean)) ||
      fs.existsSync(path.join(PUB, clean, 'index.html')) ||
      fs.existsSync(path.join(PUB, clean + '.html'));
    ok(exists, `Broken internal link "${href}" in ${rel}`);
  }
}

console.log(
  `ALL TESTS PASSED (${checks} assertions across ${htmlFiles.length} HTML pages, ` +
  `${brain.stats.chapters} chapters, ${brain.stats.sections} sections, ` +
  `${brain.stats.diagrams} inspected diagrams, ${brain.stats.skills} Agent Skills, and ${brain.explainers.length} HyperFrames explainers).`
);
