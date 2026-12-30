// Strict schema and completeness validator for knowledge/books/*.json
// Usage: node scripts/validate-knowledge.mjs [slug]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const BOOKS_DIR = path.join(ROOT, 'knowledge', 'books');

const VALID_PILLARS = new Set(['architecture', 'ai-engineering', 'design-craft', 'legacy-evolution']);
const VALID_DOMAINS = new Set([
  'architecture-foundations',
  'distributed-systems',
  'ai-engineering',
  'software-design',
  'pragmatic-craft',
  'legacy-evolution',
]);

const expectedMinChapters = {
  'arch-hard-parts': 15,
  'ai-engineering': 10,
  'fundamentos-arq': 27,
  'philosophy-design': 21,
  'pragmatic-programmer': 9,
  'legacy-code': 25,
};

const targetSlug = process.argv[2];
const files = fs
  .readdirSync(BOOKS_DIR)
  .filter(f => f.endsWith('.json') && (!targetSlug || f === `${targetSlug}.json`))
  .sort();

if (!files.length) {
  console.error('No book JSON files found in knowledge/books/');
  process.exit(1);
}

let totalErrors = 0;
let totalWarnings = 0;

function err(file, msg) {
  console.error(`  [ERROR] ${file}: ${msg}`);
  totalErrors++;
}
function warn(file, msg) {
  console.warn(`  [WARN]  ${file}: ${msg}`);
  totalWarnings++;
}

function checkBi(file, obj, label, minLen = 8) {
  if (!obj || typeof obj !== 'object') {
    err(file, `${label} missing or not an object`);
    return;
  }
  for (const lang of ['en', 'pt']) {
    if (typeof obj[lang] !== 'string' || obj[lang].trim().length < minLen) {
      err(file, `${label}.${lang} missing or too short (<${minLen} chars)`);
    }
  }
}

function checkBiArray(file, obj, label, minItems = 1) {
  if (!obj || typeof obj !== 'object') {
    err(file, `${label} missing or not an object`);
    return;
  }
  for (const lang of ['en', 'pt']) {
    if (!Array.isArray(obj[lang]) || obj[lang].length < minItems) {
      err(file, `${label}.${lang} must be array with >=${minItems} items`);
    } else if (obj[lang].some(x => typeof x !== 'string' || !x.trim())) {
      err(file, `${label}.${lang} has empty string element`);
    }
  }
  if (Array.isArray(obj.en) && Array.isArray(obj.pt) && obj.en.length !== obj.pt.length) {
    warn(file, `${label} length mismatch en=${obj.en.length} vs pt=${obj.pt.length}`);
  }
}

const globalSkillNames = new Set();

