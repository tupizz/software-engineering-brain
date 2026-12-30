// Extracts page-indexed text, embedded image manifests, figure/table captions,
// and chapter/section outlines from all 6 PDFs in sources/pdfs/ into sources/extracted/.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const PDF_DIR = path.join(ROOT, 'sources', 'pdfs');
const OUT_DIR = path.join(ROOT, 'sources', 'extracted');

const BOOKS = [
  { slug: 'arch-hard-parts', file: 'arch-hard-parts.pdf' },
  { slug: 'ai-engineering', file: 'ai-engineering.pdf' },
  { slug: 'fundamentos-arq', file: 'fundamentos-arq.pdf' },
  { slug: 'philosophy-design', file: 'philosophy-design.pdf' },
  { slug: 'pragmatic-programmer', file: 'pragmatic-programmer.pdf' },
  { slug: 'legacy-code', file: 'legacy-code.pdf' },
];

fs.mkdirSync(OUT_DIR, { recursive: true });

for (const { slug, file } of BOOKS) {
  const pdfPath = path.join(PDF_DIR, file);
  const outBookDir = path.join(OUT_DIR, slug);
  fs.mkdirSync(outBookDir, { recursive: true });

  console.log(`\n=== Extracting ${slug} (${file}) ===`);

  // 1. Metadata via pdfinfo
  const infoRaw = execFileSync('pdfinfo', [pdfPath], { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
  const meta = {};
  for (const line of infoRaw.split('\n')) {
    const idx = line.indexOf(':');
    if (idx > 0) meta[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
  const totalPages = Number(meta.Pages || 0);

  // 2. Full text with page breaks (\f) via pdftotext
  const rawText = execFileSync('pdftotext', ['-layout', pdfPath, '-'], {
    encoding: 'utf8',
    maxBuffer: 120 * 1024 * 1024,
  });
  const rawPages = rawText.split('\f');
  if (rawPages.length > totalPages && rawPages[rawPages.length - 1].trim() === '') {
    rawPages.pop();
  }

  const pages = rawPages.map((text, idx) => ({
    page: idx + 1,
    chars: text.length,
    text,
  }));

  // 3. Embedded images via pdfimages -list
  let imagePages = {};
  let imageCount = 0;
  try {
    const imgRaw = execFileSync('pdfimages', ['-list', pdfPath], {
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024,
    });
    const lines = imgRaw.split('\n').slice(2).filter(l => l.trim());
    for (const line of lines) {
      const parts = line.trim().split(/\s+/);
      const pg = Number(parts[0]);
      const w = Number(parts[3]);
      const h = Number(parts[4]);
      if (!Number.isNaN(pg) && w >= 80 && h >= 80) {
        imageCount++;
        (imagePages[pg] ||= []).push({ width: w, height: h, type: parts[2] });
      }
    }
  } catch (err) {
    console.warn(`  pdfimages warning for ${slug}: ${err.message}`);
  }

  // 4. Scan figures, tables, chapters, tips, red flags across pages
  const figures = [];
  const tables = [];
  const chapterHits = [];

  const figRe = /^\s*(?:Figure|Figura|Fig\.?)\s+([A-Za-z0-9]+[-.–][A-Za-z0-9]+|\d+)[:.\s–-]*(.*)$/i;
  const tabRe = /^\s*(?:Table|Tabela)\s+([A-Za-z0-9]+[-.–][A-Za-z0-9]+|\d+)[:.\s–-]*(.*)$/i;
  const chRe = /^\s*(?:CHAPTER|CAP[ÍI]TULO|Part|Parte)\s+([IVX0-9]+)\b(.*)$/i;

  for (const p of pages) {
    const lines = p.text.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const fm = line.match(figRe);
      if (fm && line.length < 220) {
        figures.push({ page: p.page, ref: fm[1], caption: `${fm[1]} ${fm[2]}`.trim() });
      }
      const tm = line.match(tabRe);
      if (tm && line.length < 220) {
        tables.push({ page: p.page, ref: tm[1], caption: `${tm[1]} ${tm[2]}`.trim() });
      }
      const cm = line.match(chRe);
      if (cm && line.length < 140) {
        const nextLine = (lines[i + 1] || '').trim();
        chapterHits.push({ page: p.page, line, nextLine });
      }
    }
  }

  // 5. Write outputs
  // Compact page-delimited plain text (easy for agents to slice/read by line or page)
  const fullTxt = pages
    .map(p => `===== PAGE ${p.page} =====\n${p.text.trimEnd()}`)
    .join('\n\n');
  fs.writeFileSync(path.join(outBookDir, 'full.txt'), fullTxt, 'utf8');

  // TOC sample (first 25 pages)
  const tocTxt = pages
    .slice(0, 28)
    .map(p => `===== PAGE ${p.page} =====\n${p.text.trimEnd()}`)
    .join('\n\n');
  fs.writeFileSync(path.join(outBookDir, 'toc-pages.txt'), tocTxt, 'utf8');

  // JSON index (pages.json for fast Python/Node chapter chunking + outline.json)
  fs.writeFileSync(path.join(outBookDir, 'pages.json'), JSON.stringify(pages), 'utf8');

  const outline = {
    slug,
    pdfPath,
    title: meta.Title || slug,
    author: meta.Author || '',
    totalPages,
    significantRasterImages: imageCount,
    pagesWithRasterImages: Object.keys(imagePages).map(Number).sort((a, b) => a - b),
    imagePages,
    figureCaptionCount: figures.length,
    figures,
    tableCaptionCount: tables.length,
    tables,
    chapterHits,
  };
  fs.writeFileSync(path.join(outBookDir, 'outline.json'), JSON.stringify(outline, null, 2), 'utf8');

  console.log(
    `  Pages: ${totalPages} | Raster imgs (>=80px): ${imageCount} across ${Object.keys(imagePages).length} pages | Figure captions: ${figures.length} | Table captions: ${tables.length} | Chapter hits: ${chapterHits.length}`
  );
}

console.log('\nAll 6 books extracted successfully into sources/extracted/.');
