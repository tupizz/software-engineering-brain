// Bilingual HTML page renderers for Software Engineering Brain (EN + PT-BR).
// Zero external dependencies; static-first readable HTML even without JavaScript.
import { ICONS } from './icons.js';
import { renderBookCover, renderHeroBrainTopology } from './diagrams.js';
import { PILLARS, SITE_URL, SKILL_DOMAINS } from './synthesis.js';
import { renderGeneralizationSimulator } from './render-dlwp3.js';

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = s => esc(s).replace(/"/g, '&quot;');
const fmtInline = s => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

function locPath(lang, route) {
  const clean = route === '/' ? '' : route;
  return lang === 'pt' ? `/pt${clean || '/'}` : (clean || '/');
}

export function layout({ lang, route, title, description, mdAlt, bodyHtml, extraScripts = '' }) {
  const isPt = lang === 'pt';
  const tr = (en, pt) => (isPt ? pt : en);
  const enUrl = `${SITE_URL}${route === '/' ? '' : route}`;
  const ptUrl = `${SITE_URL}/pt${route === '/' ? '/' : route}`;
  const canonical = isPt ? ptUrl : enUrl;
  const switchHref = isPt ? (route || '/') : `/pt${route === '/' ? '/' : route}`;
  const mdHref = mdAlt ? `${SITE_URL}${mdAlt}` : `${SITE_URL}/llms.txt`;

  const navItems = [
    { href: '/', label: tr('Brain', 'Cérebro') },
    { href: '/books/fundamentos-arq', matchPrefix: '/books', label: tr('Books', 'Livros') },
    { href: '/articles', matchPrefix: '/articles', label: tr('Articles 2026', 'Artigos 2026') },
    { href: '/concepts', label: tr('Principles', 'Princípios') },
    { href: '/skills', label: tr('Agent Skills', 'Agent Skills') },
    { href: '/workbench', label: tr('Workbench', 'Bancada') },
  ];

  const isCurrent = item => {
    if (item.href === '/') return route === '/';
    if (item.matchPrefix) return route.startsWith(item.matchPrefix);
    return route === item.href || route.startsWith(item.href + '/');
  };

  return `<!doctype html>
<html lang="${isPt ? 'pt-BR' : 'en'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(title)} · ${tr('Software Engineering Brain', 'Cérebro de Engenharia de Software')}</title>
  <meta name="description" content="${escAttr(description)}">
  <link rel="canonical" href="${canonical}">
  <link rel="alternate" hreflang="en" href="${enUrl}">
  <link rel="alternate" hreflang="pt-BR" href="${ptUrl}">
  <link rel="alternate" hreflang="x-default" href="${enUrl}">
  <link rel="alternate" type="text/markdown" href="${mdHref}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 28'%3E%3Crect x='2' y='2' width='24' height='24' rx='5' fill='%230f172a'/%3E%3Cpath d='M8 9.5h12M8 14h8M8 18.5h12' stroke='%2360a5fa' stroke-width='2' stroke-linecap='round'/%3E%3Ccircle cx='19.5' cy='14' r='2.4' fill='%23fb923c'/%3E%3C/svg%3E">
  <link rel="stylesheet" href="/styles.css">
  <script src="/theme.js"></script>
</head>
<body>
  <div class="reading-rail" aria-hidden="true"></div>
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="${locPath(lang, '/')}">
        ${ICONS.brand}
        <span>SE·BRAIN</span>
        <span class="brand-tag">7 BOOKS · 2026 · LLMs</span>
      </a>
      <nav class="main-nav" aria-label="${tr('Primary navigation', 'Navegação principal')}">
        ${navItems.map(it => `<a href="${locPath(lang, it.href)}"${isCurrent(it) ? ' aria-current="page"' : ''}>${it.label}</a>`).join('')}
      </nav>
      <div class="header-actions">
        <button class="cmd-trigger" type="button" data-open-palette aria-label="${tr('Open command search', 'Abrir busca rápida')}">
          ${ICONS.search}
          <span class="cmd-label">${tr('Search…', 'Buscar…')}</span>
          <kbd>⌘K</kbd>
        </button>
        <a class="icon-btn" href="${switchHref}" data-lang-switch="${isPt ? 'en' : 'pt'}" aria-label="${tr('Mudar para Português', 'Switch to English')}">${isPt ? 'EN' : 'PT'}</a>
        <button class="icon-btn" type="button" data-theme-toggle aria-label="${tr('Toggle dark mode', 'Alternar tema claro/escuro')}">${ICONS.sunMoon}</button>
      </div>
    </div>
  </header>
  <nav class="mobile-nav" aria-label="${tr('Mobile navigation', 'Navegação mobile')}">
    ${navItems.map(it => `<a href="${locPath(lang, it.href)}"${isCurrent(it) ? ' aria-current="page"' : ''}>${it.label}</a>`).join('')}
  </nav>

  <main class="shell">
    ${bodyHtml}
  </main>

  <footer class="site-footer">
    <div class="footer-grid">
      <div class="footer-col">
        <h4>SE·BRAIN</h4>
        <p>${tr('Bilingual software engineering knowledge brain built for both humans and LLMs — distilled from 6 foundational books with inspected diagrams, worked examples, HyperFrames explainers, and agentskills.io skills.', 'Cérebro bilíngue de engenharia de software feito para humanos e LLMs — destilado de 6 livros fundamentais com diagramas inspecionados, exemplos práticos, explainers HyperFrames e skills agentskills.io.')}</p>
      </div>
      <div class="footer-col">
        <h4>${tr('Books', 'Livros')}</h4>
        <ul>
          <li><a href="${locPath(lang, '/books/fundamentos-arq')}">FSA2 · Fundamentals of Software Architecture 2e</a></li>
          <li><a href="${locPath(lang, '/books/arch-hard-parts')}">SAHP · Software Architecture: The Hard Parts</a></li>
          <li><a href="${locPath(lang, '/books/ai-engineering')}">AIE · AI Engineering</a></li>
          <li><a href="${locPath(lang, '/books/philosophy-design')}">APOSD · A Philosophy of Software Design 2e</a></li>
          <li><a href="${locPath(lang, '/books/pragmatic-programmer')}">PRAG · The Pragmatic Programmer 20th Ed.</a></li>
          <li><a href="${locPath(lang, '/books/legacy-code')}">WELC · Working Effectively with Legacy Code</a></li>
          <li><a href="${locPath(lang, '/books/deep-learning-python-3e')}">DLWP3 · ${tr('Deep Learning with Python 3e (19 Ch. · 190 SVGs)', 'Deep Learning com Python 3ª Ed. (19 Caps. · 190 SVGs)')}</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h4>${tr('Workbench', 'Ferramentas')}</h4>
        <ul>
          <li><a href="${locPath(lang, '/articles')}">${tr('2026 Engineering Articles (Top 50)', 'Artigos de Engenharia 2026 (Top 50)')}</a></li>
          <li><a href="${locPath(lang, '/concepts')}">${tr('Principles & Concept Graph', 'Grafo de Princípios e Conceitos')}</a></li>
          <li><a href="${locPath(lang, '/skills')}">${tr('Installable Agent Skills', 'Agent Skills Instaláveis')}</a></li>
          <li><a href="${locPath(lang, '/workbench')}">${tr('Interactive Decision Workbench', 'Bancada Interativa de Decisão')}</a></li>
          <li><a href="${switchHref}" data-lang-switch="${isPt ? 'en' : 'pt'}">${isPt ? 'Read in English (EN)' : 'Ler em Português (PT-BR)'}</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h4>${tr('For LLMs & Agents', 'Para LLMs e Agentes')}</h4>
        <ul>
          <li><a href="/llms.txt">/llms.txt</a></li>
          <li><a href="/llms-full.txt">/llms-full.txt</a></li>
          <li><a href="/skills/manifest.json">/skills/manifest.json</a></li>
          <li><a href="/search-index.json">/search-index.json</a></li>
          <li><a href="/knowledge/brain.json">/knowledge/brain.json</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <span>${tr('Synthesized original notes, diagrams & skills with exact book/page citations. MIT License.', 'Sínteses originais, diagramas e skills com citações exatas de livro e página. Licença MIT.')}</span>
      <span><kbd>⌘K</kbd> ${tr('Search anywhere', 'Buscar de qualquer página')}</span>
    </div>
  </footer>

  <script src="/client.js"></script>
  <script src="/palette.js"></script>
  ${extraScripts}
</body>
</html>`;
}

export function renderHomePage(brain, lang) {
  const isPt = lang === 'pt';
  const tr = (en, pt) => (isPt ? pt : en);
  const t = o => (o && typeof o === 'object' ? (o[lang] || o.en || '') : String(o || ''));
  const st = brain.stats;

  // Interactive topology readout payload
  const topoData = {};
  for (const e of brain.books) {
    topoData[e.book.id] = {
      title: `${e.book.code} · ${t(e.book.title)}`,
      summary: t(e.book.subtitle),
      href: locPath(lang, `/books/${e.book.id}`),
    };
  }
  const firstBook = brain.books[0];
  const firstEx = brain.explainers[0];

  const quickQueries = isPt
    ? ['overfitting', 'módulo profundo', 'saga', 'RAG', 'seam', 'manifold', 'fitness function']
    : ['overfitting', 'deep module', 'saga', 'RAG', 'seam', 'manifold', 'fitness function'];

  const bodyHtml = `
    <!-- Hero Split: Search-First Utility + Live Interactive Brain Topology -->
    <section class="band-flush">
      <div class="hero-grid">
        <div class="hero-copy">
          <div class="marker">
            <span class="marker-num">[00 / BRAIN]</span>
            <span class="marker-sep">·</span>
            <span>${tr('HUMANS + LLMs · EN & PT-BR', 'HUMANOS + LLMs · EN & PT-BR')}</span>
          </div>
          <h1>${tr('Software engineering principles, distilled into one living brain.', 'Princípios de engenharia de software, destilados em um cérebro vivo.')}</h1>
          <p class="hero-lead">${tr(
            `${st.books} foundational books (${st.pages.toLocaleString('en-US')} pages) extracted chapter by chapter with visually inspected diagrams, worked examples, animated HyperFrames explainers, and ${st.skills} installable Agent Skills.`,
            `${st.books} livros fundamentais (${st.pages.toLocaleString('pt-BR')} páginas) extraídos capítulo por capítulo com diagramas inspecionados, exemplos práticos, explainers animados em HyperFrames e ${st.skills} Agent Skills instaláveis.`
          )}</p>

          <div class="hero-search">
            ${ICONS.search}
            <input type="search" data-home-search autocomplete="off" placeholder="${tr('Search a symptom, pattern, diagram, or skill (press /)', 'Busque sintoma, padrão, diagrama ou skill (pressione /)')}" aria-label="${tr('Search the knowledge brain', 'Buscar no cérebro de conhecimento')}">
            <kbd>/</kbd>
          </div>

          <div class="hero-quick-chips">
            ${quickQueries.map(q => `<a class="quick-chip" href="#results" data-quick-query="${escAttr(q)}">${esc(q)}</a>`).join('')}
          </div>

          <div class="hero-actions">
            <a class="btn btn-primary" href="#books">${ICONS.book} ${tr('Browse Books', 'Explorar Livros')}</a>
            <a class="btn btn-secondary" href="${locPath(lang, '/books/deep-learning-python-3e')}">${tr('DLWP3 · 19 Chapters', 'DLWP3 · 19 Capítulos')}</a>
            <a class="btn btn-secondary" href="${locPath(lang, '/articles')}">${tr(`2026 Articles (${st.articles}/${st.articlesPlanned})`, `Artigos 2026 (${st.articles}/${st.articlesPlanned})`)}</a>
            <a class="btn btn-secondary" href="${locPath(lang, '/skills')}">${ICONS.terminal} ${st.skills} Agent Skills</a>
            <a class="btn btn-secondary" href="${locPath(lang, '/workbench')}">${ICONS.sliders} ${tr('Decision Workbench', 'Bancada de Decisão')}</a>
          </div>
        </div>

        <div class="hero-stage" data-brain-topology="${escAttr(JSON.stringify(topoData))}">
          <div class="stage-top">
            <span class="stage-live-dot">${tr('LIVE ARCHITECTURE TOPOLOGY', 'TOPOLOGIA INTERATIVA DO CÉREBRO')}</span>
            <span>${tr('Click a book node to trace bridges', 'Clique em um livro para ver pontes')}</span>
          </div>
          <div class="brain-svg-wrap">
            ${renderHeroBrainTopology(lang)}
          </div>
          <div class="stage-readout">
            <div>
              <strong data-readout-title>${firstBook.book.code} · ${esc(t(firstBook.book.title))}</strong>
              <div data-readout-text>${esc(t(firstBook.book.subtitle))}</div>
            </div>
            <a data-readout-link href="${locPath(lang, `/books/${firstBook.book.id}`)}">${tr('Open reader →', 'Abrir leitor →')}</a>
          </div>
        </div>
      </div>
    </section>

    <!-- Live Inline Search Results -->
    <section id="results" class="live-results" data-live-results hidden>
      <div class="live-results-head">
        <strong data-live-results-count></strong>
        <button class="btn btn-ghost btn-sm" type="button" data-live-results-clear>${tr('Clear search', 'Limpar busca')}</button>
      </div>
      <div class="result-rows" data-live-results-list></div>
    </section>

    <!-- Contiguous Verified Proof Metrics Strip -->
    <section class="band-flush" aria-label="${tr('Knowledge base coverage', 'Cobertura da base de conhecimento')}">
      <div class="metrics-strip">
        <div class="metric-cell"><span class="metric-val">${st.books}</span><span class="metric-lbl">${tr('Foundational Books', 'Livros Fundamentais')}</span></div>
        <div class="metric-cell"><span class="metric-val">${st.chapters}</span><span class="metric-lbl">${tr('Complete Chapters', 'Capítulos Completos')}</span></div>
        <div class="metric-cell"><span class="metric-val">${st.sections}</span><span class="metric-lbl">${tr('Mapped Sections', 'Seções Mapeadas')}</span></div>
        <div class="metric-cell"><span class="metric-val">${st.diagrams}</span><span class="metric-lbl">${tr('Inspected PDF Diagrams', 'Diagramas do PDF')}</span></div>
        <div class="metric-cell"><span class="metric-val">${st.examples}</span><span class="metric-lbl">${tr('Worked Examples', 'Exemplos Práticos')}</span></div>
        <div class="metric-cell"><span class="metric-val">${st.skills}</span><span class="metric-lbl">${tr('Agent Skills (SKILL.md)', 'Agent Skills (SKILL.md)')}</span></div>
      </div>
    </section>

    <!-- HyperFrames Animated Concept Explainers Theater -->
    <section class="band" id="explainers">
      <div class="marker"><span class="marker-num">[01 / MOTION]</span><span class="marker-sep">·</span><span>${tr('HYPERFRAMES ANIMATED CONCEPT EXPLAINERS', 'EXPLAINERS ANIMADOS EM HYPERFRAMES')}</span></div>
      <h2 style="margin-bottom:8px">${tr(`Watch the ${brain.explainers.length} core mental models in motion`, `Veja os ${brain.explainers.length} modelos mentais centrais em movimento`)}</h2>
      <p style="color:var(--ink-muted);max-width:68ch;margin-bottom:22px">${tr(
        'Each big idea is animated with HyperFrames so you can see how deep modules, architecture quanta, AI pipelines, architecture styles, tracer bullets, legacy seams, and neural-network generalization actually operate.',
        'Cada grande ideia foi animada com HyperFrames para mostrar na prática como módulos profundos, quanta arquiteturais, pipelines de IA, estilos, balas traçantes, seams e generalização em redes neurais funcionam.'
      )}</p>

      <div class="theater-grid" data-explainer-theater>
        <div class="theater-list" role="tablist" aria-label="${tr('Animated explainers', 'Explainers animados')}">
          ${brain.explainers.map((ex, i) => {
            const exRoute = ex.bookId === 'deep-learning-python-3e'
              ? `/books/${ex.bookId}/ch05-fundamentals-of-ml`
              : `/books/${ex.bookId}`;
            return `
            <button class="theater-btn" type="button" role="tab" aria-selected="${i === 0}"
              data-video="${ex.video}" data-poster="${ex.poster}"
              data-title="${escAttr(t(ex.title))}" data-desc="${escAttr(t(ex.desc))}"
              data-href="${locPath(lang, exRoute)}">
              <span class="theater-btn-code">[${ex.code}]</span>
              <span class="theater-btn-title">${esc(t(ex.title))}</span>
              <span class="theater-btn-sub">${esc(t(ex.desc))}</span>
            </button>
          `;
          }).join('')}
        </div>
        <div class="theater-stage">
          <div class="video-frame">
            <video controls playsinline muted loop preload="metadata" poster="${firstEx.poster}" src="${firstEx.video}"></video>
          </div>
          <div class="theater-caption">
            <div>
              <strong data-theater-title>${esc(t(firstEx.title))}</strong>
              <div data-theater-desc>${esc(t(firstEx.desc))}</div>
            </div>
            <a data-theater-link href="${locPath(lang, `/books/${firstEx.bookId}`)}">${tr('Read full book guide →', 'Ler guia completo do livro →')}</a>
          </div>
        </div>
      </div>
    </section>

    <!-- Architectural & Deep Learning Library Shelf -->
    <section class="band-flush" id="books">
      <div class="band-tight" style="border-bottom:0">
        <div class="marker"><span class="marker-num">[02 / LIBRARY]</span><span class="marker-sep">·</span><span>${tr('SEVEN COMPLETE FOUNDATIONAL BOOKS · LEDGER-VERIFIED', 'SETE LIVROS FUNDAMENTAIS COMPLETOS · VERIFICADOS POR LEDGER')}</span></div>
        <h2 style="margin-bottom:6px">${tr('Seven foundational books, chapter by chapter', 'Sete livros fundamentais, capítulo por capítulo')}</h2>
        <p style="color:var(--ink-muted);max-width:68ch">${tr(
          'Seven foundational books including five complete ledger-tracked deep extractions (96/96 chapters blind-verified, 2,911 ledger items, 898 original SVGs, 25 tested Agent Skills, 43 primary 2025–2026 updates): Fundamentals of Software Architecture 2e (27/27 at 98.0%, 702 items, 241 SVGs, 5 skills, 7 updates), Software Architecture: The Hard Parts (15/15 at 97.0%, 547 items, 228 SVGs, 5 skills, 7 updates), AI Engineering (10/10 at 95.5%, 396 items, 161 SVGs, 5 skills, 8 updates), Working Effectively with Legacy Code (25/25 at 97.0%, 254 items, 78 SVGs, 5 skills, 7 updates), and Deep Learning with Python 3e (19/19 chapters, 1,012 items, 190 SVGs, 5 skills, 14 updates).',
          'Sete livros fundamentais incluindo cinco extrações profundas completas com ledger (96/96 capítulos verificados em prova cega, 2.911 itens no ledger, 898 SVGs originais, 25 Agent Skills testadas, 43 atualizações primárias 2025–2026): Fundamentos da Arquitetura de Software 2ª Ed. (27/27 com 98,0%, 702 itens, 241 SVGs, 5 skills, 7 atualizações), Software Architecture: The Hard Parts (15/15 com 97,0%, 547 itens, 228 SVGs, 5 skills, 7 atualizações), AI Engineering (10/10 com 95,5%, 396 itens, 161 SVGs, 5 skills, 8 atualizações), Working Effectively with Legacy Code (25/25 com 97,0%, 254 itens, 78 SVGs, 5 skills, 7 atualizações) e Deep Learning com Python 3ª Ed. (19/19 capítulos, 1.012 itens, 190 SVGs, 5 skills, 14 atualizações).'
        )}</p>
      </div>

      <div class="books-grid">
        ${brain.books.map(entry => {
          const b = entry.book;
          const diagCount = entry.extractedChapters?.length
            ? entry.extractedChapters.reduce((s, c) => s + (c.diagramsAndVisuals?.length || 0), 0)
            : entry.chapters.reduce((s, c) => s + (c.diagramsAndVisuals?.length || 0), 0);
          const secCount = entry.chapters.reduce((s, c) => s + (c.sections?.length || 0), 0);
          const verifiedCount = (entry.extractedChapters || []).filter(c => Number.isFinite(c.verification?.testScore) && c.verification.testScore >= 9).length;
          const mdHref = isPt ? `/pt/books/${b.id}.md` : `/books/${b.id}.md`;
          return `<article class="book-cell">
            <a class="book-cover" href="${locPath(lang, `/books/${b.id}`)}">${renderBookCover(b.id)}</a>
            <div class="book-body">
              <div class="book-meta">
                <span class="tag tag-accent">${b.code}</span>
                ${verifiedCount ? `<span class="tag tag-ok">${verifiedCount}/${entry.chapters.length} ${tr('verified', 'verificados')}</span>` : `<span class="tag">${esc(PILLARS[b.pillar]?.[lang] || b.pillar)}</span>`}
                <span class="tag">${b.year}</span>
              </div>
              <h3><a href="${locPath(lang, `/books/${b.id}`)}">${esc(t(b.title))}</a></h3>
              <p class="book-authors">${esc((b.authors || []).join(', '))} · ${esc(t(b.edition))}</p>
              <p class="book-thesis">${esc(t(b.thesis))}</p>
              <div class="book-stats">
                <span>${entry.chapters.length} ${tr('chapters', 'capítulos')}</span>
                <span>${entry.ledger ? `${(entry.ledger.items || []).length} ${tr('ledger', 'ledger')}` : `${secCount} ${tr('sections', 'seções')}`}</span>
                <span>${diagCount} ${entry.extractedChapters?.length ? tr('SVG figs', 'SVGs') : tr('diagrams', 'diagramas')}</span>
                <span>${entry.skills.length} skills</span>
              </div>
              <div class="book-links">
                <a class="btn btn-primary btn-sm" href="${locPath(lang, `/books/${b.id}`)}">${tr('Open reader', 'Abrir leitor')}</a>
                <a class="btn btn-ghost btn-sm" href="${mdHref}">${tr('Markdown .md', 'Markdown .md')}</a>
              </div>
            </div>
          </article>`;
        }).join('')}
        ${(brain.modularBooks || []).map(entry => {
          const b = entry.book;
          const pilot = entry.extractedChapters.find(c => c.chapter.num === 5) || entry.extractedChapters[0];
          const figCount = entry.extractedChapters.reduce((s, c) => s + (c.diagramsAndVisuals?.length || 0), 0);
          const verifiedCount = entry.extractedChapters.filter(c => Number.isFinite(c.verification?.testScore) && c.verification.testScore >= 9).length;
          const mdHref = isPt ? `/pt/books/${b.id}.md` : `/books/${b.id}.md`;
          return `<article class="book-cell">
            <a class="book-cover" href="${locPath(lang, `/books/${b.id}`)}">${renderBookCover(b.id)}</a>
            <div class="book-body">
              <div class="book-meta">
                <span class="tag tag-accent">${b.code}</span>
                <span class="tag tag-ok">${entry.extractedChapters.length}/${(entry.ledger?.chapters || []).length} ${tr(`ch. · ${verifiedCount} verified`, `caps. · ${verifiedCount} verificados`)}</span>
                <span class="tag">${b.year}</span>
              </div>
              <h3><a href="${locPath(lang, `/books/${b.id}`)}">${esc(t(b.title))}</a></h3>
              <p class="book-authors">${esc((b.authors || []).join(', '))} · ${esc(t(b.edition))}</p>
              <p class="book-thesis">${esc(t(b.thesis))}</p>
              <div class="book-stats">
                <span>${entry.extractedChapters.length}/${(entry.ledger?.chapters || []).length} ${tr('ch. ready', 'caps. prontos')}</span>
                <span>${figCount} ${tr('SVG figs', 'SVGs')}</span>
                <span>${(entry.updates2025?.updates || []).length} ${tr('2025–26 updates', 'updates 25–26')}</span>
                <span>${entry.skills.length} skills</span>
              </div>
              <div class="book-links">
                <a class="btn btn-primary btn-sm" href="${locPath(lang, `/books/${b.id}`)}">${tr(`Book & ${entry.extractedChapters.length} Chapters`, `Livro e ${entry.extractedChapters.length} Capítulos`)}</a>
                ${pilot ? `<a class="btn btn-secondary btn-sm" href="${locPath(lang, `/books/${b.id}/${pilot.slug}`)}">${tr('Ch. 5 Core', 'Cap. 5 Core')}</a>` : ''}
                <a class="btn btn-ghost btn-sm" href="${mdHref}">.md</a>
              </div>
            </div>
          </article>`;
        }).join('')}
      </div>
    </section>

    <!-- 2026 Primary-Source Engineering Field Reports Band -->
    <section class="band" id="articles-2026">
      <div class="marker"><span class="marker-num">[02B / 2026 FIELD REPORTS]</span><span class="marker-sep">·</span><span>${st.articles}/${st.articlesPlanned} ${tr('VERIFIED PRIMARY-SOURCE EXTRACTIONS', 'EXTRAÇÕES VERIFICADAS DE FONTES PRIMÁRIAS')}</span></div>
      <div class="book-header-row" style="border-bottom:0;padding-bottom:0;margin-bottom:16px">
        <div>
          <h2 style="margin-bottom:6px">${tr('The 50 Best AI & Engineering Articles of 2026', 'Os 50 Melhores Artigos de IA e Engenharia de 2026')}</h2>
          <p style="color:var(--ink-muted);max-width:68ch;margin:0">${tr(
            'Books age—field reports show what changed in 2026. Every article is inventoried in a ledger, extracted with strict Author-vs-Inferred provenance, proven with a >=9/10 independent Q&A test, bridged back to the 6 books, and packaged into Agent Skills.',
            'Livros envelhecem — relatos de campo mostram o que mudou em 2026. Cada artigo é inventariado em ledger, extraído com proveniência explícita (Autor vs. Inferência), aprovado em prova independente >=9/10, conectado aos 6 livros e empacotado em Agent Skills.'
          )}</p>
        </div>
        <div class="copy-bar">
          <a class="btn btn-primary btn-sm" href="${locPath(lang, '/articles')}">${tr('Explore all 50 articles →', 'Explorar todos os 50 artigos →')}</a>
          <a class="btn btn-ghost btn-sm" href="${isPt ? '/pt/articles.md' : '/articles.md'}">articles.md</a>
        </div>
      </div>
      <div class="articles-table">
        ${(brain.articles || []).slice(0, 6).map(entry => {
          const a = entry.article;
          const mdHref = isPt ? `/pt/articles/${a.id}.md` : `/articles/${a.id}.md`;
          return `
            <article class="article-row is-verified">
              <div class="article-row-num">${esc(a.code)}</div>
              <div class="article-row-body">
                <div class="article-row-meta">
                  <span class="tag">${esc(a.org)}</span>
                  <span class="tag tag-ok">${tr('Verified', 'Verificado')} ${entry.verification.testScore}/10</span>
                  <span class="tag tag-accent">${entry.sections.length} ${tr('sections', 'seções')} · ${(entry.skills || []).length} skills</span>
                </div>
                <h3><a href="${locPath(lang, `/articles/${a.id}`)}">${esc(t(a.title))}</a></h3>
                <p>${esc(t(a.subtitle))}</p>
              </div>
              <div class="article-row-actions">
                <a class="btn btn-secondary btn-sm" href="${locPath(lang, `/articles/${a.id}`)}">${tr('Read →', 'Ler →')}</a>
                <a class="btn btn-ghost btn-sm" href="${mdHref}">.md</a>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    </section>

    <!-- Cross-Book Problem-to-Principle Tracks -->
    <section class="band-flush" id="tracks">
      <div class="band-tight" style="border-bottom:0">
        <div class="marker"><span class="marker-num">[03 / BIG PICTURE]</span><span class="marker-sep">·</span><span>${tr('CROSS-BOOK PROBLEM TRACKS', 'TRILHAS CRUZADAS POR PROBLEMA')}</span></div>
        <h2 style="margin-bottom:6px">${tr('Start from the engineering problem in front of you', 'Comece pelo problema de engenharia na sua frente')}</h2>
        <p style="color:var(--ink-muted);max-width:68ch">${tr(
          'Real production problems never stay inside one book. Each track bridges architecture, design craft, AI engineering, and legacy rescue.',
          'Problemas reais de produção nunca ficam dentro de um único livro. Cada trilha conecta arquitetura, design, engenharia de IA e resgate de legado.'
        )}</p>
      </div>
      <div class="tracks-grid">
        ${brain.tracks.map(tk => `
          <div class="track-cell">
            <span class="tag">${esc(PILLARS[tk.pillar]?.[lang] || tk.pillar)}</span>
            <h3>${esc(t(tk.title))}</h3>
            <p>${esc(t(tk.summary))}</p>
            <div class="track-links">
              ${tk.directHref ? `<a class="quick-chip" style="border-color:var(--accent);color:var(--accent-ink);font-weight:600" href="${locPath(lang, tk.directHref)}">${tr('Open Ch. 5 Deep Guide →', 'Abrir Guia Profundo Cap. 5 →')}</a>` : ''}
              ${tk.books.map(bid => {
                const bk = brain.bookMap[bid]?.book || brain.modularBookMap?.[bid]?.book;
                return bk ? `<a class="quick-chip" href="${locPath(lang, `/books/${bid}`)}">${bk.code} · ${esc(t(bk.title))}</a>` : '';
              }).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    </section>

    <!-- LLM & Agent Native Integration Band -->
    <section class="band">
      <div class="marker"><span class="marker-num">[04 / AI AGENTS]</span><span class="marker-sep">·</span><span>${tr('BUILT FOR HUMANS AND LLMs FROM DAY 0', 'FEITO PARA HUMANOS E LLMs DESDE O DIA 0')}</span></div>
      <h2 style="margin-bottom:8px">${tr('Plug this entire brain into your coding agent', 'Conecte este cérebro inteiro ao seu agente de código')}</h2>
      <p style="color:var(--ink-muted);max-width:68ch;margin-bottom:16px">${tr(
        'Point Claude Code, Codex, Cursor, or Antigravity at /llms.txt for instant index discovery, fetch any book as clean Markdown, or install individual agentskills.io skills.',
        'Aponte Claude Code, Codex, Cursor ou Antigravity para /llms.txt para descoberta instantânea, baixe qualquer livro em Markdown limpo ou instale skills agentskills.io individuais.'
      )}</p>
      <div class="code-stage">
        <div class="stage-bar">
          <span class="stage-bar-title">${tr('LLM Discovery & Skill Manifest Endpoints', 'Endpoints de Descoberta LLM e Manifesto de Skills')}</span>
          <button class="stage-copy" type="button" data-copy-target="#llm-cmd">${tr('Copy', 'Copiar')}</button>
        </div>
        <pre id="llm-cmd"><code># Inspect the full LLM index
curl -fsSL ${SITE_URL}/llms.txt

# Inspect all ${st.skills} agentskills.io skills
curl -fsSL ${SITE_URL}/skills/manifest.json

# Read any complete book as clean Markdown (EN or PT-BR)
curl -fsSL ${SITE_URL}${isPt ? '/pt' : ''}/books/philosophy-design.md</code></pre>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px">
        <a class="btn btn-primary" href="${locPath(lang, '/skills')}">${tr(`Open ${st.skills} Agent Skills & Pack Builder`, `Abrir ${st.skills} Agent Skills e Pack Builder`)}</a>
        <a class="btn btn-secondary" href="/llms.txt">llms.txt</a>
        <a class="btn btn-secondary" href="/llms-full.txt">llms-full.txt</a>
        <a class="btn btn-secondary" href="/skills/manifest.json">manifest.json</a>
      </div>
    </section>
  `;

  return layout({
    lang,
    route: '/',
    title: tr('Home', 'Início'),
    description: tr(
      `Bilingual software engineering knowledge brain: ${st.books} foundational books, ${st.chapters} chapters, ${st.diagrams} inspected diagrams, HyperFrames explainers, and ${st.skills} Agent Skills.`,
      `Cérebro bilíngue de engenharia de software: ${st.books} livros fundamentais, ${st.chapters} capítulos, ${st.diagrams} diagramas inspecionados, explainers HyperFrames e ${st.skills} Agent Skills.`
    ),
    mdAlt: '/llms.txt',
    bodyHtml,
  });
}

export function renderBookPage(brain, entry, lang) {
  const isPt = lang === 'pt';
  const tr = (en, pt) => (isPt ? pt : en);
  const t = o => (o && typeof o === 'object' ? (o[lang] || o.en || '') : String(o || ''));
  const tArr = o => (o && typeof o === 'object' ? (o[lang] || o.en || []) : []);
  const b = entry.book;
  const mdUrl = isPt ? `/pt/books/${b.id}.md` : `/books/${b.id}.md`;
  const idx = brain.books.findIndex(x => x.book.id === b.id);
  const prevBook = brain.books[(idx - 1 + brain.books.length) % brain.books.length];
  const nextBook = brain.books[(idx + 1) % brain.books.length];

  // Group chapters by part for left TOC
  const tocHtml = b.parts.map(part => {
    const chs = entry.chapters.filter(c => c.partId === part.id);
    if (!chs.length) return '';
    return `<div class="toc-part-lbl">${esc(part.num)} · ${esc(t(part.title))}</div>` +
      chs.map(c => `<a class="toc-link" href="#${c.id}"><span class="toc-num">${String(c.num).padStart(2, '0')}</span><span>${esc(t(c.title))}</span></a>`).join('');
  }).join('');

  const deepChByNum = Object.fromEntries((entry.extractedChapters || []).map(c => [c.chapter.num, c]));
  const deepFigTotal = (entry.extractedChapters || []).reduce((s, c) => s + (c.diagramsAndVisuals?.length || 0), 0);

  const chaptersHtml = entry.chapters.map(ch => {
    const part = b.parts.find(p => p.id === ch.partId);
    const chSkills = brain.skillsByChapter[`${b.id}:${ch.id}`] || [];
    const chEpisode = brain.episodesByChapter?.[`${b.id}:${ch.id}`];
    const deepCh = deepChByNum[ch.num];
    const searchBlob = [
      ch.num, ch.title.en, ch.title.pt, ch.coreIdea.en, ch.coreIdea.pt,
      ch.focus.en, ch.focus.pt, ch.searchTerms,
      ...(ch.sections || []).map(s => `${s.title.en} ${s.title.pt}`),
    ].join(' ');

    return `<article class="chapter" id="${ch.id}" data-search="${escAttr(searchBlob)}">
      <div class="marker">
        <span class="marker-num">[${tr('CH', 'CAP')} ${String(ch.num).padStart(2, '0')} / ${entry.chapters.length}]</span>
        <span class="marker-sep">·</span>
        <span>${esc(t(ch.focus))}</span>
        <span class="marker-sep">·</span>
        <span>${esc(ch.pages)}</span>
        ${part ? `<span class="marker-sep">·</span><span>${esc(part.num)}</span>` : ''}
        ${chEpisode ? `<span class="marker-sep">·</span><span class="tag tag-accent" style="font-size:10.5px">${tr('Video', 'Vídeo')} ${esc(chEpisode.durationLabel)}</span>` : ''}
      </div>
      <h2>${esc(t(ch.title))}</h2>
      <div class="chapter-core">${fmtInline(t(ch.coreIdea))}</div>
      ${deepCh ? `
        <div class="skill-strip" style="margin:12px 0 18px">
          <span class="tag tag-accent">${tr('DEEP EXTRACTION', 'EXTRAÇÃO PROFUNDA')}</span>
          <span>${deepCh.sections.length} ${tr('sections', 'seções')} · ${(deepCh.diagramsAndVisuals || []).length} ${tr('original SVGs', 'SVGs originais')} · ${tr('Author vs. Inferred provenance', 'Proveniência Autor vs. Inferência')}</span>
          <a href="${locPath(lang, `/books/${b.id}/${deepCh.slug}`)}"><strong>${tr('Open Deep Chapter Reader →', 'Abrir Leitor Profundo do Capítulo →')}</strong></a>
          <a href="${isPt ? `/pt/books/${b.id}/${deepCh.slug}.md` : `/books/${b.id}/${deepCh.slug}.md`}">.md</a>
        </div>
      ` : ''}

      ${chEpisode ? `
        <div class="diagram-stage episode-stage" style="margin:18px 0 22px">
          <div class="stage-bar">
            <span class="stage-bar-title">${tr('Hand-Drawn Animated Video Lesson (PT-BR Audio)', 'Aula em Vídeo Desenhado (Áudio PT-BR)')} · ${esc(t(chEpisode.title))}</span>
            <span class="tag tag-ok" style="font-size:10.5px">${esc(chEpisode.durationLabel)} · ${esc(chEpisode.voice)}</span>
          </div>
          <div class="video-frame" style="border:0;border-radius:0;background:#faf9f4">
            <video controls playsinline preload="metadata" poster="${escAttr(chEpisode.poster)}" src="${escAttr(chEpisode.video)}"></video>
          </div>
          <div style="padding:10px 14px;font-size:13px;color:var(--ink-muted);border-top:1px solid var(--rule);display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center">
            <span>${esc(t(chEpisode.summary))}</span>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
              ${chEpisode.youtubeUrl ? `<a class="btn btn-secondary btn-sm" href="${escAttr(chEpisode.youtubeUrl)}" target="_blank" rel="noopener">▶ YouTube (${esc(chEpisode.youtubeTimestamp)}) ↗</a>` : ''}
              <a class="btn btn-ghost btn-sm" href="${escAttr(chEpisode.video)}" download="${escAttr(chEpisode.id)}-pt.mp4">${ICONS.download} MP4</a>
            </div>
          </div>
        </div>
      ` : ''}

      ${chSkills.map(sk => `
        <div class="skill-strip">
          <span class="tag tag-ok">agentskills.io</span>
          <code>${sk.name}</code>
          <a href="${locPath(lang, `/skills/${sk.name}`)}">${tr('Open Agent Skill →', 'Abrir Agent Skill →')}</a>
          <a href="/skills/${sk.name}/SKILL.md">SKILL.md</a>
          <a href="/skills/${sk.name}/SKILL.md" download="${sk.name}-SKILL.md">${tr('Download', 'Baixar')}</a>
        </div>
      `).join('')}

      <div class="chapter-sub">${tr(`Sections (${ch.sections.length})`, `Seções (${ch.sections.length})`)}</div>
      <div class="section-list">
        ${(ch.sections || []).map((sec, si) => `
          <details class="section-item"${si === 0 ? ' open' : ''}>
            <summary>
              <span><span class="sec-num">${esc(sec.num)}</span>${esc(t(sec.title))}</span>
              <span class="sec-chevron">▸</span>
            </summary>
            <div class="section-body">
              <p>${fmtInline(t(sec.summary))}</p>
              ${tArr(sec.keyTakeaways).length ? `<ul class="section-takeaways">${tArr(sec.keyTakeaways).map(tk => `<li>${fmtInline(tk)}</li>`).join('')}</ul>` : ''}
            </div>
          </details>
        `).join('')}
      </div>

      <div class="chapter-sub">${tr('Theoretical Foundation', 'Fundamentação Teórica')}</div>
      ${tArr(ch.theory).map(p => `<p>${fmtInline(p)}</p>`).join('')}

      ${ch.principles?.length ? `
        <div class="chapter-sub">${tr('Core Principles & Rules', 'Princípios e Regras')}</div>
        <div class="principles-list">
          ${ch.principles.map(p => `
            <div class="principle-row">
              <div class="principle-name">${esc(t(p.name))}</div>
              <div class="principle-rule">${fmtInline(t(p.rule))}</div>
              <div class="principle-why">${fmtInline(t(p.rationale))}</div>
            </div>
          `).join('')}
        </div>
      ` : ''}

      ${ch.diagramsAndVisuals?.length ? `
        <div class="chapter-sub">${tr('Inspected Book Diagrams & Visual Models', 'Diagramas e Modelos Visuais Inspecionados')}</div>
        ${ch.diagramsAndVisuals.map((d, di) => `
          <div class="diagram-stage">
            <div class="stage-bar">
              <span class="stage-bar-title">${esc(d.figRef)} · p. ${d.page} — ${esc(t(d.title))}</span>
              ${d.asciiDiagram ? `<button class="stage-copy" type="button" data-copy-target="#diag-${ch.id}-${di}">${tr('Copy ASCII', 'Copiar ASCII')}</button>` : ''}
            </div>
            ${d.asciiDiagram ? `<pre id="diag-${ch.id}-${di}"><code>${esc(d.asciiDiagram)}</code></pre>` : ''}
            <dl class="diagram-meta">
              <div><dt>${tr('What the figure shows', 'O que a figura mostra')}</dt><dd>${fmtInline(t(d.whatItShows))}</dd></div>
              <div><dt>${tr('Key engineering insight', 'Insight central de engenharia')}</dt><dd>${fmtInline(t(d.keyInsight))}</dd></div>
            </dl>
          </div>
        `).join('')}
      ` : ''}

      ${ch.practicalExamples?.length ? `
        <div class="chapter-sub">${tr('Worked Practical Examples', 'Exemplos Práticos e Casos de Uso')}</div>
        ${ch.practicalExamples.map((ex, ei) => `
          <div class="example-box">
            <h4>${esc(t(ex.title))}</h4>
            <div class="example-grid">
              <div><div class="example-lbl">${tr('Scenario', 'Cenário')}</div><div>${fmtInline(t(ex.scenario))}</div></div>
              <div><div class="example-lbl">${tr('Implementation', 'Implementação')}</div><div>${fmtInline(t(ex.implementation))}</div></div>
            </div>
            ${ex.codeOrBlueprint ? `
              <div class="code-stage">
                <div class="stage-bar">
                  <span class="stage-bar-title">${tr('Code / Architectural Blueprint', 'Código / Blueprint Arquitetural')}</span>
                  <button class="stage-copy" type="button" data-copy-target="#ex-${ch.id}-${ei}">${tr('Copy', 'Copiar')}</button>
                </div>
                <pre id="ex-${ch.id}-${ei}"><code>${esc(ex.codeOrBlueprint)}</code></pre>
              </div>
            ` : ''}
            <div class="example-outcome"><strong>${tr('Outcome:', 'Resultado:')}</strong> ${fmtInline(t(ex.outcome))}</div>
          </div>
        `).join('')}
      ` : ''}

      ${ch.howToApply ? `
        <div class="chapter-sub">${tr('How to Apply in Practice', 'Como Aplicar na Prática')}</div>
        <ol class="steps-ol">${tArr(ch.howToApply.steps).map(s => `<li>${fmtInline(s)}</li>`).join('')}</ol>
        <div class="apply-grid">
          <div class="apply-box"><strong>${tr('Where to use', 'Onde usar')}</strong>${fmtInline(t(ch.howToApply.whereToUse))}</div>
          <div class="apply-box"><strong>${tr('When to avoid', 'Quando evitar')}</strong>${fmtInline(t(ch.howToApply.whenToAvoid))}</div>
        </div>
        <div class="apply-box" style="margin-top:10px"><strong>${tr('Verification gate', 'Critério de verificação')}</strong>${fmtInline(t(ch.howToApply.verificationCheck))}</div>
      ` : ''}

      ${ch.tradeOffs?.length ? `
        <div class="chapter-sub">${tr('Trade-Offs & Design Decisions', 'Trade-Offs e Decisões de Design')}</div>
        <div class="tradeoff-list">
          ${ch.tradeOffs.map(tf => `
            <div class="tradeoff-item">
              <div class="tradeoff-q">${fmtInline(t(tf.decision))}</div>
              <p class="tradeoff-a">${fmtInline(t(tf.analysis))}</p>
            </div>
          `).join('')}
        </div>
      ` : ''}

      ${ch.comparisonTable ? `
        <div class="chapter-sub">${esc(t(ch.comparisonTable.title))}</div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr>${tArr(ch.comparisonTable.columns).map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
            <tbody>
              ${(ch.comparisonTable.rows || []).map(row => `<tr>${(row[lang] || row.en || []).map(cell => `<td>${fmtInline(cell)}</td>`).join('')}</tr>`).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}

      ${tArr(ch.antiPatterns).length ? `
        <div class="chapter-sub">${tr('Anti-Patterns & AI-Era Traps', 'Anti-Padrões e Armadilhas (IA & Humanos)')}</div>
        <ul class="anti-list">${tArr(ch.antiPatterns).map(ap => `<li>${fmtInline(ap)}</li>`).join('')}</ul>
      ` : ''}

      ${ch.bigPictureConnections?.length ? `
        <div class="chapter-sub">${tr('Big-Picture Connections Across Books', 'Conexões com Outros Livros')}</div>
        <div class="tradeoff-list">
          ${ch.bigPictureConnections.map(cn => {
            const tb = brain.bookMap[cn.targetBook];
            const linkHref = tb ? locPath(lang, `/books/${cn.targetBook}`) : locPath(lang, '/concepts');
            return `<div class="tradeoff-item">
              <div class="tradeoff-q"><a href="${linkHref}">${tb ? `${tb.book.code} · ${esc(t(tb.book.title))}` : esc(cn.targetBook)}</a> — ${esc(cn.targetTopic)}</div>
              <p class="tradeoff-a">${fmtInline(t(cn.relationship))}</p>
            </div>`;
          }).join('')}
        </div>
      ` : ''}
    </article>`;
  }).join('');

  const bodyHtml = `
    <div class="reader-layout">
      <!-- Left Sticky Navigation Rail (Factory Docs) -->
      <aside class="reader-left" aria-label="${tr('Book chapters', 'Capítulos do livro')}">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;font-family:var(--font-mono);font-size:11.5px;color:var(--ink-muted)">
          <span>${b.code}</span>
          <span data-chapter-count>${entry.chapters.length} / ${entry.chapters.length}</span>
        </div>
        <input class="toc-filter" type="search" data-toc-filter placeholder="${tr('Filter chapters…', 'Filtrar capítulos…')}" aria-label="${tr('Filter chapters in this book', 'Filtrar capítulos deste livro')}">
        <nav>${tocHtml}</nav>
      </aside>

      <!-- Central Technical Reading Pane -->
      <div class="reader-main">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a href="${locPath(lang, '/')}">${tr('Brain', 'Cérebro')}</a><span>/</span>
          <a href="${locPath(lang, '/#books')}">${tr('Books', 'Livros')}</a><span>/</span>
          <span>${b.code}</span>
        </nav>

        <div class="book-header-row">
          <div style="flex:1 1 320px;min-width:0">
            <div class="book-meta" style="margin-bottom:10px">
              <span class="tag tag-accent">${b.code}</span>
              <span class="tag">${esc(PILLARS[b.pillar]?.[lang] || b.pillar)}</span>
              <span class="tag">${b.totalPages} pp. · ${b.year}</span>
            </div>
            <h1>${esc(t(b.title))}</h1>
            <p style="margin:8px 0 0;font-size:16.5px;color:var(--ink-muted)">${esc(t(b.subtitle))}</p>
            <p style="margin:4px 0 0;font-size:13.5px;color:var(--ink-faint)">${esc((b.authors || []).join(', '))} · ${esc(t(b.edition))}</p>
          </div>
          <div class="copy-bar">
            <button class="btn btn-secondary btn-sm" type="button" data-copy-url="${mdUrl}">${ICONS.copy} ${tr('Copy .md', 'Copiar .md')}</button>
            <a class="btn btn-ghost btn-sm" href="${mdUrl}" download="${b.id}-${lang}.md">${ICONS.download} ${tr('Download .md', 'Baixar .md')}</a>
          </div>
        </div>

        <p style="font-size:16px;color:var(--ink-2)">${fmtInline(t(b.thesis))}</p>

        ${(entry.extractedChapters?.length && entry.ledger) ? (() => {
          const verifiedChs = entry.extractedChapters.filter(c => Number.isFinite(c.verification?.testScore) && c.verification.testScore >= 9);
          const avgPct = verifiedChs.length ? (verifiedChs.reduce((s, c) => s + c.verification.testScore, 0) / (verifiedChs.length * 10) * 100).toFixed(1) : null;
          const allItems = entry.ledger.items || [];
          const accountedItems = allItems.filter(it => ['extracted', 'merged', 'skipped'].includes(it.status)).length;
          return `
          <div class="pilot-callout" style="margin:20px 0">
            <div>
              <div class="marker" style="margin-bottom:4px">
                <span class="marker-num">[${tr(`LEDGER-TRACKED DEEPENING · ${Math.min(entry.extractedChapters.length, entry.chapters.length)}/${entry.chapters.length} CH.${entry.extractedChapters.length > entry.chapters.length ? ' + APPENDIX' : ''}`, `APROFUNDAMENTO COM LEDGER · ${Math.min(entry.extractedChapters.length, entry.chapters.length)}/${entry.chapters.length} CAPS.${entry.extractedChapters.length > entry.chapters.length ? ' + APÊNDICE' : ''}`)}]</span>
                <span class="marker-sep">·</span>
                <span>${accountedItems}/${allItems.length} ${tr('LEDGER ITEMS', 'ITENS NO LEDGER')} · ${deepFigTotal} ${tr('ORIGINAL SVG FIGURES', 'FIGURAS SVG ORIGINAIS')}${verifiedChs.length ? ` · ${verifiedChs.length}/${entry.chapters.length} ${tr(`BLIND-VERIFIED (${avgPct}%)`, `VERIFICADOS (${avgPct}%)`)}` : ''}</span>
              </div>
              <h2 style="margin:0;font-size:20px">${tr('Deep Bilingual Chapter Readers Ready Now', 'Leitores Profundos Bilíngues Prontos Agora')}</h2>
              <p style="margin:6px 0 0;color:var(--ink-muted)">${tr(
                `Every page with figures, tables, formulas, or code was visually inspected on the source PDF and redrawn as original dark-blueprint SVGs with explicit Author vs. Inferred provenance.`,
                `Cada página com figuras, tabelas, fórmulas ou código foi inspecionada visualmente no PDF original e redesenhada em SVGs originais blueprint com separação explícita Autor vs. Inferência.`
              )}</p>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
              ${entry.extractedChapters.map(c => `<a class="btn btn-primary btn-sm" href="${locPath(lang, `/books/${b.id}/${c.slug}`)}">${tr('Ch.', 'Cap.')} ${c.chapter.num}: ${esc(t(c.chapter.title))} (${(c.diagramsAndVisuals || []).length} SVGs${c.verification?.testScore != null ? ` · ${c.verification.testScore}/10` : ''}) →</a>`).join('')}
            </div>
          </div>`;
        })() : ''}

        ${(brain.episodesByBook?.[b.id]?.length) ? (() => {
          const fullVid = brain.fullVideoByBook?.[b.id];
          return `
          <div class="diagram-stage" style="margin:20px 0">
            <div class="stage-bar">
              <span class="stage-bar-title">${tr(`Hand-Drawn Chapter Video Series (${brain.episodesByBook[b.id].length}/${entry.chapters.length} ready · PT-BR Audio)`, `Série de Vídeos Desenhados por Capítulo (${brain.episodesByBook[b.id].length}/${entry.chapters.length} prontos · Áudio PT-BR)`)}</span>
              <span class="tag tag-accent" style="font-size:10.5px">Nano Banana 3 · HyperFrames · ElevenLabs v4</span>
            </div>
            ${fullVid ? `
              <div style="position:relative;width:100%;aspect-ratio:16/9;background:#faf9f4;border-bottom:1px solid var(--rule);overflow:hidden">
                <a href="${escAttr(fullVid.youtubeUrl)}" target="_blank" rel="noopener" aria-label="${escAttr(t(fullVid.title))}" style="display:block;position:relative;width:100%;height:100%;text-decoration:none">
                  <img src="${escAttr(fullVid.thumbnail)}" alt="${escAttr(t(fullVid.title))}" style="width:100%;height:100%;object-fit:cover;display:block" />
                  <span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,0.16)">
                    <span style="display:inline-flex;align-items:center;gap:10px;padding:12px 22px;border-radius:999px;background:#0f172a;color:#fff;font-weight:700;font-size:15px;box-shadow:0 12px 32px rgba(15,23,42,0.38)">▶ ${tr(`Watch Full Book on YouTube (${fullVid.durationLabel})`, `Assistir Livro Completo no YouTube (${fullVid.durationLabel})`)} ↗</span>
                  </span>
                </a>
              </div>
              <div style="padding:10px 14px;font-size:13px;color:var(--ink-muted);border-bottom:1px solid var(--rule);display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center">
                <span>${esc(t(fullVid.summary))}</span>
                <a class="btn btn-primary btn-sm" href="${escAttr(fullVid.youtubeUrl)}" target="_blank" rel="noopener">▶ ${tr('Open on YouTube', 'Abrir no YouTube')} ↗</a>
              </div>
            ` : ''}
            <div style="padding:12px 14px;display:flex;flex-wrap:wrap;gap:8px">
              ${brain.episodesByBook[b.id].map(ep => `
                <a class="btn btn-secondary btn-sm" href="#${escAttr(ep.chapterId)}">▶ ${tr('Ch.', 'Cap.')} ${String(ep.chapterNum).padStart(2, '0')} (${esc(ep.durationLabel)})</a>
              `).join('')}
            </div>
          </div>`;
        })() : ''}

        ${entry.explainer ? `
          <div class="diagram-stage" style="margin:22px 0">
            <div class="stage-bar">
              <span class="stage-bar-title">${tr('HyperFrames Animated Concept Explainer', 'Explainer Animado HyperFrames')} · ${esc(t(entry.explainer.title))}</span>
              <span class="tag tag-ok" style="font-size:10.5px">12s · 30fps</span>
            </div>
            <div class="video-frame" style="border:0;border-radius:0">
              <video controls playsinline muted loop preload="metadata" poster="${entry.explainer.poster}" src="${entry.explainer.video}"></video>
            </div>
          </div>
        ` : ''}

        <!-- Book Structure & Human vs LLM Pedagogy Tabs -->
        <div class="pedagogy-tabs" data-tabs>
          <div class="tab-bar" role="tablist">
            <button class="tab-btn" type="button" role="tab" aria-selected="true">${tr('How to Explain to Humans', 'Como Explicar para Humanos')}</button>
            <button class="tab-btn" type="button" role="tab" aria-selected="false">${tr('How LLMs Should Use This', 'Como LLMs Devem Usar')}</button>
            <button class="tab-btn" type="button" role="tab" aria-selected="false">${tr('Book Structure', 'Estrutura do Livro')}</button>
          </div>
          <div class="tab-panel" role="tabpanel">${fmtInline(t(b.howToExplain?.forHumans))}</div>
          <div class="tab-panel" role="tabpanel" hidden>${fmtInline(t(b.howToExplain?.forLLMs))}</div>
          <div class="tab-panel" role="tabpanel" hidden>${fmtInline(t(b.structureOverview))}</div>
        </div>

        <div class="chapter-sub">${tr(`Enduring Principles (${b.corePrinciples.length})`, `Princípios Fundamentais (${b.corePrinciples.length})`)}</div>
        <div class="principles-list" style="margin-bottom:28px">
          ${(b.corePrinciples || []).map(p => `
            <div class="principle-row">
              <div class="principle-name">${esc(t(p.name))}</div>
              <div class="principle-rule">${fmtInline(t(p.statement))}</div>
            </div>
          `).join('')}
        </div>

        ${(brain.bookUpdatesByBook?.[b.id]?.length) ? `
          <div class="field-evidence-box">
            <div class="marker" style="margin-bottom:8px">
              <span class="marker-num">[2026 FIELD EVIDENCE]</span>
              <span class="marker-sep">·</span>
              <span>${tr('STORED APART FROM BOOK TEXT · PRIMARY SOURCES', 'SEPARADO DO TEXTO DO LIVRO · FONTES PRIMÁRIAS')}</span>
            </div>
            <h3 style="margin-bottom:10px">${tr('What Changed in 2026 (Linked Engineering Articles)', 'O Que Mudou em 2026 (Artigos de Engenharia Conectados)')}</h3>
            <div class="tradeoff-list">
              ${brain.bookUpdatesByBook[b.id].map(bu => {
                const stMap = {
                  confirms: { cls: 'tag-ok', lbl: tr('Confirms', 'Confirma') },
                  updates: { cls: 'tag-accent', lbl: tr('Updates (2026)', 'Atualiza (2026)') },
                  contradicts: { cls: 'tag-heat', lbl: tr('Contradicts', 'Contradiz') },
                };
                const badge = stMap[bu.stance] || { cls: '', lbl: bu.stance };
                return `
                  <div class="tradeoff-item">
                    <div class="tradeoff-q" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px">
                      <span class="tag ${badge.cls}">${esc(badge.lbl)}</span>
                      <a href="${locPath(lang, `/articles/${bu.articleId}`)}">${esc(bu.articleCode)} · ${esc(t(bu.articleTitle))}</a>
                      <span class="tag">${esc(bu.org)} · ${esc(bu.evidenceDate)}</span>
                    </div>
                    <p class="tradeoff-a">${fmtInline(t(bu.summary))} · <a href="#${escAttr(bu.targetChapterId)}">${tr('Jump to chapter ↓', 'Ir ao capítulo ↓')}</a> · <a href="${escAttr(bu.sourceUrl)}" target="_blank" rel="noopener">${tr('Primary source ↗', 'Fonte primária ↗')}</a></p>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        ${(entry.updates2025?.updates?.length) ? `
          <section id="updates-2025" class="field-evidence-box" style="margin-top:24px">
            <div class="marker" style="margin-bottom:8px">
              <span class="marker-num">[2025–2026 PRIMARY RESEARCH UPDATES]</span>
              <span class="marker-sep">·</span>
              <span>${tr('STORED VISIBLY APART FROM BOOK CONTENT', 'SEPARADO DO CONTEÚDO DO LIVRO')}</span>
            </div>
            <h3 style="margin-bottom:8px">${tr(`What Changed Recently (${entry.updates2025.updates.length} Verified Primary Sources Across the Book)`, `O Que Mudou Recentemente (${entry.updates2025.updates.length} Fontes Primárias Ao Longo do Livro)`)}</h3>
            <p style="font-size:13.5px;color:var(--ink-muted);margin-bottom:14px">${esc(t(entry.updates2025.separationNote))}</p>
            <div class="tradeoff-list">
              ${entry.updates2025.updates.map(u => {
                const stMap = {
                  confirms: { cls: 'tag-ok', lbl: tr('Confirms', 'Confirma') },
                  updates: { cls: 'tag-accent', lbl: tr('Updates (2025–2026)', 'Atualiza (2025–2026)') },
                  contradicts: { cls: 'tag-heat', lbl: tr('Contradicts', 'Contradiz') },
                };
                const badge = stMap[u.stance] || { cls: '', lbl: u.stance };
                const targetCh = (entry.extractedChapters || []).find(c => c.chapter.num === u.chapterNum);
                return `
                  <div class="tradeoff-item" id="${escAttr(u.id)}">
                    <div class="tradeoff-q" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px">
                      <span class="tag ${badge.cls}">${esc(badge.lbl)}</span>
                      <span>${esc(t(u.title))}</span>
                      <span class="tag">${esc(u.publishedDate)}</span>
                    </div>
                    <p class="tradeoff-a">${fmtInline(t(u.relationToBook))}${targetCh ? ` · <a href="${locPath(lang, `/books/${b.id}/${targetCh.slug}#${u.id}`)}">${tr(`Ch. ${u.chapterNum} reader →`, `Leitor Cap. ${u.chapterNum} →`)}</a>` : ''} · <a href="${escAttr(u.sourceUrl)}" target="_blank" rel="noopener">${tr('Primary source ↗', 'Fonte primária ↗')}</a></p>
                  </div>
                `;
              }).join('')}
            </div>
          </section>
        ` : ''}

        ${chaptersHtml}

        <!-- Prev / Next Book Navigation -->
        <nav style="display:flex;justify-content:space-between;gap:16px;padding-top:28px;border-top:1px solid var(--rule);margin-top:24px;font-weight:600">
          <a href="${locPath(lang, `/books/${prevBook.book.id}`)}">← ${prevBook.book.code} · ${esc(t(prevBook.book.title))}</a>
          <a href="${locPath(lang, `/books/${nextBook.book.id}`)}" style="text-align:right">${nextBook.book.code} · ${esc(t(nextBook.book.title))} →</a>
        </nav>
      </div>

      <!-- Right Sticky Contextual Rail (Factory Docs pattern) -->
      <aside class="reader-right" aria-label="${tr('Book skills and exports', 'Skills e exportações do livro')}">
        <div class="rail-box">
          <div class="rail-title">${tr(`Agent Skills (${entry.skills.length})`, `Agent Skills (${entry.skills.length})`)}</div>
          ${entry.skills.map(sk => `
            <a class="rail-link" href="${locPath(lang, `/skills/${sk.name}`)}">
              <strong>${esc(t(sk.title))}</strong>
              <small>${sk.name}</small>
            </a>
          `).join('')}
        </div>
        <div class="rail-box">
          <div class="rail-title">${tr('LLM & Raw Exports', 'Exportação para LLMs')}</div>
          <a class="rail-link" href="${mdUrl}"><strong>${b.id}.md</strong><small>${tr('Clean Markdown twin', 'Espelho Markdown limpo')}</small></a>
          <a class="rail-link" href="/llms.txt"><strong>/llms.txt</strong><small>${tr('Full brain index', 'Índice geral para LLMs')}</small></a>
          <a class="rail-link" href="${locPath(lang, '/workbench')}"><strong>${tr('Decision Workbench', 'Bancada de Decisão')}</strong><small>${tr('Interactive simulators', 'Simuladores interativos')}</small></a>
        </div>
      </aside>
    </div>
  `;

  return layout({
    lang,
    route: `/books/${b.id}`,
    title: `${b.code} · ${t(b.title)}`,
    description: t(b.thesis),
    mdAlt: mdUrl,
    bodyHtml,
  });
}

export function renderConceptsPage(brain, lang) {
  const isPt = lang === 'pt';
  const tr = (en, pt) => (isPt ? pt : en);
  const t = o => (o && typeof o === 'object' ? (o[lang] || o.en || '') : String(o || ''));

  const clusters = brain.crossBookMap?.clusters || [];
  const totalBooksCount = brain.books.length + (brain.modularBooks?.length || 0);

  const bodyHtml = `
    <section class="band">
      <div class="marker"><span class="marker-num">[CONCEPTS &amp; PRINCIPLES]</span><span class="marker-sep">·</span><span>${brain.allConcepts.length} ${tr(`ENDURING LAWS ACROSS ${totalBooksCount} BOOKS`, `PRINCÍPIOS DURADOUROS EM ${totalBooksCount} LIVROS`)}</span></div>
      <div class="book-header-row" style="border-bottom:0;padding-bottom:0;margin-bottom:16px">
        <div>
          <h1>${tr('Principles & Unified Cross-Book Concept Map', 'Princípios e Mapa Unificado Entre Livros')}</h1>
          <p style="margin-top:8px;color:var(--ink-muted);max-width:68ch">${tr(
            'Compare where authors agree, where they disagree, and in which engineering context each author is right — plus filter every enduring law across all books with exact citations.',
            'Compare onde os autores concordam, onde divergem e em qual contexto de engenharia cada autor está certo — e filtre cada lei fundamental em todos os livros com citações exatas.'
          )}</p>
        </div>
        <div class="copy-bar">
          <a class="btn btn-secondary btn-sm" href="${isPt ? '/pt/concepts.md' : '/concepts.md'}">${ICONS.download} concepts.md</a>
        </div>
      </div>

      ${clusters.length ? `
        <div style="margin-bottom:28px">
          <div class="chapter-sub" style="margin-top:8px">${tr(`Cross-Book Synthesis (${clusters.length} Merged Concept Clusters · Step 5)`, `Síntese Entre Livros (${clusters.length} Clusters Mesclados · Etapa 5)`)}</div>
          ${clusters.map(cl => `
            <article class="crossbook-card" id="cluster-${escAttr(cl.id)}">
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:6px">
                <span class="tag tag-accent">CROSS-BOOK</span>
                <span class="tag">${esc(PILLARS[cl.pillar]?.[lang] || cl.pillar)}</span>
              </div>
              <h3>${esc(t(cl.title))}</h3>
              <div class="track-links" style="margin:8px 0 12px">
                ${(cl.mergedSources || []).map(ms => `<a class="quick-chip" href="${locPath(lang, ms.url)}">${esc(ms.code)} · ${esc(ms.chapterRef)}</a>`).join('')}
              </div>
              <div class="provenance-grid">
                <div class="prov-col">
                  <div class="prov-head"><span class="tag tag-ok">${tr('Where Authors Agree', 'Onde os Autores Concordam')}</span></div>
                  <p style="margin:6px 0 0;font-size:13.8px">${fmtInline(t(cl.whereAuthorsAgree))}</p>
                </div>
                <div class="prov-col">
                  <div class="prov-head"><span class="tag tag-heat">${tr('Where Authors Disagree', 'Onde os Autores Divergem')}</span></div>
                  <p style="margin:6px 0 0;font-size:13.8px">${fmtInline(t(cl.whereAuthorsDisagree))}</p>
                </div>
              </div>
              <div class="apply-box" style="margin-top:10px">
                <strong>${tr('In Which Context Each Author Is Right', 'Em Qual Contexto Cada Autor Está Certo')}</strong>
                <ul style="margin:6px 0 0;padding-left:18px;font-size:13.6px">
                  ${(cl.whenEachAuthorIsRight || []).map(item => `<li><strong>${esc(item.authorBook)}:</strong> ${fmtInline(t(item.context))}</li>`).join('')}
                </ul>
              </div>
            </article>
          `).join('')}
        </div>
      ` : ''}

      <div class="filter-bar">
        <input type="search" data-concept-search class="toc-filter" style="max-width:340px;margin:0" placeholder="${tr('Filter principles (e.g. manifold, overfitting, coupling, eval, seam)…', 'Filtrar princípios (ex.: manifold, overfitting, acoplamento, eval, seam)…')}">
        <button class="filter-pill" type="button" data-pillar-filter="all" aria-pressed="true">${tr('All pillars', 'Todos os pilares')}</button>
        ${Object.entries(PILLARS).map(([k, v]) => `<button class="filter-pill" type="button" data-pillar-filter="${k}" aria-pressed="false">${esc(v[lang])}</button>`).join('')}
      </div>

      <div class="tracks-grid">
        ${brain.allConcepts.map(c => `
          <article class="track-cell" id="${c.id}" data-concept-item data-pillar="${c.pillar}" data-search="${escAttr(`${c.bookCode} ${c.name.en} ${c.name.pt} ${c.statement.en} ${c.statement.pt} ${c.pillar}`)}">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
              <span class="tag tag-accent">${c.bookCode}</span>
              <span class="tag">${esc(PILLARS[c.pillar]?.[lang] || c.pillar)}</span>
            </div>
            <h3>${esc(t(c.name))}</h3>
            <p>${fmtInline(t(c.statement))}</p>
            <div class="track-links">
              ${c.isModularBook ? (() => {
                const mod = brain.modularBookMap?.[c.bookId];
                const pilot = mod?.extractedChapters?.find(x => x.chapter.num === 5) || mod?.extractedChapters?.[0];
                return `<a class="quick-chip" href="${locPath(lang, pilot ? `/books/${c.bookId}/${pilot.slug}` : `/books/${c.bookId}`)}">${c.bookCode} · ${pilot ? `${tr('Ch.', 'Cap.')} ${pilot.chapter.num} · ${esc(t(pilot.chapter.title))}` : tr('Overview', 'Visão Geral')}</a>`;
              })() : (c.chapterIds || []).map(cid => {
                const bk = brain.bookMap[c.bookId];
                const ch = bk?.chapters.find(x => x.id === cid);
                return ch ? `<a class="quick-chip" href="${locPath(lang, `/books/${c.bookId}#${cid}`)}">${tr('Ch.', 'Cap.')} ${ch.num} · ${esc(t(ch.title))}</a>` : '';
              }).join('')}
            </div>
          </article>
        `).join('')}
      </div>
    </section>
  `;

  return layout({
    lang,
    route: '/concepts',
    title: tr('Principles & Concepts', 'Princípios e Conceitos'),
    description: tr('Searchable graph of all core software engineering principles across 6 books.', 'Grafo pesquisável de todos os princípios fundamentais de engenharia de software nos 6 livros.'),
    mdAlt: isPt ? '/pt/concepts.md' : '/concepts.md',
    bodyHtml,
  });
}

export function renderSkillsHubPage(brain, lang) {
  const isPt = lang === 'pt';
  const tr = (en, pt) => (isPt ? pt : en);
  const t = o => (o && typeof o === 'object' ? (o[lang] || o.en || '') : String(o || ''));

  const bodyHtml = `
    <section class="band" data-skills-hub data-base-url="${SITE_URL}">
      <div class="marker"><span class="marker-num">[AGENTSKILLS.IO]</span><span class="marker-sep">·</span><span>${brain.allSkills.length} ${tr('INSTALLABLE AGENT SKILLS', 'AGENT SKILLS INSTALÁVEIS')}</span></div>
      <div class="book-header-row" style="border-bottom:0;padding-bottom:0;margin-bottom:16px">
        <div>
          <h1>${tr('Software Engineering Agent Skills', 'Agent Skills de Engenharia de Software')}</h1>
          <p style="margin-top:8px;color:var(--ink-muted);max-width:68ch">${tr(
            'Every skill packages a book-grounded decision rule, step-by-step workflow, ASCII blueprint, LLM gotchas, and validation gate in standard SKILL.md + references/chapter.md format.',
            'Cada skill empacota regra de decisão fundamentada nos livros, checklist passo a passo, blueprint ASCII, armadilhas de LLM e critério de validação no padrão SKILL.md + references/chapter.md.'
          )}</p>
        </div>
        <div class="copy-bar">
          <a class="btn btn-secondary btn-sm" href="/skills/manifest.json">manifest.json</a>
        </div>
      </div>

      <!-- Curated Role Presets -->
      <div style="margin-bottom:16px">
        <div class="rail-title" style="margin-bottom:8px">${tr('Quick 1-Click Role Presets', 'Presets Rápidos por Papel')}</div>
        <div class="filter-bar" style="margin-bottom:0">
          ${brain.presets.map(p => `<button class="btn btn-ghost btn-sm" type="button" data-pack-preset="${p.skills.join(',')}">${esc(t(p.label))} (${p.skills.length})</button>`).join('')}
        </div>
      </div>

      <!-- Domain Filter + Search -->
      <div class="filter-bar">
        <input type="search" data-skill-search class="toc-filter" style="max-width:300px;margin:0" placeholder="${tr('Search skills…', 'Buscar skills…')}">
        <button class="filter-pill" type="button" data-domain-filter="all" aria-pressed="true">${tr('All', 'Todas')} (${brain.allSkills.length})</button>
        ${Object.entries(SKILL_DOMAINS).map(([k, v]) => {
          const cnt = brain.allSkills.filter(s => s.domain === k).length;
          return cnt ? `<button class="filter-pill" type="button" data-domain-filter="${k}" aria-pressed="false">${esc(v[lang])} (${cnt})</button>` : '';
        }).join('')}
      </div>

      <div class="skills-grid">
        ${brain.allSkills.map(sk => {
          const refFile = sk.referenceFile || 'chapter.md';
          return `
          <article class="skill-cell" data-domain="${sk.domain}" data-search="${escAttr(`${sk.name} ${sk.bookCode} ${sk.domain} ${sk.title.en} ${sk.title.pt} ${sk.description} ${sk.descriptionPt}`)}">
            <div class="skill-cell-head">
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                <span class="tag tag-accent">${sk.bookCode}</span>
                <span class="tag">${esc(SKILL_DOMAINS[sk.domain]?.[lang] || sk.domain)}</span>
              </div>
              <input class="skill-check" type="checkbox" value="${sk.name}" data-ref-file="${refFile}" aria-label="${tr('Select skill', 'Selecionar skill')} ${sk.name}">
            </div>
            <h3><a href="${locPath(lang, `/skills/${sk.name}`)}">${esc(t(sk.title))}</a></h3>
            <p>${esc(isPt ? sk.descriptionPt : sk.description)}</p>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;padding-top:6px;font-family:var(--font-mono);font-size:12px">
              <a href="${locPath(lang, `/skills/${sk.name}`)}">${tr('Open guide →', 'Abrir guia →')}</a>
              <a href="/skills/${sk.name}/SKILL.md">SKILL.md</a>
              <a href="/skills/${sk.name}/references/${refFile}">${refFile}</a>
            </div>
          </article>
        `;
        }).join('')}
      </div>

      <!-- Sticky 1-Command Pack Builder -->
      <div class="pack-bar">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
          <div>
            <strong>${tr('Skill Pack Installer', 'Instalador de Pack de Skills')}</strong>
            <span style="margin-left:8px;font-family:var(--font-mono);font-size:12px;color:var(--stage-ok)"><span data-pack-count>0</span> ${tr('selected', 'selecionadas')}</span>
          </div>
          <button class="btn btn-primary btn-sm" type="button" data-pack-copy data-copy-text="">${ICONS.copy} ${tr('Copy install command', 'Copiar comando de instalação')}</button>
        </div>
        <pre><code data-pack-cmd></code></pre>
      </div>
    </section>
  `;

  return layout({
    lang,
    route: '/skills',
    title: tr('Agent Skills', 'Agent Skills'),
    description: tr(`${brain.allSkills.length} installable agentskills.io software engineering skills.`, `${brain.allSkills.length} Agent Skills instaláveis de engenharia de software no padrão agentskills.io.`),
    mdAlt: '/skills/manifest.json',
    bodyHtml,
  });
}

export function renderSkillDetailPage(brain, skill, rawSkillMd, lang) {
  const isPt = lang === 'pt';
  const tr = (en, pt) => (isPt ? pt : en);
  const t = o => (o && typeof o === 'object' ? (o[lang] || o.en || '') : String(o || ''));
  const tArr = o => (o && typeof o === 'object' ? (o[lang] || o.en || []) : []);
  const isArticle = skill.sourceType === 'article';
  const refFile = isArticle ? 'article.md' : 'chapter.md';

  let sourceLinksHtml = '';
  let benchmarkHtml = '';
  if (isArticle) {
    const artEntry = brain.articleMap[skill.articleId];
    const secs = (skill.sectionIds || []).map(sid => artEntry?.sections.find(s => s.id === sid)).filter(Boolean);
    sourceLinksHtml = secs.map(s => `<a class="btn btn-secondary btn-sm" href="${locPath(lang, `/articles/${skill.articleId}#${s.id}`)}">${skill.bookCode} §${s.num} · ${esc(t(s.title))} →</a>`).join('');
  } else if (skill.sourceType === 'modular-book') {
    const modEntry = brain.modularBookMap?.[skill.bookId];
    const chs = (skill.chapterIds || []).map(cid => modEntry?.extractedChapters.find(c => c.chapter?.id === cid || c.slug === cid)).filter(Boolean);
    sourceLinksHtml = chs.map(c => `<a class="btn btn-secondary btn-sm" href="${locPath(lang, `/books/${skill.bookId}/${c.slug}`)}">${skill.bookCode} ${tr('Ch.', 'Cap.')} ${c.chapter.num} · ${esc(t(c.chapter.title))} →</a>`).join('');
    const bm = (modEntry?.skillBenchmarks?.results || []).find(r => r.skill === skill.name);
    if (bm) {
      benchmarkHtml = `
        <div class="chapter-sub">${tr('Controlled Before-vs-After Skill Benchmark (US$ 0 Local Proof)', 'Benchmark Controlado Antes vs. Depois da Skill (Prova Local US$ 0)')}</div>
        <div class="apply-grid">
          <div class="apply-box"><strong>${tr('Without Skill (Baseline)', 'Sem a Skill (Baseline)')}</strong>${esc(bm.withoutSkill)}</div>
          <div class="apply-box" style="border-color:var(--ok)"><strong>${tr('With Skill Applied', 'Com a Skill Aplicada')}</strong>${esc(bm.withSkill)}</div>
        </div>
        <p style="font-size:13px;color:var(--ink-muted);margin-top:8px"><strong>${tr('Task:', 'Tarefa:')}</strong> ${esc(bm.task)} · <code>${esc(modEntry.skillBenchmarks.command)}</code></p>
      `;
    }
  } else {
    const entry = brain.bookMap[skill.bookId];
    const chs = (skill.chapterIds || []).map(cid => entry?.chapters.find(c => c.id === cid)).filter(Boolean);
    sourceLinksHtml = chs.map(c => `<a class="btn btn-secondary btn-sm" href="${locPath(lang, `/books/${skill.bookId}#${c.id}`)}">${skill.bookCode} ${tr('Ch.', 'Cap.')} ${c.num} · ${esc(t(c.title))} →</a>`).join('');
    const bm = (entry?.skillBenchmarks?.results || []).find(r => r.skill === skill.name);
    if (bm) {
      benchmarkHtml = `
        <div class="chapter-sub">${tr('Controlled Before-vs-After Skill Benchmark (US$ 0 Local Proof)', 'Benchmark Controlado Antes vs. Depois da Skill (Prova Local US$ 0)')}</div>
        <div class="apply-grid">
          <div class="apply-box"><strong>${tr('Without Skill (Baseline)', 'Sem a Skill (Baseline)')}</strong>${esc(bm.withoutSkill)}</div>
          <div class="apply-box" style="border-color:var(--ok)"><strong>${tr('With Skill Applied', 'Com a Skill Aplicada')}</strong>${esc(bm.withSkill)}</div>
        </div>
        <p style="font-size:13px;color:var(--ink-muted);margin-top:8px"><strong>${tr('Task:', 'Tarefa:')}</strong> ${esc(bm.task)} · <code>${esc(entry.skillBenchmarks.command)}</code></p>
      `;
    }
  }

  const installCmd = `mkdir -p ~/.agents/skills/${skill.name}/references && curl -fsSL ${SITE_URL}/skills/${skill.name}/SKILL.md -o ~/.agents/skills/${skill.name}/SKILL.md && curl -fsSL ${SITE_URL}/skills/${skill.name}/references/${refFile} -o ~/.agents/skills/${skill.name}/references/${refFile}`;

  const bodyHtml = `
    <section class="band">
      <nav class="breadcrumbs" aria-label="Breadcrumb">
        <a href="${locPath(lang, '/')}">${tr('Brain', 'Cérebro')}</a><span>/</span>
        <a href="${locPath(lang, '/skills')}">Agent Skills</a><span>/</span>
        <span>${skill.name}</span>
      </nav>

      <div class="book-header-row">
        <div>
          <div class="book-meta" style="margin-bottom:10px">
            <span class="tag tag-ok">agentskills.io</span>
            <span class="tag tag-accent">${skill.bookCode}</span>
            <span class="tag">${esc(SKILL_DOMAINS[skill.domain]?.[lang] || skill.domain)}</span>
          </div>
          <h1>${esc(t(skill.title))}</h1>
          <p style="margin:8px 0 0;color:var(--ink-muted);max-width:72ch">${esc(isPt ? skill.descriptionPt : skill.description)}</p>
        </div>
        <div class="copy-bar">
          <button class="btn btn-primary btn-sm" type="button" data-copy-target="#raw-skill-md">${ICONS.copy} ${tr('Copy SKILL.md', 'Copiar SKILL.md')}</button>
          <a class="btn btn-secondary btn-sm" href="/skills/${skill.name}/SKILL.md" download="${skill.name}-SKILL.md">${ICONS.download} SKILL.md</a>
          <a class="btn btn-ghost btn-sm" href="/skills/${skill.name}/references/${refFile}">${refFile}</a>
        </div>
      </div>

      <div class="chapter-core">${fmtInline(isPt ? skill.defaultRulePt : skill.defaultRule)}</div>

      <div class="chapter-sub">${tr('1-Command Local Install', 'Instalação Local em 1 Comando')}</div>
      <div class="code-stage">
        <div class="stage-bar">
          <span class="stage-bar-title">~/.agents/skills/${skill.name}/</span>
          <button class="stage-copy" type="button" data-copy-target="#install-one">${tr('Copy', 'Copiar')}</button>
        </div>
        <pre id="install-one"><code>${esc(installCmd)}</code></pre>
      </div>

      <div class="chapter-sub">${tr('Workflow Checklist', 'Checklist de Execução')}</div>
      <ol class="steps-ol">${tArr(skill.checklist).map(s => `<li>${fmtInline(s)}</li>`).join('')}</ol>

      <div class="chapter-sub">${tr('Structural Blueprint', 'Blueprint Estrutural')}</div>
      <div class="diagram-stage">
        <div class="stage-bar">
          <span class="stage-bar-title">${skill.name} · blueprint</span>
          <button class="stage-copy" type="button" data-copy-target="#sk-bp">${tr('Copy', 'Copiar')}</button>
        </div>
        <pre id="sk-bp"><code>${esc(skill.blueprint)}</code></pre>
      </div>

      <div class="chapter-sub">${tr('Gotchas & LLM Anti-Patterns', 'Armadilhas e Anti-Padrões de LLMs')}</div>
      <ul class="anti-list">${tArr(skill.gotchas).map(g => `<li>${fmtInline(g)}</li>`).join('')}</ul>

      <div class="apply-grid" style="margin-top:20px">
        <div class="apply-box"><strong>${tr('Validation & Acceptance Gate', 'Critério de Validação')}</strong>${fmtInline(t(skill.validation))}</div>
        <div class="apply-box"><strong>${tr('Why This Matters in the AI Era', 'Por Que Importa na Era da IA')}</strong>${fmtInline(t(skill.aiEraTip))}</div>
      </div>

      ${benchmarkHtml}

      <div class="chapter-sub">${isArticle ? tr('Grounded 2026 Article Sections', 'Seções de Origem no Artigo 2026') : tr('Grounded Source Chapters', 'Capítulos de Origem')}</div>
      <div class="track-links">
        ${sourceLinksHtml}
      </div>

      <div class="chapter-sub">${tr('Raw SKILL.md (Universal English spec)', 'SKILL.md Bruto (Especificação Universal)')}</div>
      <div class="code-stage">
        <div class="stage-bar">
          <span class="stage-bar-title">/skills/${skill.name}/SKILL.md</span>
          <button class="stage-copy" type="button" data-copy-target="#raw-skill-md">${tr('Copy', 'Copiar')}</button>
        </div>
        <pre id="raw-skill-md"><code>${esc(rawSkillMd)}</code></pre>
      </div>
    </section>
  `;

  return layout({
    lang,
    route: `/skills/${skill.name}`,
    title: `${skill.name} · Agent Skill`,
    description: isPt ? skill.descriptionPt : skill.description,
    mdAlt: `/skills/${skill.name}/SKILL.md`,
    bodyHtml,
  });
}

export function renderWorkbenchPage(brain, lang) {
  const isPt = lang === 'pt';
  const tr = (en, pt) => (isPt ? pt : en);

  const archSliders = [
    { name: 'scale', label: tr('Scalability & Elasticity', 'Escalabilidade e Elasticidade'), val: 3 },
    { name: 'deploy', label: tr('Independent Deployability', 'Implantação Independente'), val: 3 },
    { name: 'fault', label: tr('Fault Tolerance & Isolation', 'Tolerância e Isolamento de Falhas'), val: 3 },
    { name: 'simplicity', label: tr('Simplicity & Low Ops Cost', 'Simplicidade e Baixo Custo Operacional'), val: 4 },
    { name: 'consistency', label: tr('Strong ACID Consistency', 'Consistência ACID Forte'), val: 4 },
    { name: 'autonomy', label: tr('Multi-Team Autonomy', 'Autonomia de Múltiplos Times'), val: 3 },
  ];

  const bodyHtml = `
    <section class="band" data-workbench data-tabs>
      <div class="marker"><span class="marker-num">[INTERACTIVE WORKBENCH]</span><span class="marker-sep">·</span><span>${tr('TRADE-OFF SIMULATORS GROUNDED IN ALL 7 BOOKS', 'SIMULADORES DE TRADE-OFF BASEADOS NOS 7 LIVROS')}</span></div>
      <h1 style="margin-bottom:8px">${tr('Engineering Decision Workbench', 'Bancada Interativa de Decisões')}</h1>
      <p style="color:var(--ink-muted);max-width:68ch;margin-bottom:22px">${tr(
        'Move the constraints below — the diagrams, architecture rankings, AI stack layers, and rescue sequence react in real time.',
        'Ajuste as restrições abaixo — os diagramas, rankings de arquitetura, camadas da stack de IA e planos de resgate reagem em tempo real.'
      )}</p>

      <div class="wb-tabs" role="tablist">
        <button class="filter-pill" type="button" role="tab" aria-selected="true">${tr('01 · Architecture Style Radar (FSA2 + SAHP)', '01 · Radar de Estilos Arquiteturais (FSA2 + SAHP)')}</button>
        <button class="filter-pill" type="button" role="tab" aria-selected="false">${tr('02 · AI Adaptation Stack Picker (AIE)', '02 · Seletor de Stack de IA (AIE)')}</button>
        <button class="filter-pill" type="button" role="tab" aria-selected="false">${tr('03 · Legacy & Complexity Rescue (WELC + APOSD + PRAG)', '03 · Resgate de Legado e Complexidade (WELC + APOSD + PRAG)')}</button>
        <button class="filter-pill" type="button" role="tab" aria-selected="false">${tr('04 · Optimization vs. Generalization (DLWP3 Ch. 5)', '04 · Otimização vs. Generalização (DLWP3 Cap. 5)')}</button>
      </div>

      <!-- Simulator 1: Architecture Radar -->
      <div class="wb-grid" role="tabpanel" data-sim="arch">
        <div class="wb-controls">
          <h3>${tr('Dial your architectural drivers (1–5)', 'Ajuste os direcionadores arquiteturais (1–5)')}</h3>
          ${archSliders.map(s => `
            <label class="slider-row">
              <div class="slider-head"><span>${s.label}</span><output data-for="${s.name}">${s.val}/5</output></div>
              <input type="range" name="${s.name}" min="1" max="5" step="1" value="${s.val}">
            </label>
          `).join('')}
        </div>
        <div class="wb-output">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
            <span style="font-family:var(--font-mono);font-size:12px;color:var(--stage-accent)">${tr('LIVE CHARACTERISTICS RADAR & STYLE FIT', 'RADAR DE CARACTERÍSTICAS E ADERÊNCIA DE ESTILO')}</span>
          </div>
          <svg viewBox="0 0 300 240" width="300" height="240" style="margin:0 auto;max-width:300px" aria-label="${tr('Architecture forces radar chart', 'Gráfico radar de forças arquiteturais')}">
            <polygon points="150,30 227.9,75 227.9,165 150,210 72.1,165 72.1,75" fill="none" stroke="#26334a" stroke-width="1.2"/>
            <polygon points="150,66 196.8,93 196.8,147 150,174 103.2,147 103.2,93" fill="none" stroke="#26334a" stroke-width="1"/>
            <polygon data-radar-poly points="150,66 196.8,93 196.8,147 150,174 103.2,147 103.2,93" fill="rgba(59,130,246,0.28)" stroke="#60a5fa" stroke-width="2.2"/>
            <text x="150" y="18" fill="#94a3b8" font-family="JetBrains Mono" font-size="9.5" text-anchor="middle">${tr('SCALE', 'ESCALA')}</text>
            <text x="236" y="76" fill="#94a3b8" font-family="JetBrains Mono" font-size="9.5">${tr('DEPLOY', 'DEPLOY')}</text>
            <text x="236" y="170" fill="#94a3b8" font-family="JetBrains Mono" font-size="9.5">${tr('FAULT', 'FALHAS')}</text>
            <text x="150" y="230" fill="#94a3b8" font-family="JetBrains Mono" font-size="9.5" text-anchor="middle">${tr('SIMPLE', 'SIMPLES')}</text>
            <text x="64" y="170" fill="#94a3b8" font-family="JetBrains Mono" font-size="9.5" text-anchor="end">ACID</text>
            <text x="64" y="76" fill="#94a3b8" font-family="JetBrains Mono" font-size="9.5" text-anchor="end">${tr('TEAMS', 'TIMES')}</text>
          </svg>
          <div class="wb-bars" data-arch-bars></div>
          <div data-arch-rec style="padding-top:10px;border-top:1px solid var(--stage-rule);font-size:14px"></div>
        </div>
      </div>

      <!-- Simulator 2: AI Engineering Stack Picker -->
      <div class="wb-grid" role="tabpanel" data-sim="ai" hidden>
        <div class="wb-controls">
          <h3>${tr('Select your AI application constraints', 'Selecione as restrições da sua aplicação de IA')}</h3>
          <label style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" name="fresh" checked> <span><strong>${tr('Fast-changing / proprietary facts', 'Fatos privados ou que mudam rápido')}</strong> — ${tr('docs, tickets, policies, live catalog', 'docs, tickets, políticas, catálogo vivo')}</span></label>
          <label style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" name="private" checked> <span><strong>${tr('Sensitive / PII / security boundary', 'Dados sensíveis / PII / segurança')}</strong> — ${tr('must prevent prompt injection & leaks', 'precisa bloquear prompt injection e vazamentos')}</span></label>
          <label style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" name="strict" checked> <span><strong>${tr('Strict structured outputs', 'Saída estruturada rígida')}</strong> — ${tr('typed JSON, SQL, or deterministic tool calls', 'JSON tipado, SQL ou chamadas de ferramentas')}</span></label>
          <label style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" name="lowLatency"> <span><strong>${tr('Tight latency & TTFT SLA', 'SLA rígido de latência e TTFT')}</strong> — ${tr('real-time UX or interactive copilot', 'UX em tempo real ou copiloto interativo')}</span></label>
          <label style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" name="highVol"> <span><strong>${tr('High request volume / strict unit cost', 'Alto volume / custo unitário crítico')}</strong> — ${tr('millions of calls/month', 'milhões de chamadas/mês')}</span></label>
          <label style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" name="style"> <span><strong>${tr('Specialized tone / behavior prompting cannot hold', 'Estilo/comportamento específico que prompts não sustentam')}</strong></span></label>
        </div>
        <div class="wb-output">
          <span style="font-family:var(--font-mono);font-size:12px;color:var(--stage-ok)">${tr('RECOMMENDED PROGRESSIVE AI ARCHITECTURE', 'ARQUITETURA PROGRESSIVA DE IA RECOMENDADA')}</span>
          <div data-ai-stack style="display:flex;flex-direction:column;gap:10px"></div>
        </div>
      </div>

      <!-- Simulator 3: Legacy & Complexity Triage -->
      <div class="wb-grid" role="tabpanel" data-sim="legacy" hidden>
        <div class="wb-controls">
          <h3>${tr('What codebase pain point are you facing?', 'Qual dor no código você está enfrentando agora?')}</h3>
          <select style="padding:10px 12px;border-radius:var(--r-sm);border:1px solid var(--rule-strong);background:var(--bg);font-size:14.5px">
            <option value="god-class">${tr('Untested God Class / tangled responsibilities', 'Classe Deus sem testes / responsabilidades misturadas')}</option>
            <option value="hard-dep">${tr('Class cannot be instantiated in a test harness (hard DB/API/global)', 'Classe não entra no test harness (DB/API/global acoplado)')}</option>
            <option value="shallow-layers">${tr('Shallow pass-through layers & information leakage', 'Camadas pass-through rasas e vazamento de informação')}</option>
            <option value="monster-method">${tr('500-line Monster Method under deadline pressure', 'Método Monstro de 500 linhas sob pressão de prazo')}</option>
          </select>
          <p style="font-size:13.5px;color:var(--ink-muted)">${tr('Synthesizes Michael Feathers (WELC), John Ousterhout (APOSD), and Thomas & Hunt (PRAG) into a zero-regression rescue sequence.', 'Sintetiza Michael Feathers (WELC), John Ousterhout (APOSD) e Thomas & Hunt (PRAG) em uma sequência de resgate sem regressões.')}</p>
        </div>
        <div class="wb-output" data-legacy-out></div>
      </div>

      <!-- Simulator 4: DLWP3 Optimization vs. Generalization Trade-Off -->
      <div role="tabpanel" hidden>
        ${renderGeneralizationSimulator(lang, 'wbsim')}
      </div>
    </section>
  `;

  return layout({
    lang,
    route: '/workbench',
    title: tr('Decision Workbench', 'Bancada de Decisão'),
    description: tr('Interactive architecture style radar, AI stack selector, and legacy code rescue triage.', 'Radar interativo de estilos arquiteturais, seletor de stack de IA e triagem de resgate de código legado.'),
    mdAlt: '/llms.txt',
    bodyHtml,
    extraScripts: '<script src="/workbench-app.js"></script>',
  });
}
