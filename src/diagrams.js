// Bespoke architectural SVG book covers, live interactive Hero Brain Topology,
// and animated SVG concept plates (all crisp dark blueprint geometry, zero clipart).

export function renderBookCover(bookId) {
  const covers = {
    'fundamentos-arq': `<svg viewBox="0 0 180 240" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="180" height="240" fill="#0f172a"/>
      <path d="M0 40h180M0 80h180M0 120h180M0 160h180M0 200h180M45 0v240M90 0v240M135 0v240" stroke="#1e293b" stroke-width="1"/>
      <rect x="20" y="22" width="52" height="18" rx="3" fill="#0052cc"/>
      <text x="46" y="34" fill="#ffffff" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700" text-anchor="middle">FSA 2E</text>
      <!-- Radar Polygon representing Architecture Characteristics -->
      <polygon points="90,56 142,84 134,136 90,158 46,136 38,84" stroke="#334155" stroke-width="1.2" fill="none"/>
      <polygon points="90,72 126,92 120,126 90,142 60,126 54,92" stroke="#334155" stroke-width="1" fill="none"/>
      <polygon points="90,62 136,88 124,130 90,148 56,118 52,86" fill="rgba(59,130,246,0.22)" stroke="#60a5fa" stroke-width="2"/>
      <circle cx="90" cy="62" r="3.5" fill="#34d399"/>
      <circle cx="136" cy="88" r="3.5" fill="#60a5fa"/>
      <circle cx="124" cy="130" r="3.5" fill="#fb923c"/>
      <circle cx="90" cy="148" r="3.5" fill="#60a5fa"/>
      <!-- Modular slices -->
      <rect x="24" y="178" width="38" height="36" rx="4" fill="#172554" stroke="#60a5fa" stroke-width="1.4"/>
      <rect x="71" y="178" width="38" height="36" rx="4" fill="#064e3b" stroke="#34d399" stroke-width="1.4"/>
      <rect x="118" y="178" width="38" height="36" rx="4" fill="#172554" stroke="#60a5fa" stroke-width="1.4"/>
    </svg>`,

    'arch-hard-parts': `<svg viewBox="0 0 180 240" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="180" height="240" fill="#0f172a"/>
      <path d="M0 40h180M0 80h180M0 120h180M0 160h180M0 200h180M45 0v240M90 0v240M135 0v240" stroke="#1e293b" stroke-width="1"/>
      <rect x="20" y="22" width="52" height="18" rx="3" fill="#0f766e"/>
      <text x="46" y="34" fill="#ffffff" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700" text-anchor="middle">SAHP</text>
      <!-- Monolith splitting into 3 independent quanta -->
      <rect x="24" y="56" width="132" height="34" rx="5" fill="#1e293b" stroke="#fb923c" stroke-width="1.5" stroke-dasharray="4 3"/>
      <path d="M90 90v18M44 108h92M44 108v16M90 108v16M136 108v16" stroke="#60a5fa" stroke-width="1.6"/>
      <rect x="20" y="124" width="44" height="54" rx="5" fill="#0f2942" stroke="#34d399" stroke-width="1.6"/>
      <rect x="68" y="124" width="44" height="54" rx="5" fill="#0f2942" stroke="#34d399" stroke-width="1.6"/>
      <rect x="116" y="124" width="44" height="54" rx="5" fill="#0f2942" stroke="#34d399" stroke-width="1.6"/>
      <ellipse cx="42" cy="164" rx="13" ry="6" fill="#064e3b" stroke="#34d399"/>
      <ellipse cx="90" cy="164" rx="13" ry="6" fill="#064e3b" stroke="#34d399"/>
      <ellipse cx="138" cy="164" rx="13" ry="6" fill="#064e3b" stroke="#34d399"/>
      <!-- Saga compensation arc -->
      <path d="M42 192 H138" stroke="#34d399" stroke-width="2"/>
      <path d="M138 206 H42" stroke="#fb923c" stroke-width="2" stroke-dasharray="4 3"/>
    </svg>`,

    'ai-engineering': `<svg viewBox="0 0 180 240" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="180" height="240" fill="#0f172a"/>
      <path d="M0 40h180M0 80h180M0 120h180M0 160h180M0 200h180M45 0v240M90 0v240M135 0v240" stroke="#1e293b" stroke-width="1"/>
      <rect x="20" y="22" width="44" height="18" rx="3" fill="#2563eb"/>
      <text x="42" y="34" fill="#ffffff" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700" text-anchor="middle">AIE</text>
      <!-- 3-Layer AI Stack + Eval Loop -->
      <rect x="26" y="58" width="128" height="30" rx="5" fill="#172554" stroke="#60a5fa" stroke-width="1.6"/>
      <text x="90" y="77" fill="#bfdbfe" font-family="JetBrains Mono,monospace" font-size="9.5" text-anchor="middle">APPLICATION / RAG</text>
      <rect x="26" y="98" width="128" height="30" rx="5" fill="#0f2942" stroke="#34d399" stroke-width="1.6"/>
      <text x="90" y="117" fill="#a7f3d0" font-family="JetBrains Mono,monospace" font-size="9.5" text-anchor="middle">MODEL / FINETUNE</text>
      <rect x="26" y="138" width="128" height="30" rx="5" fill="#1e293b" stroke="#94a3b8" stroke-width="1.4"/>
      <text x="90" y="157" fill="#cbd5e1" font-family="JetBrains Mono,monospace" font-size="9.5" text-anchor="middle">INFRA / INFERENCE</text>
      <!-- Continuous Eval Loop -->
      <path d="M154 73 H166 V196 H14 V73 H26" stroke="#fb923c" stroke-width="1.8" stroke-dasharray="5 3"/>
      <rect x="46" y="186" width="88" height="22" rx="4" fill="#7c2d12" stroke="#fb923c" stroke-width="1.4"/>
      <text x="90" y="201" fill="#fed7aa" font-family="JetBrains Mono,monospace" font-size="9.5" text-anchor="middle">EVAL LOOP</text>
    </svg>`,

    'philosophy-design': `<svg viewBox="0 0 180 240" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="180" height="240" fill="#0f172a"/>
      <path d="M0 40h180M0 80h180M0 120h180M0 160h180M0 200h180M45 0v240M90 0v240M135 0v240" stroke="#1e293b" stroke-width="1"/>
      <rect x="20" y="22" width="58" height="18" rx="3" fill="#b45309"/>
      <text x="49" y="34" fill="#ffffff" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700" text-anchor="middle">APOSD</text>
      <!-- Shallow vs Deep Module geometric contrast -->
      <rect x="20" y="64" width="66" height="16" rx="3" fill="#7c2d12" stroke="#fb923c" stroke-width="1.5"/>
      <rect x="20" y="80" width="66" height="30" rx="3" fill="#1e293b" stroke="#fb923c" stroke-dasharray="3 3"/>
      <rect x="116" y="64" width="32" height="16" rx="3" fill="#064e3b" stroke="#34d399" stroke-width="1.5"/>
      <rect x="100" y="80" width="64" height="82" rx="4" fill="#0f2942" stroke="#34d399" stroke-width="1.8"/>
      <!-- Crossover curves -->
      <path d="M22 212 C56 178, 98 182, 158 180" stroke="#fb923c" stroke-width="2" fill="none"/>
      <path d="M22 212 C62 204, 102 184, 158 152" stroke="#34d399" stroke-width="2.2" fill="none"/>
      <circle cx="94" cy="182" r="4" fill="#60a5fa"/>
    </svg>`,

    'pragmatic-programmer': `<svg viewBox="0 0 180 240" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="180" height="240" fill="#0f172a"/>
      <path d="M0 40h180M0 80h180M0 120h180M0 160h180M0 200h180M45 0v240M90 0v240M135 0v240" stroke="#1e293b" stroke-width="1"/>
      <rect x="20" y="22" width="52" height="18" rx="3" fill="#059669"/>
      <text x="46" y="34" fill="#ffffff" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700" text-anchor="middle">PRAG</text>
      <!-- Tracer Bullet cutting through 4 layers -->
      <rect x="22" y="64" width="28" height="62" rx="4" fill="#1e293b" stroke="#475569"/>
      <rect x="58" y="64" width="28" height="62" rx="4" fill="#1e293b" stroke="#475569"/>
      <rect x="94" y="64" width="28" height="62" rx="4" fill="#1e293b" stroke="#475569"/>
      <rect x="130" y="64" width="28" height="62" rx="4" fill="#1e293b" stroke="#475569"/>
      <path d="M16 95 H164" stroke="#34d399" stroke-width="4" stroke-linecap="round"/>
      <!-- Pipeline nodes -->
      <circle cx="36" cy="176" r="14" fill="#172554" stroke="#60a5fa" stroke-width="1.8"/>
      <circle cx="90" cy="176" r="14" fill="#064e3b" stroke="#34d399" stroke-width="1.8"/>
      <circle cx="144" cy="176" r="14" fill="#172554" stroke="#60a5fa" stroke-width="1.8"/>
      <path d="M50 176 H76 M104 176 H130" stroke="#60a5fa" stroke-width="2"/>
    </svg>`,

    'legacy-code': `<svg viewBox="0 0 180 240" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="180" height="240" fill="#0f172a"/>
      <path d="M0 40h180M0 80h180M0 120h180M0 160h180M0 200h180M45 0v240M90 0v240M135 0v240" stroke="#1e293b" stroke-width="1"/>
      <rect x="20" y="22" width="52" height="18" rx="3" fill="#c2410c"/>
      <text x="46" y="34" fill="#ffffff" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700" text-anchor="middle">WELC</text>
      <!-- Seam cutting hard coupling into Characterization Test Shield -->
      <rect x="20" y="66" width="54" height="72" rx="6" fill="#1e293b" stroke="#fb923c" stroke-width="1.8"/>
      <line x1="90" y1="54" x2="90" y2="152" stroke="#60a5fa" stroke-width="2.5" stroke-dasharray="6 4"/>
      <rect x="106" y="66" width="54" height="72" rx="6" fill="#052e2b" stroke="#34d399" stroke-width="1.8"/>
      <path d="M74 102 H106" stroke="#34d399" stroke-width="2.2"/>
      <!-- Shield bar -->
      <rect x="26" y="172" width="128" height="36" rx="6" fill="#064e3b" stroke="#34d399" stroke-width="1.6"/>
      <text x="90" y="194" fill="#a7f3d0" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700" text-anchor="middle">SEAM + TESTS</text>
    </svg>`,

    'deep-learning-python-3e': `<svg viewBox="0 0 180 240" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="180" height="240" fill="#0f172a"/>
      <path d="M0 40h180M0 80h180M0 120h180M0 160h180M0 200h180M45 0v240M90 0v240M135 0v240" stroke="#1e293b" stroke-width="1"/>
      <rect x="20" y="22" width="60" height="18" rx="3" fill="#0052cc"/>
      <text x="50" y="34" fill="#ffffff" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700" text-anchor="middle">DLWP3</text>
      <!-- Latent manifold wave + dense samples -->
      <path d="M22 118 C46 66, 78 68, 92 98 C106 128, 134 114, 158 68" stroke="#34d399" stroke-width="2.4" fill="none"/>
      <circle cx="34" cy="96" r="3.2" fill="#34d399"/>
      <circle cx="64" cy="74" r="3.2" fill="#34d399"/>
      <circle cx="92" cy="98" r="3.8" fill="#fbbf24"/>
      <circle cx="122" cy="112" r="3.2" fill="#34d399"/>
      <circle cx="150" cy="80" r="3.2" fill="#34d399"/>
      <!-- Optimization vs Generalization U-curve -->
      <path d="M24 148 C46 184, 72 200, 158 208" stroke="#60a5fa" stroke-width="2" stroke-dasharray="3 3" fill="none"/>
      <path d="M24 144 C48 184, 74 198, 92 196 C116 194, 138 172, 158 148" stroke="#fb923c" stroke-width="2.2" fill="none"/>
      <line x1="92" y1="142" x2="92" y2="212" stroke="#34d399" stroke-width="1.3" stroke-dasharray="3 3"/>
      <text x="90" y="226" fill="#93c5fd" font-family="JetBrains Mono,monospace" font-size="8.5" text-anchor="middle">MANIFOLD · FIT · REG</text>
    </svg>`,
  };
  return covers[bookId] || covers['fundamentos-arq'];
}

