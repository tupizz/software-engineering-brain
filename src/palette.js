// Global ⌘K / Ctrl+K Command Palette across all books, chapters, principles, concepts & skills.
// Shift+Enter on any Agent Skill copies its raw SKILL.md directly to clipboard.
(function () {
  const isPt = document.documentElement.lang === 'pt-BR';
  const tr = (en, pt) => (isPt ? pt : en);

  let index = null;
  let active = 0;
  let filtered = [];

  const backdrop = document.createElement('div');
  backdrop.className = 'cmd-backdrop';
  backdrop.hidden = true;
  backdrop.innerHTML = `
    <div class="cmd-dialog" role="dialog" aria-modal="true" aria-label="${tr('Search knowledge brain', 'Buscar no cérebro de engenharia')}">
      <div class="cmd-input-row">
        <input type="search" autocomplete="off" spellcheck="false" placeholder="${tr('Jump to any book, chapter, principle, diagram or Agent Skill…', 'Ir para livro, capítulo, princípio, diagrama ou Agent Skill…')}" />
        <kbd>Esc</kbd>
      </div>
      <div class="cmd-list" role="listbox"></div>
      <div class="cmd-footer">
        <span><kbd>↑</kbd><kbd>↓</kbd> ${tr('Navigate', 'Navegar')}</span>
        <span><kbd>↵</kbd> ${tr('Open', 'Abrir')}</span>
        <span><kbd>⇧↵</kbd> ${tr('Copy SKILL.md (on skills)', 'Copiar SKILL.md (em skills)')}</span>
      </div>
    </div>
  `;
  document.body.append(backdrop);

  const input = backdrop.querySelector('input');
  const list = backdrop.querySelector('.cmd-list');

  async function load() {
    if (index) return index;
    const res = await fetch('/search-index.json');
    index = await res.json();
    return index;
  }

  function render() {
    if (!filtered.length) {
      list.innerHTML = `<div class="cmd-item"><span>${tr('No matches found. Try "saga", "deep module", "RAG", "seam", "DRY".', 'Nenhum resultado. Tente "saga", "módulo profundo", "RAG", "seam", "DRY".')}</span></div>`;
      return;
    }
    list.innerHTML = filtered.map((it, idx) => {
      const href = isPt ? (it.ptUrl || it.url) : it.url;
      const title = (isPt ? it.pt : it.en) || it.en;
      const sub = (isPt ? it.subPt : it.subEn) || it.subEn || '';
      return `<a class="cmd-item" role="option" aria-selected="${idx === active}" data-idx="${idx}" href="${href}">
        <div><strong>${title}</strong><small>${sub}</small></div>
        <span class="tag tag-accent">${it.badge}</span>
      </a>`;
    }).join('');
  }

  function filter(raw) {
    const q = raw.trim().toLowerCase();
    const terms = q.split(/\s+/).filter(Boolean);
    filtered = (index || [])
      .filter(it => !terms.length || terms.every(t => (it.hay || '').toLowerCase().includes(t)))
      .slice(0, 14);
    active = 0;
    render();
  }

  async function open() {
    backdrop.hidden = false;
    input.value = '';
    input.focus();
    await load();
    filter('');
  }

  function close() {
    backdrop.hidden = true;
  }

  document.querySelectorAll('[data-open-palette]').forEach(btn => {
    btn.addEventListener('click', open);
  });

  backdrop.addEventListener('click', e => {
    if (e.target === backdrop) close();
  });

  input.addEventListener('input', () => filter(input.value));

  input.addEventListener('keydown', async e => {
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      active = Math.min(filtered.length - 1, active + 1);
      render();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      active = Math.max(0, active - 1);
      render();
    } else if (e.key === 'Enter' && filtered[active]) {
      e.preventDefault();
      const chosen = filtered[active];
      if (e.shiftKey && chosen.rawSkillUrl) {
        try {
          const res = await fetch(chosen.rawSkillUrl);
          if (res.ok) await navigator.clipboard.writeText(await res.text());
        } catch (_) {}
        close();
        return;
      }
      location.href = isPt ? (chosen.ptUrl || chosen.url) : chosen.url;
      close();
    }
  });

  window.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (backdrop.hidden) open(); else close();
    }
  });
})();
