// Strict schema and completeness validator for knowledge/books/*.json AND knowledge/articles/2026/*.json
// Usage: node scripts/validate-knowledge.mjs [slug]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const BOOKS_DIR = path.join(ROOT, 'knowledge', 'books');
const ARTICLES_DIR = path.join(ROOT, 'knowledge', 'articles', '2026');

const VALID_PILLARS = new Set(['architecture', 'ai-engineering', 'design-craft', 'legacy-evolution']);
const VALID_TRACKS = new Set([
  'ai-native-se',
  'applied-ai-evals',
  'performance-engineering',
  'systems-reliability',
  'engineering-practice',
]);
const VALID_DOMAINS = new Set([
  'architecture-foundations',
  'distributed-systems',
  'ai-engineering',
  'software-design',
  'pragmatic-craft',
  'legacy-evolution',
  'ai-native-engineering',
  'applied-ai-evals',
  'performance-engineering',
  'systems-reliability',
  'engineering-practice',
]);
const VALID_LEDGER_STATUSES = new Set(['extracted', 'merged', 'skipped']);
const VALID_BOOK_LEDGER_KINDS = new Set([
  'section',
  'subsection',
  'subheading',
  'figure',
  'table',
  'code-listing',
  'concept',
]);
const VALID_STANCES = new Set(['confirms', 'updates', 'contradicts']);
const EU_PT_PATTERN = /\b(?:caraterísticas?|ficheiros?|(?:a|da|na|pela|uma)\s+equipa|equipas|arquitectos?|arquitectónicas?)\b/i;

const expectedMinChapters = {
  'arch-hard-parts': 15,
  'ai-engineering': 10,
  'fundamentos-arq': 27,
  'philosophy-design': 21,
  'pragmatic-programmer': 9,
  'legacy-code': 25,
};

const isCliEntry = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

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

function runCli() {
  totalErrors = 0;
  totalWarnings = 0;
  const targetSlug = process.argv[2];
  const bookFiles = fs
    .readdirSync(BOOKS_DIR)
    .filter(f => f.endsWith('.json') && (!targetSlug || f === `${targetSlug}.json`))
    .sort();

const globalSkillNames = new Set();
const allBookChapters = {};

// Build lookup of all book chapter IDs first (for cross-book article link validation)
for (const bf of fs.readdirSync(BOOKS_DIR).filter(f => f.endsWith('.json'))) {
  try {
    const bd = JSON.parse(fs.readFileSync(path.join(BOOKS_DIR, bf), 'utf8'));
    allBookChapters[bf.replace(/\.json$/, '')] = new Set((bd.chapters || []).map(c => c.id));
  } catch (_) {}
}

// 1. Validate Books
for (const file of bookFiles) {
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
    if (globalSkillNames.has(s.name)) err(file, `Duplicate skill name across corpus: "${s.name}"`);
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
    `✓ [BOOK] ${slug}: ${chapters.length} chapters | ${totalSections} sections | ${totalDiagrams} diagrams | ${totalExamples} examples | ${totalTables} tables | ${skills.length} skills`
  );
}

