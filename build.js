// Static site generator for Software Engineering Brain.
// Builds full English site in public/, full Brazilian Portuguese site in public/pt/,
// plus all LLM-native mirrors (llms.txt, llms-full.txt, *.md, skills/manifest.json, SKILL.md, search-index.json).
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, loadBrain } from './src/synthesis.js';
import { generateAllLLMFiles } from './src/render-llm.js';
import {
  layout,
  renderBookPage,
  renderConceptsPage,
  renderHomePage,
  renderSkillDetailPage,
  renderSkillsHubPage,
  renderWorkbenchPage,
} from './src/render-pages.js';
import {
  renderArticleDetailPage,
  renderArticlesHubPage,
} from './src/render-articles.js';
import {
  renderModularBookPage,
  renderModularChapterPage,
} from './src/render-dlwp3.js';

const PUBLIC_DIR = path.join(ROOT, 'public');
fs.mkdirSync(PUBLIC_DIR, { recursive: true });

function writeHtml(relPath, html) {
  const full = path.join(PUBLIC_DIR, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, html, 'utf8');
}

const brain = loadBrain();

// 1. Copy static frontend assets into public/
for (const file of ['styles.css', 'theme.js', 'client.js', 'palette.js', 'workbench-app.js']) {
  fs.copyFileSync(path.join(ROOT, 'src', file), path.join(PUBLIC_DIR, file));
}

// 1b. Copy original vector SVG figures for modular & deepened books into public/media/figures/<bookId>/
for (const entry of [...brain.books, ...(brain.modularBooks || [])]) {
  const srcFigDir = path.join(ROOT, 'knowledge', 'books', entry.book.id, 'figures');
  if (!fs.existsSync(srcFigDir)) continue;
  const dstFigDir = path.join(PUBLIC_DIR, 'media', 'figures', entry.book.id);
  fs.mkdirSync(dstFigDir, { recursive: true });
  for (const f of fs.readdirSync(srcFigDir).filter(x => x.endsWith('.svg'))) {
    fs.copyFileSync(path.join(srcFigDir, f), path.join(dstFigDir, f));
  }
}

// 2. Generate all LLM & agentskills.io files first (returns raw SKILL.md map for HTML skill pages)
const { rawSkillsMap, searchCount } = generateAllLLMFiles(PUBLIC_DIR, brain);

// 3. Build both languages (EN in public/, PT-BR in public/pt/)
for (const lang of ['en', 'pt']) {
  const prefix = lang === 'pt' ? 'pt/' : '';

  writeHtml(`${prefix}index.html`, renderHomePage(brain, lang));
  writeHtml(`${prefix}articles/index.html`, renderArticlesHubPage(brain, lang, layout));
  writeHtml(`${prefix}concepts/index.html`, renderConceptsPage(brain, lang));
  writeHtml(`${prefix}skills/index.html`, renderSkillsHubPage(brain, lang));
  writeHtml(`${prefix}workbench/index.html`, renderWorkbenchPage(brain, lang));

  for (const entry of brain.books) {
    writeHtml(`${prefix}books/${entry.book.id}/index.html`, renderBookPage(brain, entry, lang));
    for (const chEntry of entry.extractedChapters || []) {
      writeHtml(
        `${prefix}books/${entry.book.id}/${chEntry.slug}/index.html`,
        renderModularChapterPage(brain, entry, chEntry, lang, layout)
      );
    }
  }

  for (const entry of brain.modularBooks || []) {
    writeHtml(`${prefix}books/${entry.book.id}/index.html`, renderModularBookPage(brain, entry, lang, layout));
    for (const chEntry of entry.extractedChapters || []) {
      writeHtml(
        `${prefix}books/${entry.book.id}/${chEntry.slug}/index.html`,
        renderModularChapterPage(brain, entry, chEntry, lang, layout)
      );
    }
  }

  for (const entry of brain.articles || []) {
    writeHtml(
      `${prefix}articles/${entry.article.id}/index.html`,
      renderArticleDetailPage(brain, entry, lang, layout)
    );
  }

  for (const sk of brain.allSkills) {
    writeHtml(
      `${prefix}skills/${sk.name}/index.html`,
      renderSkillDetailPage(brain, sk, rawSkillsMap[sk.name], lang)
    );
  }
}

// Clean Vercel static configuration
fs.writeFileSync(
  path.join(ROOT, 'vercel.json'),
  JSON.stringify(
    {
      framework: null,
      installCommand: '',
      buildCommand: 'node build.js',
      outputDirectory: 'public',
      cleanUrls: true,
      trailingSlash: false,
      headers: [
        {
          source: '/(.*)\\.md',
          headers: [{ key: 'Content-Type', value: 'text/markdown; charset=utf-8' }],
        },
        {
          source: '/skills/(.*)/SKILL.md',
          headers: [{ key: 'Content-Type', value: 'text/markdown; charset=utf-8' }],
        },
      ],
    },
    null,
    2
  ) + '\n',
  'utf8'
);

console.log(
  `Built Software Engineering Brain (EN + PT-BR): ` +
  `${brain.stats.books} books (${brain.stats.chapters} ch.), ` +
  `${brain.stats.articles}/${brain.stats.articlesPlanned} 2026 articles (${brain.stats.articleSections} sec.), ` +
  `${brain.stats.diagrams + brain.stats.articleDiagrams} inspected diagrams, ` +
  `${brain.stats.skills} Agent Skills, ${searchCount} search index entries.`
);