export function renderHeroBrainTopology(lang) {
  const isPt = lang === 'pt';
  const nodes = [
    { id: 'fundamentos-arq', code: 'FSA2', x: 32, y: 24, w: 158, h: 64, label: isPt ? 'Fundamentos Arq.' : 'Arch Foundations', sub: isPt ? 'Estilos & Fitness' : 'Styles & Fitness' },
    { id: 'arch-hard-parts', code: 'SAHP', x: 390, y: 24, w: 158, h: 64, label: isPt ? 'Hard Parts' : 'The Hard Parts', sub: isPt ? 'Quanta & Sagas' : 'Quanta & Sagas' },
    { id: 'philosophy-design', code: 'APOSD', x: 32, y: 232, w: 158, h: 64, label: isPt ? 'Filosofia Design' : 'Software Design', sub: isPt ? 'Módulos Profundos' : 'Deep Modules' },
    { id: 'pragmatic-programmer', code: 'PRAG', x: 211, y: 248, w: 158, h: 64, label: isPt ? 'Pragmático' : 'Pragmatic Craft', sub: isPt ? 'ETC & Pipelines' : 'ETC & Pipelines' },
    { id: 'legacy-code', code: 'WELC', x: 390, y: 232, w: 158, h: 64, label: isPt ? 'Código Legado' : 'Legacy Code', sub: isPt ? 'Seams & Testes' : 'Seams & Safety' },
    { id: 'ai-engineering', code: 'AIE', x: 211, y: 126, w: 158, h: 68, label: isPt ? 'AI Engineering' : 'AI Engineering', sub: isPt ? 'Evals, RAG & Agentes' : 'Evals, RAG & Agents' },
  ];

  return `<svg viewBox="0 0 580 336" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${isPt ? 'Topologia interativa dos 6 livros de engenharia de software' : 'Interactive topology of all 6 software engineering books'}">
    <!-- Connecting architectural paths -->
    <path class="brain-edge" data-pair="fundamentos-arq arch-hard-parts" d="M 190 56 H 390"/>
    <path class="brain-pulse" pathLength="100" d="M 190 56 H 390"/>

    <path class="brain-edge" data-pair="fundamentos-arq ai-engineering" d="M 111 88 V 160 H 211"/>
    <path class="brain-edge" data-pair="arch-hard-parts ai-engineering" d="M 469 88 V 160 H 369"/>
    <path class="brain-pulse heat" pathLength="100" d="M 469 88 V 160 H 369"/>

    <path class="brain-edge" data-pair="philosophy-design fundamentos-arq" d="M 78 232 V 88"/>
    <path class="brain-edge" data-pair="philosophy-design pragmatic-programmer" d="M 190 270 H 211"/>
    <path class="brain-edge" data-pair="pragmatic-programmer legacy-code" d="M 369 270 H 390"/>
    <path class="brain-edge" data-pair="legacy-code arch-hard-parts" d="M 502 232 V 88"/>
    <path class="brain-edge" data-pair="ai-engineering pragmatic-programmer" d="M 290 194 V 248"/>
    <path class="brain-pulse" pathLength="100" d="M 290 194 V 248"/>

    ${nodes.map((n, i) => `
      <g class="brain-node${i === 0 ? ' is-active' : ''}" data-node="${n.id}" tabindex="0" role="button" aria-label="${n.code}: ${n.label}">
        <rect class="node-box" x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="8" fill="#162033" stroke="#334155" stroke-width="1.5"/>
        <text x="${n.x + 12}" y="${n.y + 21}" fill="${n.id === 'ai-engineering' ? '#38bdf8' : n.id === 'legacy-code' ? '#fb923c' : '#34d399'}" font-family="JetBrains Mono,monospace" font-size="10.5" font-weight="700">${n.code}</text>
        <text x="${n.x + 12}" y="${n.y + 40}" fill="#f8fafc" font-family="Space Grotesk,Inter,sans-serif" font-size="13.5" font-weight="600">${n.label}</text>
        <text x="${n.x + 12}" y="${n.y + 55}" fill="#94a3b8" font-family="JetBrains Mono,monospace" font-size="10">${n.sub}</text>
      </g>
    `).join('')}
  </svg>`;
}