// 2. Validate 2026 Engineering Articles + Ledgers (Strict Step 4 Proof Gate)
if (fs.existsSync(ARTICLES_DIR)) {
  const articleFiles = fs
    .readdirSync(ARTICLES_DIR)
    .filter(f => f.endsWith('.json') && f !== 'manifest.json' && (!targetSlug || f === `${targetSlug}.json`))
    .sort();

  for (const file of articleFiles) {
    const label = `articles/2026/${file}`;
    let data;
    try {
      data = JSON.parse(fs.readFileSync(path.join(ARTICLES_DIR, file), 'utf8'));
    } catch (e) {
      err(label, `Invalid JSON: ${e.message}`);
      continue;
    }

    const slug = file.replace(/\.json$/, '');
    const a = data.article;
    if (!a) {
      err(label, 'Missing top-level article object');
      continue;
    }
    if (a.id !== slug) err(label, `article.id "${a.id}" !== filename slug "${slug}"`);
    if (!VALID_TRACKS.has(a.track)) err(label, `Invalid article.track "${a.track}"`);
    if (!a.sourceUrl || !/^https?:\/\//.test(a.sourceUrl)) err(label, 'article.sourceUrl missing/invalid');
    if (!a.publishedDate) err(label, 'article.publishedDate missing');

    checkBi(label, a.title, 'article.title', 5);
    checkBi(label, a.subtitle, 'article.subtitle', 15);
    checkBi(label, a.understanding?.problemSolved, 'article.understanding.problemSolved', 30);
    checkBi(label, a.understanding?.targetAudience, 'article.understanding.targetAudience', 20);
    checkBi(label, a.understanding?.centralArgument, 'article.understanding.centralArgument', 40);
    checkBi(label, a.understanding?.progression, 'article.understanding.progression', 30);
    checkBiArray(label, a.understanding?.prerequisites, 'article.understanding.prerequisites', 1);
    checkBi(label, a.howToExplain?.forHumans, 'article.howToExplain.forHumans', 40);
    checkBi(label, a.howToExplain?.forLLMs, 'article.howToExplain.forLLMs', 40);

    if (!Array.isArray(a.corePrinciples) || a.corePrinciples.length < 3) {
      err(label, `article.corePrinciples must have >=3 principles`);
    }

    const sections = data.sections || [];
    if (sections.length < 2) err(label, `Expected >=2 extracted sections, found ${sections.length}`);
    const sectionIds = new Set();

    for (const sec of sections) {
      if (!sec.id || !/^[a-z0-9-]+$/.test(sec.id)) err(label, `Invalid section id "${sec.id}"`);
      if (sectionIds.has(sec.id)) err(label, `Duplicate section id "${sec.id}"`);
      sectionIds.add(sec.id);

      checkBi(label, sec.title, `sec[${sec.id}].title`, 4);
      checkBi(label, sec.plainIdea, `sec[${sec.id}].plainIdea`, 30);
      checkBiArray(label, sec.fullTheory, `sec[${sec.id}].fullTheory`, 2);
      checkBi(label, sec.principle?.name, `sec[${sec.id}].principle.name`, 3);
      checkBi(label, sec.principle?.rule, `sec[${sec.id}].principle.rule`, 15);
      checkBi(label, sec.principle?.rationale, `sec[${sec.id}].principle.rationale`, 15);
      checkBiArray(label, sec.provenance?.authorSays, `sec[${sec.id}].provenance.authorSays`, 1);
      checkBiArray(label, sec.provenance?.inferred, `sec[${sec.id}].provenance.inferred`, 1);

      if (sec.workedExample) {
        checkBi(label, sec.workedExample.title, `sec[${sec.id}].workedExample.title`, 4);
        checkBi(label, sec.workedExample.scenario, `sec[${sec.id}].workedExample.scenario`, 20);
        checkBi(label, sec.workedExample.implementation, `sec[${sec.id}].workedExample.implementation`, 20);
        checkBi(label, sec.workedExample.outcome, `sec[${sec.id}].workedExample.outcome`, 15);
      } else {
        err(label, `sec[${sec.id}] missing workedExample`);
      }

      checkBiArray(label, sec.howToApply?.steps, `sec[${sec.id}].howToApply.steps`, 3);
      checkBi(label, sec.howToApply?.whereToUse, `sec[${sec.id}].howToApply.whereToUse`, 15);
      checkBi(label, sec.howToApply?.whenToAvoid, `sec[${sec.id}].howToApply.whenToAvoid`, 15);
      checkBi(label, sec.howToApply?.verificationCheck, `sec[${sec.id}].howToApply.verificationCheck`, 15);

      if (!Array.isArray(sec.tradeOffs) || sec.tradeOffs.length < 1) {
        err(label, `sec[${sec.id}].tradeOffs must have >=1 trade-off`);
      }
      checkBiArray(label, sec.antiPatterns, `sec[${sec.id}].antiPatterns`, 2);
      if (typeof sec.searchTerms !== 'string' || sec.searchTerms.trim().length < 15) {
        err(label, `sec[${sec.id}].searchTerms missing or too short`);
      }
    }

    // Validate Diagrams
    for (const d of data.diagramsAndVisuals || []) {
      checkBi(label, d.title, `diagram[${d.id}].title`, 4);
      checkBi(label, d.whatItShows, `diagram[${d.id}].whatItShows`, 20);
      checkBi(label, d.howToRead, `diagram[${d.id}].howToRead`, 20);
      checkBi(label, d.keyInsight, `diagram[${d.id}].keyInsight`, 15);
      if (!d.asciiDiagram || d.asciiDiagram.trim().length < 20) {
        err(label, `diagram[${d.id}] missing asciiDiagram`);
      }
    }

    // Validate Book Updates (Step 6 cross-book 2026 evidence)
    if (!Array.isArray(data.bookUpdates) || data.bookUpdates.length < 1) {
      err(label, 'bookUpdates must link to >=1 foundational book');
    } else {
      for (const bu of data.bookUpdates) {
        if (!allBookChapters[bu.targetBook]) {
          err(label, `bookUpdates references unknown book "${bu.targetBook}"`);
        } else if (bu.targetChapterId && !allBookChapters[bu.targetBook].has(bu.targetChapterId)) {
          err(label, `bookUpdates references unknown chapter "${bu.targetChapterId}" in "${bu.targetBook}"`);
        }
        if (!VALID_STANCES.has(bu.stance)) {
          err(label, `bookUpdates invalid stance "${bu.stance}"`);
        }
        checkBi(label, bu.summary, `bookUpdates[${bu.targetBook}].summary`, 25);
      }
    }

    // STRICT STEP 4 LEDGER & QUESTION-TEST PROOF GATE
    const ver = data.verification;
    if (!ver || !ver.ledgerFile) {
      err(label, 'Missing verification.ledgerFile');
    } else {
      const ledgerPath = path.join(ROOT, ver.ledgerFile);
      if (!fs.existsSync(ledgerPath)) {
        err(label, `Ledger file not found: ${ver.ledgerFile}`);
      } else {
        const ledger = JSON.parse(fs.readFileSync(ledgerPath, 'utf8'));
        const items = ledger.items || [];
        if (!items.length) err(label, `Ledger ${ver.ledgerFile} has 0 items`);
        let cExt = 0, cMer = 0, cSkip = 0;
        for (const it of items) {
          if (!VALID_LEDGER_STATUSES.has(it.status)) {
            err(label, `Ledger item "${it.id}" has invalid or missing status "${it.status}" (must be extracted|merged|skipped)`);
          } else if (it.status === 'extracted') {
            cExt++;
            if (!it.targetPath || !String(it.targetPath).trim()) {
              err(label, `Ledger item "${it.id}" is extracted but missing targetPath`);
            }
          } else if (it.status === 'merged') {
            cMer++;
            if (!it.mergedInto || !String(it.mergedInto).trim()) {
              err(label, `Ledger item "${it.id}" is merged but missing mergedInto`);
            }
          } else if (it.status === 'skipped') {
            cSkip++;
            if (!it.skipReason || String(it.skipReason).trim().length < 10) {
              err(label, `Ledger item "${it.id}" is skipped but missing skipReason`);
            }
          }
        }
        const ls = ver.ledgerStats || {};
        if (ls.total !== items.length || ls.extracted !== cExt || ls.merged !== cMer || ls.skipped !== cSkip) {
          err(label, `verification.ledgerStats mismatch vs ledger file (file: total=${items.length}, ext=${cExt}, mer=${cMer}, skip=${cSkip})`);
        }
      }

      if (typeof ver.testScore !== 'number' || ver.testScore < 9 || ver.testTotal !== 10) {
        err(label, `Independent question test must score >=9/10 (found ${ver.testScore}/${ver.testTotal})`);
      }
      if (!Array.isArray(ver.questions) || ver.questions.length !== 10) {
        err(label, `verification.questions must record all 10 test questions (found ${(ver.questions || []).length})`);
      }
    }

    // Validate Actionable Article Skills (only when emitted)
    for (const s of data.skills || []) {
      if (!s.name || !/^[a-z0-9-]+$/.test(s.name) || s.name.length > 64) {
        err(label, `Invalid skill name "${s.name}"`);
      }
      if (globalSkillNames.has(s.name)) err(label, `Duplicate skill name across corpus: "${s.name}"`);
      globalSkillNames.add(s.name);
      if (!VALID_DOMAINS.has(s.domain)) err(label, `Invalid skill domain "${s.domain}" on ${s.name}`);
      if (!Array.isArray(s.sectionIds) || !s.sectionIds.length) {
        err(label, `Skill ${s.name} missing sectionIds`);
      } else {
        for (const sid of s.sectionIds) {
          if (!sectionIds.has(sid)) err(label, `Skill ${s.name} references unknown sectionId "${sid}"`);
        }
      }
      checkBi(label, s.title, `skill[${s.name}].title`, 4);
      if (typeof s.description !== 'string' || s.description.length < 30 || s.description.length > 1024) {
        err(label, `skill[${s.name}].description invalid length`);
      }
      if (typeof s.descriptionPt !== 'string' || s.descriptionPt.length < 30) {
        err(label, `skill[${s.name}].descriptionPt missing or too short`);
      }
      checkBiArray(label, s.checklist, `skill[${s.name}].checklist`, 4);
      if (typeof s.blueprint !== 'string' || s.blueprint.trim().length < 25) err(label, `skill[${s.name}].blueprint missing/short`);
      checkBiArray(label, s.gotchas, `skill[${s.name}].gotchas`, 4);
      checkBi(label, s.validation, `skill[${s.name}].validation`, 20);
      checkBi(label, s.aiEraTip, `skill[${s.name}].aiEraTip`, 25);
    }

    console.log(
      `✓ [ART-${String(a.num).padStart(2, '0')}] ${slug}: ${sections.length} sections | ${(data.diagramsAndVisuals || []).length} diagrams | ledger ${ver?.ledgerStats?.extracted}/${ver?.ledgerStats?.total} | test ${ver?.testScore}/10 | ${(data.skills || []).length} skills`
    );
  }
}

// 3. Validate Modular Ledger-Tracked Books (Schema v1.1 — Strict Step 4 Ledger Completeness Gate)
  const modularBookDirs = fs
    .readdirSync(BOOKS_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory() && (!targetSlug || d.name === targetSlug))
    .map(d => d.name)
    .sort();

for (const slug of modularBookDirs) {
  const dir = path.join(BOOKS_DIR, slug);
  const ledgerPath = path.join(dir, 'ledger.json');
  if (!fs.existsSync(ledgerPath)) continue;

  const label = `books/${slug}/ledger.json`;
  let ledger;
  try {
    ledger = JSON.parse(fs.readFileSync(ledgerPath, 'utf8'));
  } catch (e) {
    err(label, `Invalid JSON: ${e.message}`);
    continue;
  }

  if (ledger.bookId !== slug) err(label, `ledger.bookId "${ledger.bookId}" !== folder slug "${slug}"`);

  // Discover extracted chapter files under chapters/
  const chaptersDir = path.join(dir, 'chapters');
  const extractedChapterNums = new Set();
  const chapterFiles = fs.existsSync(chaptersDir)
    ? fs.readdirSync(chaptersDir).filter(f => f.endsWith('.json')).sort()
    : [];

  for (const cf of chapterFiles) {
    const chLabel = `books/${slug}/chapters/${cf}`;
    let chDoc;
    try {
      chDoc = JSON.parse(fs.readFileSync(path.join(chaptersDir, cf), 'utf8'));
    } catch (e) {
      err(chLabel, `Invalid JSON: ${e.message}`);
      continue;
    }

    const ch = chDoc.chapter || {};
    if (typeof ch.num === 'number') extractedChapterNums.add(ch.num);
    else err(chLabel, 'chapter.num missing or not numeric');

    checkBi(chLabel, ch.title, 'chapter.title', 3);
    checkBi(chLabel, ch.focus, 'chapter.focus', 4);
    checkBi(chLabel, ch.coreIdea, 'chapter.coreIdea', 30);

    const sections = chDoc.sections || [];
    if (sections.length < 2) err(chLabel, `Expected >=2 extracted sections, found ${sections.length}`);
    const secIds = new Set();
    for (const sec of sections) {
      if (!sec.id || !/^[a-z0-9-]+$/.test(sec.id)) err(chLabel, `Invalid section id "${sec.id}"`);
      if (secIds.has(sec.id)) err(chLabel, `Duplicate section id "${sec.id}"`);
      secIds.add(sec.id);

      checkBi(chLabel, sec.title, `sec[${sec.id}].title`, 4);
      checkBi(chLabel, sec.plainIdea, `sec[${sec.id}].plainIdea`, 30);
      checkBiArray(chLabel, sec.fullTheory, `sec[${sec.id}].fullTheory`, 2);
      checkBi(chLabel, sec.principle?.name, `sec[${sec.id}].principle.name`, 4);
      checkBi(chLabel, sec.principle?.rule, `sec[${sec.id}].principle.rule`, 15);
      checkBi(chLabel, sec.principle?.rationale, `sec[${sec.id}].principle.rationale`, 15);
      checkBiArray(chLabel, sec.provenance?.authorSays, `sec[${sec.id}].provenance.authorSays`, 1);
      checkBiArray(chLabel, sec.provenance?.inferred, `sec[${sec.id}].provenance.inferred`, 1);
      checkBi(chLabel, sec.provenance?.createdExamplesNote, `sec[${sec.id}].provenance.createdExamplesNote`, 15);

      if (sec.workedExample) {
        checkBi(chLabel, sec.workedExample.title, `sec[${sec.id}].workedExample.title`, 4);
        checkBi(chLabel, sec.workedExample.scenario, `sec[${sec.id}].workedExample.scenario`, 20);
        checkBi(chLabel, sec.workedExample.implementation, `sec[${sec.id}].workedExample.implementation`, 20);
        checkBi(chLabel, sec.workedExample.outcome, `sec[${sec.id}].workedExample.outcome`, 15);
      } else {
        err(chLabel, `sec[${sec.id}] missing workedExample`);
      }

      checkBiArray(chLabel, sec.howToApply?.steps, `sec[${sec.id}].howToApply.steps`, 3);
      checkBi(chLabel, sec.howToApply?.whereToUse, `sec[${sec.id}].howToApply.whereToUse`, 15);
      checkBi(chLabel, sec.howToApply?.whenToAvoid, `sec[${sec.id}].howToApply.whenToAvoid`, 15);
      checkBi(chLabel, sec.howToApply?.verificationCheck, `sec[${sec.id}].howToApply.verificationCheck`, 15);

      if (!Array.isArray(sec.tradeOffs) || sec.tradeOffs.length < 1) {
        err(chLabel, `sec[${sec.id}].tradeOffs must have >=1 trade-off`);
      }
      checkBiArray(chLabel, sec.antiPatterns, `sec[${sec.id}].antiPatterns`, 2);
      if (!Array.isArray(sec.links) || sec.links.length < 1) {
        err(chLabel, `sec[${sec.id}].links must have >=1 link`);
      } else {
        for (const lk of sec.links) {
          checkBi(chLabel, lk.explanation, `sec[${sec.id}].links.explanation`, 20);
        }
      }
      if (typeof sec.searchTerms !== 'string' || sec.searchTerms.trim().length < 15) {
        err(chLabel, `sec[${sec.id}].searchTerms missing or too short`);
      }
      if (!sec.source?.book || !sec.source?.edition || !sec.source?.printedPages) {
        err(chLabel, `sec[${sec.id}].source missing book/edition/printedPages`);
      }
    }

    for (const d of chDoc.diagramsAndVisuals || []) {
      checkBi(chLabel, d.title, `diagram[${d.id}].title`, 4);
      checkBi(chLabel, d.whatItShows, `diagram[${d.id}].whatItShows`, 20);
      checkBi(chLabel, d.howToRead, `diagram[${d.id}].howToRead`, 20);
      checkBi(chLabel, d.keyInsight, `diagram[${d.id}].keyInsight`, 15);
      if (!d.asciiDiagram || d.asciiDiagram.trim().length < 20) {
        err(chLabel, `diagram[${d.id}] missing asciiDiagram`);
      }
      if (d.svgRedraw) {
        const svgFull = path.join(ROOT, d.svgRedraw);
        if (!fs.existsSync(svgFull)) {
          err(chLabel, `diagram[${d.id}] svgRedraw file not found: ${d.svgRedraw}`);
        } else {
          const svgRaw = fs.readFileSync(svgFull, 'utf8');
          if (!svgRaw.includes('<svg') || !svgRaw.includes('</svg>')) {
            err(chLabel, `diagram[${d.id}] svgRedraw is not valid SVG: ${d.svgRedraw}`);
          }
        }
      }
    }

    const ptSlip = JSON.stringify(chDoc).match(EU_PT_PATTERN);
    if (ptSlip) err(chLabel, `European Portuguese slip "${ptSlip[0]}" detected`);
  }

  // Validate modular book meta.json if present
  const metaPath = path.join(dir, 'meta.json');
  if (fs.existsSync(metaPath)) {
    const mLabel = `books/${slug}/meta.json`;
    try {
      const mDoc = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
      const mb = mDoc.book || mDoc;
      if (mb.id !== slug) err(mLabel, `book.id "${mb.id}" !== folder slug "${slug}"`);
      if (!VALID_PILLARS.has(mb.pillar)) err(mLabel, `Invalid book.pillar "${mb.pillar}"`);
      checkBi(mLabel, mb.title, 'book.title', 3);
      checkBi(mLabel, mb.subtitle, 'book.subtitle', 10);
      checkBi(mLabel, mb.thesis, 'book.thesis', 60);
      checkBi(mLabel, mb.structureOverview, 'book.structureOverview', 40);
      checkBi(mLabel, mb.understanding?.problemSolved, 'book.understanding.problemSolved', 40);
      checkBi(mLabel, mb.understanding?.targetAudience, 'book.understanding.targetAudience', 30);
      checkBi(mLabel, mb.understanding?.centralArgument, 'book.understanding.centralArgument', 60);
      checkBi(mLabel, mb.understanding?.chapterProgression, 'book.understanding.chapterProgression', 60);
      if (!Array.isArray(mb.understanding?.learningOrder) || mb.understanding.learningOrder.length < 2) {
        err(mLabel, 'book.understanding.learningOrder must have >=2 ordered stages');
      }
      checkBi(mLabel, mb.howToExplain?.forHumans, 'book.howToExplain.forHumans', 40);
      checkBi(mLabel, mb.howToExplain?.forLLMs, 'book.howToExplain.forLLMs', 40);
      const ptSlip = JSON.stringify(mDoc).match(EU_PT_PATTERN);
      if (ptSlip) err(mLabel, `European Portuguese slip "${ptSlip[0]}" detected`);
    } catch (e) {
      err(mLabel, `Invalid JSON: ${e.message}`);
    }
  }

  const stats = validateBookLedgerObject(ledger, label, extractedChapterNums);
  console.log(
    `✓ [LEDGER-BOOK] ${slug}: ${ledger.chapters?.length || 0} chapters | ${stats.total} ledger items | active ch [${stats.validatedChapters.join(', ')}]: ${stats.extracted} extracted, ${stats.merged} merged, ${stats.skipped} skipped (${stats.activeTotal}/${stats.activeTotal} accounted)`
  );
}

  console.log(`\nValidation summary: ${totalErrors} error(s), ${totalWarnings} warning(s).`);
  if (totalErrors > 0) process.exit(1);
}

