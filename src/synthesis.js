// Loads all validated book extractions from knowledge/books/*.json and builds
// cross-book synthesis: problem tracks, HyperFrames explainer catalog,
// unified principles/concepts graph, and curated Agent Skill role presets.
import fs from 'node:fs';
import path from 'node:path';

export const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
export const SITE_URL = process.env.SITE_URL || 'https://software-engineering-brain.vercel.app';

export const BOOK_ORDER = [
  'fundamentos-arq',
  'arch-hard-parts',
  'ai-engineering',
  'philosophy-design',
  'pragmatic-programmer',
  'legacy-code',
];

export const MODULAR_BOOK_ORDER = [
  'deep-learning-python-3e',
];

export const PILLARS = {
  architecture: { en: 'Architecture & Distributed Systems', pt: 'Arquitetura e Sistemas Distribuídos' },
  'ai-engineering': { en: 'AI Engineering & Foundation Models', pt: 'Engenharia de IA e Modelos de Fundação' },
  'design-craft': { en: 'Software Design & Pragmatic Craft', pt: 'Design de Software e Maestria Pragmática' },
  'legacy-evolution': { en: 'Legacy Evolution & Safe Refactoring', pt: 'Evolução de Legado e Refatoração Segura' },
};

export const SKILL_DOMAINS = {
  'architecture-foundations': { en: 'Architecture Foundations', pt: 'Fundamentos de Arquitetura' },
  'distributed-systems': { en: 'Distributed Systems', pt: 'Sistemas Distribuídos' },
  'ai-engineering': { en: 'AI Engineering', pt: 'Engenharia de IA' },
  'software-design': { en: 'Software Design', pt: 'Design de Software' },
  'pragmatic-craft': { en: 'Pragmatic Craft', pt: 'Ofício Pragmático' },
  'legacy-evolution': { en: 'Legacy Evolution', pt: 'Evolução de Legado' },
  'ai-native-engineering': { en: 'AI-Native Engineering (2026)', pt: 'Engenharia Nativa de IA (2026)' },
  'applied-ai-evals': { en: 'Applied AI & Evals (2026)', pt: 'IA Aplicada e Evals (2026)' },
  'performance-engineering': { en: 'Performance Engineering (2026)', pt: 'Engenharia de Performance (2026)' },
  'systems-reliability': { en: 'Systems Reliability (2026)', pt: 'Confiabilidade de Sistemas (2026)' },
  'engineering-practice': { en: 'Engineering Practice (2026)', pt: 'Prática de Engenharia (2026)' },
};

export const ARTICLE_TRACKS = {
  'ai-native-se': { num: '01', en: 'AI-Native Software Engineering', pt: 'Engenharia de Software Nativa de IA' },
  'applied-ai-evals': { num: '02', en: 'Applied AI & Experimentation', pt: 'IA Aplicada e Experimentação' },
  'performance-engineering': { num: '03', en: 'Performance Engineering', pt: 'Engenharia de Performance' },
  'systems-reliability': { num: '04', en: 'Systems Reliability', pt: 'Confiabilidade de Sistemas' },
  'engineering-practice': { num: '05', en: 'Engineering Practice', pt: 'Prática de Engenharia' },
};

