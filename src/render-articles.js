// Bilingual HTML renderers for 2026 Engineering Field Reports (/articles hub & /articles/<slug> reader).
// Grounded in Refero research: Cohere Research Blog (2155a8a7) + Factory Technical Article (454fe1f9)
// + Refcat Twilio/Atlassian/Stripe KB tokens locked in docs/DESIGN-SPEC.md.
import { ICONS } from './icons.js';
import { ARTICLE_TRACKS, SITE_URL } from './synthesis.js';

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = s => esc(s).replace(/"/g, '&quot;');
const fmtInline = s => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

function locPath(lang, route) {
  const clean = route === '/' ? '' : route;
  return lang === 'pt' ? `/pt${clean || '/'}` : (clean || '/');
}

function stanceBadge(stance, isPt) {
  const map = {
    confirms: { cls: 'tag-ok', label: isPt ? 'Confirma' : 'Confirms' },
    updates: { cls: 'tag-accent', label: isPt ? 'Atualiza (2026)' : 'Updates (2026)' },
    contradicts: { cls: 'tag-heat', label: isPt ? 'Contradiz' : 'Contradicts' },
  };
  const m = map[stance] || { cls: '', label: stance };
  return `<span class="tag ${m.cls}">${esc(m.label)}</span>`;
}

export function renderArticlesHubPage(brain, lang, layout) {
  const isPt = lang === 'pt';
  const tr = (en, pt) => (isPt ? pt : en);
  const t = o => (o && typeof o === 'object' ? (o[lang] || o.en || '') : String(o || ''));
  const manifest = brain.articleManifest || { collection: { tracks: [] }, articles: [] };
  const tracks = manifest.collection?.tracks || [];
  const planned = manifest.articles || [];
  const verifiedCount = brain.articles.length;
  const pct = planned.length ? Math.round((verifiedCount / planned.length) * 100) : 0;

  const trackGroupsHtml = tracks.map(tk => {
    const items = planned.filter(it => it.track === tk.id);
    const doneInTrack = items.filter(it => brain.articleMap[it.id]).length;
    return `
      <section class="article-track-block" data-track-block="${tk.id}">
        <div class="article-track-head">
          <div>
            <div class="marker"><span class="marker-num">[${tr('TRACK', 'TRILHA')} ${esc(tk.num)}]</span><span class="marker-sep">·</span><span>${doneInTrack}/${items.length} ${tr('VERIFIED', 'VERIFICADOS')}</span></div>
            <h2>${esc(t(tk.title))}</h2>
            <p>${esc(t(tk.summary))}</p>
          </div>
        </div>
        <div class="articles-table">
          ${items.map(it => {
            const full = brain.articleMap[it.id];
            const isVerified = Boolean(full);
            const titleText = full ? t(full.article.title) : it.title;
            const subtitleText = full ? t(full.article.subtitle) : '';
            const searchBlob = `${it.code} ${it.org} ${it.title} ${full ? `${full.article.title.en} ${full.article.title.pt} ${full.article.subtitle.en} ${full.article.subtitle.pt}` : ''}`;
            const mdHref = isPt ? `/pt/articles/${it.id}.md` : `/articles/${it.id}.md`;
            return `
              <article class="article-row${isVerified ? ' is-verified' : ' is-queued'}"
                data-article-row data-track="${it.track}" data-status="${isVerified ? 'verified' : 'queued'}"
                data-search="${escAttr(searchBlob)}">
                <div class="article-row-num">${esc(it.code)}</div>
                <div class="article-row-body">
                  <div class="article-row-meta">
                    <span class="tag">${esc(it.org)}</span>
                    ${isVerified
                      ? `<span class="tag tag-ok">${tr('Verified', 'Verificado')} ${full.verification.testScore}/10</span>
                         <span class="tag tag-accent">${full.sections.length} ${tr('sections', 'seções')} · ${(full.skills || []).length} skills</span>`
                      : `<span class="tag">${tr('Queued in 50-article ledger', 'Na fila do catálogo de 50')}</span>`}
                  </div>
                  <h3>${isVerified
                    ? `<a href="${locPath(lang, `/articles/${it.id}`)}">${esc(titleText)}</a>`
                    : `<span>${esc(titleText)}</span>`}
                  </h3>
                  ${subtitleText ? `<p>${esc(subtitleText)}</p>` : ''}
                </div>
                <div class="article-row-actions">
                  ${isVerified ? `
                    <a class="btn btn-primary btn-sm" href="${locPath(lang, `/articles/${it.id}`)}">${tr('Read extraction →', 'Ler extração →')}</a>
                    <a class="btn btn-ghost btn-sm" href="${mdHref}">.md</a>
                  ` : `
                    <a class="btn btn-ghost btn-sm" href="${escAttr(it.url)}" target="_blank" rel="noopener">${tr('Original ↗', 'Original ↗')}</a>
                  `}
                </div>
              </article>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }).join('');

  const bodyHtml = `
    <section class="band" data-articles-hub>
      <div class="marker">
        <span class="marker-num">[2026 FIELD REPORTS]</span>
        <span class="marker-sep">·</span>
        <span>${verifiedCount} / ${planned.length} ${tr('VERIFIED EXTRACTIONS', 'EXTRAÇÕES VERIFICADAS')} (${pct}%)</span>
      </div>
      <div class="book-header-row" style="border-bottom:0;padding-bottom:0;margin-bottom:18px">
        <div>
          <h1>${tr('The 50 Best AI & Engineering Articles of 2026', 'Os 50 Melhores Artigos de IA e Engenharia de 2026')}</h1>
          <p style="margin-top:8px;color:var(--ink-muted);max-width:72ch">${tr(
            'Primary-source engineering field reports distilled with the exact same rigor as our foundational books: complete source ledger, strict Author-vs-Inferred provenance separation, independent 10-question proof tests (>=9/10), cross-book 2026 bridges, and actionable Agent Skills.',
            'Relatos de engenharia de fontes primárias destilados com o mesmo rigor dos nossos livros fundamentais: inventário completo (ledger), separação explícita entre o que o autor diz e inferências, prova independente de 10 perguntas (>=9/10), pontes 2026 para os livros e Agent Skills acionáveis.'
          )}</p>
        </div>
        <div class="copy-bar">
          <a class="btn btn-secondary btn-sm" href="${isPt ? '/pt/articles.md' : '/articles.md'}">${ICONS.download} articles.md</a>
          <a class="btn btn-ghost btn-sm" href="${escAttr(manifest.collection?.sourceUrl || 'https://hungrymindsdev.substack.com/p/the-50-best-ai-and-engineering-articles')}" target="_blank" rel="noopener">${tr('Hungry Minds Source ↗', 'Lista Hungry Minds ↗')}</a>
        </div>
      </div>

      <!-- Coverage Strip -->
      <div class="metrics-strip" style="border:1px solid var(--rule);border-radius:var(--r-md);margin-bottom:22px;background:var(--surface)">
        <div class="metric-cell"><span class="metric-val">${verifiedCount}/${planned.length}</span><span class="metric-lbl">${tr('Articles Verified', 'Artigos Verificados')}</span></div>
        <div class="metric-cell"><span class="metric-val">${brain.stats.articleSections}</span><span class="metric-lbl">${tr('Extracted Sections', 'Seções Extraídas')}</span></div>
        <div class="metric-cell"><span class="metric-val">${brain.stats.articleDiagrams}</span><span class="metric-lbl">${tr('Inspected Visuals', 'Diagramas Inspecionados')}</span></div>
        <div class="metric-cell"><span class="metric-val">${brain.stats.articleSkills}</span><span class="metric-lbl">${tr('2026 Agent Skills', 'Agent Skills 2026')}</span></div>
        <div class="metric-cell"><span class="metric-val">≥9/10</span><span class="metric-lbl">${tr('Independent Proof Gate', 'Nota Mínima na Prova')}</span></div>
        <div class="metric-cell"><span class="metric-val">EN+PT</span><span class="metric-lbl">${tr('Bilingual + Markdown', 'Bilíngue + Markdown')}</span></div>
      </div>

      <!-- Filter Bar (Cohere Research Blog pattern) -->
      <div class="filter-bar">
        <input type="search" data-article-search class="toc-filter" style="max-width:300px;margin:0" placeholder="${tr('Filter 50 articles (org, topic, symptom)…', 'Filtrar 50 artigos (empresa, tema, sintoma)…')}">
        <button class="filter-pill" type="button" data-article-track="all" aria-pressed="true">${tr('All 5 Tracks', 'Todas as 5 Trilhas')}</button>
        ${tracks.map(tk => `<button class="filter-pill" type="button" data-article-track="${tk.id}" aria-pressed="false">${esc(tk.num)} · ${esc(t(tk.title))}</button>`).join('')}
        <button class="filter-pill" type="button" data-article-status="verified" aria-pressed="false">${tr('Verified only', 'Apenas verificados')} (${verifiedCount})</button>
      </div>

      ${trackGroupsHtml}
    </section>
  `;

  return layout({
    lang,
    route: '/articles',
    title: tr('2026 Engineering Articles (Top 50)', 'Artigos de Engenharia 2026 (Top 50)'),
    description: tr(
      'Deep bilingual extractions, independent proof tests, cross-book bridges, and Agent Skills for the 50 best AI and engineering articles of 2026.',
      'Extrações profundas bilíngues, provas independentes, pontes com os livros e Agent Skills para os 50 melhores artigos de IA e engenharia de 2026.'
    ),
    mdAlt: isPt ? '/pt/articles.md' : '/articles.md',
    bodyHtml,
  });
}

export function renderArticleDetailPage(brain, entry, lang, layout) {
  const isPt = lang === 'pt';
  const tr = (en, pt) => (isPt ? pt : en);
  const t = o => (o && typeof o === 'object' ? (o[lang] || o.en || '') : String(o || ''));
  const tArr = o => (o && typeof o === 'object' ? (o[lang] || o.en || []) : []);
  const a = entry.article;
  const track = ARTICLE_TRACKS[a.track];
  const mdUrl = isPt ? `/pt/articles/${a.id}.md` : `/articles/${a.id}.md`;
  const artSkills = brain.skillsByArticle?.[a.id] || [];
  const ver = entry.verification;

  const tocHtml = [
    `<div class="toc-part-lbl">${esc(a.code)} · ${tr('Sections', 'Seções')}</div>`,
    ...entry.sections.map(s => `<a class="toc-link" href="#${s.id}"><span class="toc-num">${String(s.num).padStart(2, '0')}</span><span>${esc(t(s.title))}</span></a>`),
    ...(entry.diagramsAndVisuals?.length ? [`<a class="toc-link" href="#diagrams"><span class="toc-num">VG</span><span>${tr('Diagrams & Visuals', 'Diagramas e Visuais')}</span></a>`] : []),
    ...(entry.bookUpdates?.length ? [`<a class="toc-link" href="#book-bridges"><span class="toc-num">26</span><span>${tr('2026 Book Bridges', 'Pontes com Livros')}</span></a>`] : []),
    `<a class="toc-link" href="#verification"><span class="toc-num">QA</span><span>${tr('Verification Proof', 'Prova de Verificação')}</span></a>`,
  ].join('');

  const sectionsHtml = entry.sections.map(sec => {
    const searchBlob = `${sec.num} ${sec.title.en} ${sec.title.pt} ${sec.plainIdea.en} ${sec.plainIdea.pt} ${sec.searchTerms || ''}`;
    return `
      <article class="chapter" id="${sec.id}" data-search="${escAttr(searchBlob)}">
        <div class="marker">
          <span class="marker-num">[${tr('SEC', 'SEÇÃO')} ${String(sec.num).padStart(2, '0')} / ${entry.sections.length}]</span>
          <span class="marker-sep">·</span>
          <span>${esc(sec.sourceHeading)}</span>
        </div>
        <h2>${esc(t(sec.title))}</h2>
        <div class="chapter-core">${fmtInline(t(sec.plainIdea))}</div>

        <div class="chapter-sub">${tr('Full Theory & Reasoning', 'Teoria Completa e Raciocínio')}</div>
        ${tArr(sec.fullTheory).map(p => `<p>${fmtInline(p)}</p>`).join('')}

        ${sec.principle ? `
          <div class="chapter-sub">${tr('Principle & Rule', 'Princípio e Regra')}</div>
          <div class="principles-list">
            <div class="principle-row">
              <div class="principle-name">${esc(t(sec.principle.name))}</div>
              <div class="principle-rule">${fmtInline(t(sec.principle.rule))}</div>
              <div class="principle-why">${fmtInline(t(sec.principle.rationale))}</div>
            </div>
          </div>
        ` : ''}

        ${sec.provenance ? `
          <div class="chapter-sub">${tr('Source Provenance Separation', 'Separação de Proveniência da Fonte')}</div>
          <div class="provenance-grid">
            <div class="prov-col">
              <div class="prov-head"><span class="tag tag-ok">${tr('Author Says (Primary Fact)', 'O Autor Afirma (Fato Primário)')}</span></div>
              <ul>${tArr(sec.provenance.authorSays).map(x => `<li>${fmtInline(x)}</li>`).join('')}</ul>
            </div>
            <div class="prov-col">
              <div class="prov-head"><span class="tag tag-accent">${tr('What We Infer', 'Inferência de Engenharia')}</span></div>
              <ul>${tArr(sec.provenance.inferred).map(x => `<li>${fmtInline(x)}</li>`).join('')}</ul>
            </div>
          </div>
          ${sec.provenance.createdExamplesNote ? `<p class="prov-note">${fmtInline(t(sec.provenance.createdExamplesNote))}</p>` : ''}
        ` : ''}

        ${sec.workedExample ? `
          <div class="chapter-sub">${tr('Worked Example', 'Exemplo Prático')}${sec.workedExample.isOriginalCreation ? ` · ${tr('Original Created Example', 'Exemplo Criado para Ensino')}` : ''}</div>
          <div class="example-box">
            <h4>${esc(t(sec.workedExample.title))}</h4>
            <div class="example-grid">
              <div><div class="example-lbl">${tr('Scenario', 'Cenário')}</div><div>${fmtInline(t(sec.workedExample.scenario))}</div></div>
              <div><div class="example-lbl">${tr('Implementation', 'Implementação')}</div><div>${fmtInline(t(sec.workedExample.implementation))}</div></div>
            </div>
            ${sec.workedExample.codeOrBlueprint ? `
              <div class="code-stage">
                <div class="stage-bar">
                  <span class="stage-bar-title">${tr('Code / Operational Blueprint', 'Código / Blueprint Operacional')}</span>
                  <button class="stage-copy" type="button" data-copy-target="#ex-${sec.id}">${tr('Copy', 'Copiar')}</button>
                </div>
                <pre id="ex-${sec.id}"><code>${esc(sec.workedExample.codeOrBlueprint)}</code></pre>
              </div>
            ` : ''}
            <div class="example-outcome"><strong>${tr('Outcome:', 'Resultado:')}</strong> ${fmtInline(t(sec.workedExample.outcome))}</div>
          </div>
        ` : ''}

        ${sec.howToApply ? `
          <div class="chapter-sub">${tr('How to Apply Step by Step', 'Como Aplicar Passo a Passo')}</div>
          <ol class="steps-ol">${tArr(sec.howToApply.steps).map(s => `<li>${fmtInline(s)}</li>`).join('')}</ol>
          <div class="apply-grid">
            <div class="apply-box"><strong>${tr('Where to use', 'Onde usar')}</strong>${fmtInline(t(sec.howToApply.whereToUse))}</div>
            <div class="apply-box"><strong>${tr('When NOT to use', 'Quando NÃO usar')}</strong>${fmtInline(t(sec.howToApply.whenToAvoid))}</div>
          </div>
          <div class="apply-box" style="margin-top:10px"><strong>${tr('Verification check', 'Critério de verificação')}</strong>${fmtInline(t(sec.howToApply.verificationCheck))}</div>
        ` : ''}

        ${sec.tradeOffs?.length ? `
          <div class="chapter-sub">${tr('Trade-Offs', 'Trade-Offs')}</div>
          <div class="tradeoff-list">
            ${sec.tradeOffs.map(tf => `
              <div class="tradeoff-item">
                <div class="tradeoff-q">${fmtInline(t(tf.decision))}</div>
                <p class="tradeoff-a">${fmtInline(t(tf.analysis))}</p>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${tArr(sec.antiPatterns).length ? `
          <div class="chapter-sub">${tr('Common Mistakes & Anti-Patterns', 'Erros Comuns e Anti-Padrões')}</div>
          <ul class="anti-list">${tArr(sec.antiPatterns).map(ap => `<li>${fmtInline(ap)}</li>`).join('')}</ul>
        ` : ''}

        ${sec.links?.length ? `
          <div class="chapter-sub">${tr('Connections Across Books & 2026 Articles', 'Conexões com Livros e Artigos de 2026')}</div>
          <div class="tradeoff-list">
            ${sec.links.map(lk => {
              let href = locPath(lang, '/concepts');
              let label = lk.targetId;
              if (lk.targetType === 'book' && brain.bookMap[lk.targetId]) {
                const bk = brain.bookMap[lk.targetId].book;
                href = locPath(lang, `/books/${lk.targetId}${lk.targetSection ? '#' + lk.targetSection : ''}`);
                label = `${bk.code} · ${t(bk.title)}`;
              } else if (lk.targetType === 'article' && brain.articleMap[lk.targetId]) {
                const ar = brain.articleMap[lk.targetId].article;
                href = locPath(lang, `/articles/${lk.targetId}`);
                label = `${ar.code} · ${t(ar.title)}`;
              } else if (lk.targetType === 'article') {
                href = locPath(lang, '/articles');
              }
              return `
                <div class="tradeoff-item">
                  <div class="tradeoff-q" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px">
                    ${stanceBadge(lk.relationType, isPt)}
                    <a href="${href}">${esc(label)}</a>
                  </div>
                  <p class="tradeoff-a">${fmtInline(t(lk.explanation))}</p>
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}
      </article>
    `;
  }).join('');

  const bodyHtml = `
    <div class="reader-layout">
      <aside class="reader-left" aria-label="${tr('Article sections', 'Seções do artigo')}">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;font-family:var(--font-mono);font-size:11.5px;color:var(--ink-muted)">
          <span>${esc(a.code)}</span>
          <span data-chapter-count>${entry.sections.length} / ${entry.sections.length}</span>
        </div>
        <input class="toc-filter" type="search" data-toc-filter placeholder="${tr('Filter sections…', 'Filtrar seções…')}" aria-label="${tr('Filter sections in this article', 'Filtrar seções deste artigo')}">
        <nav>${tocHtml}</nav>
      </aside>

      <div class="reader-main">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a href="${locPath(lang, '/')}">${tr('Brain', 'Cérebro')}</a><span>/</span>
          <a href="${locPath(lang, '/articles')}">${tr('Articles 2026', 'Artigos 2026')}</a><span>/</span>
          <span>${esc(a.code)}</span>
        </nav>

        <div class="book-header-row">
          <div>
            <div class="book-meta" style="margin-bottom:10px">
              <span class="tag tag-accent">${esc(a.code)}</span>
              <span class="tag">${esc(a.org)}</span>
              <span class="tag">${track ? esc(track[lang]) : esc(a.track)}</span>
              <span class="tag">${esc(a.publishedDate)}</span>
              ${ver ? `<span class="tag tag-ok">${tr('Verified', 'Verificado')} ${ver.testScore}/${ver.testTotal}</span>` : ''}
            </div>
            <h1>${esc(t(a.title))}</h1>
            <p style="margin:8px 0 0;font-size:16.5px;color:var(--ink-muted)">${esc(t(a.subtitle))}</p>
            <p style="margin:6px 0 0;font-size:13.5px;color:var(--ink-faint)">
              ${esc(a.author)} · <a href="${escAttr(a.sourceUrl)}" target="_blank" rel="noopener">${tr('Read original primary source ↗', 'Ler fonte primária original ↗')}</a>
            </p>
          </div>
          <div class="copy-bar">
            <button class="btn btn-secondary btn-sm" type="button" data-copy-url="${mdUrl}">${ICONS.copy} ${tr('Copy .md', 'Copiar .md')}</button>
            <a class="btn btn-ghost btn-sm" href="${mdUrl}" download="${a.id}-${lang}.md">${ICONS.download} ${tr('Download .md', 'Baixar .md')}</a>
          </div>
        </div>

        ${a.keyMetrics?.length ? `
          <div class="metrics-strip" style="border:1px solid var(--rule);border-radius:var(--r-md);margin-bottom:22px;grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">
            ${a.keyMetrics.map(km => `
              <div class="metric-cell">
                <span class="metric-val" style="font-size:17px">${esc(t(km.value))}</span>
                <span class="metric-lbl">${esc(t(km.label))}</span>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <!-- Step 2 Understanding & Pedagogy Tabs -->
        <div class="pedagogy-tabs" data-tabs>
          <div class="tab-bar" role="tablist">
            <button class="tab-btn" type="button" role="tab" aria-selected="true">${tr('Central Argument & Problem', 'Argumento Central e Problema')}</button>
            <button class="tab-btn" type="button" role="tab" aria-selected="false">${tr('How to Explain to Humans', 'Como Explicar para Humanos')}</button>
            <button class="tab-btn" type="button" role="tab" aria-selected="false">${tr('How LLMs Should Use This', 'Como LLMs Devem Usar')}</button>
          </div>
          <div class="tab-panel" role="tabpanel">
            <p><strong>${tr('Problem solved:', 'Problema resolvido:')}</strong> ${fmtInline(t(a.understanding?.problemSolved))}</p>
            <p><strong>${tr('Central argument:', 'Argumento central:')}</strong> ${fmtInline(t(a.understanding?.centralArgument))}</p>
            <p style="margin-bottom:0"><strong>${tr('Audience:', 'Público-alvo:')}</strong> ${fmtInline(t(a.understanding?.targetAudience))}</p>
          </div>
          <div class="tab-panel" role="tabpanel" hidden>${fmtInline(t(a.howToExplain?.forHumans))}</div>
          <div class="tab-panel" role="tabpanel" hidden>${fmtInline(t(a.howToExplain?.forLLMs))}</div>
        </div>

        ${artSkills.map(sk => `
          <div class="skill-strip">
            <span class="tag tag-ok">agentskills.io</span>
            <code>${sk.name}</code>
            <a href="${locPath(lang, `/skills/${sk.name}`)}">${tr('Open Agent Skill →', 'Abrir Agent Skill →')}</a>
            <a href="/skills/${sk.name}/SKILL.md">SKILL.md</a>
            <a href="/skills/${sk.name}/references/article.md">article.md</a>
          </div>
        `).join('')}

        <div class="chapter-sub">${tr(`Core Principles (${(a.corePrinciples || []).length})`, `Princípios Centrais (${(a.corePrinciples || []).length})`)}</div>
        <div class="principles-list" style="margin-bottom:28px">
          ${(a.corePrinciples || []).map(p => `
            <div class="principle-row">
              <div class="principle-name">${esc(t(p.name))}</div>
              <div class="principle-rule">${fmtInline(t(p.statement))}</div>
            </div>
          `).join('')}
        </div>

        ${sectionsHtml}

        ${entry.diagramsAndVisuals?.length ? `
          <section class="chapter" id="diagrams">
            <div class="marker"><span class="marker-num">[VISUALS]</span><span class="marker-sep">·</span><span>${tr('INSPECTED FIGURES & ORIGINAL REDRAWS', 'FIGURAS INSPECIONADAS E REDESENHOS ORIGINAIS')}</span></div>
            <h2>${tr('Diagrams & Architectural Schematics', 'Diagramas e Esquemas Arquiteturais')}</h2>
            ${entry.diagramsAndVisuals.map((d, di) => `
              <div class="diagram-stage">
                <div class="stage-bar">
                  <span class="stage-bar-title">${esc(d.figRef)} — ${esc(t(d.title))}</span>
                  <button class="stage-copy" type="button" data-copy-target="#art-diag-${di}">${tr('Copy ASCII', 'Copiar ASCII')}</button>
                </div>
                <pre id="art-diag-${di}"><code>${esc(d.asciiDiagram)}</code></pre>
                <dl class="diagram-meta">
                  <div><dt>${tr('What it shows', 'O que mostra')}</dt><dd>${fmtInline(t(d.whatItShows))}</dd></div>
                  <div><dt>${tr('How to read & key insight', 'Como ler e insight central')}</dt><dd>${fmtInline(t(d.howToRead))} — <strong>${fmtInline(t(d.keyInsight))}</strong></dd></div>
                </dl>
              </div>
            `).join('')}
          </section>
        ` : ''}

        ${entry.comparisonTable ? `
          <section class="chapter">
            <div class="chapter-sub">${esc(t(entry.comparisonTable.title))}</div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr>${tArr(entry.comparisonTable.columns).map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
                <tbody>
                  ${(entry.comparisonTable.rows || []).map(row => `<tr>${(row[lang] || row.en || []).map(cell => `<td>${fmtInline(cell)}</td>`).join('')}</tr>`).join('')}
                </tbody>
              </table>
            </div>
          </section>
        ` : ''}

        ${entry.bookUpdates?.length ? `
          <section class="chapter" id="book-bridges">
            <div class="marker"><span class="marker-num">[2026 EVIDENCE]</span><span class="marker-sep">·</span><span>${tr('IMPACT ON FOUNDATIONAL BOOKS', 'IMPACTO NOS LIVROS FUNDAMENTAIS')}</span></div>
            <h2>${tr('Where This 2026 Evidence Confirms or Updates the Books', 'Onde Esta Evidência de 2026 Confirma ou Atualiza os Livros')}</h2>
            <div class="tradeoff-list">
              ${entry.bookUpdates.map(bu => {
                const bk = brain.bookMap[bu.targetBook]?.book;
                return `
                  <div class="tradeoff-item">
                    <div class="tradeoff-q" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px">
                      ${stanceBadge(bu.stance, isPt)}
                      <a href="${locPath(lang, `/books/${bu.targetBook}#${bu.targetChapterId}`)}">${bk ? `${bk.code} · ${esc(t(bk.title))}` : esc(bu.targetBook)}</a>
                      <span class="tag">${esc(bu.evidenceDate)}</span>
                    </div>
                    <p class="tradeoff-a">${fmtInline(t(bu.summary))}</p>
                  </div>
                `;
              }).join('')}
            </div>
          </section>
        ` : ''}

        ${ver ? `
          <section class="chapter" id="verification">
            <div class="marker"><span class="marker-num">[STEP 4 PROOF]</span><span class="marker-sep">·</span><span>${tr('INDEPENDENT VERIFICATION AUDIT', 'AUDITORIA INDEPENDENTE DE VERIFICAÇÃO')}</span></div>
            <h2>${tr('Nothing-Lost Proof Report', 'Relatório de Prova de Completude')}</h2>
            <div class="apply-grid">
              <div class="apply-box">
                <strong>${tr('Source Inventory Ledger', 'Inventário da Fonte (Ledger)')}</strong>
                ${tr(
                  `${ver.ledgerStats.total} items mapped: ${ver.ledgerStats.extracted} extracted, ${ver.ledgerStats.merged} merged, ${ver.ledgerStats.skipped} skipped with explicit reasons.`,
                  `${ver.ledgerStats.total} itens mapeados: ${ver.ledgerStats.extracted} extraídos, ${ver.ledgerStats.merged} mesclados, ${ver.ledgerStats.skipped} pulados com justificativa explícita.`
                )}
              </div>
              <div class="apply-box">
                <strong>${tr('Independent 10-Question Test', 'Prova Independente de 10 Perguntas')}</strong>
                ${tr(
                  `Final score: ${ver.testScore}/${ver.testTotal} (verified ${ver.testDate}${ver.initialScore != null ? `, pass 1: ${ver.initialScore}/10 -> remediated` : ''}).`,
                  `Nota final: ${ver.testScore}/${ver.testTotal} (verificado em ${ver.testDate}${ver.initialScore != null ? `, 1ª passagem: ${ver.initialScore}/10 -> corrigido` : ''}).`
                )}
              </div>
            </div>
            ${ver.remediations?.length ? `
              <div class="chapter-sub">${tr('Gaps Caught & Fixed After Independent Test', 'Lacunas Detectadas e Corrigidas Após o Teste Independente')}</div>
              <ul class="steps-ol">${ver.remediations.map(r => `<li>${fmtInline(r)}</li>`).join('')}</ul>
            ` : ''}
          </section>
        ` : ''}
      </div>

      <aside class="reader-right" aria-label="${tr('Article metadata and skills', 'Metadados e skills do artigo')}">
        ${ver ? `
          <div class="rail-box">
            <div class="rail-title">${tr('Verification Proof', 'Prova de Qualidade')}</div>
            <div class="rail-link">
              <strong>${ver.testScore}/${ver.testTotal} ${tr('Q&A Test Passed', 'na Prova Q&A')}</strong>
              <small>${ver.ledgerStats.extracted}/${ver.ledgerStats.total} ${tr('ledger items extracted', 'itens do ledger extraídos')}</small>
            </div>
          </div>
        ` : ''}
        ${artSkills.length ? `
          <div class="rail-box">
            <div class="rail-title">${tr(`Agent Skills (${artSkills.length})`, `Agent Skills (${artSkills.length})`)}</div>
            ${artSkills.map(sk => `
              <a class="rail-link" href="${locPath(lang, `/skills/${sk.name}`)}">
                <strong>${esc(t(sk.title))}</strong>
                <small>${sk.name}</small>
              </a>
            `).join('')}
          </div>
        ` : ''}
        <div class="rail-box">
          <div class="rail-title">${tr('LLM & Raw Exports', 'Exportação para LLMs')}</div>
          <a class="rail-link" href="${mdUrl}"><strong>${a.id}.md</strong><small>${tr('Clean Markdown twin', 'Espelho Markdown limpo')}</small></a>
          <a class="rail-link" href="${escAttr(a.sourceUrl)}" target="_blank" rel="noopener"><strong>${tr('Original Source ↗', 'Fonte Original ↗')}</strong><small>${esc(a.org)} · ${esc(a.publishedDate)}</small></a>
          <a class="rail-link" href="${locPath(lang, '/articles')}"><strong>${tr('All 50 Articles (2026)', 'Todos os 50 Artigos (2026)')}</strong><small>${tr('Back to field reports hub', 'Voltar ao hub de artigos')}</small></a>
        </div>
      </aside>
    </div>
  `;

  return layout({
    lang,
    route: `/articles/${a.id}`,
    title: `${a.code} · ${t(a.title)}`,
    description: t(a.subtitle),
    mdAlt: mdUrl,
    bodyHtml,
  });
}
