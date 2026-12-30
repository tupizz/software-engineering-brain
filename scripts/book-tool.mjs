// Helper CLI for inspecting extracted book pages, outlines, chapters, and figure pages.
// Usage:
//   node scripts/book-tool.mjs outline <slug>
//   node scripts/book-tool.mjs pages <slug> <startPage> <endPage>
//   node scripts/book-tool.mjs search <slug> <pattern>
//   node scripts/book-tool.mjs figures <slug>
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const [cmd, slug, arg1, arg2] = process.argv.slice(2);

if (!cmd || !slug) {
  console.error('Usage: node scripts/book-tool.mjs <outline|pages|search|figures> <slug> [args...]');
  process.exit(1);
}

const dir = path.join(ROOT, 'sources', 'extracted', slug);
if (!fs.existsSync(dir)) {
  console.error(`Extracted folder not found for slug "${slug}": ${dir}`);
  process.exit(1);
}

if (cmd === 'outline') {
  const outline = JSON.parse(fs.readFileSync(path.join(dir, 'outline.json'), 'utf8'));
  console.log(`BOOK: ${outline.title} | Author: ${outline.author} | Pages: ${outline.totalPages}`);
  console.log(`Significant raster images: ${outline.significantRasterImages} across ${outline.pagesWithRasterImages.length} pages`);
  console.log(`Figures detected: ${outline.figureCaptionCount} | Tables detected: ${outline.tableCaptionCount}`);
  console.log('\n--- CHAPTER HITS ---');
  for (const h of outline.chapterHits.slice(0, 120)) {
    console.log(`p.${h.page}: ${h.line}${h.nextLine ? ' | ' + h.nextLine : ''}`);
  }
} else if (cmd === 'figures') {
  const outline = JSON.parse(fs.readFileSync(path.join(dir, 'outline.json'), 'utf8'));
  console.log(`=== FIGURES (${outline.figures.length}) ===`);
  for (const f of outline.figures) {
    console.log(`p.${f.page}: ${f.caption}`);
  }
  console.log(`\n=== TABLES (${outline.tables.length}) ===`);
  for (const t of outline.tables) {
    console.log(`p.${t.page}: ${t.caption}`);
  }
  console.log(`\n=== PAGES WITH LARGE RASTER IMAGES (${outline.pagesWithRasterImages.length}) ===`);
  console.log(outline.pagesWithRasterImages.join(', '));
} else if (cmd === 'pages') {
  const start = Math.max(1, Number(arg1 || 1));
  const end = Math.max(start, Number(arg2 || start));
  const pages = JSON.parse(fs.readFileSync(path.join(dir, 'pages.json'), 'utf8'));
  for (const p of pages) {
    if (p.page >= start && p.page <= end) {
      console.log(`\n===== PAGE ${p.page} =====\n${p.text.trimEnd()}`);
    }
  }
} else if (cmd === 'search') {
  const re = new RegExp(arg1 || '', 'i');
  const pages = JSON.parse(fs.readFileSync(path.join(dir, 'pages.json'), 'utf8'));
  let hits = 0;
  for (const p of pages) {
    const lines = p.text.split('\n');
    for (const line of lines) {
      if (re.test(line)) {
        console.log(`p.${p.page}: ${line.trim()}`);
        hits++;
        if (hits >= 150) {
          console.log('... truncated at 150 hits');
          process.exit(0);
        }
      }
    }
  }
  console.log(`Total hits: ${hits}`);
} else {
  console.error(`Unknown command: ${cmd}`);
  process.exit(1);
}