export const EXPLAINERS = [
  {
    slug: 'architecture-styles',
    bookId: 'fundamentos-arq',
    code: 'FSA2',
    title: { en: 'Architecture Styles, Partitioning & Fitness Functions', pt: 'Estilos de Arquitetura, Particionamento e Fitness Functions' },
    desc: {
      en: 'Compare Technical Layers, Modular Monolith, Event-Driven, and Microservices across simplicity, scalability, and governance.',
      pt: 'Compare Camadas Técnicas, Monólito Modular, Orientada a Eventos e Microsserviços em simplicidade, escalabilidade e governança.',
    },
    video: '/media/explainers/architecture-styles.mp4',
    poster: '/media/explainers/architecture-styles.png',
  },
  {
    slug: 'architecture-quanta',
    bookId: 'arch-hard-parts',
    code: 'SAHP',
    title: { en: 'Architecture Quanta & Distributed Sagas', pt: 'Architecture Quanta e Sagas Distribuídas' },
    desc: {
      en: 'Watch a coupled monolith decompose into independent Architecture Quanta connected by asynchronous Sagas and compensating rollbacks.',
      pt: 'Veja um monólito acoplado se decompor em Architecture Quanta independentes conectados por Sagas assíncronas e compensações.',
    },
    video: '/media/explainers/architecture-quanta.mp4',
    poster: '/media/explainers/architecture-quanta.png',
  },
  {
    slug: 'ai-engineering-stack',
    bookId: 'ai-engineering',
    code: 'AIE',
    title: { en: 'Progressive Production AI Architecture & Eval Loop', pt: 'Arquitetura Progressiva de IA em Produção e Loop de Evals' },
    desc: {
      en: 'Trace a query through Hybrid RAG, Input Guardrails, Model Router, Semantic Cache, LLM Tools, Output Verification, and Continuous Evals.',
      pt: 'Acompanhe uma requisição por RAG Híbrido, Guardrails de Entrada, Roteador, Cache Semântico, LLM com Ferramentas, Validação e Evals Contínuos.',
    },
    video: '/media/explainers/ai-engineering-stack.mp4',
    poster: '/media/explainers/ai-engineering-stack.png',
  },
  {
    slug: 'deep-modules',
    bookId: 'philosophy-design',
    code: 'APOSD',
    title: { en: 'Deep Modules & Strategic Investment', pt: 'Módulos Profundos e Investimento Estratégico' },
    desc: {
      en: 'Contrast wide shallow pass-through interfaces against deep high-leverage modules and see the Tactical vs. Strategic crossover curve.',
      pt: 'Contraste interfaces rasas e largas contra módulos profundos de alta alavancagem e veja a curva de cruzamento Tático vs. Estratégico.',
    },
    video: '/media/explainers/deep-modules.mp4',
    poster: '/media/explainers/deep-modules.png',
  },
  {
    slug: 'pragmatic-pipelines',
    bookId: 'pragmatic-programmer',
    code: 'PRAG',
    title: { en: 'Tracer Bullets, Orthogonality & Transforming Pipelines', pt: 'Balas Traçantes, Ortogonalidade e Pipelines de Transformação' },
    desc: {
      en: 'See how Tracer Bullets pierce every layer end-to-end on Day 1 and how Transforming Programming eliminates shared mutable state.',
      pt: 'Veja como Balas Traçantes atravessam todas as camadas no Dia 1 e como a Programação por Transformação elimina estado mutável compartilhado.',
    },
    video: '/media/explainers/pragmatic-pipelines.mp4',
    poster: '/media/explainers/pragmatic-pipelines.png',
  },
  {
    slug: 'legacy-seams',
    bookId: 'legacy-code',
    code: 'WELC',
    title: { en: 'The Seam Model & Legacy Code Change Algorithm', pt: 'Modelo de Seams e Algoritmo de Mudança em Legado' },
    desc: {
      en: 'Break hard production dependencies at an Object Seam, plug in a Fake collaborator, lock behavior with Characterization Tests, then refactor safely.',
      pt: 'Quebre dependências rígidas em um Object Seam, plugue um Fake, trave o comportamento com Testes de Caracterização e refatore com segurança.',
    },
    video: '/media/explainers/legacy-seams.mp4',
    poster: '/media/explainers/legacy-seams.png',
  },
  {
    slug: 'manifold-generalization',
    bookId: 'deep-learning-python-3e',
    code: 'DLWP3',
    title: { en: 'The Manifold Hypothesis & Optimization vs. Generalization', pt: 'Hipótese do Manifold e Otimização vs. Generalização' },
    desc: {
      en: 'Watch a neural network uncrumple a data manifold for local interpolation and navigate the underfit → robust fit → overfit crossover curve.',
      pt: 'Veja uma rede neural desamassar um manifold de dados para interpolação local e navegar a curva underfit → ajuste robusto → overfit.',
    },
    video: '/media/explainers/manifold-generalization.mp4',
    poster: '/media/explainers/manifold-generalization.png',
  },
];

