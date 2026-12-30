// Merges modular extraction files from knowledge/books/<slug>/ into knowledge/books/<slug>.json
// Expected directory layout:
//   knowledge/books/<slug>/meta.json      -> { book: { ... } }
//   knowledge/books/<slug>/part-*.json    -> { chapters: [ ... ] } (sorted lexically)
//   knowledge/books/<slug>/skills.json    -> { skills: [ ... ] }
// Usage: node scripts/merge-book.mjs <slug>
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const slug = process.argv[2];
if (!slug) {
  console.error('Usage: node scripts/merge-book.mjs <slug>');
  process.exit(1);
}

const partDir = path.join(ROOT, 'knowledge', 'books', slug);
if (!fs.existsSync(partDir)) {
  console.error(`Directory not found: ${partDir}`);
  process.exit(1);
}

const readJson = p => JSON.parse(fs.readFileSync(p, 'utf8'));

const metaRaw = readJson(path.join(partDir, 'meta.json'));
const book = metaRaw.book || metaRaw;

const partFiles = fs
  .readdirSync(partDir)
  .filter(f => f.startsWith('part-') && f.endsWith('.json'))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

if (!partFiles.length) {
  console.error(`No part-*.json files found in ${partDir}`);
  process.exit(1);
}

const chapters = [];
for (const pf of partFiles) {
  const chunk = readJson(path.join(partDir, pf));
  const list = Array.isArray(chunk) ? chunk : chunk.chapters;
  if (!Array.isArray(list)) {
    console.error(`Invalid chapters array in ${pf}`);
    process.exit(1);
  }
  chapters.push(...list);
}
chapters.sort((a, b) => Number(a.num) - Number(b.num));

const skillsRaw = readJson(path.join(partDir, 'skills.json'));
const skills = Array.isArray(skillsRaw) ? skillsRaw : skillsRaw.skills;

const merged = {
  schemaVersion: '1.0.0',
  book,
  chapters,
  skills,
};

const outFile = path.join(ROOT, 'knowledge', 'books', `${slug}.json`);
fs.writeFileSync(outFile, JSON.stringify(merged, null, 2) + '\n', 'utf8');
console.log(`Merged ${slug}: ${chapters.length} chapters (${partFiles.length} part files), ${skills.length} skills -> ${outFile}`);