for (const file of files) {
  const fullPath = path.join(BOOKS_DIR, file);
  let data;
  try {
    data = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  } catch (e) {
    err(file, `Invalid JSON: ${e.message}`);
    continue;
  }

  const slug = file.replace(/\.json$/, '');
  const b = data.book;
  if (!b) {
    err(file, 'Missing top-level book object');
    continue;
  }
  if (b.id !== slug) err(file, `book.id "${b.id}" !== filename slug "${slug}"`);
  if (!VALID_PILLARS.has(b.pillar)) err(file, `Invalid book.pillar "${b.pillar}"`);
  checkBi(file, b.title, 'book.title', 3);
  checkBi(file, b.subtitle, 'book.subtitle', 10);
  checkBi(file, b.edition, 'book.edition', 5);
  checkBi(file, b.thesis, 'book.thesis', 60);
  checkBi(file, b.structureOverview, 'book.structureOverview', 40);
  checkBi(file, b.howToExplain?.forHumans, 'book.howToExplain.forHumans', 40);
  checkBi(file, b.howToExplain?.forLLMs, 'book.howToExplain.forLLMs', 40);

  if (!Array.isArray(b.parts) || b.parts.length < 1) err(file, 'book.parts must be non-empty');
  const partIds = new Set((b.parts || []).map(p => p.id));
  for (const p of b.parts || []) {
    checkBi(file, p.title, `book.parts[${p.id}].title`, 3);
    checkBi(file, p.summary, `book.parts[${p.id}].summary`, 20);
  }

  if (!Array.isArray(b.corePrinciples) || b.corePrinciples.length < 6) {
    err(file, `book.corePrinciples should have >=6 enduring principles (found ${(b.corePrinciples || []).length})`);
  }

  const chapters = data.chapters || [];
  const minCh = expectedMinChapters[slug] || 6;
  if (chapters.length < minCh) {
    err(file, `Expected at least ${minCh} chapters for ${slug}, found ${chapters.length}`);
  }

  const chapterIds = new Set();
  let totalSections = 0;
  let totalDiagrams = 0;
  let totalExamples = 0;
  let totalTables = 0;

  for (const ch of chapters) {
    if (!ch.id || !/^[a-z0-9-]+$/.test(ch.id)) err(file, `Invalid chapter id "${ch.id}"`);
    if (chapterIds.has(ch.id)) err(file, `Duplicate chapter id "${ch.id}"`);
    chapterIds.add(ch.id);

    if (!partIds.has(ch.partId)) err(file, `Chapter ${ch.id} references unknown partId "${ch.partId}"`);
    if (!ch.pages) err(file, `Chapter ${ch.id} missing pages`);
    checkBi(file, ch.focus, `ch[${ch.id}].focus`, 2);
    checkBi(file, ch.title, `ch[${ch.id}].title`, 3);
    checkBi(file, ch.coreIdea, `ch[${ch.id}].coreIdea`, 30);

    if (!Array.isArray(ch.sections) || ch.sections.length < 2) {
      err(file, `ch[${ch.id}].sections must have >=2 sections (found ${(ch.sections || []).length})`);
    } else {
      totalSections += ch.sections.length;
      for (const s of ch.sections) {
        checkBi(file, s.title, `ch[${ch.id}].sections[${s.num}].title`, 2);
        checkBi(file, s.summary, `ch[${ch.id}].sections[${s.num}].summary`, 25);
        checkBiArray(file, s.keyTakeaways, `ch[${ch.id}].sections[${s.num}].keyTakeaways`, 1);
      }
    }

    checkBiArray(file, ch.theory, `ch[${ch.id}].theory`, 2);

    if (!Array.isArray(ch.principles) || ch.principles.length < 1) {
      err(file, `ch[${ch.id}].principles must have >=1 principle`);
    } else {
      for (const pr of ch.principles) {
        checkBi(file, pr.name, `ch[${ch.id}].principles.name`, 3);
        checkBi(file, pr.rule, `ch[${ch.id}].principles.rule`, 15);
        checkBi(file, pr.rationale, `ch[${ch.id}].principles.rationale`, 15);
      }
    }

    if (Array.isArray(ch.diagramsAndVisuals)) {
      totalDiagrams += ch.diagramsAndVisuals.length;
      for (const d of ch.diagramsAndVisuals) {
        checkBi(file, d.title, `ch[${ch.id}].diagram.title`, 3);
        checkBi(file, d.whatItShows, `ch[${ch.id}].diagram.whatItShows`, 20);
        checkBi(file, d.keyInsight, `ch[${ch.id}].diagram.keyInsight`, 15);
        if (!d.asciiDiagram || d.asciiDiagram.trim().length < 20) {
          warn(file, `ch[${ch.id}].diagram "${d.figRef}" missing/short asciiDiagram`);
        }
      }
    }

    if (!Array.isArray(ch.practicalExamples) || ch.practicalExamples.length < 1) {
      err(file, `ch[${ch.id}].practicalExamples must have >=1 worked example`);
    } else {
      totalExamples += ch.practicalExamples.length;
      for (const ex of ch.practicalExamples) {
        checkBi(file, ex.title, `ch[${ch.id}].example.title`, 3);
        checkBi(file, ex.scenario, `ch[${ch.id}].example.scenario`, 20);
        checkBi(file, ex.implementation, `ch[${ch.id}].example.implementation`, 20);
        checkBi(file, ex.outcome, `ch[${ch.id}].example.outcome`, 15);
        if (!ex.codeOrBlueprint || ex.codeOrBlueprint.trim().length < 20) {
          warn(file, `ch[${ch.id}].example "${ex.title?.en}" missing/short codeOrBlueprint`);
        }
      }
    }

    checkBiArray(file, ch.howToApply?.steps, `ch[${ch.id}].howToApply.steps`, 3);
    checkBi(file, ch.howToApply?.whereToUse, `ch[${ch.id}].howToApply.whereToUse`, 15);
    checkBi(file, ch.howToApply?.whenToAvoid, `ch[${ch.id}].howToApply.whenToAvoid`, 15);
    checkBi(file, ch.howToApply?.verificationCheck, `ch[${ch.id}].howToApply.verificationCheck`, 15);

    if (!Array.isArray(ch.tradeOffs) || ch.tradeOffs.length < 2) {
      err(file, `ch[${ch.id}].tradeOffs must have >=2 trade-off decisions`);
    } else {
      for (const tr of ch.tradeOffs) {
        checkBi(file, tr.decision, `ch[${ch.id}].tradeOff.decision`, 8);
        checkBi(file, tr.analysis, `ch[${ch.id}].tradeOff.analysis`, 20);
      }
    }

    if (ch.comparisonTable) {
      totalTables++;
      checkBi(file, ch.comparisonTable.title, `ch[${ch.id}].comparisonTable.title`, 4);
      checkBiArray(file, ch.comparisonTable.columns, `ch[${ch.id}].comparisonTable.columns`, 2);
      if (!Array.isArray(ch.comparisonTable.rows) || ch.comparisonTable.rows.length < 2) {
        err(file, `ch[${ch.id}].comparisonTable.rows must have >=2 rows`);
      }
    }

    checkBiArray(file, ch.antiPatterns, `ch[${ch.id}].antiPatterns`, 2);

    if (!Array.isArray(ch.bigPictureConnections) || ch.bigPictureConnections.length < 1) {
      err(file, `ch[${ch.id}].bigPictureConnections must have >=1 cross-book/system connection`);
    } else {
      for (const c of ch.bigPictureConnections) {
        checkBi(file, c.relationship, `ch[${ch.id}].connection.relationship`, 15);
      }
    }

    if (typeof ch.searchTerms !== 'string' || ch.searchTerms.trim().length < 20) {
      err(file, `ch[${ch.id}].searchTerms missing or too short`);
    }
  }

  if (totalDiagrams < 5) warn(file, `Only ${totalDiagrams} inspected diagrams/visuals across entire book (aim for >=8)`);
  if (totalTables < 3) warn(file, `Only ${totalTables} comparison tables across entire book (aim for >=4)`);

  const skills = data.skills || [];
  if (skills.length < 5) err(file, `Expected >=5 Agent Skills for ${slug}, found ${skills.length}`);
  for (const s of skills) {
    if (!s.name || !/^[a-z0-9-]+$/.test(s.name) || s.name.length > 64) {
      err(file, `Invalid skill name "${s.name}"`);
    }
    if (globalSkillNames.has(s.name)) err(file, `Duplicate skill name across books: "${s.name}"`);
    globalSkillNames.add(s.name);
    if (!VALID_DOMAINS.has(s.domain)) err(file, `Invalid skill domain "${s.domain}" on ${s.name}`);
    if (!Array.isArray(s.chapterIds) || !s.chapterIds.length) {
      err(file, `Skill ${s.name} missing chapterIds`);
    } else {
      for (const cid of s.chapterIds) {
        if (!chapterIds.has(cid)) err(file, `Skill ${s.name} references unknown chapterId "${cid}"`);
      }
    }
    checkBi(file, s.title, `skill[${s.name}].title`, 4);
    if (typeof s.description !== 'string' || s.description.length < 30 || s.description.length > 1024) {
      err(file, `skill[${s.name}].description invalid length`);
    }
    if (typeof s.descriptionPt !== 'string' || s.descriptionPt.length < 30) {
      err(file, `skill[${s.name}].descriptionPt missing or too short`);
    }
    if (typeof s.defaultRule !== 'string' || s.defaultRule.length < 25) err(file, `skill[${s.name}].defaultRule too short`);
    if (typeof s.defaultRulePt !== 'string' || s.defaultRulePt.length < 25) err(file, `skill[${s.name}].defaultRulePt too short`);
    checkBiArray(file, s.checklist, `skill[${s.name}].checklist`, 4);
    if (typeof s.blueprint !== 'string' || s.blueprint.trim().length < 25) err(file, `skill[${s.name}].blueprint missing/short`);
    checkBiArray(file, s.gotchas, `skill[${s.name}].gotchas`, 4);
    checkBi(file, s.validation, `skill[${s.name}].validation`, 20);
    checkBi(file, s.aiEraTip, `skill[${s.name}].aiEraTip`, 25);
  }

  console.log(
    `✓ ${slug}: ${chapters.length} chapters | ${totalSections} sections | ${totalDiagrams} diagrams | ${totalExamples} examples | ${totalTables} tables | ${skills.length} skills`
  );
}

console.log(`\nValidation summary: ${totalErrors} error(s), ${totalWarnings} warning(s).`);
if (totalErrors > 0) process.exit(1);