export const PROBLEM_TRACKS = [
  {
    id: 'overfitting-and-generalization',
    pillar: 'ai-engineering',
    title: { en: 'Model fits training data well, but fails on unseen data?', pt: 'Modelo vai bem no treino, mas falha em dados novos?' },
    summary: {
      en: 'Audit split leakage and common-sense baselines, run Chollet’s beat-baseline → overfit first → regularize loop, strip noisy channels, and apply EarlyStopping, AdamW, and Dropout.',
      pt: 'Audite vazamentos de split e baselines de senso comum, siga o ciclo bater baseline → overfit primeiro → regularizar de Chollet, remova canais ruidosos e aplique EarlyStopping, AdamW e Dropout.',
    },
    books: ['deep-learning-python-3e', 'ai-engineering'],
    directHref: '/books/deep-learning-python-3e/ch05-fundamentals-of-ml',
    keywords: ['overfitting', 'generalization', 'validation', 'k-fold', 'dropout', 'regularization', 'manifold'],
  },
  {
    id: 'monolith-decomposition',
    pillar: 'architecture',
    title: { en: 'Monolith too coupled to deploy or scale cleanly?', pt: 'Monólito acoplado demais para implantar ou escalar?' },
    summary: {
      en: 'Assess decomposability with coupling metrics, start with a Modular Monolith, then pull apart components and operational data only where quanta diverge.',
      pt: 'Avalie a decomponibilidade com métricas de acoplamento, comece por um Monólito Modular e só separe componentes e dados onde os quanta realmente divergem.',
    },
    books: ['fundamentos-arq', 'arch-hard-parts', 'legacy-code'],
    keywords: ['modular monolith', 'decomposition', 'quantum', 'data domain', 'coupling'],
  },
  {
    id: 'distributed-data-sagas',
    pillar: 'architecture',
    title: { en: 'Distributed transactions, data ownership & brittle contracts?', pt: 'Transações distribuídas, posse de dados e contratos frágeis?' },
    summary: {
      en: 'Resolve joint table ownership, pick between Orchestration and Choreography, choose the right Saga pattern, and avoid stamp coupling with consumer-driven contracts.',
      pt: 'Resolva posse conjunta de tabelas, escolha entre Orquestração e Coreografia, selecione o padrão de Saga adequado e evite stamp coupling com contratos guiados pelo consumidor.',
    },
    books: ['arch-hard-parts', 'fundamentos-arq'],
    keywords: ['saga', 'eventual consistency', 'orchestration', 'choreography', 'contracts', 'data mesh'],
  },
  {
    id: 'production-ai-reliability',
    pillar: 'ai-engineering',
    title: { en: 'LLM app hallucinating, slow, or failing in production?', pt: 'App de IA alucinando, lento ou falhando em produção?' },
    summary: {
      en: 'Build a component-level evaluation pipeline first, add Hybrid RAG + reranking, layer Input/Output Guardrails, and optimize TTFT/cost with routing and semantic caches.',
      pt: 'Construa primeiro um pipeline de avaliação por componente, adicione RAG Híbrido + reranking, aplique Guardrails de entrada/saída e otimize TTFT/custo com roteamento e cache semântico.',
    },
    books: ['ai-engineering', 'arch-hard-parts', 'pragmatic-programmer'],
    keywords: ['rag', 'evaluation', 'guardrails', 'hallucination', 'inference', 'prompt'],
  },
  {
    id: 'rag-vs-finetuning',
    pillar: 'ai-engineering',
    title: { en: 'Should you prompt, build RAG, or finetune with LoRA?', pt: 'Usar prompt, construir RAG ou fazer finetuning com LoRA?' },
    summary: {
      en: 'Use prompts and RAG for changing factual knowledge; reserve PEFT/LoRA and curated synthetic datasets for strict behavioral style, format adherence, or latency distillation.',
      pt: 'Use prompts e RAG para conhecimento factual mutável; reserve PEFT/LoRA e datasets sintéticos curados para estilo rígido, formato ou destilação de latência.',
    },
    books: ['ai-engineering'],
    keywords: ['finetuning', 'lora', 'qlora', 'dataset', 'rag', 'distillation'],
  },
  {
    id: 'taming-complexity',
    pillar: 'design-craft',
    title: { en: 'Every small feature triggers change amplification across 12 files?', pt: 'Cada mudança pequena exige editar 12 arquivos diferentes?' },
    summary: {
      en: 'Hunt information leakage and shallow pass-through wrappers, pull complexity downwards into deep modules, define errors out of existence, and apply ETC + Orthogonality.',
      pt: 'Elimine vazamento de informação e camadas pass-through rasas, puxe a complexidade para módulos profundos, defina erros fora de existência e aplique ETC + Ortogonalidade.',
    },
    books: ['philosophy-design', 'pragmatic-programmer', 'fundamentos-arq'],
    keywords: ['deep modules', 'information hiding', 'complexity', 'orthogonality', 'etc', 'dry'],
  },
  {
    id: 'legacy-rescue',
    pillar: 'legacy-evolution',
    title: { en: 'Need to modify a giant untested legacy class safely today?', pt: 'Precisa alterar uma classe legada gigante sem testes hoje?' },
    summary: {
      en: 'Stop Edit-and-Pray: apply Sprout/Wrap tactics under time pressure, locate Seams, break dependencies to run in a harness, lock behavior with Characterization Tests, then refactor.',
      pt: 'Pare de Editar-e-Rezar: use Sprout/Wrap sob pressão de prazo, localize Seams, quebre dependências para entrar no harness, trave o comportamento com Testes de Caracterização e refatore.',
    },
    books: ['legacy-code', 'philosophy-design', 'pragmatic-programmer'],
    keywords: ['seam', 'characterization test', 'sprout', 'wrap', 'monster method', 'dependency'],
  },
  {
    id: 'architecture-governance',
    pillar: 'architecture',
    title: { en: 'Architecture drifting silently as teams and AI agents ship code?', pt: 'Arquitetura degradando silenciosamente enquanto times e agentes de IA codam?' },
    summary: {
      en: 'Codify non-functional requirements as automated Fitness Functions in CI, capture the "why" in lightweight ADRs, run collaborative Risk Storming, and enforce module boundaries.',
      pt: 'Codifique requisitos não-funcionais como Fitness Functions automatizadas no CI, registre o "porquê" em ADRs enxutos, faça Risk Storming e blinde fronteiras de módulos.',
    },
    books: ['fundamentos-arq', 'arch-hard-parts', 'pragmatic-programmer'],
    keywords: ['fitness function', 'adr', 'risk storming', 'connascence', 'governance'],
  },
  {
    id: 'concurrency-pipelines',
    pillar: 'design-craft',
    title: { en: 'Race conditions, shared mutable state, and brittle workflows?', pt: 'Race conditions, estado mutável compartilhado e fluxos frágeis?' },
    summary: {
      en: 'Break temporal coupling, move from shared mutable state to Transforming Programming pipelines and Actors, and align async messaging with Event-Driven architectures.',
      pt: 'Quebre acoplamento temporal, migre de estado mutável compartilhado para pipelines de Transformação e Atores, e alinhe mensageria assíncrona com arquiteturas orientadas a eventos.',
    },
    books: ['pragmatic-programmer', 'fundamentos-arq', 'arch-hard-parts'],
    keywords: ['concurrency', 'pipeline', 'actors', 'temporal coupling', 'event-driven', 'shared state'],
  },
];

