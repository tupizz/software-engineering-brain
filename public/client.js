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
})();
