// Bilingual HTML & Markdown renderers for modular ledger-tracked books (Schema v1.1),
// powering Deep Learning with Python, 3rd Edition (MEAP V03) across all 19 chapters.
import { ICONS } from './icons.js';
import { PILLARS, SITE_URL } from './synthesis.js';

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
    confirms: { cls: 'tag-ok', en: 'Confirms', pt: 'Confirma' },
    updates: { cls: 'tag-accent', en: 'Updates (2025–2026)', pt: 'Atualiza (2025–2026)' },
    contradicts: { cls: 'tag-heat', en: 'Contradicts', pt: 'Contradiz' },
    extends: { cls: 'tag-accent', en: 'Extends', pt: 'Estende' },
    prerequisite: { cls: '', en: 'Prerequisite', pt: 'Pré-requisito' },
    opposes: { cls: 'tag-heat', en: 'Opposes', pt: 'Contrapõe' },
  };
  const m = map[stance] || { cls: '', en: stance, pt: stance };
  return `<span class="tag ${m.cls}">${esc(isPt ? m.pt : m.en)}</span>`;
}

// Reusable interactive Optimization vs. Generalization Trade-Off Simulator
// (Refero W&B 9f673be2 + LocalCan dark stage #0f172a; keyboard accessible, prefers-reduced-motion aware)
export function renderGeneralizationSimulator(lang, idPrefix = 'ch5sim') {
  const isPt = lang === 'pt';
  const tr = (en, pt) => (isPt ? pt : en);

  return `
    <section class="sim-workbench" data-gen-sim data-lang="${lang}" aria-labelledby="${idPrefix}-title">
      <div class="sim-header">
        <div>
          <div class="marker" style="margin-bottom:4px">
            <span class="marker-num">[${tr('INTERACTIVE TRADE-OFF', 'TRADE-OFF INTERATIVO')}]</span>
            <span class="marker-sep">·</span>
            <span>${tr('OPTIMIZATION vs. GENERALIZATION FRONTIER', 'FRONTEIRA OTIMIZAÇÃO vs. GENERALIZAÇÃO')}</span>
          </div>
          <h3 id="${idPrefix}-title">${tr('Explore Capacity, Regularization & Noise Channels Live', 'Explore Capacidade, Regularização e Canais de Ruído ao Vivo')}</h3>
          <p class="sim-sub">${tr(
            'Dial Chollet’s exact Chapter 5 levers (or pick a book preset) with mouse or keyboard arrow keys to watch training loss, validation loss, optimal early-stopping epoch, and overfitting onset shift in real time.',
            'Ajuste as alavancas exatas do Capítulo 5 de Chollet (ou escolha um preset do livro) com mouse ou setas do teclado para ver a perda de treino, perda de validação, época ótima de early stopping e início do overfitting mudarem em tempo real.'
          )}</p>
        </div>
        <div class="sim-presets" role="group" aria-label="${tr('Experiment presets', 'Presets de experimentos')}">
          <button type="button" class="btn btn-ghost btn-sm" data-sim-preset="underfit">${tr('Underfit (Linear)', 'Underfit (Linear)')}</button>
          <button type="button" class="btn btn-primary btn-sm" data-sim-preset="robust">${tr('Robust Fit ★', 'Ajuste Robusto ★')}</button>
          <button type="button" class="btn btn-ghost btn-sm" data-sim-preset="oversized">${tr('512×512 Overfit', 'Overfit 512×512')}</button>
          <button type="button" class="btn btn-ghost btn-sm" data-sim-preset="noisy">${tr('+784 Noise Ch.', '+784 Canais Ruído')}</button>
        </div>
      </div>

      <div class="sim-grid">
        <div class="sim-controls">
          <div class="sim-control">
            <div class="sim-control-head">
              <label for="${idPrefix}-cap">${tr('Model Capacity (Hidden Units / Depth)', 'Capacidade do Modelo (Unidades / Profundidade)')}</label>
              <output id="${idPrefix}-cap-out" data-sim-out="capacity">50 / 100</output>
            </div>
            <input id="${idPrefix}-cap" type="range" min="10" max="100" step="5" value="50" data-sim-input="capacity">
            <small>${tr('Low = linear plateau (Fig. 5.14) · High = epoch-1 sawtooth overfit (Fig. 5.16)', 'Baixa = platô linear (Fig. 5.14) · Alta = overfit já na época 1 (Fig. 5.16)')}</small>
          </div>

          <div class="sim-control">
            <div class="sim-control-head">
              <label for="${idPrefix}-wd">${tr('L2 / AdamW Weight Decay', 'Weight Decay L2 / AdamW')}</label>
              <output id="${idPrefix}-wd-out" data-sim-out="decay">0.002</output>
            </div>
            <input id="${idPrefix}-wd" type="range" min="0" max="100" step="5" value="25" data-sim-input="decay">
            <small>${tr('Constrains weight entropy (Fig. 5.20); excessive decay induces underfitting', 'Restringe entropia dos pesos (Fig. 5.20); excesso provoca underfitting')}</small>
          </div>

          <div class="sim-control">
            <div class="sim-control-head">
              <label for="${idPrefix}-drop">${tr('Dropout Rate (0.0 – 0.6)', 'Taxa de Dropout (0,0 – 0,6)')}</label>
              <output id="${idPrefix}-drop-out" data-sim-out="dropout">0.30</output>
            </div>
            <input id="${idPrefix}-drop" type="range" min="0" max="60" step="5" value="30" data-sim-input="dropout">
            <small>${tr('Breaks neuron conspiracies (Fig. 5.21–5.22); typical sweet spot 0.2–0.5', 'Quebra conspirações entre neurônios (Figs. 5.21–5.22); faixa típica 0,2–0,5')}</small>
          </div>

          <div class="sim-control">
            <div class="sim-control-head">
              <label for="${idPrefix}-noise">${tr('Spurious Noise Channels (%)', 'Canais de Ruído Espúrio (%)')}</label>
              <output id="${idPrefix}-noise-out" data-sim-out="noise">10%</output>
            </div>
            <input id="${idPrefix}-noise" type="range" min="0" max="100" step="5" value="10" data-sim-input="noise">
            <small>${tr('Uninformative features raise validation floor via spurious correlations (Fig. 5.6)', 'Features sem sinal elevam o piso da validação via correlações espúrias (Fig. 5.6)')}</small>
          </div>
        </div>

        <div class="sim-stage">
          <div class="stage-bar">
            <span class="stage-bar-title">${tr('Live Simulated Loss Curves (Epochs 1–20)', 'Curvas de Perda Simuladas ao Vivo (Épocas 1–20)')}</span>
            <span class="tag tag-ok" data-sim-regime aria-live="polite">${tr('Robust Fit', 'Ajuste Robusto')}</span>
          </div>
          <div class="sim-svg-wrap" data-sim-chart>
            <svg viewBox="0 0 540 250" width="540" height="250" role="img" aria-label="${tr('Training vs. validation loss curves across 20 epochs', 'Curvas de perda de treino vs. validação em 20 épocas')}">
              <rect width="540" height="250" fill="#0f172a"/>
              <line x1="56" y1="205" x2="512" y2="205" stroke="#475569" stroke-width="1.2"/>
              <line x1="56" y1="24" x2="56" y2="205" stroke="#475569" stroke-width="1.2"/>
              <polyline points="56,145 140,168 240,182 360,192 512,197" fill="none" stroke="#60a5fa" stroke-width="2.4" stroke-dasharray="5 4"/>
              <polyline points="56,140 140,162 240,169 360,152 512,126" fill="none" stroke="#fb923c" stroke-width="2.8"/>
              <line x1="240" y1="28" x2="240" y2="205" stroke="#34d399" stroke-width="1.5" stroke-dasharray="4 4"/>
              <text x="284" y="236" fill="#94a3b8" font-family="JetBrains Mono,monospace" font-size="11" text-anchor="middle">${tr('Epochs (1–20)', 'Épocas (1–20)')}</text>
            </svg>
          </div>
          <div class="sim-readout" aria-live="polite">
            <div class="sim-metric"><span class="sim-m-lbl">${tr('Best Early-Stop Epoch', 'Melhor Época (Early Stop)')}</span><strong data-sim-metric="bestEpoch">Ep 8</strong></div>
            <div class="sim-metric"><span class="sim-m-lbl">${tr('Min Val Loss', 'Menor Val Loss')}</span><strong data-sim-metric="minVal">0.278</strong></div>
            <div class="sim-metric"><span class="sim-m-lbl">${tr('Ep-20 Gen. Gap', 'Lacuna Gen. (Ep 20)')}</span><strong data-sim-metric="gap">0.142</strong></div>
            <div class="sim-advice" data-sim-advice>${tr(
              'Balanced capacity + moderate regularization reaches a clean minimum around epoch 8 — capture it with EarlyStopping(restore_best_weights=True).',
              'Capacidade equilibrada + regularização moderada atingem um mínimo limpo por volta da época 8 — capture-o com EarlyStopping(restore_best_weights=True).'
            )}</div>
          </div>
        </div>
      </div>
    </section>
  `;
}

