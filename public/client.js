// Client-side interactions: theme toggle, clipboard copy, reading progress rail,
// pedagogy tabs, HyperFrames explainer theater, inline home search, book TOC scrollspy & filter,
// and Skills Hub Pack Builder.
(function () {
  const isPt = document.documentElement.lang === 'pt-BR';
  const tr = (en, pt) => (isPt ? pt : en);

  // 1. Theme toggle
  const themeBtn = document.querySelector('[data-theme-toggle]');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('seb-theme', next); } catch (_) {}
    });
  }

  // 2. Language link remembers preference
  document.querySelectorAll('[data-lang-switch]').forEach(a => {
    a.addEventListener('click', () => {
      try { localStorage.setItem('seb-lang', a.dataset.langSwitch); } catch (_) {}
    });
  });

  // 3. Reading progress rail
  const rail = document.querySelector('.reading-rail');
  if (rail) {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      rail.style.transform = `scaleX(${max > 200 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0})`;
    };
    window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  // 4. Universal copy helper (text, selector, or remote URL)
  async function copyText(text, btn) {
    const original = btn.textContent;
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = tr('Copied', 'Copiado');
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.append(ta);
      ta.select();
      try { document.execCommand('copy'); btn.textContent = tr('Copied', 'Copiado'); } catch (__) {}
      ta.remove();
    }
    setTimeout(() => { btn.textContent = original; }, 1600);
  }

  document.addEventListener('click', async e => {
    const btn = e.target.closest('[data-copy-text],[data-copy-target],[data-copy-url]');
    if (!btn) return;
    if (btn.dataset.copyText) {
      copyText(btn.dataset.copyText, btn);
    } else if (btn.dataset.copyTarget) {
      const el = document.querySelector(btn.dataset.copyTarget);
      if (el) copyText(el.textContent, btn);
    } else if (btn.dataset.copyUrl) {
      try {
        const res = await fetch(btn.dataset.copyUrl);
        if (res.ok) copyText(await res.text(), btn);
      } catch (_) {}
    }
  });

  // 5. Tabs (Pedagogy Human/LLM tabs & Workbench tabs)
  document.querySelectorAll('[data-tabs]').forEach(container => {
    const buttons = [...container.querySelectorAll('[role="tab"]')];
    const panels = [...container.querySelectorAll('[role="tabpanel"]')];
    buttons.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b, i) => b.setAttribute('aria-selected', String(i === idx)));
        panels.forEach((p, i) => { p.hidden = i !== idx; });
      });
    });
  });

  // 6. Interactive Hero Brain Topology
  const heroStage = document.querySelector('[data-brain-topology]');
  if (heroStage) {
    const data = JSON.parse(heroStage.dataset.brainTopology || '{}');
    const nodes = heroStage.querySelectorAll('.brain-node');
    const edges = heroStage.querySelectorAll('.brain-edge');
    const titleEl = heroStage.querySelector('[data-readout-title]');
    const textEl = heroStage.querySelector('[data-readout-text]');
    const linkEl = heroStage.querySelector('[data-readout-link]');

    const activate = id => {
      const item = data[id];
      if (!item) return;
      nodes.forEach(n => n.classList.toggle('is-active', n.dataset.node === id));
      edges.forEach(ed => {
        const pair = (ed.dataset.pair || '').split(' ');
        ed.classList.toggle('is-lit', pair.includes(id));
      });
      if (titleEl) titleEl.textContent = item.title;
      if (textEl) textEl.textContent = item.summary;
      if (linkEl) linkEl.setAttribute('href', item.href);
    };

    nodes.forEach(n => {
      n.addEventListener('click', () => activate(n.dataset.node));
      n.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(n.dataset.node); }
      });
    });
  }

  // 7. HyperFrames Concept Explainer Theater
  const theater = document.querySelector('[data-explainer-theater]');
  if (theater) {
    const video = theater.querySelector('video');
    const titleEl = theater.querySelector('[data-theater-title]');
    const descEl = theater.querySelector('[data-theater-desc]');
    const linkEl = theater.querySelector('[data-theater-link]');
    const btns = [...theater.querySelectorAll('.theater-btn')];
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    btns.forEach(btn => {
      btn.addEventListener('click', () => {
        btns.forEach(b => b.setAttribute('aria-selected', String(b === btn)));
        if (video) {
          video.pause();
          video.poster = btn.dataset.poster || '';
          video.src = btn.dataset.video || '';
          video.load();
          if (!reduced) video.play().catch(() => {});
        }
        if (titleEl) titleEl.textContent = btn.dataset.title || '';
        if (descEl) descEl.textContent = btn.dataset.desc || '';
        if (linkEl) linkEl.setAttribute('href', btn.dataset.href || '#');
      });
    });
  }

  // 8. Book Reader: live TOC filter + active chapter scrollspy
  const tocFilter = document.querySelector('[data-toc-filter]');
  if (tocFilter) {
    const chapters = [...document.querySelectorAll('article.chapter')];
    const tocLinks = [...document.querySelectorAll('.toc-link')];
    const countEl = document.querySelector('[data-chapter-count]');

    tocFilter.addEventListener('input', () => {
      const q = tocFilter.value.trim().toLowerCase();
      let visible = 0;
      chapters.forEach(art => {
        const hay = (art.dataset.search || '').toLowerCase();
        const show = !q || hay.includes(q);
        art.hidden = !show;
        if (show) visible++;
      });
      tocLinks.forEach(link => {
        const id = link.getAttribute('href').slice(1);
        const target = document.getElementById(id);
        link.hidden = target ? target.hidden : false;
      });
      if (countEl) countEl.textContent = `${visible} / ${chapters.length}`;
    });

    if ('IntersectionObserver' in window && chapters.length) {
      const linkById = Object.fromEntries(tocLinks.map(l => [l.getAttribute('href').slice(1), l]));
      const obs = new IntersectionObserver(entries => {
        const hit = entries.find(e => e.isIntersecting);
        if (!hit) return;
        tocLinks.forEach(l => l.removeAttribute('aria-current'));
        linkById[hit.target.id]?.setAttribute('aria-current', 'location');
      }, { rootMargin: '-15% 0px -70% 0px' });
      chapters.forEach(c => obs.observe(c));
    }
  }

  // 9. Home Inline Instant Search (loads /search-index.json once)
  const homeSearch = document.querySelector('[data-home-search]');
  if (homeSearch) {
    const panel = document.querySelector('[data-live-results]');
    const listEl = document.querySelector('[data-live-results-list]');
    const countEl = document.querySelector('[data-live-results-count]');
    const clearBtn = document.querySelector('[data-live-results-clear]');
    let indexCache = null;

    async function ensureIndex() {
      if (indexCache) return indexCache;
      const res = await fetch('/search-index.json');
      indexCache = await res.json();
      return indexCache;
    }

    async function runSearch(raw) {
      const q = raw.trim().toLowerCase();
      if (!q) {
        if (panel) panel.hidden = true;
        return;
      }
      const items = await ensureIndex();
      const terms = q.split(/\s+/).filter(Boolean);
      const matches = items
        .map(it => {
          const hay = (it.hay || '').toLowerCase();
          if (!terms.every(t => hay.includes(t))) return null;
          let score = 0;
          const title = ((isPt ? it.pt : it.en) || it.en || '').toLowerCase();
          if (title.includes(q)) score += 10;
          if (it.type === 'book') score += 4;
          if (it.type === 'skill') score += 3;
          return { it, score };
        })
        .filter(Boolean)
        .sort((a, b) => b.score - a.score)
        .slice(0, 18);

      if (panel) panel.hidden = false;
      if (countEl) countEl.textContent = `${matches.length} ${tr('matches', 'resultados')}`;
      if (listEl) {
        if (!matches.length) {
          listEl.innerHTML = `<div class="result-row"><h4>${tr('No direct match found', 'Nenhum resultado direto')}</h4><p>${tr('Try a shorter keyword like saga, seam, RAG, deep module, or DRY.', 'Tente um termo mais curto como saga, seam, RAG, módulo profundo ou DRY.')}</p></div>`;
        } else {
          listEl.innerHTML = matches.map(({ it }) => {
            const href = isPt ? (it.ptUrl || it.url) : it.url;
            const title = (isPt ? it.pt : it.en) || it.en;
            const sub = (isPt ? it.subPt : it.subEn) || it.subEn || '';
            return `<a class="result-row" href="${href}"><div class="result-row-top"><span class="tag tag-accent">${it.badge}</span><span class="tag">${it.type}</span></div><h4>${title}</h4><p>${sub}</p></a>`;
          }).join('');
        }
      }
    }

    homeSearch.addEventListener('input', () => runSearch(homeSearch.value));
    if (clearBtn) {
      clearBtn.addEventListener('click', () => { homeSearch.value = ''; runSearch(''); homeSearch.focus(); });
    }
    document.querySelectorAll('[data-quick-query]').forEach(chip => {
      chip.addEventListener('click', e => {
        e.preventDefault();
        homeSearch.value = chip.dataset.quickQuery;
        runSearch(homeSearch.value);
        panel?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    });

    // Press '/' anywhere outside inputs to focus search
    window.addEventListener('keydown', e => {
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) {
        e.preventDefault();
        homeSearch.focus();
      }
    });
  }

  // 10. Skills Hub Filtering & 1-Command Pack Builder
  const skillsRoot = document.querySelector('[data-skills-hub]');
  if (skillsRoot) {
    const cards = [...skillsRoot.querySelectorAll('.skill-cell')];
    const domainBtns = [...skillsRoot.querySelectorAll('[data-domain-filter]')];
    const searchInput = skillsRoot.querySelector('[data-skill-search]');
    const presetBtns = [...skillsRoot.querySelectorAll('[data-pack-preset]')];
    const cmdOut = skillsRoot.querySelector('[data-pack-cmd]');
    const countOut = skillsRoot.querySelector('[data-pack-count]');
    const copyPackBtn = skillsRoot.querySelector('[data-pack-copy]');
    const baseUrl = skillsRoot.dataset.baseUrl || location.origin;

    let activeDomain = 'all';

    function filterCards() {
      const q = (searchInput?.value || '').trim().toLowerCase();
      cards.forEach(c => {
        const matchDom = activeDomain === 'all' || c.dataset.domain === activeDomain;
        const matchQ = !q || (c.dataset.search || '').toLowerCase().includes(q);
        c.hidden = !(matchDom && matchQ);
      });
    }

    function syncPack() {
      const selected = cards
        .map(c => c.querySelector('.skill-check'))
        .filter(cb => cb && cb.checked)
        .map(cb => ({ slug: cb.value, refFile: cb.dataset.refFile || 'chapter.md' }));
      if (countOut) countOut.textContent = String(selected.length);
      const script = selected.length
        ? selected.map(({ slug, refFile }) =>
            `mkdir -p ~/.agents/skills/${slug}/references && curl -fsSL ${baseUrl}/skills/${slug}/SKILL.md -o ~/.agents/skills/${slug}/SKILL.md && curl -fsSL ${baseUrl}/skills/${slug}/references/${refFile} -o ~/.agents/skills/${slug}/references/${refFile}`
          ).join(' && \\\n')
        : tr('# Select skills above or pick a curated role preset', '# Selecione skills acima ou escolha um preset de papel');
      if (cmdOut) cmdOut.textContent = script;
      if (copyPackBtn) copyPackBtn.dataset.copyText = script;
    }

    domainBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        activeDomain = btn.dataset.domainFilter;
        domainBtns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        filterCards();
      });
    });

    searchInput?.addEventListener('input', filterCards);

    cards.forEach(c => {
      c.querySelector('.skill-check')?.addEventListener('change', syncPack);
    });

    presetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const wanted = new Set((btn.dataset.packPreset || '').split(',').filter(Boolean));
        cards.forEach(c => {
          const cb = c.querySelector('.skill-check');
          if (cb) cb.checked = wanted.has(cb.value);
        });
        syncPack();
      });
    });

    syncPack();
  }

  // 11. Concepts / Glossary filter
  const conceptSearch = document.querySelector('[data-concept-search]');
  if (conceptSearch) {
    const rows = [...document.querySelectorAll('[data-concept-item]')];
    const pillarBtns = [...document.querySelectorAll('[data-pillar-filter]')];
    let pillar = 'all';
    const apply = () => {
      const q = conceptSearch.value.trim().toLowerCase();
      rows.forEach(r => {
        const okP = pillar === 'all' || r.dataset.pillar === pillar;
        const okQ = !q || (r.dataset.search || '').toLowerCase().includes(q);
        r.hidden = !(okP && okQ);
      });
    };
    conceptSearch.addEventListener('input', apply);
    pillarBtns.forEach(b => b.addEventListener('click', () => {
      pillar = b.dataset.pillarFilter;
      pillarBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      apply();
    }));
  }

  // 12. 2026 Articles Hub Filter (track + verified-only + live search)
  const articlesHub = document.querySelector('[data-articles-hub]');
  if (articlesHub) {
    const rows = [...articlesHub.querySelectorAll('[data-article-row]')];
    const blocks = [...articlesHub.querySelectorAll('[data-track-block]')];
    const trackBtns = [...articlesHub.querySelectorAll('[data-article-track]')];
    const statusBtn = articlesHub.querySelector('[data-article-status]');
    const searchInput = articlesHub.querySelector('[data-article-search]');
    let activeTrack = 'all';
    let verifiedOnly = false;

    const applyArticles = () => {
      const q = (searchInput?.value || '').trim().toLowerCase();
      rows.forEach(r => {
        const okT = activeTrack === 'all' || r.dataset.track === activeTrack;
        const okS = !verifiedOnly || r.dataset.status === 'verified';
        const okQ = !q || (r.dataset.search || '').toLowerCase().includes(q);
        r.hidden = !(okT && okS && okQ);
      });
      blocks.forEach(b => {
        const anyVisible = [...b.querySelectorAll('[data-article-row]')].some(r => !r.hidden);
        b.hidden = !anyVisible;
      });
    };

    searchInput?.addEventListener('input', applyArticles);
    trackBtns.forEach(btn => btn.addEventListener('click', () => {
      activeTrack = btn.dataset.articleTrack;
      trackBtns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      applyArticles();
    }));
    statusBtn?.addEventListener('click', () => {
      verifiedOnly = !verifiedOnly;
      statusBtn.setAttribute('aria-pressed', String(verifiedOnly));
      applyArticles();
    });
  }

  // 13. DLWP3 Ch. 5 Optimization vs. Generalization Trade-Off Simulator
  const GEN_PRESETS = {
    underfit: { capacity: 15, decay: 0, dropout: 0, noise: 0 },
    robust: { capacity: 50, decay: 25, dropout: 30, noise: 10 },
    oversized: { capacity: 95, decay: 0, dropout: 0, noise: 10 },
    noisy: { capacity: 65, decay: 10, dropout: 10, noise: 85 },
  };

  document.querySelectorAll('[data-gen-sim]').forEach(sim => {
    const capEl = sim.querySelector('[data-sim-input="capacity"]');
    const wdEl = sim.querySelector('[data-sim-input="decay"]');
    const dropEl = sim.querySelector('[data-sim-input="dropout"]');
    const noiseEl = sim.querySelector('[data-sim-input="noise"]');
    const chartEl = sim.querySelector('[data-sim-chart]');
    const regimeEl = sim.querySelector('[data-sim-regime]');
    const bestEpEl = sim.querySelector('[data-sim-metric="bestEpoch"]');
    const minValEl = sim.querySelector('[data-sim-metric="minVal"]');
    const gapEl = sim.querySelector('[data-sim-metric="gap"]');
    const adviceEl = sim.querySelector('[data-sim-advice]');
    const presetBtns = [...sim.querySelectorAll('[data-sim-preset]')];

    const outCap = sim.querySelector('[data-sim-out="capacity"]');
    const outWd = sim.querySelector('[data-sim-out="decay"]');
    const outDrop = sim.querySelector('[data-sim-out="dropout"]');
    const outNoise = sim.querySelector('[data-sim-out="noise"]');

    function simulate() {
      const cap = Number(capEl?.value ?? 50); // 10..100
      const wdRaw = Number(wdEl?.value ?? 25); // 0..100 -> 0..0.008
      const dropRaw = Number(dropEl?.value ?? 30); // 0..60 -> 0.00..0.60
      const noisePct = Number(noiseEl?.value ?? 10); // 0..100

      const capN = cap / 100;
      const wd = (wdRaw / 100) * 0.008;
      const drop = dropRaw / 100;
      const noiseN = noisePct / 100;

      if (outCap) outCap.textContent = `${cap} / 100`;
      if (outWd) outWd.textContent = wd.toFixed(4).replace(/0$/, '');
      if (outDrop) outDrop.textContent = isPt ? drop.toFixed(2).replace('.', ',') : drop.toFixed(2);
      if (outNoise) outNoise.textContent = `${noisePct}%`;

      if (capEl) capEl.setAttribute('aria-valuetext', `${cap} of 100`);
      if (wdEl) wdEl.setAttribute('aria-valuetext', wd.toFixed(4));
      if (dropEl) dropEl.setAttribute('aria-valuetext', drop.toFixed(2));
      if (noiseEl) noiseEl.setAttribute('aria-valuetext', `${noisePct}%`);

      // Effective capacity reduced by regularization; excessive decay or low cap creates bias floor
      const regStrength = wdRaw / 100 * 0.55 + drop * 0.85;
      const effCap = Math.max(0.08, capN - regStrength * 0.36);
      const biasFloor = 0.16 + Math.pow(Math.max(0, 0.44 - effCap), 1.55) * 1.65 + Math.max(0, wdRaw - 65) / 100 * 0.38;
      const noiseFloor = noiseN * 0.24;
      const overfitRate = Math.max(0, (capN * 1.18 + noiseN * 0.42 - regStrength * 0.92 - 0.24));

      const epochs = 20;
      const trainPts = [];
      const valPts = [];
      let minVal = Infinity;
      let bestEp = 1;

      for (let ep = 1; ep <= epochs; ep++) {
        const speed = 0.22 + capN * 0.42 - drop * 0.16;
        const trainFloor = Math.max(0.025, biasFloor * (1 - capN * 0.55) + drop * 0.08);
        const trLoss = Math.min(1.48, trainFloor + (0.98 - trainFloor) * Math.exp(-speed * ep));

        const overfitPenalty = overfitRate > 0
          ? overfitRate * Math.pow(Math.max(0, ep - (2.2 + regStrength * 4.2)), 1.38) * 0.055
          : 0;
        const valLoss = Math.min(
          1.48,
          biasFloor + noiseFloor + (0.94 - biasFloor) * Math.exp(-(speed * 0.86) * ep) + overfitPenalty
        );

        trainPts.push({ ep, loss: trLoss });
        valPts.push({ ep, loss: valLoss });
        if (valLoss < minVal) {
          minVal = valLoss;
          bestEp = ep;
        }
      }

      const finalGap = Math.max(0, valPts[epochs - 1].loss - trainPts[epochs - 1].loss);

      // Classify regime
      let regimeKey = 'robust';
      if (effCap < 0.27 || (minVal > 0.48 && finalGap < 0.14)) {
        regimeKey = 'underfit';
      } else if (noiseN >= 0.55 && minVal > 0.38) {
        regimeKey = 'noisy';
      } else if (finalGap > 0.28 || bestEp <= 4) {
        regimeKey = 'overfit';
      }

      const regimeMeta = {
        underfit: {
          cls: 'tag',
          lbl: tr('Underfit (High Bias)', 'Underfit (Viés Alto)'),
          advice: tr(
            'Both training and validation loss plateau high with little gap (Fig. 5.14). Increase model capacity or relax excessive weight decay until you can cleanly overfit first.',
            'Tanto a perda de treino quanto a de validação estacionam altas com pouca lacuna (Fig. 5.14). Aumente a capacidade do modelo ou alivie o weight decay até conseguir fazer overfitting primeiro.'
          ),
        },
        robust: {
          cls: 'tag tag-ok',
          lbl: tr('Robust Fit ★', 'Ajuste Robusto ★'),
          advice: tr(
            `Clean generalization frontier: minimum validation loss (${minVal.toFixed(3)}) lands at epoch ${bestEp}. Lock it with EarlyStopping(restore_best_weights=True).`,
            `Fronteira limpa de generalização: menor perda de validação (${minVal.toFixed(3)}) na época ${bestEp}. Trave com EarlyStopping(restore_best_weights=True).`
          ),
        },
        overfit: {
          cls: 'tag tag-heat',
          lbl: tr('Overfit (High Variance)', 'Overfit (Variância Alta)'),
          advice: tr(
            `Validation diverges early (best epoch ${bestEp}, Ep-20 gap ${finalGap.toFixed(3)}). Apply Chollet’s ROI order: curate data/features, add EarlyStopping, right-size capacity, then add AdamW decay or Dropout(0.2–0.5).`,
            `A validação diverge cedo (melhor época ${bestEp}, lacuna na Ep 20 de ${finalGap.toFixed(3)}). Siga a ordem de ROI de Chollet: cure dados/features, ative EarlyStopping, ajuste a capacidade e aplique AdamW ou Dropout(0,2–0,5).`
          ),
        },
        noisy: {
          cls: 'tag tag-heat',
          lbl: tr('Noise-Floor Overfit', 'Overfit por Ruído'),
          advice: tr(
            `High spurious noise channels (${noisePct}%) permanently raise the validation floor (${minVal.toFixed(3)}) and accelerate memorization (Fig. 5.6). Prune zero-signal features on X_train before tuning regularizers.`,
            `Canais de ruído espúrio altos (${noisePct}%) elevam permanentemente o piso da validação (${minVal.toFixed(3)}) e aceleram a memorização (Fig. 5.6). Remova features sem sinal em X_train antes de tunar regularizadores.`
          ),
        },
      }[regimeKey];

      if (regimeEl) {
        regimeEl.className = regimeMeta.cls;
        regimeEl.textContent = regimeMeta.lbl;
      }
      if (bestEpEl) bestEpEl.textContent = `${tr('Ep', 'Ep')} ${bestEp}`;
      if (minValEl) minValEl.textContent = minVal.toFixed(3);
      if (gapEl) gapEl.textContent = finalGap.toFixed(3);
      if (adviceEl) adviceEl.textContent = regimeMeta.advice;

      // Render crisp SVG chart
      if (chartEl) {
        const W = 540, H = 250, x0 = 56, x1 = 514, y0 = 26, y1 = 204;
        const maxLoss = 1.5;
        const sx = ep => (x0 + ((ep - 1) / (epochs - 1)) * (x1 - x0)).toFixed(1);
        const sy = l => (y1 - (Math.min(maxLoss, Math.max(0, l)) / maxLoss) * (y1 - y0)).toFixed(1);

        const trPath = trainPts.map(p => `${sx(p.ep)},${sy(p.loss)}`).join(' ');
        const vlPath = valPts.map(p => `${sx(p.ep)},${sy(p.loss)}`).join(' ');
        const bx = sx(bestEp);
        const by = sy(minVal);

        const yTicks = [0, 0.5, 1.0, 1.5].map(v => {
          const yy = sy(v);
          return `<line x1="${x0}" y1="${yy}" x2="${x1}" y2="${yy}" stroke="#1e293b" stroke-width="1"/>
                  <text x="${x0 - 8}" y="${Number(yy) + 4}" fill="#94a3b8" font-family="JetBrains Mono,monospace" font-size="10.5" text-anchor="end">${v.toFixed(1)}</text>`;
        }).join('');

        const xTicks = [1, 5, 10, 15, 20].map(ep => {
          const xx = sx(ep);
          return `<text x="${xx}" y="${y1 + 17}" fill="#94a3b8" font-family="JetBrains Mono,monospace" font-size="10.5" text-anchor="middle">${ep}</text>`;
        }).join('');

        chartEl.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${tr('Simulated training vs validation loss', 'Perda simulada de treino vs validação')}">
          <rect width="${W}" height="${H}" fill="#0f172a"/>
          ${yTicks}
          <line x1="${x0}" y1="${y1}" x2="${x1}" y2="${y1}" stroke="#475569" stroke-width="1.2"/>
          <line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}" stroke="#475569" stroke-width="1.2"/>
          <line x1="${bx}" y1="${y0}" x2="${bx}" y2="${y1}" stroke="#34d399" stroke-width="1.5" stroke-dasharray="4 4"/>
          <polyline points="${trPath}" fill="none" stroke="#60a5fa" stroke-width="2.4" stroke-dasharray="6 4"/>
          <polyline points="${vlPath}" fill="none" stroke="#fb923c" stroke-width="2.9"/>
          <circle cx="${bx}" cy="${by}" r="5" fill="#34d399" stroke="#0f172a" stroke-width="2"/>
          <rect x="${Math.min(410, Math.max(62, Number(bx) - 44))}" y="${Math.max(30, Number(by) - 26)}" width="88" height="19" rx="4" fill="#064e3b" stroke="#34d399" stroke-width="1"/>
          <text x="${Math.min(454, Math.max(106, Number(bx)))}" y="${Math.max(43, Number(by) - 13)}" fill="#a7f3d0" font-family="JetBrains Mono,monospace" font-size="10" font-weight="600" text-anchor="middle">${tr('Stop', 'Parar')} Ep ${bestEp}</text>
          ${xTicks}
          <text x="${(x0 + x1) / 2}" y="240" fill="#94a3b8" font-family="JetBrains Mono,monospace" font-size="10.5" text-anchor="middle">${tr('Epochs (1–20)', 'Épocas (1–20)')}</text>
          <text x="16" y="${(y0 + y1) / 2}" fill="#94a3b8" font-family="JetBrains Mono,monospace" font-size="10.5" text-anchor="middle" transform="rotate(-90 16 ${(y0 + y1) / 2})">${tr('Loss', 'Perda')}</text>
          <g font-family="JetBrains Mono,monospace" font-size="10.5">
            <line x1="348" y1="15" x2="368" y2="15" stroke="#60a5fa" stroke-width="2.4" stroke-dasharray="5 3"/>
            <text x="374" y="19" fill="#93c5fd">${tr('Train', 'Treino')}</text>
            <line x1="430" y1="15" x2="450" y2="15" stroke="#fb923c" stroke-width="2.9"/>
            <text x="456" y="19" fill="#fdba74">${tr('Val', 'Val')}</text>
          </g>
        </svg>`;
      }
    }

    [capEl, wdEl, dropEl, noiseEl].forEach(el => {
      el?.addEventListener('input', () => {
        presetBtns.forEach(b => { b.className = 'btn btn-ghost btn-sm'; b.setAttribute('aria-pressed', 'false'); });
        simulate();
      });
    });

    presetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const cfg = GEN_PRESETS[btn.dataset.simPreset];
        if (!cfg) return;
        if (capEl) capEl.value = String(cfg.capacity);
        if (wdEl) wdEl.value = String(cfg.decay);
        if (dropEl) dropEl.value = String(cfg.dropout);
        if (noiseEl) noiseEl.value = String(cfg.noise);
        presetBtns.forEach(b => {
          const active = b === btn;
          b.className = active ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm';
          b.setAttribute('aria-pressed', String(active));
        });
        simulate();
      });
    });

    simulate();
  });
})();