export function loadBrain() {
  const booksDir = path.join(ROOT, 'knowledge', 'books');
  const books = [];
  const bookMap = {};

  for (const slug of BOOK_ORDER) {
    const fp = path.join(booksDir, `${slug}.json`);
    if (!fs.existsSync(fp)) {
      throw new Error(`Missing extracted book JSON: ${fp}`);
    }
    const raw = JSON.parse(fs.readFileSync(fp, 'utf8'));
    raw.explainer = EXPLAINERS.find(e => e.bookId === slug) || null;
    // Also attach Schema v1.1 ledger, deepened understanding, and deep extracted chapters if present
    const modDir = path.join(booksDir, slug);
    const ledgerPath = path.join(modDir, 'ledger.json');
    if (fs.existsSync(ledgerPath)) {
      raw.ledger = JSON.parse(fs.readFileSync(ledgerPath, 'utf8'));
      const metaPath = path.join(modDir, 'meta.json');
      if (fs.existsSync(metaPath)) {
        const md = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
        raw.deepMeta = md.book || md;
      }
      const updatesPath = path.join(modDir, 'updates-2025-2026.json');
      if (fs.existsSync(updatesPath)) {
        raw.updates2025 = JSON.parse(fs.readFileSync(updatesPath, 'utf8'));
      }
      const modSkillsPath = path.join(modDir, 'skills.json');
      if (fs.existsSync(modSkillsPath)) {
        const msk = JSON.parse(fs.readFileSync(modSkillsPath, 'utf8'));
        if (msk.skillBenchmarks) raw.skillBenchmarks = msk.skillBenchmarks;
      }
      const chDir = path.join(modDir, 'chapters');
      raw.extractedChapters = [];
      if (fs.existsSync(chDir)) {
        for (const cf of fs.readdirSync(chDir).filter(f => f.endsWith('.json')).sort()) {
          const chDoc = JSON.parse(fs.readFileSync(path.join(chDir, cf), 'utf8'));
          chDoc.slug = cf.replace(/\.json$/, '');
          if ((!chDoc.diagramsAndVisuals || !chDoc.diagramsAndVisuals.length) && Array.isArray(chDoc.figures) && chDoc.figures.length) {
            chDoc.diagramsAndVisuals = chDoc.figures;
          }
          raw.extractedChapters.push(chDoc);
        }
        raw.extractedChapters.sort((a, b) => (a.chapter?.num || 0) - (b.chapter?.num || 0));
      }
    }
    books.push(raw);
    bookMap[slug] = raw;
  }

  // Load modular ledger-tracked books (Schema v1.1, e.g. deep-learning-python-3e)
  const modularBooks = [];
  const modularBookMap = {};
  for (const slug of MODULAR_BOOK_ORDER) {
    const dir = path.join(booksDir, slug);
    const metaPath = path.join(dir, 'meta.json');
    const ledgerPath = path.join(dir, 'ledger.json');
    if (!fs.existsSync(metaPath) || !fs.existsSync(ledgerPath)) continue;
    const metaDoc = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    const ledger = JSON.parse(fs.readFileSync(ledgerPath, 'utf8'));
    const skillsPath = path.join(dir, 'skills.json');
    const skillsDoc = fs.existsSync(skillsPath) ? JSON.parse(fs.readFileSync(skillsPath, 'utf8')) : { skills: [] };
    const updatesPath = path.join(dir, 'updates-2025-2026.json');
    const updatesDoc = fs.existsSync(updatesPath) ? JSON.parse(fs.readFileSync(updatesPath, 'utf8')) : { updates: [] };
    const chDir = path.join(dir, 'chapters');
    const extractedChapters = [];
    if (fs.existsSync(chDir)) {
      for (const cf of fs.readdirSync(chDir).filter(f => f.endsWith('.json')).sort()) {
        const chDoc = JSON.parse(fs.readFileSync(path.join(chDir, cf), 'utf8'));
        chDoc.slug = cf.replace(/\.json$/, '');
        extractedChapters.push(chDoc);
      }
      extractedChapters.sort((a, b) => (a.chapter?.num || 0) - (b.chapter?.num || 0));
    }
    const entry = {
      book: metaDoc.book || metaDoc,
      ledger,
      extractedChapters,
      skills: skillsDoc.skills || [],
      skillBenchmarks: skillsDoc.skillBenchmarks || null,
      updates2025: updatesDoc,
      explainer: EXPLAINERS.find(e => e.bookId === slug) || null,
    };
    modularBooks.push(entry);
    modularBookMap[slug] = entry;
  }

  // Load unified cross-book concept map (Step 5)
  const crossBookMapPath = path.join(ROOT, 'knowledge', 'cross-book-map.json');
  const crossBookMap = fs.existsSync(crossBookMapPath)
    ? JSON.parse(fs.readFileSync(crossBookMapPath, 'utf8'))
    : { clusters: [] };

  // Aggregate skills with book metadata
  const allSkills = [];
  const skillsByChapter = {};
  const skillsByArticle = {};
  for (const entry of books) {
    const bId = entry.book.id;
    for (const sk of entry.skills || []) {
      const enriched = {
        ...sk,
        sourceType: 'book',
        bookId: bId,
        bookCode: entry.book.code,
        bookTitle: entry.book.title,
        referenceFile: 'chapter.md',
      };
      allSkills.push(enriched);
      for (const cid of sk.chapterIds || []) {
        (skillsByChapter[`${bId}:${cid}`] ||= []).push(enriched);
      }
    }
  }
  for (const entry of modularBooks) {
    const bId = entry.book.id;
    for (const sk of entry.skills || []) {
      const enriched = {
        ...sk,
        sourceType: 'modular-book',
        bookId: bId,
        bookCode: entry.book.code,
        bookTitle: entry.book.title,
        referenceFile: 'chapter.md',
      };
      allSkills.push(enriched);
      for (const cid of sk.chapterIds || []) {
        (skillsByChapter[`${bId}:${cid}`] ||= []).push(enriched);
      }
    }
  }

  // Load 2026 Engineering Articles manifest + extracted articles
  const articlesDir = path.join(ROOT, 'knowledge', 'articles', '2026');
  const articleManifestPath = path.join(articlesDir, 'manifest.json');
  const articleManifest = fs.existsSync(articleManifestPath)
    ? JSON.parse(fs.readFileSync(articleManifestPath, 'utf8'))
    : { collection: { tracks: [] }, articles: [] };

  const articles = [];
  const articleMap = {};
  const bookUpdatesByBook = {};
  const bookUpdatesByChapter = {};

  if (fs.existsSync(articlesDir)) {
    const aFiles = fs
      .readdirSync(articlesDir)
      .filter(f => f.endsWith('.json') && f !== 'manifest.json')
      .sort();
    for (const f of aFiles) {
      const raw = JSON.parse(fs.readFileSync(path.join(articlesDir, f), 'utf8'));
      articles.push(raw);
      articleMap[raw.article.id] = raw;
    }
    articles.sort((a, b) => (a.article.num || 0) - (b.article.num || 0));

    for (const entry of articles) {
      const a = entry.article;
      for (const sk of entry.skills || []) {
        const enriched = {
          ...sk,
          sourceType: 'article',
          articleId: a.id,
          bookId: a.id,
          bookCode: a.code,
          bookTitle: a.title,
          chapterIds: sk.sectionIds || [],
          referenceFile: 'article.md',
        };
        allSkills.push(enriched);
        (skillsByArticle[a.id] ||= []).push(enriched);
      }

      for (const bu of entry.bookUpdates || []) {
        const item = {
          ...bu,
          articleId: a.id,
          articleCode: a.code,
          articleNum: a.num,
          articleTitle: a.title,
          org: a.org,
          author: a.author,
          sourceUrl: a.sourceUrl,
          publishedDate: a.publishedDate,
        };
        (bookUpdatesByBook[bu.targetBook] ||= []).push(item);
        if (bu.targetChapterId) {
          (bookUpdatesByChapter[`${bu.targetBook}:${bu.targetChapterId}`] ||= []).push(item);
        }
      }
    }
  }

  // Aggregate enduring concepts & core principles across all books (6 complete + modular books)
  const allConcepts = [];
  for (const entry of books) {
    const b = entry.book;
    for (const cp of b.corePrinciples || []) {
      allConcepts.push({
        id: `${b.id}-${cp.id}`,
        shortId: cp.id,
        bookId: b.id,
        bookCode: b.code,
        bookTitle: b.title,
        pillar: b.pillar,
        name: cp.name,
        statement: cp.statement,
        chapterIds: cp.chapterIds || [],
      });
    }
  }
  for (const entry of modularBooks) {
    const b = entry.book;
    for (const cp of b.corePrinciples || []) {
      allConcepts.push({
        id: `${b.id}-${cp.id}`,
        shortId: cp.id,
        bookId: b.id,
        bookCode: b.code,
        bookTitle: b.title,
        pillar: b.pillar,
        name: cp.name,
        statement: cp.statement,
        chapterIds: cp.chapterIds || [],
        isModularBook: true,
      });
    }
  }

  // Load narrated chapter drawing episodes (knowledge/episodes.json)
  const episodesPath = path.join(ROOT, 'knowledge', 'episodes.json');
  const episodesDoc = fs.existsSync(episodesPath)
    ? JSON.parse(fs.readFileSync(episodesPath, 'utf8'))
    : {};
  const episodes = episodesDoc.episodes || [];
  const fullVideos = episodesDoc.fullVideos || [];
  const episodesByChapter = {};
  const episodesByBook = {};
  const fullVideoByBook = {};
  for (const ep of episodes) {
    episodesByChapter[`${ep.bookId}:${ep.chapterId}`] = ep;
    (episodesByBook[ep.bookId] ||= []).push(ep);
  }
  for (const fv of fullVideos) {
    fullVideoByBook[fv.bookId] = fv;
  }

  // Exact verified metrics across entire brain
  const stats = {
    books: books.length,
    pages: books.reduce((acc, b) => acc + Number(b.book.totalPages || 0), 0),
    chapters: books.reduce((acc, b) => acc + b.chapters.length, 0),
    sections: books.reduce((acc, b) => acc + b.chapters.reduce((s, c) => s + (c.sections?.length || 0), 0), 0),
    diagrams: books.reduce((acc, b) => acc + b.chapters.reduce((s, c) => s + (c.diagramsAndVisuals?.length || 0), 0), 0),
    examples: books.reduce((acc, b) => acc + b.chapters.reduce((s, c) => s + (c.practicalExamples?.length || 0), 0), 0),
    tables: books.reduce((acc, b) => acc + b.chapters.filter(c => c.comparisonTable).length, 0),
    principles: allConcepts.length,
    skills: allSkills.length,
    explainers: EXPLAINERS.length,
    episodes: episodes.length,
    articles: articles.length,
    articlesPlanned: (articleManifest.articles || []).length || 50,
    articleSections: articles.reduce((acc, a) => acc + (a.sections?.length || 0), 0),
    articleDiagrams: articles.reduce((acc, a) => acc + (a.diagramsAndVisuals?.length || 0), 0),
    articleSkills: allSkills.filter(s => s.sourceType === 'article').length,
  };

  // Curated 1-command skill packs by engineering role
  const byDomain = dom => allSkills.filter(s => s.domain === dom).map(s => s.name);
  const articleSkillNames = allSkills.filter(s => s.sourceType === 'article').map(s => s.name);
  const presets = [
    ...(articleSkillNames.length ? [{
      id: 'field-reports-2026',
      label: { en: '2026 Field Reports Pack', pt: 'Pack Artigos de Campo 2026' },
      skills: articleSkillNames,
    }] : []),
    {
      id: 'architect',
      label: { en: 'System Architect Pack', pt: 'Pack Arquiteto de Sistemas' },
      skills: [...byDomain('architecture-foundations').slice(0, 5), ...byDomain('distributed-systems').slice(0, 4)],
    },
    {
      id: 'distributed',
      label: { en: 'Distributed Systems & Data', pt: 'Sistemas Distribuídos e Dados' },
      skills: byDomain('distributed-systems'),
    },
    {
      id: 'ai-eng',
      label: { en: 'Production AI Engineer', pt: 'Engenheiro de IA em Produção' },
      skills: [...byDomain('ai-engineering'), ...byDomain('ai-native-engineering'), ...byDomain('applied-ai-evals')],
    },
    {
      id: 'design-craft',
      label: { en: 'Deep Design & Pragmatic Craft', pt: 'Design Profundo e Ofício Pragmático' },
      skills: [...byDomain('software-design').slice(0, 5), ...byDomain('pragmatic-craft').slice(0, 4)],
    },
    {
      id: 'legacy-rescue',
      label: { en: 'Legacy Code Rescue Squad', pt: 'Resgate de Código Legado' },
      skills: byDomain('legacy-evolution'),
    },
    {
      id: 'full-brain',
      label: { en: 'All Brain Skills', pt: 'Todas as Skills do Cérebro' },
      skills: allSkills.map(s => s.name),
    },
  ];

  return {
    books,
    bookMap,
    modularBooks,
    modularBookMap,
    crossBookMap,
    articles,
    articleMap,
    articleManifest,
    skillsByArticle,
    bookUpdatesByBook,
    bookUpdatesByChapter,
    allSkills,
    skillsByChapter,
    allConcepts,
    stats,
    presets,
    tracks: PROBLEM_TRACKS,
    explainers: EXPLAINERS,
    episodes,
    episodesByChapter,
    episodesByBook,
    fullVideoByBook,
  };
}