export function validateBookLedgerObject(ledger, label, extractedChapterNums = new Set(), onErr = err) {
  const items = Array.isArray(ledger?.items) ? ledger.items : [];
  if (!items.length) {
    onErr(label, 'Ledger has 0 items');
    return { total: 0, activeTotal: 0, extracted: 0, merged: 0, skipped: 0, validatedChapters: [] };
  }

  const allItemIds = new Set();
  for (const it of items) {
    if (!it.id || typeof it.id !== 'string') {
      onErr(label, 'Ledger item missing string id');
      continue;
    }
    if (allItemIds.has(it.id)) onErr(label, `Duplicate ledger item id "${it.id}"`);
    allItemIds.add(it.id);
    if (!VALID_BOOK_LEDGER_KINDS.has(it.kind)) {
      onErr(label, `Ledger item "${it.id}" has invalid kind "${it.kind}"`);
    }
    if (typeof it.chapterNum !== 'number' || it.chapterNum < 1) {
      onErr(label, `Ledger item "${it.id}" missing valid chapterNum`);
    }
    if (typeof it.printedPage !== 'number' || typeof it.pdfPage !== 'number') {
      onErr(label, `Ledger item "${it.id}" missing numeric printedPage/pdfPage`);
    }
  }

  const validatedChapters = new Set([
    ...(Array.isArray(ledger.activeChapters) ? ledger.activeChapters : []),
    ...(Array.isArray(ledger.completedChapters) ? ledger.completedChapters : []),
    ...extractedChapterNums,
  ]);

  let activeTotal = 0;
  let cExt = 0;
  let cMer = 0;
  let cSkip = 0;

  for (const chNum of validatedChapters) {
    const chItems = items.filter(it => it.chapterNum === chNum);
    if (!chItems.length) {
      onErr(label, `Active/completed chapter ${chNum} has 0 ledger items`);
    }
  }

  for (const it of items) {
    if (!validatedChapters.has(it.chapterNum)) continue;
    activeTotal++;

    const rawStatus = typeof it.status === 'string' ? it.status.trim() : '';
    const mergedPrefixMatch = rawStatus.match(/^merged\s+into\s+(.+)$/i);
    const normalizedStatus = mergedPrefixMatch ? 'merged' : rawStatus;
    const mergedTarget = mergedPrefixMatch ? mergedPrefixMatch[1].trim() : (it.mergedInto || '').trim();

    if (!VALID_LEDGER_STATUSES.has(normalizedStatus)) {
      onErr(
        label,
        `Active chapter ${it.chapterNum} ledger item "${it.id}" missing/invalid status "${it.status}" (must be extracted, merged, or skipped)`
      );
      continue;
    }

    if (normalizedStatus === 'extracted') {
      cExt++;
      if (!it.targetPath || !String(it.targetPath).trim()) {
        onErr(label, `Ledger item "${it.id}" is extracted but missing non-empty targetPath`);
      }
    } else if (normalizedStatus === 'merged') {
      cMer++;
      if (!mergedTarget) {
        onErr(label, `Ledger item "${it.id}" is merged but missing mergedInto target item id`);
      } else if (!allItemIds.has(mergedTarget)) {
        onErr(label, `Ledger item "${it.id}" mergedInto unknown ledger item id "${mergedTarget}"`);
      } else if (mergedTarget === it.id) {
        onErr(label, `Ledger item "${it.id}" cannot merge into itself`);
      }
    } else if (normalizedStatus === 'skipped') {
      cSkip++;
      if (!it.skipReason || String(it.skipReason).trim().length < 10) {
        onErr(label, `Ledger item "${it.id}" is skipped but missing non-empty skipReason (>=10 chars)`);
      }
    }
  }

  return {
    total: items.length,
    activeTotal,
    extracted: cExt,
    merged: cMer,
    skipped: cSkip,
    validatedChapters: [...validatedChapters].sort((a, b) => a - b),
  };
}

if (isCliEntry) runCli();
