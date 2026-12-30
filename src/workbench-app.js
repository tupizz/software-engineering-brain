// Interactive 3-Mode Software Engineering Decision Workbench (/workbench).
// Single-state reactive UI: every slider or constraint toggle immediately updates
// the animated SVG visualization, ranked engineering scores, recommended book chapters,
// and copyable AI prompt / Agent Skill pack.
(function () {
  const root = document.querySelector('[data-workbench]');
  if (!root) return;
  const isPt = document.documentElement.lang === 'pt-BR';
  const tr = (en, pt) => (isPt ? pt : en);
  const pfx = isPt ? '/pt' : '';

  // --- SIMULATOR 1: Architecture Style & Quantum Radar (FSA2 + SAHP) ---
  const archPanel = root.querySelector('[data-sim="arch"]');
  if (archPanel) {
    const styles = [
      { id: 'modular-monolith', name: tr('Modular Monolith', 'Monólito Modular'), weights: { scale: 2.5, deploy: 3.5, fault: 2.5, simplicity: 5, consistency: 5, autonomy: 3.5 }, href: `${pfx}/books/fundamentos-arq`, note: tr('Best pragmatic default: domain-partitioned modules + fitness functions without distributed ops tax.', 'Melhor ponto de partida pragmático: módulos particionados por domínio + fitness functions sem o imposto operacional distribuído.') },
      { id: 'service-based', name: tr('Service-Based', 'Baseada em Serviços'), weights: { scale: 3.5, deploy: 4, fault: 4, simplicity: 4, consistency: 4, autonomy: 4 }, href: `${pfx}/books/fundamentos-arq`, note: tr('Coarse-grained domain services (4–12) sharing or partitioning data cleanly — highest ROI before full microservices.', 'Serviços de domínio granulares (4–12) com dados compartilhados ou particionados — maior ROI antes de microsserviços plenos.') },
      { id: 'event-driven', name: tr('Event-Driven', 'Orientada a Eventos'), weights: { scale: 5, deploy: 3.5, fault: 4.5, simplicity: 2, consistency: 2, autonomy: 4 }, href: `${pfx}/books/fundamentos-arq`, note: tr('High throughput and async decoupling via Broker/Mediator; requires eventual consistency and workflow observability.', 'Alta vazão e desacoplamento assíncrono via Broker/Mediator; exige consistência eventual e observabilidade de fluxos.') },
      { id: 'microservices', name: tr('Microservices', 'Microsserviços'), weights: { scale: 5, deploy: 5, fault: 5, simplicity: 1, consistency: 1.5, autonomy: 5 }, href: `${pfx}/books/arch-hard-parts`, note: tr('Maximum independent quantum autonomy & fault isolation; pay the distributed data, saga, and contract complexity tax.', 'Máxima autonomia de quantum e isolamento de falhas; paga o custo de dados distribuídos, sagas e contratos.') },
      { id: 'microkernel', name: tr('Microkernel (Plug-in)', 'Microkernel (Plug-in)'), weights: { scale: 2, deploy: 3.5, fault: 3, simplicity: 4, consistency: 4.5, autonomy: 3.5 }, href: `${pfx}/books/fundamentos-arq`, note: tr('Ideal for core platform + extensible rules, country regulations, or third-party integrations.', 'Ideal para núcleo estável + regras extensíveis, variações regionais ou integrações de terceiros.') },
      { id: 'space-based', name: tr('Space-Based', 'Baseada em Espaço'), weights: { scale: 5, deploy: 3, fault: 4, simplicity: 1.5, consistency: 2, autonomy: 3 }, href: `${pfx}/books/fundamentos-arq`, note: tr('Eliminates central database bottlenecks under extreme bursty spikes via replicated in-memory data grids.', 'Elimina o gargalo do banco central em picos extremos via grades de dados replicadas em memória.') },
    ];

    const sliders = [...archPanel.querySelectorAll('input[type="range"]')];
    const barsEl = archPanel.querySelector('[data-arch-bars]');
    const recEl = archPanel.querySelector('[data-arch-rec]');
    const polyEl = archPanel.querySelector('[data-radar-poly]');

    const renderArch = () => {
      const vals = {};
      sliders.forEach(s => {
        vals[s.name] = Number(s.value);
        const out = archPanel.querySelector(`output[data-for="${s.name}"]`);
        if (out) out.textContent = `${s.value}/5`;
      });

      // Update live SVG hexagonal radar polygon
      const keys = ['scale', 'deploy', 'fault', 'simplicity', 'consistency', 'autonomy'];
      const cx = 150, cy = 120, maxR = 90;
      const pts = keys.map((k, i) => {
        const ang = -Math.PI / 2 + (i * Math.PI * 2) / 6;
        const r = (vals[k] / 5) * maxR;
        return `${(cx + Math.cos(ang) * r).toFixed(1)},${(cy + Math.sin(ang) * r).toFixed(1)}`;
      }).join(' ');
      if (polyEl) polyEl.setAttribute('points', pts);

      const ranked = styles
        .map(st => {
          let num = 0, den = 0;
          for (const k of keys) {
            const w = vals[k];
            const fit = 5 - Math.abs(st.weights[k] - w) * 0.65;
            num += w * (st.weights[k] * 0.6 + fit * 0.4);
            den += w * 5;
          }
          const pct = Math.min(99, Math.max(18, Math.round((num / Math.max(1, den)) * 100)));
          return { ...st, pct };
        })
        .sort((a, b) => b.pct - a.pct);

      if (barsEl) {
        barsEl.innerHTML = ranked.map((r, i) => `
          <div class="wb-bar-row">
            <span>${r.name}</span>
            <div class="wb-bar-track"><div class="wb-bar-fill${i === 0 ? ' top' : ''}" style="width:${r.pct}%"></div></div>
            <span style="font-family:var(--font-mono);text-align:right">${r.pct}%</span>
          </div>
        `).join('');
      }
      if (recEl && ranked[0]) {
        const top = ranked[0];
        recEl.innerHTML = `<strong>${tr('Top Fit:', 'Melhor Aderência:')} ${top.name} (${top.pct}%)</strong><p style="margin:6px 0 8px;color:var(--stage-muted)">${top.note}</p><a href="${top.href}" style="color:var(--stage-accent);font-family:var(--font-mono);font-size:12.5px">${tr('Open deep-dive chapters →', 'Abrir capítulos de aprofundamento →')}</a>`;
      }
    };

    sliders.forEach(s => s.addEventListener('input', renderArch));
    renderArch();
  }

  // --- SIMULATOR 2: AI Engineering Adaptation Stack Picker (AIE) ---
  const aiPanel = root.querySelector('[data-sim="ai"]');
  if (aiPanel) {
    const checks = [...aiPanel.querySelectorAll('input[type="checkbox"]')];
    const outEl = aiPanel.querySelector('[data-ai-stack]');

    const renderAi = () => {
      const f = Object.fromEntries(checks.map(c => [c.name, c.checked]));
      const layers = [
        { name: tr('1. Structured Prompts + Automated Eval Harness', '1. Prompts Estruturados + Pipeline de Evals'), on: true, reason: tr('Mandatory foundation before any RAG or finetuning (AIE Ch. 3–5).', 'Base obrigatória antes de RAG ou finetuning (AIE Caps. 3–5).') },
        { name: tr('2. Hybrid RAG (BM25 + Embeddings + Reranker)', '2. RAG Híbrido (BM25 + Embeddings + Reranker)'), on: f.fresh || f.private, reason: tr('Grounds answers in changing/private facts without retraining weights (AIE Ch. 6).', 'Ancora respostas em fatos privados/mutáveis sem retreinar pesos (AIE Cap. 6).') },
        { name: tr('3. Input/Output Guardrails & PII Shield', '3. Guardrails de Entrada/Saída e Proteção PII'), on: f.private || f.strict, reason: tr('Blocks prompt injection, enforces JSON schemas, checks faithfulness (AIE Ch. 5 & 10).', 'Bloqueia prompt injection, garante schema JSON e fidelidade (AIE Caps. 5 e 10).') },
        { name: tr('4. Model Router + Exact & Semantic Cache', '4. Roteador de Modelos + Cache Exato/Semântico'), on: f.lowLatency || f.highVol, reason: tr('Routes easy queries to fast/cheap models and cuts repeat TTFT drastically (AIE Ch. 9–10).', 'Roteia consultas simples para modelos rápidos/baratos e derruba TTFT repetido (AIE Caps. 9–10).') },
        { name: tr('5. Parameter-Efficient Finetuning (LoRA / QLoRA)', '5. Finetuning Eficiente (LoRA / QLoRA)'), on: f.style || (f.lowLatency && f.highVol), reason: tr('Use for strict style/format consistency or distilling a frontier model into a small fast model (AIE Ch. 7–8).', 'Use para estilo/formato rígido ou destilar modelo frontier em um modelo menor e rápido (AIE Caps. 7–8).') },
      ];
      if (outEl) {
        outEl.innerHTML = layers.map(l => `
          <div style="padding:11px 14px;border-radius:8px;border:1px solid ${l.on ? '#34d399' : '#26334a'};background:${l.on ? 'rgba(16,185,129,0.12)' : 'rgba(255,255,255,0.02)'};opacity:${l.on ? 1 : 0.48}">
            <div style="display:flex;justify-content:space-between;gap:10px;font-family:var(--font-mono);font-size:12.5px;color:${l.on ? '#6ee7b7' : '#94a3b8'};font-weight:700">
              <span>${l.name}</span><span>${l.on ? tr('ACTIVE', 'ATIVO') : tr('DEFER', 'ADIAR')}</span>
            </div>
            <p style="margin:4px 0 0;font-size:13px;color:var(--stage-muted)">${l.reason}</p>
          </div>
        `).join('');
      }
    };
    checks.forEach(c => c.addEventListener('change', renderAi));
    renderAi();
  }

  // --- SIMULATOR 3: Legacy & Complexity Rescue Triage (WELC + APOSD + PRAG) ---
  const legPanel = root.querySelector('[data-sim="legacy"]');
  if (legPanel) {
    const scenarios = {
      'god-class': {
        title: tr('Untested God Class / Tangled Responsibilities', 'Classe Deus Sem Testes / Responsabilidades Misturadas'),
        steps: [
          tr('Sketch a Feature Sketch grouping methods by shared instance fields (WELC Ch. 20).', 'Desenhe um Feature Sketch agrupando métodos pelos campos compartilhados (WELC Cap. 20).'),
          tr('Write Characterization Tests at the nearest Pinch Point to lock current behavior (WELC Ch. 12–13).', 'Escreva Testes de Caracterização no Pinch Point mais próximo para travar o comportamento atual (WELC Caps. 12–13).'),
          tr('Use Sprout Class or Extract Class to peel one cohesive deep module out at a time (WELC Ch. 6 & APOSD Ch. 4).', 'Use Sprout Class ou Extract Class para extrair um módulo profundo coeso por vez (WELC Cap. 6 & APOSD Cap. 4).'),
        ],
        links: [
          { label: 'WELC Ch. 20', href: `${pfx}/books/legacy-code` },
          { label: 'APOSD Ch. 4', href: `${pfx}/books/philosophy-design` },
        ],
      },
      'hard-dep': {
        title: tr('Class Cannot Be Instantiated in Test Harness (Hard-Coded DB/HTTP/Global)', 'Classe Não Entra no Test Harness (DB/HTTP/Global Hard-Coded)'),
        steps: [
          tr('Locate an Object or Link Seam and its Enabling Point (WELC Ch. 4).', 'Localize um Object ou Link Seam e seu Enabling Point (WELC Cap. 4).'),
          tr('Apply Extract Interface + Parameterize Constructor with a default preserving signature (WELC Ch. 9 & 25).', 'Aplique Extract Interface + Parameterize Constructor mantendo assinatura padrão (WELC Caps. 9 e 25).'),
          tr('Inject a Fake Collaborator for Sensing & Separation, then cover before modifying (WELC Ch. 3).', 'Injete um Fake Collaborator para Sensing & Separation e cubra antes de alterar (WELC Cap. 3).'),
        ],
        links: [
          { label: 'WELC Ch. 4 & 9', href: `${pfx}/books/legacy-code` },
          { label: 'PRAG Decoupling', href: `${pfx}/books/pragmatic-programmer` },
        ],
      },
      'shallow-layers': {
        title: tr('Shallow Pass-Through Layers & Information Leakage', 'Camadas Rasas Pass-Through e Vazamento de Informação'),
        steps: [
          tr('Audit adjacent layers: if method signatures mirror each other with no new abstraction, merge them (APOSD Ch. 7 & 9).', 'Audite camadas adjacentes: se assinaturas se espelham sem nova abstração, funda-as (APOSD Caps. 7 e 9).'),
          tr('Pull complexity downwards — absorb configuration defaults and edge cases inside one deep module (APOSD Ch. 8 & 10).', 'Puxe a complexidade para baixo — absorva defaults e casos de borda dentro de um módulo profundo (APOSD Caps. 8 e 10).'),
          tr('Define errors out of existence where callers cannot meaningfully recover (APOSD Ch. 10).', 'Defina erros fora de existência onde quem chama não consegue se recuperar (APOSD Cap. 10).'),
        ],
        links: [
          { label: 'APOSD Ch. 4–10', href: `${pfx}/books/philosophy-design` },
          { label: 'PRAG Topic 8 (ETC)', href: `${pfx}/books/pragmatic-programmer` },
        ],
      },
      'monster-method': {
        title: tr('500-Line Monster Method Under Deadline Pressure', 'Método Monstro de 500 Linhas Sob Pressão de Prazo'),
        steps: [
          tr('If time is critical, isolate new logic with Sprout Method or Wrap Method so new code is 100% unit-tested (WELC Ch. 6).', 'Se o prazo for crítico, isole a lógica nova com Sprout Method ou Wrap Method para que o código novo nasça 100% testado (WELC Cap. 6).'),
          tr('Use Scratch Refactoring on a throwaway branch purely to learn the structure, then revert (WELC Ch. 16).', 'Faça Scratch Refactoring numa branch descartável só para entender a estrutura e depois descarte (WELC Cap. 16).'),
          tr('Apply Break Out Method Object + Sensing Variables to carve safe seams without manual copy-paste bugs (WELC Ch. 22 & 25).', 'Aplique Break Out Method Object + Sensing Variables para abrir seams seguros sem erros manuais (WELC Caps. 22 e 25).'),
        ],
        links: [
          { label: 'WELC Ch. 6 & 22', href: `${pfx}/books/legacy-code` },
          { label: 'PRAG Refactoring', href: `${pfx}/books/pragmatic-programmer` },
        ],
      },
    };

    const select = legPanel.querySelector('select');
    const outEl = legPanel.querySelector('[data-legacy-out]');
    const renderLeg = () => {
      const sc = scenarios[select.value] || scenarios['god-class'];
      if (outEl) {
        outEl.innerHTML = `
          <h3 style="color:#fff;margin-bottom:10px">${sc.title}</h3>
          <ol style="margin:0 0 14px;padding-left:20px;color:#cbd5e1;font-size:14px;line-height:1.55">
            ${sc.steps.map(s => `<li style="margin-bottom:8px">${s}</li>`).join('')}
          </ol>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            ${sc.links.map(l => `<a class="btn btn-sm btn-primary" href="${l.href}">${l.label} →</a>`).join('')}
          </div>
        `;
      }
    };
    select?.addEventListener('change', renderLeg);
    renderLeg();
  }
})();