// =========================================================================
// 1. MODULAR BOOK OVERVIEW PAGE (/books/deep-learning-python-3e)
// =========================================================================
export function renderModularBookPage(brain, entry, lang, layout) {
  const isPt = lang === 'pt';
  const tr = (en, pt) => (isPt ? pt : en);
  const t = o => (o && typeof o === 'object' ? (o[lang] || o.en || '') : String(o || ''));
  const b = entry.book;
  const ledger = entry.ledger;
  const mdUrl = isPt ? `/pt/books/${b.id}.md` : `/books/${b.id}.md`;
  const extractedByNum = Object.fromEntries(entry.extractedChapters.map(c => [c.chapter.num, c]));
  const totalItems = (ledger.items || []).length;
  const pilotCh = entry.extractedChapters.find(c => c.chapter.num === 5) || entry.extractedChapters[0];
  const pilotHref = pilotCh ? locPath(lang, `/books/${b.id}/${pilotCh.slug}`) : null;
  const totalFigs = entry.extractedChapters.reduce((s, c) => s + (c.diagramsAndVisuals?.length || 0), 0);

  const tocHtml = [
    `<div class="toc-part-lbl">${esc(b.code)} · ${tr('Overview', 'Visão Geral')}</div>`,
    `<a class="toc-link" href="#understanding"><span class="toc-num">01</span><span>${tr('Book Understanding', 'Entendimento do Livro')}</span></a>`,
    `<a class="toc-link" href="#learning-path"><span class="toc-num">02</span><span>${tr('6-Stage Learning Path', 'Trilha de Aprendizado')}</span></a>`,
    `<a class="toc-link" href="#chapter-ledger"><span class="toc-num">03</span><span>${tr('19-Chapter Ledger Map', 'Mapa dos 19 Capítulos')}</span></a>`,
    `<a class="toc-link" href="#principles"><span class="toc-num">04</span><span>${tr('Core Principles', 'Princípios Centrais')}</span></a>`,
    `<a class="toc-link" href="#updates-2025"><span class="toc-num">26</span><span>${tr('2025–2026 Research Updates', 'Atualizações 2025–2026')}</span></a>`,
  ].join('');

  const bodyHtml = `
    <div class="reader-layout">
      <aside class="reader-left" aria-label="${tr('Book navigation', 'Navegação do livro')}">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;font-family:var(--font-mono);font-size:11.5px;color:var(--ink-muted)">
          <span>${esc(b.code)}</span>
          <span>19 ${tr('ch.', 'caps.')}</span>
        </div>
        <nav>${tocHtml}</nav>
      </aside>

      <div class="reader-main">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a href="${locPath(lang, '/')}">${tr('Brain', 'Cérebro')}</a><span>/</span>
          <a href="${locPath(lang, '/#books')}">${tr('Books', 'Livros')}</a><span>/</span>
          <span>${esc(b.code)}</span>
        </nav>

        <div class="book-header-row">
          <div>
            <div class="book-meta" style="margin-bottom:10px">
              <span class="tag tag-accent">${esc(b.code)}</span>
              <span class="tag">${esc(PILLARS[b.pillar]?.[lang] || b.pillar)}</span>
              <span class="tag tag-ok">${entry.extractedChapters.length}/19 ${tr('ch. extracted', 'caps. extraídos')} · ${totalFigs} SVGs</span>
              <span class="tag">${totalItems} ${tr('ledger items', 'itens no ledger')}</span>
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

        ${entry.extractedChapters.length ? (() => {
          const chNums = entry.extractedChapters.map(c => c.chapter.num);
          const verifiedChs = entry.extractedChapters.filter(c => Number.isFinite(c.verification?.testScore) && c.verification.testScore >= 9);
          const chListEn = chNums.length > 1 ? `Chapters ${chNums.slice(0, -1).join(', ')}, and ${chNums[chNums.length - 1]}` : `Chapter ${chNums[0]}`;
          const chListPt = chNums.length > 1 ? `Os Capítulos ${chNums.slice(0, -1).join(', ')} e ${chNums[chNums.length - 1]}` : `O Capítulo ${chNums[0]}`;
          const verifiedTagEn = verifiedChs.length ? `${verifiedChs.length}/${entry.extractedChapters.length} BLIND-VERIFIED (>=9/10)` : 'STEP 3 COMPLETE';
          const verifiedTagPt = verifiedChs.length ? `${verifiedChs.length}/${entry.extractedChapters.length} VERIFICADOS ÀS CEGAS (>=9/10)` : 'ETAPA 3 COMPLETA';
          return `
          <div class="pilot-callout">
            <div>
              <div class="marker" style="margin-bottom:4px">
                <span class="marker-num">${tr(`[${entry.extractedChapters.length} CHAPTERS EXTRACTED]`, `[${entry.extractedChapters.length} CAPÍTULOS EXTRAÍDOS]`)}</span>
                <span class="marker-sep">·</span>
                <span>${totalFigs} ${tr(`ORIGINAL SVG DIAGRAMS · ${verifiedTagEn}`, `DIAGRAMAS SVG ORIGINAIS · ${verifiedTagPt}`)}</span>
              </div>
              <h2 style="margin:0;font-size:20px">${tr('Deep Bilingual Chapter Readers Ready Now', 'Leitores Profundos Bilíngues Prontos Agora')}</h2>
              <p style="margin:6px 0 0;color:var(--ink-muted)">${tr(
                `${chListEn} are fully extracted with inspected PDF pages, original vector SVG diagrams, Author vs. Inferred provenance bands, and clean Markdown twins.`,
                `${chListPt} estão totalmente extraídos com páginas do PDF inspecionadas, diagramas SVG vetoriais originais, separação Autor vs. Inferência e espelhos Markdown limpos.`
              )}</p>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
              ${entry.extractedChapters.map(c => `<a class="btn ${c.chapter.num === 5 ? 'btn-primary' : 'btn-secondary'} btn-sm" href="${locPath(lang, `/books/${b.id}/${c.slug}`)}">${tr('Ch.', 'Cap.')} ${c.chapter.num}: ${esc(t(c.chapter.title))} →</a>`).join('')}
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

        <!-- Book Understanding (Step 2) -->
        <section id="understanding" class="chapter" style="border-top:0;padding-top:8px">
          <div class="chapter-sub">${tr('Step 2 · Book Understanding', 'Etapa 2 · Entendimento do Livro')}</div>
          <div class="apply-grid">
            <div class="apply-box"><strong>${tr('Problem Solved', 'Problema Resolvido')}</strong>${fmtInline(t(b.understanding?.problemSolved))}</div>
            <div class="apply-box"><strong>${tr('Target Audience', 'Público-Alvo')}</strong>${fmtInline(t(b.understanding?.targetAudience))}</div>
          </div>
          <div class="apply-box" style="margin-top:10px"><strong>${tr('Central Argument', 'Argumento Central')}</strong>${fmtInline(t(b.understanding?.centralArgument))}</div>

          <div class="pedagogy-tabs" data-tabs style="margin-top:18px">
            <div class="tab-bar" role="tablist">
              <button class="tab-btn" type="button" role="tab" aria-selected="true">${tr('How to Explain to Humans', 'Como Explicar para Humanos')}</button>
              <button class="tab-btn" type="button" role="tab" aria-selected="false">${tr('How LLMs Should Use This', 'Como LLMs Devem Usar')}</button>
              <button class="tab-btn" type="button" role="tab" aria-selected="false">${tr('Chapter Progression', 'Progressão dos Capítulos')}</button>
            </div>
            <div class="tab-panel" role="tabpanel">${fmtInline(t(b.howToExplain?.forHumans))}</div>
            <div class="tab-panel" role="tabpanel" hidden>${fmtInline(t(b.howToExplain?.forLLMs))}</div>
            <div class="tab-panel" role="tabpanel" hidden>${fmtInline(t(b.understanding?.chapterProgression))}</div>
          </div>
        </section>

        <!-- Learning Path (Entry Point 4) -->
        <section id="learning-path" class="chapter">
          <div class="marker"><span class="marker-num">[LEARNING PATH]</span><span class="marker-sep">·</span><span>${tr('PREREQUISITE ORDER THROUGH DLWP3 → AI ENGINEERING', 'ORDEM DE PRÉ-REQUISITOS EM DLWP3 → AI ENGINEERING')}</span></div>
          <h2>${tr('Recommended Study Order & Prerequisite Graph', 'Ordem Recomendada de Estudo e Pré-Requisitos')}</h2>
          <div class="learning-path-grid">
            ${(b.understanding?.learningOrder || []).map(st => {
              const stageExtracted = st.chapters.map(n => extractedByNum[n]).filter(Boolean);
              return `
              <div class="lp-card${stageExtracted.length ? ' lp-card-active' : ''}">
                <div class="lp-top">
                  <span class="tag tag-accent">${tr('Stage', 'Etapa')} ${st.stage}</span>
                  <span class="tag">${tr('Ch.', 'Caps.')} ${st.chapters.join(', ')}</span>
                </div>
                <h4>${esc(t(st.label))}</h4>
                <p class="lp-prereq"><strong>${tr('Prerequisites:', 'Pré-requisitos:')}</strong> ${fmtInline(t(st.prerequisites))}</p>
                <p>${fmtInline(t(st.rationale))}</p>
                ${stageExtracted.length ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${stageExtracted.map(c => `<a class="btn btn-primary btn-sm" href="${locPath(lang, `/books/${b.id}/${c.slug}`)}">${tr('Ch.', 'Cap.')} ${c.chapter.num} →</a>`).join('')}</div>` : ''}
              </div>
            `;
            }).join('')}
            <div class="lp-card lp-card-bridge">
              <div class="lp-top">
                <span class="tag tag-ok">${tr('Next Book Bridge', 'Ponte Próximo Livro')}</span>
                <span class="tag">AIE · Ch. 1–10</span>
              </div>
              <h4>${tr('Continue into AI Engineering (Chip Huyen)', 'Continue em Engenharia de IA (Chip Huyen)')}</h4>
              <p class="lp-prereq"><strong>${tr('Prerequisites:', 'Pré-requisitos:')}</strong> ${tr('DLWP3 Stages 1–2 (especially Ch. 5 evaluation/generalization) + Stage 4 (Transformers/LLMs).', 'Etapas 1–2 do DLWP3 (especialmente avaliação/generalização do Cap. 5) + Etapa 4 (Transformers/LLMs).')}</p>
              <p>${tr('Apply DLWP3’s geometric and evaluation fundamentals directly to production foundation-model architectures: EDD, Hybrid RAG, guardrails, LoRA fine-tuning, and inference optimization.', 'Aplique os fundamentos geométricos e de avaliação do DLWP3 diretamente a arquiteturas de foundation models em produção: EDD, RAG Híbrido, guardrails, LoRA e otimização de inferência.')}</p>
              <a class="btn btn-secondary btn-sm" style="margin-top:8px" href="${locPath(lang, '/books/ai-engineering')}">${tr('Open AI Engineering →', 'Abrir Engenharia de IA →')}</a>
            </div>
          </div>
        </section>

        <!-- Full 19-Chapter Ledger Table -->
        <section id="chapter-ledger" class="chapter">
          <div class="marker"><span class="marker-num">[STEP 1 LEDGER]</span><span class="marker-sep">·</span><span>19 ${tr('CHAPTERS', 'CAPÍTULOS')} · ${totalItems} ${tr('INVENTORIED ITEMS', 'ITENS INVENTARIADOS')}</span></div>
          <h2>${tr('Complete 19-Chapter Inventory Ledger (MEAP V03)', 'Inventário Completo dos 19 Capítulos (MEAP V03)')}</h2>
          <p style="font-size:13.5px;color:var(--ink-muted)">${esc(b.pageNumberNote || ledger.pageNumberNote)}</p>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>${tr('Ch.', 'Cap.')}</th>
                  <th>${tr('Title', 'Título')}</th>
                  <th>${tr('Printed pp.', 'Págs.')}</th>
                  <th>${tr('Ledger Items', 'Itens')}</th>
                  <th>${tr('Status', 'Status')}</th>
                </tr>
              </thead>
              <tbody>
                ${(ledger.chapters || []).map(ch => {
                  const ext = extractedByNum[ch.num];
                  const href = ext ? locPath(lang, `/books/${b.id}/${ext.slug}`) : null;
                  const verified = ext && ext.verification && ext.verification.testScore != null;
                  const statusBadge = verified
                    ? `<span class="tag tag-ok">${tr(`Verified ${ext.verification.testScore}/${ext.verification.testTotal}`, `Verificado ${ext.verification.testScore}/${ext.verification.testTotal}`)}</span>`
                    : (ext
                      ? `<span class="tag tag-accent">${tr('Extracted · Pending Step 4', 'Extraído · Aguardando Etapa 4')}</span>`
                      : `<span class="tag">${tr('Ledger Inventoried', 'Inventariado')}</span>`);
                  return `<tr>
                    <td><code>${String(ch.num).padStart(2, '0')}</code></td>
                    <td>${href ? `<a href="${href}"><strong>${esc(ch.title)}</strong> →</a>` : esc(ch.title)}</td>
                    <td><code>${esc(ch.printedPages)}</code></td>
                    <td>${ch.itemCount}</td>
                    <td>${statusBadge}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <!-- Core Principles -->
        <section id="principles" class="chapter">
          <div class="chapter-sub">${tr(`Enduring Principles (${(b.corePrinciples || []).length})`, `Princípios Fundamentais (${(b.corePrinciples || []).length})`)}</div>
          <div class="principles-list">
            ${(b.corePrinciples || []).map(p => `
              <div class="principle-row">
                <div class="principle-name">${esc(t(p.name))}</div>
                <div class="principle-rule">${fmtInline(t(p.statement))}</div>
              </div>
            `).join('')}
          </div>
        </section>

        <!-- 2025-2026 Research Updates Summary (visibly apart from book text) -->
        ${(entry.updates2025?.updates?.length) ? `
          <section id="updates-2025" class="field-evidence-box" style="margin-top:28px">
            <div class="marker" style="margin-bottom:8px">
              <span class="marker-num">[2025–2026 PRIMARY RESEARCH UPDATES]</span>
              <span class="marker-sep">·</span>
              <span>${tr('STORED VISIBLY APART FROM BOOK CONTENT', 'SEPARADO DO CONTEÚDO DO LIVRO')}</span>
            </div>
            <h3 style="margin-bottom:8px">${tr(`What Changed Recently (${entry.updates2025.updates.length} Verified Primary Sources Across the Book)`, `O Que Mudou Recentemente (${entry.updates2025.updates.length} Fontes Primárias Ao Longo do Livro)`)}</h3>
            <p style="font-size:13.5px;color:var(--ink-muted);margin-bottom:14px">${esc(t(entry.updates2025.separationNote))}</p>
            <div class="tradeoff-list">
              ${entry.updates2025.updates.map(u => `
                <div class="tradeoff-item">
                  <div class="tradeoff-q" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px">
                    ${stanceBadge(u.stance, isPt)}
                    <span>${esc(t(u.title))}</span>
                    <span class="tag">${esc(u.publishedDate)}</span>
                  </div>
                  <p class="tradeoff-a">${fmtInline(t(u.relationToBook))} · <a href="${escAttr(u.sourceUrl)}" target="_blank" rel="noopener">${tr('Primary source ↗', 'Fonte primária ↗')}</a></p>
                </div>
              `).join('')}
            </div>
          </section>
        ` : ''}
      </div>

      <aside class="reader-right" aria-label="${tr('Book skills and exports', 'Skills e exportações do livro')}">
        <div class="rail-box">
          <div class="rail-title">${tr(`Tested Agent Skills (${entry.skills.length})`, `Agent Skills Testadas (${entry.skills.length})`)}</div>
          ${entry.skills.map(sk => `
            <a class="rail-link" href="${locPath(lang, `/skills/${sk.name}`)}">
              <strong>${esc(t(sk.title))}</strong>
              <small>${sk.name}</small>
            </a>
          `).join('')}
        </div>
        <div class="rail-box">
          <div class="rail-title">${tr('LLM & Raw Exports', 'Exportação para LLMs')}</div>
          <a class="rail-link" href="${mdUrl}"><strong>${b.id}.md</strong><small>${tr(`Book overview + all ${entry.extractedChapters.length} chapters Markdown`, `Visão geral + todos os ${entry.extractedChapters.length} caps. em Markdown`)}</small></a>
          ${pilotCh ? `<a class="rail-link" href="${isPt ? `/pt/books/${b.id}/${pilotCh.slug}.md` : `/books/${b.id}/${pilotCh.slug}.md`}"><strong>${pilotCh.slug}.md</strong><small>${tr('Core Ch. 5 Fundamentals Markdown', 'Cap. 5 Fundamentos em Markdown')}</small></a>` : ''}
          <a class="rail-link" href="/llms.txt"><strong>/llms.txt</strong><small>${tr('Full brain index', 'Índice geral para LLMs')}</small></a>
          <a class="rail-link" href="${locPath(lang, '/concepts')}"><strong>${tr('Cross-Book Map', 'Mapa Entre Livros')}</strong><small>${tr('Agreements & disagreements', 'Consensos e divergências')}</small></a>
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

// =========================================================================
// 2. PILOT CHAPTER 5 DEEP READER PAGE (/books/deep-learning-python-3e/ch05-fundamentals-of-ml)
// =========================================================================
export function renderModularChapterPage(brain, entry, chEntry, lang, layout) {
  const isPt = lang === 'pt';
  const tr = (en, pt) => (isPt ? pt : en);
  const t = o => (o && typeof o === 'object' ? (o[lang] || o.en || '') : String(o || ''));
  const tArr = o => (o && typeof o === 'object' ? (o[lang] || o.en || []) : []);
  const b = entry.book;
  const ch = chEntry.chapter;
  const ver = chEntry.verification;
  const mdUrl = isPt ? `/pt/books/${b.id}/${chEntry.slug}.md` : `/books/${b.id}/${chEntry.slug}.md`;
  const updates = (entry.updates2025?.updates || []).filter(u => u.chapterNum === ch.num);
  const crossClusters = (brain.crossBookMap?.clusters || []).filter(c =>
    (c.mergedSources || []).some(ms =>
      ms.bookId === b.id && (
        ms.chapterId === ch.id ||
        (b.id === 'deep-learning-python-3e' && ch.num === 16 && ms.chapterId === 'language-models-and-transformer') ||
        (b.id === 'deep-learning-python-3e' && (ch.num === 8 || ch.num === 10) && ms.chapterId === 'modern-convnet-patterns') ||
        (b.id === 'fundamentos-arq' && ch.num === 8 && ms.chapterId === 'modularity') ||
        (b.id === 'fundamentos-arq' && (ch.num === 4 || ch.num === 5 || ch.num === 7) && ms.chapterId === 'measuring-and-governing-architecture-characteristics') ||
        (b.id === 'fundamentos-arq' && [11, 14, 15, 16, 17, 18, 27].includes(ch.num) && ms.chapterId === 'choosing-the-appropriate-architecture-style') ||
        (b.id === 'fundamentos-arq' && [22, 23, 27].includes(ch.num) && ms.chapterId === 'architecture-decisions') ||
        (b.id === 'fundamentos-arq' && [20, 24, 25].includes(ch.num) && ms.chapterId === 'architectural-intersections')
      )
    )
  );
  const figCount = (chEntry.diagramsAndVisuals || []).length;
  const firstFigRef = chEntry.diagramsAndVisuals?.[0]?.figRef || '';
  const lastFigRef = chEntry.diagramsAndVisuals?.[figCount - 1]?.figRef || '';
  const listings = chEntry.bookListingsIndex || [];
  const firstLstRef = listings[0]?.ref || '';
  const lastLstRef = listings[listings.length - 1]?.ref || '';
  const isVerified = ver && ver.testScore != null;

  const isDlwp = b.id === 'deep-learning-python-3e';
  const edTag = isDlwp ? 'MEAP V03' : (b.code === 'FSA2' ? '2nd Ed. (2025)' : esc(b.code));
  // Map every section ID, chapter ID, and chapter slug across all extracted chapters for leak-free internal links
  const secToChapterSlug = {};
  const chIdToSlug = {};
  const slugSet = new Set();
  for (const c of entry.extractedChapters || []) {
    slugSet.add(c.slug);
    if (c.chapter?.id) chIdToSlug[c.chapter.id] = c.slug;
    for (const s of c.sections || []) {
      secToChapterSlug[s.id] = c.slug;
    }
  }
  const chIdx = (entry.extractedChapters || []).findIndex(c => c.slug === chEntry.slug);
  const prevCh = chIdx > 0 ? entry.extractedChapters[chIdx - 1] : null;
  const nextCh = chIdx >= 0 && chIdx < (entry.extractedChapters || []).length - 1 ? entry.extractedChapters[chIdx + 1] : null;

  const stripLeadingNum = (num, title) => {
    const raw = String(title || '');
    if (!num) return raw;
    const pat = String(num).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/-/g, '[–-]');
    return raw.replace(new RegExp(`^${pat}\\s+`), '');
  };

  const tocHtml = [
    `<div class="toc-part-lbl">${esc(b.code)} · ${tr('Ch.', 'Cap.')} ${ch.num}</div>`,
    ...(isDlwp && ch.num === 5 ? [`<a class="toc-link" href="#simulator"><span class="toc-num">SIM</span><span>${tr('Trade-Off Simulator', 'Simulador Interativo')}</span></a>`] : []),
    ...(isDlwp && ch.num === 5 && entry.explainer ? [`<a class="toc-link" href="#explainer"><span class="toc-num">HF</span><span>${tr('HyperFrames Explainer', 'Explainer HyperFrames')}</span></a>`] : []),
    ...chEntry.sections.map(s => `<a class="toc-link" href="#${s.id}"><span class="toc-num">${esc(s.num)}</span><span>${fmtInline(stripLeadingNum(s.num, t(s.title)))}</span></a>`),
    ...(figCount ? [`<a class="toc-link" href="#figures"><span class="toc-num">${String(figCount).padStart(2, '0')}</span><span>${tr(`All ${figCount} Original Figures`, `Todas as ${figCount} Figuras`)}</span></a>`] : []),
    ...((chEntry.comparisonTables?.length || listings.length) ? [`<a class="toc-link" href="#tables"><span class="toc-num">TB</span><span>${tr('Tables & Listings', 'Tabelas e Listings')}</span></a>`] : []),
    ...(crossClusters.length ? [`<a class="toc-link" href="#cross-book"><span class="toc-num">XB</span><span>${tr('Cross-Book Synthesis', 'Conexões Entre Livros')}</span></a>`] : []),
    ...(updates.length ? [`<a class="toc-link" href="#updates-2025-2026"><span class="toc-num">26</span><span>${tr('2025–2026 Updates', 'Atualizações 2025–2026')}</span></a>`] : []),
    ...(ver ? [`<a class="toc-link" href="#verification"><span class="toc-num">QA</span><span>${isVerified ? tr(`Blind Proof ${ver.testScore}/${ver.testTotal}`, `Prova Cega ${ver.testScore}/${ver.testTotal}`) : tr('Ledger Coverage', 'Cobertura do Ledger')}</span></a>`] : []),
  ].join('');

  const sectionsHtml = chEntry.sections.map(sec => {
    const searchBlob = `${sec.num} ${sec.title.en} ${sec.title.pt} ${sec.plainIdea.en} ${sec.plainIdea.pt} ${sec.searchTerms || ''}`;
    return `
      <article class="chapter" id="${sec.id}" data-search="${escAttr(searchBlob)}">
        <div class="marker">
          <span class="marker-num">[§${esc(sec.num)}]</span>
          <span class="marker-sep">·</span>
          <span>${esc(sec.source?.printedPages || '')} (${tr('PDF', 'PDF')} ${esc(sec.source?.pdfPages || '')})</span>
          <span class="marker-sep">·</span>
          <span>${edTag}</span>
        </div>
        <h2>${fmtInline(stripLeadingNum(sec.num, t(sec.title)))}</h2>

        <!-- Progressive Depth 1: Short Plain-Language Answer -->
        <div class="chapter-core"><strong>${tr('In plain language:', 'Em linguagem direta:')}</strong> ${fmtInline(t(sec.plainIdea))}</div>

        <!-- Progressive Depth 2: Full Theory -->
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

        <!-- Explicit Provenance Separation: Author Says / What We Infer / Created Examples -->
        ${sec.provenance ? `
          <div class="chapter-sub">${tr('Provenance Separation (Author Says vs. Inferred vs. Created Example)', 'Separação de Proveniência (O Autor Diz vs. Inferência vs. Exemplo Criado)')}</div>
          <div class="provenance-grid">
            <div class="prov-col">
              <div class="prov-head"><span class="tag tag-ok">${tr(`Author Says (${edTag})`, `O Autor Afirma (${edTag})`)}</span></div>
              <ul>${tArr(sec.provenance.authorSays).map(x => `<li>${fmtInline(x)}</li>`).join('')}</ul>
            </div>
            <div class="prov-col">
              <div class="prov-head"><span class="tag tag-accent">${tr('What We Infer', 'O Que Inferimos')}</span></div>
              <ul>${tArr(sec.provenance.inferred).map(x => `<li>${fmtInline(x)}</li>`).join('')}</ul>
            </div>
          </div>
          ${sec.provenance.createdExamplesNote ? `<p class="prov-note"><span class="tag tag-heat" style="margin-right:6px">${tr('Created Example', 'Exemplo Criado')}</span>${fmtInline(t(sec.provenance.createdExamplesNote))}</p>` : ''}
        ` : ''}

        <!-- Worked Example -->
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
                  <span class="stage-bar-title">${tr('Code / Diagnostic Blueprint', 'Código / Blueprint Diagnóstico')}</span>
                  <button class="stage-copy" type="button" data-copy-target="#ex-${sec.id}">${tr('Copy', 'Copiar')}</button>
                </div>
                <pre id="ex-${sec.id}"><code>${esc(sec.workedExample.codeOrBlueprint)}</code></pre>
              </div>
            ` : ''}
            <div class="example-outcome"><strong>${tr('Outcome:', 'Resultado:')}</strong> ${fmtInline(t(sec.workedExample.outcome))}</div>
          </div>
        ` : ''}

        <!-- How to Apply -->
        ${sec.howToApply ? `
          <div class="chapter-sub">${tr('How to Apply Step by Step', 'Como Aplicar Passo a Passo')}</div>
          <ol class="steps-ol">${tArr(sec.howToApply.steps).map(s => `<li>${fmtInline(s)}</li>`).join('')}</ol>
          <div class="apply-grid">
            <div class="apply-box"><strong>${tr('Where it fits', 'Onde se aplica')}</strong>${fmtInline(t(sec.howToApply.whereToUse))}</div>
            <div class="apply-box"><strong>${tr('When NOT to use', 'Quando NÃO usar')}</strong>${fmtInline(t(sec.howToApply.whenToAvoid))}</div>
          </div>
          <div class="apply-box" style="margin-top:10px"><strong>${tr('How to verify', 'Como verificar')}</strong>${fmtInline(t(sec.howToApply.verificationCheck))}</div>
        ` : ''}

        <!-- Trade-Offs & Common Mistakes -->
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

        <!-- Links with 1-sentence explanations -->
        ${sec.links?.length ? `
          <div class="chapter-sub">${tr('Related, Opposing & Prerequisite Links', 'Links Relacionados, Opostos e Pré-Requisitos')}</div>
          <div class="tradeoff-list">
            ${sec.links.map(lk => {
              let href = locPath(lang, '/concepts');
              let label = lk.targetId;
              if (lk.targetId === b.id) {
                if (lk.targetSection && secToChapterSlug[lk.targetSection]) {
                  const targetSlug = secToChapterSlug[lk.targetSection];
                  href = targetSlug === chEntry.slug
                    ? `#${lk.targetSection}`
                    : locPath(lang, `/books/${b.id}/${targetSlug}#${lk.targetSection}`);
                  label = `${b.code} · ${lk.targetSection}`;
                } else if (lk.targetSection && chIdToSlug[lk.targetSection]) {
                  const targetSlug = chIdToSlug[lk.targetSection];
                  href = targetSlug === chEntry.slug
                    ? '#'
                    : locPath(lang, `/books/${b.id}/${targetSlug}`);
                  label = `${b.code} · ${lk.targetSection}`;
                } else if (lk.targetSection && slugSet.has(lk.targetSection)) {
                  href = locPath(lang, `/books/${b.id}/${lk.targetSection}`);
                  label = `${b.code} · ${lk.targetSection}`;
                } else if (lk.targetSection && (entry.chapters || []).some(c => c.id === lk.targetSection)) {
                  href = locPath(lang, `/books/${b.id}#${lk.targetSection}`);
                  label = `${b.code} · ${lk.targetSection}`;
                } else {
                  href = locPath(lang, isDlwp ? `/books/${b.id}#chapter-ledger` : `/books/${b.id}`);
                  label = `${b.code} · ${lk.targetSection}`;
                }
              } else if (brain.bookMap[lk.targetId]) {
                const tb = brain.bookMap[lk.targetId].book;
                href = locPath(lang, `/books/${lk.targetId}${lk.targetSection ? '#' + lk.targetSection : ''}`);
                label = `${tb.code} · ${t(tb.title)}`;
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

  // All Original SVG Figures + Copyable ASCII
  const figuresHtml = figCount ? `
    <section id="figures" class="chapter">
      <div class="marker"><span class="marker-num">[ALL ${figCount} FIGURES]</span><span class="marker-sep">·</span><span>${tr('ORIGINAL VECTOR REDRAWS + COPYABLE ASCII · VISUALLY INSPECTED', 'REDESENHOS VETORIAIS ORIGINAIS + ASCII COPIÁVEL · INSPECIONADOS VISUALMENTE')}</span></div>
      <h2>${tr(`Chapter ${ch.num} Figures (${firstFigRef} – ${lastFigRef})`, `Figuras do Capítulo ${ch.num} (${firstFigRef} – ${lastFigRef})`)}</h2>
      <p style="color:var(--ink-muted)">${tr(
        `Every figure below was visually inspected on the original ${edTag} PDF pages and redrawn from scratch as an original dark-blueprint vector SVG plus copyable ASCII schematic (zero original raster images copied).`,
        `Cada figura abaixo foi inspecionada visualmente nas páginas originais do PDF (${edTag}) e redesenhada do zero como vetor SVG original em estilo blueprint escuro mais esquema ASCII copiável (nenhuma imagem original copiada).`
      )}</p>
      ${chEntry.diagramsAndVisuals.map((d, di) => {
        const svgPublicUrl = `/media/figures/${b.id}/${d.id}.svg`;
        return `
          <div class="diagram-stage" id="${d.id}">
            <div class="stage-bar">
              <span class="stage-bar-title">${esc(d.figRef)} · p. ${d.printedPage} (PDF ${d.pdfPage}) — ${esc(t(d.title))}</span>
              <button class="stage-copy" type="button" data-copy-target="#ascii-${d.id}">${tr('Copy ASCII', 'Copiar ASCII')}</button>
            </div>
            <div class="svg-figure-frame">
              <img src="${svgPublicUrl}" alt="${escAttr(`${d.figRef}: ${t(d.title)}`)}" loading="${di < 2 ? 'eager' : 'lazy'}" width="680" height="340">
            </div>
            <dl class="diagram-meta">
              <div><dt>${tr('What it shows', 'O que mostra')}</dt><dd>${fmtInline(t(d.whatItShows))}</dd></div>
              <div><dt>${tr('How to read it', 'Como ler')}</dt><dd>${fmtInline(t(d.howToRead))}</dd></div>
              <div><dt>${tr('Key insight', 'Insight central')}</dt><dd>${fmtInline(t(d.keyInsight))}</dd></div>
            </dl>
            <details class="ascii-toggle">
              <summary>${tr('Show / copy ASCII schematic (LLM-friendly)', 'Mostrar / copiar esquema ASCII (amigável para LLMs)')}</summary>
              <pre id="ascii-${d.id}"><code>${esc(d.asciiDiagram)}</code></pre>
            </details>
          </div>
        `;
      }).join('')}
    </section>
  ` : '';

  // Comparison Tables & Listings Index
  const tablesHtml = (chEntry.comparisonTables?.length || listings.length) ? `
    <section id="tables" class="chapter">
      <div class="marker"><span class="marker-num">[SYNTHESIS TABLES &amp; LISTINGS]</span><span class="marker-sep">·</span><span>${tr('REFERENCE MATRICES', 'MATRIZES DE REFERÊNCIA')}</span></div>
      <h2>${tr('Comparison Tables & Code Listings Index', 'Tabelas Comparativas e Índice de Listings')}</h2>
      ${(chEntry.comparisonTables || []).map(tab => `
        <div class="chapter-sub">${esc(t(tab.title))}</div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr>${tArr(tab.columns).map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
            <tbody>
              ${(tab.rows || []).map(row => `<tr>${(row[lang] || row.en || []).map(cell => `<td>${fmtInline(cell)}</td>`).join('')}</tr>`).join('')}
            </tbody>
          </table>
        </div>
      `).join('')}

      ${listings.length ? `
        <div class="chapter-sub">${tr(`Book Code Listings Index (${firstLstRef}–${lastLstRef}, MEAP V03)`, `Índice de Listings do Livro (${firstLstRef}–${lastLstRef}, MEAP V03)`)}</div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Listing</th><th>${tr('Printed p.', 'Pág.')}</th><th>${tr('Purpose & Takeaways', 'Propósito e Aprendizado')}</th></tr></thead>
            <tbody>
              ${listings.map(l => `
                <tr>
                  <td><a href="#${escAttr(l.sectionId)}"><code>${esc(l.ref)}</code></a></td>
                  <td><code>p. ${l.printedPage}</code></td>
                  <td>${fmtInline(t(l.purpose))}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}
    </section>
  ` : '';

  // Cross-book Synthesis (Step 5)
  const crossBookHtml = crossClusters.length ? `
    <section id="cross-book" class="chapter">
      <div class="marker"><span class="marker-num">[STEP 5 · CROSS-BOOK SYNTHESIS]</span><span class="marker-sep">·</span><span>${tr('AGREEMENTS, DISAGREEMENTS & CONTEXTS', 'CONSENSOS, DIVERGÊNCIAS E CONTEXTOS')}</span></div>
      <h2>${tr(`How Chapter ${ch.num} Connects Across the Brain`, `Como o Capítulo ${ch.num} se Conecta aos Outros Livros`)}</h2>
      ${crossClusters.map(cl => `
        <div class="crossbook-card">
          <h3>${esc(t(cl.title))}</h3>
          <div class="track-links" style="margin-bottom:12px">
            ${(cl.mergedSources || []).map(ms => `<a class="quick-chip" href="${locPath(lang, ms.url)}">${esc(ms.code)} · ${esc(ms.chapterRef)}</a>`).join('')}
          </div>
          <div class="provenance-grid">
            <div class="prov-col">
              <div class="prov-head"><span class="tag tag-ok">${tr('Where Authors Agree', 'Onde os Autores Concordam')}</span></div>
              <p style="margin:6px 0 0;font-size:14px">${fmtInline(t(cl.whereAuthorsAgree))}</p>
            </div>
            <div class="prov-col">
              <div class="prov-head"><span class="tag tag-heat">${tr('Where Authors Disagree', 'Onde os Autores Divergem')}</span></div>
              <p style="margin:6px 0 0;font-size:14px">${fmtInline(t(cl.whereAuthorsDisagree))}</p>
            </div>
          </div>
          <div class="apply-box" style="margin-top:10px">
            <strong>${tr('In Which Context Each Author Is Right', 'Em Qual Contexto Cada Autor Está Certo')}</strong>
            <ul style="margin:6px 0 0;padding-left:18px;font-size:13.8px">
              ${(cl.whenEachAuthorIsRight || []).map(item => `<li><strong>${esc(item.authorBook)}:</strong> ${fmtInline(t(item.context))}</li>`).join('')}
            </ul>
          </div>
        </div>
      `).join('')}
    </section>
  ` : '';

  // Visibly Separate 2025-2026 Research Updates (Step 6)
  const updatesHtml = updates.length ? `
    <section id="updates-2025-2026" class="field-evidence-box" style="margin-top:32px">
      <div class="marker" style="margin-bottom:8px">
        <span class="marker-num">[STEP 6 · WHAT CHANGED IN 2025–2026]</span>
        <span class="marker-sep">·</span>
        <span>${tr('STORED VISIBLY APART FROM BOOK PROSE · PRIMARY SOURCES ONLY', 'SEPARADO DO TEXTO DO LIVRO · APENAS FONTES PRIMÁRIAS')}</span>
      </div>
      <h2>${tr(`Recent Research Updates for Chapter ${ch.num} (${updates.length} Verified ${updates.length === 1 ? 'Source' : 'Sources'})`, `Atualizações Recentes de Pesquisa para o Capítulo ${ch.num} (${updates.length} ${updates.length === 1 ? 'Fonte Verificada' : 'Fontes Verificadas'})`)}</h2>
      <p style="color:var(--ink-muted);font-size:14px;margin-bottom:16px">${esc(t(entry.updates2025?.separationNote))}</p>
      <div class="tradeoff-list">
        ${updates.map(u => `
          <article class="tradeoff-item" id="${escAttr(u.id)}">
            <div class="tradeoff-q" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:6px">
              ${stanceBadge(u.stance, isPt)}
              <span>${esc(t(u.title))}</span>
              <span class="tag">${esc(u.publishedDate)}</span>
            </div>
            <p style="font-size:13px;color:var(--ink-faint);margin:0 0 6px">${esc(u.authors)} · ${esc(u.venue)}</p>
            <p class="tradeoff-a" style="margin-bottom:6px">${fmtInline(t(u.whatChanged))}</p>
            <p class="tradeoff-a" style="margin-bottom:6px"><strong>${tr(`Relation to Ch. ${ch.num}:`, `Relação com o Cap. ${ch.num}:`)}</strong> ${fmtInline(t(u.relationToBook))}</p>
            <p class="tradeoff-a"><strong>${tr('Engineering action:', 'Ação prática:')}</strong> ${fmtInline(t(u.engineeringTakeaway))} · <a href="${escAttr(u.sourceUrl)}" target="_blank" rel="noopener">${tr('Primary source ↗', 'Fonte primária ↗')}</a>${u.secondaryPrimaryUrl ? ` · <a href="${escAttr(u.secondaryPrimaryUrl)}" target="_blank" rel="noopener">${tr('Follow-up paper ↗', 'Paper complementar ↗')}</a>` : ''}</p>
          </article>
        `).join('')}
      </div>
    </section>
  ` : '';

  // Verification Proof Card (Step 4)
  const verificationHtml = ver ? `
    <section id="verification" class="chapter">
      <div class="marker"><span class="marker-num">[STEP 4 · ${isVerified ? 'INDEPENDENT PROOF' : 'LEDGER STATUS'}]</span><span class="marker-sep">·</span><span>${isVerified ? `${ver.testScore}/${ver.testTotal} · ${esc(ver.testDate)}` : tr('Pending Blind Exam', 'Aguardando Prova Cega')}</span></div>
      <h2>${isVerified ? tr('Ledger Completeness & Blind 10-Question Proof', 'Completude do Ledger e Prova Cega de 10 Perguntas') : tr(`Chapter ${ch.num} Ledger Completeness`, `Completude do Ledger do Capítulo ${ch.num}`)}</h2>
      <div class="apply-grid">
        <div class="apply-box">
          <strong>${tr(`Chapter ${ch.num} Ledger Accounting`, `Prestação de Contas do Ledger (Cap. ${ch.num})`)}</strong>
          ${tr(
            `${ver.ledgerStats.total} / ${ver.ledgerStats.total} items accounted: ${ver.ledgerStats.extracted} extracted, ${ver.ledgerStats.merged} merged into parent sections, ${ver.ledgerStats.skipped} skipped with explicit reason (0 pending).`,
            `${ver.ledgerStats.total} / ${ver.ledgerStats.total} itens contabilizados: ${ver.ledgerStats.extracted} extraídos, ${ver.ledgerStats.merged} mesclados às seções-pai, ${ver.ledgerStats.skipped} ignorados com motivo explícito (0 pendentes).`
          )}
        </div>
        <div class="apply-box">
          <strong>${tr('Blind 2-Session Exam Score', 'Nota da Prova Cega em 2 Sessões')}</strong>
          ${isVerified ? `${ver.testScore} / ${ver.testTotal} (${esc(ver.testDate)}) — ${esc(ver.protocol)}` : tr('Extraction & original SVG visual QA complete; awaiting independent blind 2-session Step 4 exam.', 'Extração e QA visual dos SVGs originais concluídos; aguardando prova cega independente da Etapa 4 em 2 sessões.')}
        </div>
      </div>
    </section>
  ` : '';

  const bodyHtml = `
    <div class="reader-layout">
      <aside class="reader-left" aria-label="${tr('Chapter sections', 'Seções do capítulo')}">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;font-family:var(--font-mono);font-size:11.5px;color:var(--ink-muted)">
          <span>${esc(b.code)} · ${tr('Ch.', 'Cap.')} ${ch.num}</span>
          <span data-chapter-count>${chEntry.sections.length} / ${chEntry.sections.length}</span>
        </div>
        <input class="toc-filter" type="search" data-toc-filter placeholder="${tr('Filter sections…', 'Filtrar seções…')}" aria-label="${tr(`Filter sections in Chapter ${ch.num}`, `Filtrar seções do Capítulo ${ch.num}`)}">
        <nav>${tocHtml}</nav>
      </aside>

      <div class="reader-main">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a href="${locPath(lang, '/')}">${tr('Brain', 'Cérebro')}</a><span>/</span>
          <a href="${locPath(lang, `/books/${b.id}`)}">${esc(b.code)}</a><span>/</span>
          <span>${tr('Ch.', 'Cap.')} ${ch.num}</span>
        </nav>

        <div class="book-header-row">
          <div>
            <div class="book-meta" style="margin-bottom:10px">
              <span class="tag tag-accent">${esc(b.code)} · ${tr('CH', 'CAP')} ${String(ch.num).padStart(2, '0')}</span>
              <span class="tag">pp. ${esc(ch.printedPages)} (${edTag})</span>
              ${isVerified ? `<span class="tag tag-ok">${tr('Verified', 'Verificado')} ${ver.testScore}/${ver.testTotal}</span>` : `<span class="tag tag-accent">${tr('Extracted · Pending Step 4', 'Extraído · Aguardando Etapa 4')}</span>`}
              <span class="tag">${figCount} SVGs</span>
            </div>
            <h1>${esc(t(ch.title))}</h1>
            <p style="margin:6px 0 0;font-size:15.5px;color:var(--ink-muted)">${esc(t(b.title))} · ${esc((b.authors || []).join(', '))}</p>
          </div>
          <div class="copy-bar">
            <button class="btn btn-secondary btn-sm" type="button" data-copy-url="${mdUrl}">${ICONS.copy} ${tr('Copy .md', 'Copiar .md')}</button>
            <a class="btn btn-ghost btn-sm" href="${mdUrl}" download="${b.id}-${chEntry.slug}-${lang}.md">${ICONS.download} ${tr('Download .md', 'Baixar .md')}</a>
          </div>
        </div>

        <!-- Short Plain-Language Summary (Top of Progressive Depth) -->
        <div class="chapter-core" style="margin:18px 0 22px">
          <strong>${tr('Short plain-language answer:', 'Resumo direto em linguagem simples:')}</strong> ${fmtInline(t(ch.coreIdea))}
        </div>

        ${isDlwp && ch.num === 5 ? `<!-- Interactive Trade-Off Control -->\n        <div id="simulator">${renderGeneralizationSimulator(lang, 'ch5sim')}</div>` : ''}

        <!-- HyperFrames Big-Idea Explainer (DLWP3 Ch. 5) -->
        ${isDlwp && ch.num === 5 && entry.explainer ? `
          <div id="explainer" class="diagram-stage" style="margin:24px 0">
            <div class="stage-bar">
              <span class="stage-bar-title">${tr('HyperFrames Big-Idea Explainer', 'Explainer HyperFrames da Grande Ideia')} · ${esc(t(entry.explainer.title))}</span>
              <span class="tag tag-ok" style="font-size:10.5px">12s · 30fps</span>
            </div>
            <div class="video-frame" style="border:0;border-radius:0">
              <video controls playsinline muted loop preload="metadata" poster="${entry.explainer.poster}" src="${entry.explainer.video}"></video>
            </div>
          </div>
        ` : ''}

        ${sectionsHtml}

        ${figuresHtml}

        ${tablesHtml}

        ${crossBookHtml}

        ${updatesHtml}

        ${verificationHtml}

        <nav style="display:flex;justify-content:space-between;gap:16px;padding-top:28px;border-top:1px solid var(--rule);margin-top:24px;font-weight:600">
          ${prevCh
            ? `<a href="${locPath(lang, `/books/${b.id}/${prevCh.slug}`)}">← ${tr('Ch.', 'Cap.')} ${prevCh.chapter.num}: ${esc(t(prevCh.chapter.title))}</a>`
            : `<a href="${locPath(lang, `/books/${b.id}`)}">← ${tr(`Back to ${b.code} Overview`, `Voltar à Visão Geral (${b.code})`)}</a>`}
          ${nextCh
            ? `<a href="${locPath(lang, `/books/${b.id}/${nextCh.slug}`)}" style="text-align:right">${tr('Ch.', 'Cap.')} ${nextCh.chapter.num}: ${esc(t(nextCh.chapter.title))} →</a>`
            : (isDlwp
              ? `<a href="${locPath(lang, '/books/ai-engineering')}" style="text-align:right">${tr('Continue to AI Engineering (AIE) →', 'Seguir para Engenharia de IA (AIE) →')}</a>`
              : `<a href="${locPath(lang, `/books/${b.id}`)}" style="text-align:right">${tr(`All ${b.code} Chapters →`, `Todos os Capítulos (${b.code}) →`)}</a>`)}
        </nav>
      </div>

      <aside class="reader-right" aria-label="${tr('Chapter tools and skills', 'Ferramentas e skills do capítulo')}">
        <div class="rail-box">
          <div class="rail-title">${tr(`${b.code} Deep Extracted Chapters`, `Capítulos Aprofundados (${b.code})`)}</div>
          ${(entry.extractedChapters || []).map(c => `
            <a class="rail-link" href="${locPath(lang, `/books/${b.id}/${c.slug}`)}"${c.slug === chEntry.slug ? ' aria-current="page"' : ''}>
              <strong>${tr('Ch.', 'Cap.')} ${c.chapter.num} · ${esc(t(c.chapter.title))}</strong>
              <small>${(c.diagramsAndVisuals || []).length} SVGs · pp. ${esc(c.chapter.printedPages)}</small>
            </a>
          `).join('')}
        </div>
        <div class="rail-box">
          <div class="rail-title">${tr(`${b.code} Agent Skills`, `Agent Skills (${b.code})`)}</div>
          ${(entry.skills || []).map(sk => `
            <a class="rail-link" href="${locPath(lang, `/skills/${sk.name}`)}">
              <strong>${esc(t(sk.title))}</strong>
              <small>${sk.name}</small>
            </a>
          `).join('')}
        </div>
        <div class="rail-box">
          <div class="rail-title">${tr('Exports & Verification', 'Exportações e Prova')}</div>
          <a class="rail-link" href="${mdUrl}"><strong>${chEntry.slug}.md</strong><small>${tr('Full clean Markdown twin', 'Espelho Markdown completo')}</small></a>
          ${updates.length ? `<a class="rail-link" href="#updates-2025-2026"><strong>${updates.length} ${tr('2025–2026 Updates', 'Atualizações 2025–2026')}</strong><small>${tr('Confirms / Updates / Contradicts', 'Confirma / Atualiza / Contradiz')}</small></a>` : ''}
          ${figCount ? `<a class="rail-link" href="#figures"><strong>${figCount} ${tr('SVG Figures', 'Figuras SVG')}</strong><small>${tr('Original dark-blueprint redraws', 'Redesenhos originais blueprint')}</small></a>` : ''}
          <a class="rail-link" href="${locPath(lang, isDlwp ? `/books/${b.id}#learning-path` : `/books/${b.id}`)}"><strong>${tr(isDlwp ? 'Learning Path' : `${b.code} Full Book`, isDlwp ? 'Trilha de Estudo' : `Livro Completo (${b.code})`)}</strong><small>${tr(isDlwp ? '6 stages → AI Engineering' : 'All chapters & ledger', isDlwp ? '6 etapas → Engenharia de IA' : 'Todos os capítulos e ledger')}</small></a>
        </div>
      </aside>
    </div>
  `;

  return layout({
    lang,
    route: `/books/${b.id}/${chEntry.slug}`,
    title: `${b.code} Ch.${ch.num} · ${t(ch.title)}`,
    description: t(ch.coreIdea),
    mdAlt: mdUrl,
    bodyHtml,
  });
}

// =========================================================================
// 3. CLEAN MARKDOWN EXPORTERS (for LLMs & Copy/Download .md)
// =========================================================================
export function renderModularChapterMd(entry, chEntry, lang = 'en') {
  const isPt = lang === 'pt';
  const t = o => (o && typeof o === 'object' ? (o[lang] || o.en || '') : String(o || ''));
  const tArr = o => (o && typeof o === 'object' ? (o[lang] || o.en || []) : []);
  const b = entry.book;
  const ch = chEntry.chapter;
  const updates = (entry.updates2025?.updates || []).filter(u => u.chapterNum === ch.num);

  const out = [
    `# ${b.code} ${isPt ? 'Capítulo' : 'Chapter'} ${ch.num}: ${t(ch.title)}`,
    '',
    `- **${isPt ? 'Livro' : 'Book'}:** ${t(b.title)} (${(b.authors || []).join(', ')})`,
    `- **${isPt ? 'Edição' : 'Edition'}:** ${ch.edition}`,
    `- **${isPt ? 'Páginas' : 'Pages'}:** pp. ${ch.printedPages} (PDF ${ch.pdfPages})`,
    `- **URL:** ${SITE_URL}${isPt ? '/pt' : ''}/books/${b.id}/${chEntry.slug}`,
    ...(chEntry.verification?.ledgerStats ? [chEntry.verification.testScore != null
      ? `- **${isPt ? 'Verificação' : 'Verification'}:** ${chEntry.verification.testScore}/${chEntry.verification.testTotal} (${chEntry.verification.testDate}) · Ledger ${chEntry.verification.ledgerStats.extracted}/${chEntry.verification.ledgerStats.total} extracted`
      : `- **${isPt ? 'Cobertura do Ledger' : 'Ledger Coverage'}:** ${chEntry.verification.ledgerStats.extracted} extracted, ${chEntry.verification.ledgerStats.merged} merged, ${chEntry.verification.ledgerStats.skipped} skipped (${chEntry.verification.ledgerStats.total}/${chEntry.verification.ledgerStats.total} accounted; pending Step 4 blind exam)`] : []),
    '',
    `> **${isPt ? 'Resumo direto' : 'Plain-language summary'}:** ${t(ch.coreIdea)}`,
    '',
  ];

  for (const sec of chEntry.sections) {
    out.push(
      `## §${sec.num} · ${t(sec.title)} (${sec.source?.printedPages || ''})`,
      '',
      `> **${isPt ? 'Ideia simples' : 'Plain idea'}:** ${t(sec.plainIdea)}`,
      '',
      ...tArr(sec.fullTheory).flatMap(p => [p, '']),
      `### ${isPt ? 'Princípio' : 'Principle'}: ${t(sec.principle?.name)}`,
      `- **${isPt ? 'Regra' : 'Rule'}:** ${t(sec.principle?.rule)}`,
      `- **${isPt ? 'Por que vale' : 'Rationale'}:** ${t(sec.principle?.rationale)}`,
      '',
      `### ${isPt ? 'Proveniência (Autor vs. Inferência vs. Exemplo Criado)' : 'Provenance (Author Says vs. Inferred vs. Created Example)'}`,
      `**${isPt ? `O autor afirma (${ch.edition}):` : `Author says (${ch.edition}):`}**`,
      ...tArr(sec.provenance?.authorSays).map(x => `- ${x}`),
      '',
      `**${isPt ? 'Inferência:' : 'What we infer:'}**`,
      ...tArr(sec.provenance?.inferred).map(x => `- ${x}`),
      '',
      `*${t(sec.provenance?.createdExamplesNote)}*`,
      '',
      `### ${isPt ? 'Exemplo Prático (Criado)' : 'Worked Example (Created)'}: ${t(sec.workedExample?.title)}`,
      `- **${isPt ? 'Cenário' : 'Scenario'}:** ${t(sec.workedExample?.scenario)}`,
      `- **${isPt ? 'Implementação' : 'Implementation'}:** ${t(sec.workedExample?.implementation)}`,
      '',
      '```text',
      String(sec.workedExample?.codeOrBlueprint || '').trimEnd(),
      '```',
      '',
      `- **${isPt ? 'Resultado' : 'Outcome'}:** ${t(sec.workedExample?.outcome)}`,
      '',
      `### ${isPt ? 'Como Aplicar' : 'How to Apply'}`,
      ...tArr(sec.howToApply?.steps).map((s, i) => `${i + 1}. ${s}`),
      `- **${isPt ? 'Onde usar' : 'Where to use'}:** ${t(sec.howToApply?.whereToUse)}`,
      `- **${isPt ? 'Quando NÃO usar' : 'When NOT to use'}:** ${t(sec.howToApply?.whenToAvoid)}`,
      `- **${isPt ? 'Verificação' : 'Verification'}:** ${t(sec.howToApply?.verificationCheck)}`,
      '',
      `### ${isPt ? 'Trade-Offs e Erros Comuns' : 'Trade-Offs & Common Mistakes'}`,
      ...(sec.tradeOffs || []).map(tf => `- **${t(tf.decision)}** ${t(tf.analysis)}`),
      ...tArr(sec.antiPatterns).map(ap => `- [${isPt ? 'Erro comum' : 'Anti-pattern'}] ${ap}`),
      '',
      `### ${isPt ? 'Links' : 'Links'}`,
      ...(sec.links || []).map(lk => `- [${lk.relationType}] **${lk.targetId}/${lk.targetSection}**: ${t(lk.explanation)}`),
      '',
      `- **${isPt ? 'Termos de busca' : 'Search terms'}:** ${sec.searchTerms}`,
      '',
      '---',
      ''
    );
  }

  const mdFigCount = (chEntry.diagramsAndVisuals || []).length;
  out.push(`## ${isPt ? `Todas as ${mdFigCount} Figuras Inspecionadas (Redesenhos Originais)` : `All ${mdFigCount} Inspected Figures (Original Redraws)`}`, '');
  for (const d of chEntry.diagramsAndVisuals || []) {
    out.push(
      `### ${d.figRef} (p. ${d.printedPage}, PDF ${d.pdfPage}) — ${t(d.title)}`,
      `- **${isPt ? 'O que mostra' : 'What it shows'}:** ${t(d.whatItShows)}`,
      `- **${isPt ? 'Como ler' : 'How to read'}:** ${t(d.howToRead)}`,
      `- **${isPt ? 'Insight' : 'Key insight'}:** ${t(d.keyInsight)}`,
      `- **SVG:** ${SITE_URL}/media/figures/${b.id}/${d.id}.svg`,
      '',
      '```text',
      String(d.asciiDiagram || '').trimEnd(),
      '```',
      ''
    );
  }

  if (updates.length) {
    out.push('---', '', `## ${isPt ? 'O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)' : 'What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)'}`, '');
    for (const u of updates) {
      out.push(
        `### [${u.stance.toUpperCase()}] ${t(u.title)} (${u.publishedDate})`,
        `- **${isPt ? 'Fonte primária' : 'Primary source'}:** ${u.sourceUrl} (${u.authors} · ${u.venue})`,
        `- **${isPt ? 'O que mudou' : 'What changed'}:** ${t(u.whatChanged)}`,
        `- **${isPt ? 'Relação com o Cap. 5' : 'Relation to Ch. 5'}:** ${t(u.relationToBook)}`,
        `- **${isPt ? 'Ação prática' : 'Engineering takeaway'}:** ${t(u.engineeringTakeaway)}`,
        ''
      );
    }
  }

  return out.join('\n');
}

export function renderModularBookMd(entry, lang = 'en') {
  const isPt = lang === 'pt';
  const t = o => (o && typeof o === 'object' ? (o[lang] || o.en || '') : String(o || ''));
  const b = entry.book;
  const out = [
    `# ${t(b.title)} — ${t(b.subtitle)}`,
    '',
    `- **${isPt ? 'Código' : 'Code'}:** ${b.code}`,
    `- **${isPt ? 'Autores' : 'Authors'}:** ${(b.authors || []).join(', ')}`,
    `- **${isPt ? 'Edição' : 'Edition'}:** ${t(b.edition)}`,
    `- **URL:** ${SITE_URL}${isPt ? '/pt' : ''}/books/${b.id}`,
    '',
    `## ${isPt ? 'Tese Central' : 'Core Thesis'}`,
    '',
    t(b.thesis),
    '',
    `## ${isPt ? 'Problema Resolvido, Público e Argumento Central' : 'Problem Solved, Audience & Central Argument'}`,
    '',
    `- **${isPt ? 'Problema' : 'Problem'}:** ${t(b.understanding?.problemSolved)}`,
    `- **${isPt ? 'Público' : 'Audience'}:** ${t(b.understanding?.targetAudience)}`,
    `- **${isPt ? 'Argumento central' : 'Central argument'}:** ${t(b.understanding?.centralArgument)}`,
    '',
    `## ${isPt ? 'Ordem de Aprendizado (Pré-Requisitos)' : 'Learning Order & Prerequisites'}`,
    '',
    ...(b.understanding?.learningOrder || []).map(st => `- **Stage ${st.stage} (Ch. ${st.chapters.join(', ')}): ${t(st.label)}** — ${t(st.rationale)}`),
    '',
    `## ${isPt ? 'Como Explicar (Humanos vs. LLMs)' : 'How to Explain (Humans vs. LLMs)'}`,
    '',
    `- **${isPt ? 'Humanos' : 'Humans'}:** ${t(b.howToExplain?.forHumans)}`,
    `- **LLMs:** ${t(b.howToExplain?.forLLMs)}`,
    '',
    '---',
    '',
  ];

  for (const chEntry of entry.extractedChapters) {
    out.push(renderModularChapterMd(entry, chEntry, lang), '---', '');
  }
  return out.join('\n');
}
