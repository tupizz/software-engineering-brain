// Generates all LLM-native & agentskills.io outputs:
// - /llms.txt & /llms-full.txt
// - /books/<slug>.md (EN) & /pt/books/<slug>.md (PT-BR)
// - /articles.md & /pt/articles.md + /articles/<slug>.md & /pt/articles/<slug>.md
// - /concepts.md (EN) & /pt/concepts.md (PT-BR)
// - /skills/<name>/SKILL.md + /skills/<name>/references/(chapter|article).md + /skills/manifest.json
// - /search-index.json & /knowledge/brain.json
import fs from 'node:fs';
import path from 'node:path';
import { ARTICLE_TRACKS, PILLARS, SITE_URL, SKILL_DOMAINS } from './synthesis.js';
import { renderModularBookMd, renderModularChapterMd } from './render-dlwp3.js';

const yamlStr = s => `"${String(s || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ')}"`;

function writeOut(baseDir, relPath, content) {
  const full = path.join(baseDir, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
}

export function renderChapterMd(entry, ch, lang = 'en') {
  const isPt = lang === 'pt';
  const t = obj => (obj && typeof obj === 'object' ? (obj[lang] || obj.en || '') : String(obj || ''));
  const tArr = obj => (obj && typeof obj === 'object' ? (obj[lang] || obj.en || []) : []);
  const b = entry.book;
  const part = b.parts.find(p => p.id === ch.partId);
  const routePrefix = isPt ? '/pt' : '';

  const out = [
    `## ${isPt ? 'Cap.' : 'Ch.'} ${ch.num}: ${t(ch.title)}`,
    '',
    `- **${isPt ? 'Livro' : 'Book'}:** ${t(b.title)} (${b.code})`,
    ...(part ? [`- **${isPt ? 'Parte' : 'Part'}:** ${part.num} · ${t(part.title)}`] : []),
    `- **${isPt ? 'Páginas' : 'Pages'}:** ${ch.pages}`,
    `- **${isPt ? 'Foco' : 'Focus'}:** ${t(ch.focus)}`,
    `- **URL:** ${SITE_URL}${routePrefix}/books/${b.id}#${ch.id}`,
    '',
    `> **${isPt ? 'Ideia central' : 'Core idea'}:** ${t(ch.coreIdea)}`,
    '',
    `### ${isPt ? 'Mapa de Seções' : 'Section-by-Section Map'}`,
    '',
  ];

  for (const sec of ch.sections || []) {
    out.push(`- **${sec.num} · ${t(sec.title)}:** ${t(sec.summary)}`);
    for (const tk of tArr(sec.keyTakeaways)) {
      out.push(`  - ${tk}`);
    }
  }

  out.push('', `### ${isPt ? 'Fundamentação Teórica' : 'Theoretical Foundation'}`, '');
  for (const para of tArr(ch.theory)) {
    out.push(para, '');
  }

  if (ch.principles?.length) {
    out.push(`### ${isPt ? 'Princípios e Regras' : 'Principles & Heuristics'}`, '');
    for (const p of ch.principles) {
      out.push(`- **${t(p.name)}:** ${t(p.rule)} *(${t(p.rationale)})*`);
    }
    out.push('');
  }

  if (ch.diagramsAndVisuals?.length) {
    out.push(`### ${isPt ? 'Diagramas e Modelos Visuais Inspecionados' : 'Inspected Diagrams & Visual Models'}`, '');
    for (const d of ch.diagramsAndVisuals) {
      out.push(`#### ${d.figRef} (p. ${d.page}) — ${t(d.title)}`, '');
      out.push(`- **${isPt ? 'O que mostra' : 'What it shows'}:** ${t(d.whatItShows)}`);
      out.push(`- **${isPt ? 'Insight central' : 'Key insight'}:** ${t(d.keyInsight)}`, '');
      if (d.asciiDiagram) {
        out.push('```text', d.asciiDiagram.trimEnd(), '```', '');
      }
    }
  }

  if (ch.practicalExamples?.length) {
    out.push(`### ${isPt ? 'Exemplos Práticos e Casos de Uso' : 'Worked Practical Examples'}`, '');
    for (const ex of ch.practicalExamples) {
      out.push(`#### ${t(ex.title)}`, '');
      out.push(`- **${isPt ? 'Cenário' : 'Scenario'}:** ${t(ex.scenario)}`);
      out.push(`- **${isPt ? 'Implementação' : 'Implementation'}:** ${t(ex.implementation)}`);
      if (ex.codeOrBlueprint) {
        out.push('', '```text', ex.codeOrBlueprint.trimEnd(), '```', '');
      }
      out.push(`- **${isPt ? 'Resultado' : 'Outcome'}:** ${t(ex.outcome)}`, '');
    }
  }

  if (ch.howToApply) {
    out.push(`### ${isPt ? 'Como Aplicar' : 'How to Apply'}`, '');
    tArr(ch.howToApply.steps).forEach((s, i) => out.push(`${i + 1}. ${s}`));
    out.push(
      '',
      `- **${isPt ? 'Onde usar' : 'Where to use'}:** ${t(ch.howToApply.whereToUse)}`,
      `- **${isPt ? 'Quando evitar' : 'When to avoid'}:** ${t(ch.howToApply.whenToAvoid)}`,
      `- **${isPt ? 'Verificação' : 'Verification check'}:** ${t(ch.howToApply.verificationCheck)}`,
      ''
    );
  }

  if (ch.tradeOffs?.length) {
    out.push(`### ${isPt ? 'Trade-Offs e Decisões de Engenharia' : 'Engineering Trade-Offs'}`, '');
    for (const tr of ch.tradeOffs) {
      out.push(`- **${t(tr.decision)}** ${t(tr.analysis)}`);
    }
    out.push('');
  }

  if (ch.comparisonTable) {
    const tab = ch.comparisonTable;
    const cols = tArr(tab.columns);
    out.push(`### ${t(tab.title)}`, '');
    out.push(`| ${cols.join(' | ')} |`);
    out.push(`| ${cols.map(() => '---').join(' | ')} |`);
    for (const row of tab.rows || []) {
      const cells = (row[lang] || row.en || []).map(c => String(c).replace(/\|/g, '\\|').replace(/\n/g, ' '));
      out.push(`| ${cells.join(' | ')} |`);
    }
    out.push('');
  }

  if (tArr(ch.antiPatterns).length) {
    out.push(`### ${isPt ? 'Anti-Padrões e Armadilhas (Humanos e LLMs)' : 'Anti-Patterns & AI-Era Traps'}`, '');
    for (const ap of tArr(ch.antiPatterns)) out.push(`- ${ap}`);
    out.push('');
  }

  if (ch.bigPictureConnections?.length) {
    out.push(`### ${isPt ? 'Conexões no Quadro Geral' : 'Big-Picture Connections'}`, '');
    for (const conn of ch.bigPictureConnections) {
      out.push(`- **${conn.targetBook}** (${conn.targetTopic}): ${t(conn.relationship)}`);
    }
    out.push('');
  }

  return out.join('\n');
}

export function renderBookMd(entry, lang = 'en') {
  const isPt = lang === 'pt';
  const t = obj => (obj && typeof obj === 'object' ? (obj[lang] || obj.en || '') : String(obj || ''));
  const b = entry.book;
  const out = [
    `# ${t(b.title)} — ${t(b.subtitle)}`,
    '',
    `- **${isPt ? 'Código' : 'Code'}:** ${b.code}`,
    `- **${isPt ? 'Autores' : 'Authors'}:** ${(b.authors || []).join(', ')}`,
    `- **${isPt ? 'Edição' : 'Edition'}:** ${t(b.edition)} (${b.publisher}, ${b.year} · ${b.totalPages} pp.)`,
    `- **${isPt ? 'Pilar' : 'Pillar'}:** ${PILLARS[b.pillar]?.[lang] || b.pillar}`,
    `- **${isPt ? 'Leitor Interativo' : 'Interactive Reader'}:** ${SITE_URL}${isPt ? '/pt' : ''}/books/${b.id}`,
    '',
    `## ${isPt ? 'Tese Central' : 'Core Thesis'}`,
    '',
    t(b.thesis),
    '',
    `## ${isPt ? 'Estrutura do Livro' : 'Book Structure'}`,
    '',
    t(b.structureOverview),
    '',
    `### ${isPt ? 'Como Explicar para Humanos' : 'How to Explain to Humans'}`,
    '',
    t(b.howToExplain?.forHumans),
    '',
    `### ${isPt ? 'Como Operacionalizar em LLMs e Agentes' : 'How LLMs & Agents Should Operationalize This Book'}`,
    '',
    t(b.howToExplain?.forLLMs),
    '',
    `## ${isPt ? 'Princípios Fundamentais' : 'Core Enduring Principles'}`,
    '',
    ...(b.corePrinciples || []).map(p => `- **${t(p.name)}:** ${t(p.statement)}`),
    '',
    '---',
    '',
  ];

  for (const ch of entry.chapters) {
    out.push(renderChapterMd(entry, ch, lang), '---', '');
  }

  return out.join('\n');
}

export function renderArticleSectionMd(entry, sec, lang = 'en') {
  const isPt = lang === 'pt';
  const t = obj => (obj && typeof obj === 'object' ? (obj[lang] || obj.en || '') : String(obj || ''));
  const tArr = obj => (obj && typeof obj === 'object' ? (obj[lang] || obj.en || []) : []);
  const a = entry.article;
  const routePrefix = isPt ? '/pt' : '';

  const out = [
    `## ${sec.num}. ${t(sec.title)}`,
    '',
    `- **${isPt ? 'Seção original' : 'Original heading'}:** ${sec.sourceHeading}`,
    `- **URL:** ${SITE_URL}${routePrefix}/articles/${a.id}#${sec.id}`,
    '',
    `> **${isPt ? 'Em linguagem simples' : 'Plain idea'}:** ${t(sec.plainIdea)}`,
    '',
    `### ${isPt ? 'Teoria Completa e Raciocínio' : 'Full Theory & Reasoning'}`,
    '',
    ...tArr(sec.fullTheory).flatMap(p => [p, '']),
  ];

  if (sec.principle) {
    out.push(
      `### ${isPt ? 'Princípio e Regra' : 'Principle & Rule'}`,
      '',
      `- **${t(sec.principle.name)}:** ${t(sec.principle.rule)} *(${t(sec.principle.rationale)})*`,
      ''
    );
  }

  if (sec.provenance) {
    out.push(`### ${isPt ? 'Proveniência (Fatos do Autor vs. Inferências)' : 'Provenance (Author Says vs. Inferred)'}`, '');
    out.push(`**${isPt ? 'O que o autor afirma (fonte primária):' : 'What the author says (primary source):'}**`);
    for (const item of tArr(sec.provenance.authorSays)) out.push(`- ${item}`);
    out.push('', `**${isPt ? 'O que inferimos para engenharia:' : 'What we infer for engineering:'}**`);
    for (const item of tArr(sec.provenance.inferred)) out.push(`- ${item}`);
    if (sec.provenance.createdExamplesNote) {
      out.push('', `*${t(sec.provenance.createdExamplesNote)}*`);
    }
    out.push('');
  }

  if (sec.workedExample) {
    const ex = sec.workedExample;
    out.push(
      `### ${isPt ? 'Exemplo Prático' : 'Worked Example'}${ex.isOriginalCreation ? (isPt ? ' (Exemplo Criado para Ensino)' : ' (Original Created Example)') : ''}: ${t(ex.title)}`,
      '',
      `- **${isPt ? 'Cenário' : 'Scenario'}:** ${t(ex.scenario)}`,
      `- **${isPt ? 'Implementação' : 'Implementation'}:** ${t(ex.implementation)}`,
      ''
    );
    if (ex.codeOrBlueprint) {
      out.push('```text', ex.codeOrBlueprint.trimEnd(), '```', '');
    }
    out.push(`- **${isPt ? 'Resultado' : 'Outcome'}:** ${t(ex.outcome)}`, '');
  }

  if (sec.howToApply) {
    out.push(`### ${isPt ? 'Como Aplicar Passo a Passo' : 'How to Apply Step by Step'}`, '');
    tArr(sec.howToApply.steps).forEach((s, i) => out.push(`${i + 1}. ${s}`));
    out.push(
      '',
      `- **${isPt ? 'Onde usar' : 'Where to use'}:** ${t(sec.howToApply.whereToUse)}`,
      `- **${isPt ? 'Quando evitar' : 'When NOT to use'}:** ${t(sec.howToApply.whenToAvoid)}`,
      `- **${isPt ? 'Verificação' : 'Verification check'}:** ${t(sec.howToApply.verificationCheck)}`,
      ''
    );
  }

  if (sec.tradeOffs?.length) {
    out.push(`### ${isPt ? 'Trade-Offs' : 'Trade-Offs'}`, '');
    for (const tr of sec.tradeOffs) out.push(`- **${t(tr.decision)}** ${t(tr.analysis)}`);
    out.push('');
  }

  if (tArr(sec.antiPatterns).length) {
    out.push(`### ${isPt ? 'Erros Comuns e Anti-Padrões' : 'Common Mistakes & Anti-Patterns'}`, '');
    for (const ap of tArr(sec.antiPatterns)) out.push(`- ${ap}`);
    out.push('');
  }

  if (sec.links?.length) {
    out.push(`### ${isPt ? 'Conexões no Cérebro' : 'Knowledge Connections'}`, '');
    for (const lk of sec.links) {
      out.push(`- **[${lk.relationType}] ${lk.targetId}** (${lk.targetSection}): ${t(lk.explanation)}`);
    }
    out.push('');
  }

  return out.join('\n');
}

export function renderArticleMd(entry, lang = 'en') {
  const isPt = lang === 'pt';
  const t = obj => (obj && typeof obj === 'object' ? (obj[lang] || obj.en || '') : String(obj || ''));
  const tArr = obj => (obj && typeof obj === 'object' ? (obj[lang] || obj.en || []) : []);
  const a = entry.article;
  const track = ARTICLE_TRACKS[a.track];
  const ver = entry.verification;

  const out = [
    `# ${a.code} · ${t(a.title)}`,
    '',
    `> ${t(a.subtitle)}`,
    '',
    `- **${isPt ? 'Autor / Organização' : 'Author / Organization'}:** ${a.author} · ${a.org}`,
    `- **${isPt ? 'Publicado em' : 'Published'}:** ${a.publishedDate}`,
    `- **${isPt ? 'Trilha' : 'Track'}:** ${track ? track[lang] : a.track}`,
    `- **${isPt ? 'Fonte Original' : 'Original Source'}:** ${a.sourceUrl}`,
    `- **${isPt ? 'Leitor Interativo' : 'Interactive Reader'}:** ${SITE_URL}${isPt ? '/pt' : ''}/articles/${a.id}`,
    ...(ver ? [`- **${isPt ? 'Prova de Verificação' : 'Verification Proof'}:** ${ver.testScore}/${ver.testTotal} independent Q&A · Ledger ${ver.ledgerStats.extracted}/${ver.ledgerStats.total} extracted (${ver.ledgerStats.skipped} skipped)`] : []),
    '',
    `## ${isPt ? 'Entendendo o Artigo' : 'Understanding the Article'}`,
    '',
    `- **${isPt ? 'Problema resolvido' : 'Problem solved'}:** ${t(a.understanding?.problemSolved)}`,
    `- **${isPt ? 'Público-alvo' : 'Target audience'}:** ${t(a.understanding?.targetAudience)}`,
    `- **${isPt ? 'Argumento central' : 'Central argument'}:** ${t(a.understanding?.centralArgument)}`,
    `- **${isPt ? 'Progressão' : 'Progression'}:** ${t(a.understanding?.progression)}`,
    '',
    `### ${isPt ? 'Como Explicar para Humanos' : 'How to Explain to Humans'}`,
    '',
    t(a.howToExplain?.forHumans),
    '',
    `### ${isPt ? 'Como Operacionalizar em LLMs' : 'How LLMs Should Operationalize This'}`,
    '',
    t(a.howToExplain?.forLLMs),
    '',
    `## ${isPt ? 'Princípios Centrais' : 'Core Principles'}`,
    '',
    ...(a.corePrinciples || []).map(p => `- **${t(p.name)}:** ${t(p.statement)}`),
    '',
    '---',
    '',
  ];

  for (const sec of entry.sections || []) {
    out.push(renderArticleSectionMd(entry, sec, lang), '---', '');
  }

  if (entry.diagramsAndVisuals?.length) {
    out.push(`## ${isPt ? 'Diagramas e Modelos Visuais' : 'Diagrams & Visual Models'}`, '');
    for (const d of entry.diagramsAndVisuals) {
      out.push(`### ${d.figRef} — ${t(d.title)}`, '');
      out.push(`- **${isPt ? 'O que mostra' : 'What it shows'}:** ${t(d.whatItShows)}`);
      out.push(`- **${isPt ? 'Como ler' : 'How to read'}:** ${t(d.howToRead)}`);
      out.push(`- **${isPt ? 'Insight central' : 'Key insight'}:** ${t(d.keyInsight)}`, '');
      if (d.asciiDiagram) out.push('```text', d.asciiDiagram.trimEnd(), '```', '');
    }
  }

  if (entry.comparisonTable) {
    const tab = entry.comparisonTable;
    const cols = tArr(tab.columns);
    out.push(`## ${t(tab.title)}`, '', `| ${cols.join(' | ')} |`, `| ${cols.map(() => '---').join(' | ')} |`);
    for (const row of tab.rows || []) {
      const cells = (row[lang] || row.en || []).map(c => String(c).replace(/\|/g, '\\|').replace(/\n/g, ' '));
      out.push(`| ${cells.join(' | ')} |`);
    }
    out.push('');
  }

  if (entry.bookUpdates?.length) {
    out.push(`## ${isPt ? 'O Que Muda nos Livros Fundamentais (Evidência 2026)' : 'Impact on Foundational Books (2026 Evidence)'}`, '');
    for (const bu of entry.bookUpdates) {
      out.push(`- **[${bu.stance.toUpperCase()}] ${bu.targetBook}#${bu.targetChapterId}** (${bu.evidenceDate}): ${t(bu.summary)}`);
    }
    out.push('');
  }

  return out.join('\n');
}

export function renderSkillMd(skill, sourceEntry) {
  const isArticle = skill.sourceType === 'article';
  const isModularBook = skill.sourceType === 'modular-book';
  const refFile = isArticle ? 'article.md' : 'chapter.md';
  const pageUrl = `${SITE_URL}/skills/${skill.name}`;
  const rawUrl = `${SITE_URL}/skills/${skill.name}/SKILL.md`;

  let sourceLabel = '';
  let sectionsSummary = '';
  let interactiveLinks = [];
  let fullMdLink = '';
  let benchmarkLines = [];

  if (isArticle) {
    const a = sourceEntry.article;
    const secs = (skill.sectionIds || [])
      .map(sid => sourceEntry.sections.find(s => s.id === sid))
      .filter(Boolean);
    sourceLabel = `${a.title.en} (${a.author} · ${a.org}, ${a.publishedDate})`;
    sectionsSummary = secs.map(s => `Sec. ${s.num}: ${s.title.en}`).join('; ');
    interactiveLinks = secs.map(s => `- Interactive section: ${SITE_URL}/articles/${a.id}#${s.id}`);
    fullMdLink = `- Full article Markdown mirror: ${SITE_URL}/articles/${a.id}.md\n- Original primary source: ${a.sourceUrl}`;
  } else if (isModularBook) {
    const b = sourceEntry.book;
    const chs = (skill.chapterIds || [])
      .map(cid => sourceEntry.extractedChapters.find(c => c.chapter?.id === cid || c.slug === cid))
      .filter(Boolean);
    sourceLabel = `${b.title.en} (${(b.authors || []).join(', ')})`;
    sectionsSummary = chs.map(c => `Ch. ${c.chapter.num}: ${c.chapter.title.en} (pp. ${c.chapter.printedPages}, MEAP V03)`).join('; ');
    interactiveLinks = chs.map(c => `- Interactive chapter: ${SITE_URL}/books/${b.id}/${c.slug}`);
    fullMdLink = chs.length
      ? `- Full chapter Markdown mirror: ${SITE_URL}/books/${b.id}/${chs[0].slug}.md\n- Book overview Markdown mirror: ${SITE_URL}/books/${b.id}.md`
      : `- Full book Markdown mirror: ${SITE_URL}/books/${b.id}.md`;
    const bm = (sourceEntry.skillBenchmarks?.results || []).find(r => r.skill === skill.name);
    if (bm) {
      benchmarkLines = [
        '## Controlled Before-vs-After Benchmark',
        '',
        `- **Task:** ${bm.task}`,
        `- **Without skill:** ${bm.withoutSkill}`,
        `- **With skill:** ${bm.withSkill}`,
        `- **Reproduce locally (US$ 0):** \`${sourceEntry.skillBenchmarks.command}\``,
        '',
      ];
    }
  } else {
    const b = sourceEntry.book;
    const chs = (skill.chapterIds || [])
      .map(cid => sourceEntry.chapters.find(c => c.id === cid))
      .filter(Boolean);
    sourceLabel = `${b.title.en} (${(b.authors || []).join(', ')})`;
    sectionsSummary = chs.map(c => `Ch. ${c.num}: ${c.title.en} (${c.pages})`).join('; ');
    interactiveLinks = chs.map(c => `- Interactive chapter: ${SITE_URL}/books/${b.id}#${c.id}`);
    fullMdLink = `- Full book Markdown mirror: ${SITE_URL}/books/${b.id}.md`;
    const bm = (sourceEntry.skillBenchmarks?.results || []).find(r => r.skill === skill.name);
    if (bm) {
      benchmarkLines = [
        '## Controlled Before-vs-After Benchmark',
        '',
        `- **Task:** ${bm.task}`,
        `- **Without skill:** ${bm.withoutSkill}`,
        `- **With skill:** ${bm.withSkill}`,
        `- **Reproduce locally (US$ 0):** \`${sourceEntry.skillBenchmarks.command}\``,
        '',
      ];
    }
  }

  return [
    '---',
    `name: ${skill.name}`,
    `description: ${yamlStr(skill.description)}`,
    'license: MIT',
    'metadata:',
    '  author: software-engineering-brain',
    '  version: "1.0.0"',
    `  source_type: ${yamlStr(isArticle ? 'article-2026' : (isModularBook ? 'book-ledger-v1.1' : 'book'))}`,
    `  source_work: ${yamlStr(sourceLabel)}`,
    `  source_sections: ${yamlStr(sectionsSummary)}`,
    `  domain: ${yamlStr(skill.domain)}`,
    `  canonical_url: ${yamlStr(pageUrl)}`,
    `  raw_url: ${yamlStr(rawUrl)}`,
    '---',
    '',
    `# ${skill.title.en}`,
    '',
    `> Source: **${sourceLabel}** — ${sectionsSummary}.`,
    `> Load [references/${refFile}](references/${refFile}) only when you need the full section extraction, diagrams, worked examples, or provenance details.`,
    '',
    '## Default recommendation',
    '',
    skill.defaultRule,
    '',
    '## Workflow checklist',
    '',
    'Progress:',
    ...(skill.checklist?.en || []).map((step, i) => `- [ ] Step ${i + 1}: ${step}`),
    '',
    '## Structural blueprint',
    '',
    '```text',
    (skill.blueprint || '').trimEnd(),
    '```',
    '',
    '## Gotchas & LLM anti-patterns',
    '',
    ...(skill.gotchas?.en || []).map(g => `- ${g}`),
    '',
    '## Validation loop & acceptance gate',
    '',
    '1. Apply the pattern behind an explicit module, container, or harness boundary.',
    `2. Run verification: ${skill.validation?.en || ''}`,
    '3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.',
    '',
    ...benchmarkLines,
    '## Why this matters in the AI coding era',
    '',
    skill.aiEraTip?.en || '',
    '',
    '## References',
    '',
    `- Detailed reference: [references/${refFile}](references/${refFile})`,
    ...interactiveLinks,
    fullMdLink,
    '',
  ].join('\n');
}

export function generateAllLLMFiles(publicDir, brain) {
  const rawSkillsMap = {};

  // 1. Per-book Markdown mirrors (EN + PT-BR) + deepened chapter twins when present
  const bookMdEn = {};
  const deepenedChapterMdEn = [];
  for (const entry of brain.books) {
    const enMd = renderBookMd(entry, 'en');
    const ptMd = renderBookMd(entry, 'pt');
    bookMdEn[entry.book.id] = enMd;
    writeOut(publicDir, `books/${entry.book.id}.md`, enMd);
    writeOut(publicDir, `pt/books/${entry.book.id}.md`, ptMd);
    for (const chEntry of entry.extractedChapters || []) {
      const chEnMd = renderModularChapterMd(entry, chEntry, 'en');
      const chPtMd = renderModularChapterMd(entry, chEntry, 'pt');
      deepenedChapterMdEn.push(chEnMd);
      writeOut(publicDir, `books/${entry.book.id}/${chEntry.slug}.md`, chEnMd);
      writeOut(publicDir, `pt/books/${entry.book.id}/${chEntry.slug}.md`, chPtMd);
    }
  }

  // 1a. Modular ledger-tracked book & chapter Markdown mirrors (EN + PT-BR)
  const modularBookMdEn = {};
  for (const entry of brain.modularBooks || []) {
    const enBookMd = renderModularBookMd(entry, 'en');
    const ptBookMd = renderModularBookMd(entry, 'pt');
    modularBookMdEn[entry.book.id] = enBookMd;
    writeOut(publicDir, `books/${entry.book.id}.md`, enBookMd);
    writeOut(publicDir, `pt/books/${entry.book.id}.md`, ptBookMd);
    for (const chEntry of entry.extractedChapters || []) {
      writeOut(publicDir, `books/${entry.book.id}/${chEntry.slug}.md`, renderModularChapterMd(entry, chEntry, 'en'));
      writeOut(publicDir, `pt/books/${entry.book.id}/${chEntry.slug}.md`, renderModularChapterMd(entry, chEntry, 'pt'));
    }
  }

  // 1b. Per-article Markdown mirrors + index (EN + PT-BR)
  const articleMdEn = {};
  for (const entry of brain.articles || []) {
    const enMd = renderArticleMd(entry, 'en');
    const ptMd = renderArticleMd(entry, 'pt');
    articleMdEn[entry.article.id] = enMd;
    writeOut(publicDir, `articles/${entry.article.id}.md`, enMd);
    writeOut(publicDir, `pt/articles/${entry.article.id}.md`, ptMd);
  }
  for (const lang of ['en', 'pt']) {
    const isPt = lang === 'pt';
    const lines = [
      `# ${isPt ? 'Os 50 Melhores Artigos de IA e Engenharia de 2026' : 'The 50 Best AI & Engineering Articles of 2026'}`,
      '',
      `> ${brain.stats.articles}/${brain.stats.articlesPlanned} ${isPt ? 'artigos extraídos e verificados (prova independente >= 9/10)' : 'articles extracted and independently verified (>= 9/10 proof test)'}.`,
      '',
      `## ${isPt ? 'Artigos Verificados' : 'Verified Field Reports'}`,
      ...(brain.articles || []).map(e => {
        const a = e.article;
        const pfx = isPt ? '/pt' : '';
        return `- [${a.code} · ${a.title[lang]} (${a.org})](${SITE_URL}${pfx}/articles/${a.id}.md) — ${a.subtitle[lang]} (${e.verification?.testScore || 0}/10)`;
      }),
      '',
    ];
    writeOut(publicDir, isPt ? 'pt/articles.md' : 'articles.md', lines.join('\n'));
  }

  // 2. Concepts & Principles Markdown mirrors (EN + PT-BR)
  for (const lang of ['en', 'pt']) {
    const isPt = lang === 'pt';
    const totalBookCount = brain.stats.books + (brain.modularBooks?.length || 0);
    const lines = [
      `# ${isPt ? 'Princípios e Conceitos Fundamentais de Engenharia de Software' : 'Software Engineering Core Principles & Concepts'}`,
      '',
      `> ${brain.stats.principles} ${isPt ? 'princípios duradouros extraídos de' : 'enduring principles extracted across'} ${totalBookCount} ${isPt ? 'livros fundamentais' : 'foundational books'}.`,
      '',
    ];
    if (brain.crossBookMap?.clusters?.length) {
      lines.push(
        `## ${isPt ? 'Mapa Unificado Entre Livros (Consensos, Divergências e Contextos)' : 'Unified Cross-Book Concept Map (Agreements, Disagreements & Contexts)'}`,
        ''
      );
      for (const cl of brain.crossBookMap.clusters) {
        lines.push(`### ${cl.title[lang]}`);
        lines.push(`- **${isPt ? 'Fontes mescladas' : 'Merged sources'}:** ${(cl.mergedSources || []).map(ms => `${ms.code} ${ms.chapterRef}`).join(' · ')}`);
        lines.push(`- **${isPt ? 'Onde concordam' : 'Where authors agree'}:** ${cl.whereAuthorsAgree[lang]}`);
        lines.push(`- **${isPt ? 'Onde divergem' : 'Where authors disagree'}:** ${cl.whereAuthorsDisagree[lang]}`);
        for (const item of cl.whenEachAuthorIsRight || []) {
          lines.push(`  - **${item.authorBook}:** ${item.context[lang]}`);
        }
        lines.push('');
      }
    }
    for (const c of brain.allConcepts) {
      lines.push(`## ${c.name[lang]} (${c.bookCode})`, '', c.statement[lang], '');
    }
    writeOut(publicDir, isPt ? 'pt/concepts.md' : 'concepts.md', lines.join('\n'));
  }

  // 3. Individual agentskills.io SKILL.md + references/(chapter|article).md + manifest.json
  const manifestSkills = [];
  for (const sk of brain.allSkills) {
    const isArticle = sk.sourceType === 'article';
    const isModularBook = sk.sourceType === 'modular-book';
    const sourceEntry = isArticle
      ? brain.articleMap[sk.articleId]
      : (isModularBook ? brain.modularBookMap[sk.bookId] : brain.bookMap[sk.bookId]);
    const refFile = isArticle ? 'article.md' : 'chapter.md';
    const rawSkill = renderSkillMd(sk, sourceEntry);
    rawSkillsMap[sk.name] = rawSkill;
    writeOut(publicDir, `skills/${sk.name}/SKILL.md`, rawSkill);

    if (isArticle) {
      const secDocs = (sk.sectionIds || [])
        .map(sid => sourceEntry.sections.find(s => s.id === sid))
        .filter(Boolean)
        .map(sec => renderArticleSectionMd(sourceEntry, sec, 'en'))
        .join('\n---\n\n');
      writeOut(
        publicDir,
        `skills/${sk.name}/references/article.md`,
        `# Reference Article Sections for \`${sk.name}\`\n\n- Original source: ${sourceEntry.article.sourceUrl}\n\n${secDocs}\n`
      );
    } else if (isModularBook) {
      const chDocs = (sk.chapterIds || [])
        .map(cid => sourceEntry.extractedChapters.find(c => c.chapter?.id === cid || c.slug === cid))
        .filter(Boolean)
        .map(chEntry => renderModularChapterMd(sourceEntry, chEntry, 'en'))
        .join('\n---\n\n');
      writeOut(
        publicDir,
        `skills/${sk.name}/references/chapter.md`,
        `# Reference Chapter for \`${sk.name}\`\n\n${chDocs}\n`
      );
    } else {
      const chDocs = (sk.chapterIds || [])
        .map(cid => sourceEntry.chapters.find(c => c.id === cid))
        .filter(Boolean)
        .map(ch => renderChapterMd(sourceEntry, ch, 'en'))
        .join('\n---\n\n');
      writeOut(
        publicDir,
        `skills/${sk.name}/references/chapter.md`,
        `# Reference Chapters for \`${sk.name}\`\n\n${chDocs}\n`
      );
    }

    manifestSkills.push({
      name: sk.name,
      title: sk.title.en,
      titlePt: sk.title.pt,
      sourceType: sk.sourceType || 'book',
      domain: sk.domain,
      domainLabel: SKILL_DOMAINS[sk.domain]?.en || sk.domain,
      bookId: sk.bookId,
      bookCode: sk.bookCode,
      chapterIds: sk.chapterIds,
      description: sk.description,
      url: `${SITE_URL}/skills/${sk.name}`,
      skillMd: `${SITE_URL}/skills/${sk.name}/SKILL.md`,
      referenceMd: `${SITE_URL}/skills/${sk.name}/references/${refFile}`,
    });
  }

  writeOut(
    publicDir,
    'skills/manifest.json',
    JSON.stringify({
      schema: 'https://agentskills.io/manifest/v1',
      name: 'software-engineering-brain',
      version: '1.2.0',
      site: SITE_URL,
      count: manifestSkills.length,
      books: [...brain.books.map(b => b.book.id), ...(brain.modularBooks || []).map(b => b.book.id)],
      articles: (brain.articles || []).map(a => a.article.id),
      skills: manifestSkills,
    }, null, 2) + '\n'
  );

  // 4. /llms.txt (concise LLM entry point)
  const modBooksSummary = (brain.modularBooks || []).map(e => {
    const verified = e.extractedChapters.filter(c => Number.isFinite(c.verification?.testScore)).length;
    const figs = e.extractedChapters.reduce((s, c) => s + (c.diagramsAndVisuals?.length || 0), 0);
    return `${e.book.code}: ${e.extractedChapters.length}/${(e.ledger?.chapters || []).length} chapters extracted, ${verified}/${e.extractedChapters.length} blind-verified (>=9/10), ${figs} SVGs, ${e.skills.length} tested skills, ${(e.updates2025?.updates || []).length} 2025–2026 updates`;
  }).join('; ');
  const llmsTxt = [
    '# Software Engineering Brain',
    '',
    `> Bilingual (EN / PT-BR) software engineering knowledge brain distilled from ${brain.stats.books} complete foundational books (${brain.stats.pages} pages, ${brain.stats.chapters} chapters, ${brain.stats.diagrams} inspected diagrams) + ${(brain.modularBooks || []).length} ledger-tracked deep-extraction book (${modBooksSummary}) + ${brain.stats.articles}/${brain.stats.articlesPlanned} verified 2026 primary-source engineering articles and ${brain.stats.skills} agentskills.io Agent Skills.`,
    '',
    '## Books (Markdown Mirrors)',
    ...brain.books.flatMap(e => [
      `- [${e.book.title.en} (${e.book.code})](${SITE_URL}/books/${e.book.id}.md): ${e.chapters.length} chapters${e.ledger ? ` · ${(e.ledger.items || []).length}-item ledger · ${(e.extractedChapters || []).length} deeply extracted chapters` : ''} · ${e.book.subtitle.en} ([PT-BR](${SITE_URL}/pt/books/${e.book.id}.md))`,
      ...(e.extractedChapters || []).map(ch => {
        const verStr = Number.isFinite(ch.verification?.testScore)
          ? `verified ${ch.verification.testScore}/${ch.verification.testTotal || 10}`
          : 'extracted, pending blind exam';
        return `  - [${e.book.code} Ch.${ch.chapter.num}: ${ch.chapter.title.en}](${SITE_URL}/books/${e.book.id}/${ch.slug}.md) (${ch.sections.length} sections, ${(ch.diagramsAndVisuals || []).length} SVGs, ${verStr} · [PT-BR](${SITE_URL}/pt/books/${e.book.id}/${ch.slug}.md))`;
      }),
    ]),
    ...(brain.modularBooks || []).flatMap(e => [
      `- [${e.book.title.en} (${e.book.code})](${SITE_URL}/books/${e.book.id}.md): ${(e.ledger?.chapters || []).length}-chapter ledger (${(e.ledger?.items || []).length} items) · ${e.extractedChapters.length} extracted chapters · ${e.book.subtitle.en} ([PT-BR](${SITE_URL}/pt/books/${e.book.id}.md))`,
      ...e.extractedChapters.map(ch => {
        const verStr = Number.isFinite(ch.verification?.testScore)
          ? `verified ${ch.verification.testScore}/${ch.verification.testTotal || 10}`
          : 'extracted, pending blind exam';
        return `  - [${e.book.code} Ch.${ch.chapter.num}: ${ch.chapter.title.en}](${SITE_URL}/books/${e.book.id}/${ch.slug}.md) (${ch.sections.length} sections, ${ch.diagramsAndVisuals.length} SVGs, ${verStr} · [PT-BR](${SITE_URL}/pt/books/${e.book.id}/${ch.slug}.md))`;
      }),
    ]),
    '',
    '## 2026 Engineering Field Reports (Markdown Mirrors)',
    `- [All 2026 Field Reports Index (EN)](${SITE_URL}/articles.md) · [PT-BR](${SITE_URL}/pt/articles.md)`,
    ...(brain.articles || []).map(e => {
      const a = e.article;
      return `- [${a.code} · ${a.title.en} (${a.org})](${SITE_URL}/articles/${a.id}.md): ${a.subtitle.en} ([PT-BR](${SITE_URL}/pt/articles/${a.id}.md))`;
    }),
    '',
    '## Cross-Book Knowledge & Machine Indexes',
    `- [Full Corpus (llms-full.txt)](${SITE_URL}/llms-full.txt)`,
    `- [Core Principles & Cross-Book Concept Map (EN)](${SITE_URL}/concepts.md) · [PT-BR](${SITE_URL}/pt/concepts.md)`,
    `- [Agent Skills Manifest (JSON)](${SITE_URL}/skills/manifest.json) (${brain.stats.skills} skills)`,
    `- [Search Index (JSON)](${SITE_URL}/search-index.json)`,
    `- [Structured Brain Index (JSON)](${SITE_URL}/knowledge/brain.json)`,
    '',
    '## Installable Agent Skills (agentskills.io)',
    ...brain.allSkills.map(s => `- [${s.name}](${SITE_URL}/skills/${s.name}/SKILL.md) (${s.bookCode} · ${s.domain}): ${s.description}`),
    '',
  ].join('\n');
  writeOut(publicDir, 'llms.txt', llmsTxt);

  // 5. /llms-full.txt (complete English corpus for full-context LLM ingestion)
  const llmsFull = [
    '# Software Engineering Brain — Complete Corpus',
    '',
    `Generated from ${brain.stats.books} foundational books (${brain.stats.chapters} chapters, including complete blind-verified ledger extractions of FSA2 27/27 + 241 SVGs, SAHP 15/15 + 228 SVGs, AIE 10/10 + 161 SVGs, and WELC 25/25 + 78 SVGs), ${(brain.modularBooks || []).length} standalone modular ledger-tracked book (DLWP3 all 19 chapters + 190 SVGs + 14 primary-source 2025–2026 updates + 5 tested Agent Skills), ${brain.stats.articles} verified 2026 engineering articles, and ${brain.stats.skills} Agent Skills (25 controlled skill benchmarks across 5 deepened books: 96/96 chapters verified, 2,911 ledger items, 898 original SVGs, 43 primary 2025–2026 updates).`,
    '',
    ...brain.books.map(e => bookMdEn[e.book.id]),
    ...deepenedChapterMdEn,
    ...(brain.modularBooks || []).map(e => modularBookMdEn[e.book.id]),
    '# 2026 Engineering Field Reports',
    '',
    ...(brain.articles || []).map(e => articleMdEn[e.article.id]),
    '# Installable Agent Skills (SKILL.md)',
    '',
    ...brain.allSkills.map(s => rawSkillsMap[s.name]),
  ].join('\n\n');
  writeOut(publicDir, 'llms-full.txt', llmsFull);

  // 6. /search-index.json (bilingual search index for client-side search & ⌘K)
  const searchEntries = [];
  for (const e of brain.books) {
    const b = e.book;
    searchEntries.push({
      type: 'book',
      badge: b.code,
      en: b.title.en,
      pt: b.title.pt,
      subEn: `${e.chapters.length} ch. · ${b.subtitle.en}`,
      subPt: `${e.chapters.length} caps. · ${b.subtitle.pt}`,
      url: `/books/${b.id}`,
      ptUrl: `/pt/books/${b.id}`,
      hay: `${b.code} ${b.title.en} ${b.title.pt} ${b.subtitle.en} ${b.subtitle.pt} ${(b.authors || []).join(' ')} ${b.thesis.en} ${b.thesis.pt}`,
    });

    for (const ch of e.chapters) {
      const secText = (ch.sections || []).map(s => `${s.title.en} ${s.title.pt}`).join(' ');
      searchEntries.push({
        type: 'chapter',
        badge: `${b.code} Ch.${ch.num}`,
        en: ch.title.en,
        pt: ch.title.pt,
        subEn: ch.coreIdea.en,
        subPt: ch.coreIdea.pt,
        url: `/books/${b.id}#${ch.id}`,
        ptUrl: `/pt/books/${b.id}#${ch.id}`,
        hay: `${b.code} ch ${ch.num} cap ${ch.num} ${ch.title.en} ${ch.title.pt} ${ch.coreIdea.en} ${ch.coreIdea.pt} ${ch.focus.en} ${ch.focus.pt} ${secText} ${ch.searchTerms || ''}`,
      });
    }

    for (const chEntry of e.extractedChapters || []) {
      const ch = chEntry.chapter;
      for (const sec of chEntry.sections || []) {
        searchEntries.push({
          type: 'section',
          badge: `${b.code} §${sec.num}`,
          en: sec.title.en,
          pt: sec.title.pt,
          subEn: sec.plainIdea.en,
          subPt: sec.plainIdea.pt,
          url: `/books/${b.id}/${chEntry.slug}#${sec.id}`,
          ptUrl: `/pt/books/${b.id}/${chEntry.slug}#${sec.id}`,
          hay: `${b.code} ch ${ch.num} ${sec.num} ${sec.title.en} ${sec.title.pt} ${sec.plainIdea.en} ${sec.plainIdea.pt} ${sec.searchTerms || ''}`,
        });
      }
    }
    for (const u of e.updates2025?.updates || []) {
      const targetCh = (e.extractedChapters || []).find(c => c.chapter.num === u.chapterNum);
      const baseRoute = targetCh ? `/books/${b.id}/${targetCh.slug}#${u.id}` : `/books/${b.id}#${u.id}`;
      searchEntries.push({
        type: 'update-2025-2026',
        badge: `${b.code} · ${u.stance.toUpperCase()}`,
        en: u.title.en,
        pt: u.title.pt,
        subEn: u.relationToBook.en,
        subPt: u.relationToBook.pt,
        url: baseRoute,
        ptUrl: `/pt${baseRoute}`,
        hay: `${b.code} 2025 2026 ${u.stance} ${u.title.en} ${u.title.pt} ${u.authors} ${u.whatChanged.en} ${u.whatChanged.pt}`,
      });
    }
  }

  // Modular ledger-tracked books, chapters, sections, and 2025-2026 updates
  for (const e of brain.modularBooks || []) {
    const b = e.book;
    searchEntries.push({
      type: 'book',
      badge: b.code,
      en: b.title.en,
      pt: b.title.pt,
      subEn: `${(e.ledger?.chapters || []).length}-ch. ledger · ${b.subtitle.en}`,
      subPt: `Ledger de ${(e.ledger?.chapters || []).length} caps. · ${b.subtitle.pt}`,
      url: `/books/${b.id}`,
      ptUrl: `/pt/books/${b.id}`,
      hay: `${b.code} ${b.title.en} ${b.title.pt} ${b.subtitle.en} ${b.subtitle.pt} ${(b.authors || []).join(' ')} ${b.thesis.en} ${b.thesis.pt} keras deep learning chollet watson`,
    });

    for (const chEntry of e.extractedChapters || []) {
      const ch = chEntry.chapter;
      searchEntries.push({
        type: 'chapter',
        badge: `${b.code} Ch.${ch.num}`,
        en: ch.title.en,
        pt: ch.title.pt,
        subEn: ch.coreIdea.en,
        subPt: ch.coreIdea.pt,
        url: `/books/${b.id}/${chEntry.slug}`,
        ptUrl: `/pt/books/${b.id}/${chEntry.slug}`,
        hay: `${b.code} ch ${ch.num} cap ${ch.num} ${ch.title.en} ${ch.title.pt} ${ch.coreIdea.en} ${ch.coreIdea.pt} overfitting generalization validation manifold dropout regularization`,
      });

      for (const sec of chEntry.sections || []) {
        searchEntries.push({
          type: 'section',
          badge: `${b.code} §${sec.num}`,
          en: sec.title.en,
          pt: sec.title.pt,
          subEn: sec.plainIdea.en,
          subPt: sec.plainIdea.pt,
          url: `/books/${b.id}/${chEntry.slug}#${sec.id}`,
          ptUrl: `/pt/books/${b.id}/${chEntry.slug}#${sec.id}`,
          hay: `${b.code} ${sec.num} ${sec.title.en} ${sec.title.pt} ${sec.plainIdea.en} ${sec.plainIdea.pt} ${sec.searchTerms || ''}`,
        });
      }
    }

    for (const u of e.updates2025?.updates || []) {
      const targetCh = e.extractedChapters.find(c => c.chapter.num === u.chapterNum) || e.extractedChapters[0];
      const baseRoute = targetCh ? `/books/${b.id}/${targetCh.slug}#${u.id}` : `/books/${b.id}#updates-2025`;
      searchEntries.push({
        type: 'update-2025-2026',
        badge: `${b.code} · ${u.stance.toUpperCase()}`,
        en: u.title.en,
        pt: u.title.pt,
        subEn: u.relationToBook.en,
        subPt: u.relationToBook.pt,
        url: baseRoute,
        ptUrl: `/pt${baseRoute}`,
        hay: `${b.code} 2025 2026 ${u.stance} ${u.title.en} ${u.title.pt} ${u.authors} ${u.whatChanged.en} ${u.whatChanged.pt} ${u.searchTerms || ''}`,
      });
    }
  }

  for (const cl of brain.crossBookMap?.clusters || []) {
    searchEntries.push({
      type: 'cross-book',
      badge: 'CROSS-BOOK',
      en: cl.title.en,
      pt: cl.title.pt,
      subEn: cl.whereAuthorsAgree.en,
      subPt: cl.whereAuthorsAgree.pt,
      url: `/concepts#cluster-${cl.id}`,
      ptUrl: `/pt/concepts#cluster-${cl.id}`,
      hay: `cross book agreement disagreement ${cl.title.en} ${cl.title.pt} ${cl.searchTerms || ''}`,
    });
  }

  for (const e of brain.articles || []) {
    const a = e.article;
    searchEntries.push({
      type: 'article',
      badge: `${a.code} · ${a.org}`,
      en: a.title.en,
      pt: a.title.pt,
      subEn: a.subtitle.en,
      subPt: a.subtitle.pt,
      url: `/articles/${a.id}`,
      ptUrl: `/pt/articles/${a.id}`,
      hay: `${a.code} ${a.org} ${a.author} ${a.track} ${a.title.en} ${a.title.pt} ${a.subtitle.en} ${a.subtitle.pt} ${a.understanding?.centralArgument?.en || ''} ${a.understanding?.centralArgument?.pt || ''}`,
    });

    for (const sec of e.sections || []) {
      searchEntries.push({
        type: 'article-section',
        badge: `${a.code} §${sec.num}`,
        en: sec.title.en,
        pt: sec.title.pt,
        subEn: sec.plainIdea.en,
        subPt: sec.plainIdea.pt,
        url: `/articles/${a.id}#${sec.id}`,
        ptUrl: `/pt/articles/${a.id}#${sec.id}`,
        hay: `${a.code} ${a.org} ${sec.title.en} ${sec.title.pt} ${sec.plainIdea.en} ${sec.plainIdea.pt} ${sec.searchTerms || ''}`,
      });
    }
  }

  for (const c of brain.allConcepts) {
    searchEntries.push({
      type: 'concept',
      badge: `${c.bookCode} Principle`,
      en: c.name.en,
      pt: c.name.pt,
      subEn: c.statement.en,
      subPt: c.statement.pt,
      url: `/concepts#${c.id}`,
      ptUrl: `/pt/concepts#${c.id}`,
      hay: `${c.bookCode} ${c.name.en} ${c.name.pt} ${c.statement.en} ${c.statement.pt} ${c.pillar}`,
    });
  }

  for (const s of brain.allSkills) {
    searchEntries.push({
      type: 'skill',
      badge: `SKILL · ${s.bookCode}`,
      en: `${s.name} — ${s.title.en}`,
      pt: `${s.name} — ${s.title.pt}`,
      subEn: s.description,
      subPt: s.descriptionPt,
      url: `/skills/${s.name}`,
      ptUrl: `/pt/skills/${s.name}`,
      rawSkillUrl: `/skills/${s.name}/SKILL.md`,
      hay: `skill ${s.name} ${s.domain} ${s.bookCode} ${s.title.en} ${s.title.pt} ${s.description} ${s.descriptionPt} ${s.defaultRule}`,
    });
  }

  writeOut(publicDir, 'search-index.json', JSON.stringify(searchEntries));

  // 7. /knowledge/brain.json (clean programmatic graph summary)
  const brainSummary = {
    version: '1.2.0',
    stats: brain.stats,
    books: brain.books.map(e => ({
      id: e.book.id,
      code: e.book.code,
      pillar: e.book.pillar,
      title: e.book.title,
      authors: e.book.authors,
      year: e.book.year,
      totalPages: e.book.totalPages,
      chaptersCount: e.chapters.length,
      skillsCount: e.skills.length,
      ...(e.ledger ? {
        ledgerItems: (e.ledger.items || []).length,
        updates2025Count: (e.updates2025?.updates || []).length,
        deepenedChapters: (e.extractedChapters || []).map(c => ({
          num: c.chapter.num,
          slug: c.slug,
          title: c.chapter.title,
          sectionsCount: c.sections.length,
          figuresCount: (c.diagramsAndVisuals || []).length,
          testScore: c.verification?.testScore || null,
          markdownEn: `/books/${e.book.id}/${c.slug}.md`,
          markdownPt: `/pt/books/${e.book.id}/${c.slug}.md`,
        })),
      } : {}),
      markdownEn: `/books/${e.book.id}.md`,
      markdownPt: `/pt/books/${e.book.id}.md`,
    })),
    modularBooks: (brain.modularBooks || []).map(e => ({
      id: e.book.id,
      code: e.book.code,
      pillar: e.book.pillar,
      title: e.book.title,
      authors: e.book.authors,
      year: e.book.year,
      ledgerChapters: (e.ledger?.chapters || []).length,
      ledgerItems: (e.ledger?.items || []).length,
      extractedChapters: e.extractedChapters.map(c => ({
        num: c.chapter.num,
        slug: c.slug,
        title: c.chapter.title,
        sectionsCount: c.sections.length,
        figuresCount: c.diagramsAndVisuals.length,
        testScore: c.verification?.testScore || null,
        markdownEn: `/books/${e.book.id}/${c.slug}.md`,
        markdownPt: `/pt/books/${e.book.id}/${c.slug}.md`,
      })),
      updates2025Count: (e.updates2025?.updates || []).length,
      skillsCount: e.skills.length,
      markdownEn: `/books/${e.book.id}.md`,
      markdownPt: `/pt/books/${e.book.id}.md`,
    })),
    crossBookClustersCount: (brain.crossBookMap?.clusters || []).length,
    articles2026: (brain.articles || []).map(e => ({
      id: e.article.id,
      num: e.article.num,
      code: e.article.code,
      track: e.article.track,
      org: e.article.org,
      author: e.article.author,
      publishedDate: e.article.publishedDate,
      sourceUrl: e.article.sourceUrl,
      title: e.article.title,
      sectionsCount: e.sections.length,
      skillsCount: (e.skills || []).length,
      testScore: e.verification?.testScore || null,
      markdownEn: `/articles/${e.article.id}.md`,
      markdownPt: `/pt/articles/${e.article.id}.md`,
    })),
    tracks: brain.tracks,
    explainers: brain.explainers,
    skillsManifest: '/skills/manifest.json',
    searchIndex: '/search-index.json',
  };
  writeOut(publicDir, 'knowledge/brain.json', JSON.stringify(brainSummary, null, 2) + '\n');

  return { rawSkillsMap, searchCount: searchEntries.length };
}
