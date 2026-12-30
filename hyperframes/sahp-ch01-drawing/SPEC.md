# SPEC — Software Architecture: The Hard Parts · Capítulo 1 (Drawing Explainer Pilot)

## Format & Constraints
- Canvas: `1920 × 1080`, `30 fps`, 16:9 landscape.
- Duration: Voice-driven (`scene-01` .. `scene-07` exact ElevenLabs v4 audio duration + `0.65s` breath between scenes, `1.4s` closing hold on `scene-07`).
- Language: Brazilian Portuguese (`pt-BR`), tailored for Computer Science undergraduates.
- Voiceover: ElevenLabs `eleven_v4`, voice `Beto - Native Brazilian Specialist (PT-BR)` (`xNGAXaCH8MaasNuo7Hr7`), normalized to `-15 LUFS`, true peak `<= -1.0 dBTP`.
- Illustrations: 7 bespoke Nano Banana hand-drawn plates (`assets/art/scene-01.png` .. `scene-07.png`) strictly matched to Tadeu's 3 reference sketchnotes.

## Visual Tokens (Numeric, Fixed)
- Paper canvas: `#fdfcf8` (warm-white drafting sheet)
- Primary ink: `#18181b` (fineliner black)
- Secondary ink: `#475569` (graphite slate)
- Accent Teal (flow, arrows, underlines): `#0d9488`
- Accent Cobalt (architecture boxes, boundaries): `#2563eb`
- Accent Orange (trade-offs, warnings, cycles): `#ea580c`
- Marker Yellow highlight: `#fef08a` (60% alpha sweep)
- Marker Magenta shadow (Image #3 accent): `#e879f9`
- Typography:
  - Hand-lettered headers & labels: `'Patrick Hand'` (local `.woff2` in `assets/fonts/`), `>= 32px` labels, `52–62px` titles.
  - Code & technical tags (`ArchUnit`, `ADR`, `ss.*`): `'JetBrains Mono'` (bundled), `>= 28px`.
  - Captions: `'Inter'` 700 (bundled), `40–44px`, bottom `76px` inside 80% title-safe zone, warm-paper pill scrim `rgba(253, 252, 248, 0.92)` with subtle ink outline.
- Safe margins:
  - Action-safe: `96px` horizontal, `54px` vertical (`90%`).
  - Title-safe & key labels/captions: `192px` horizontal, `108px` vertical (`80%`).

## BANNED by Default
- Dark-mode neon grids, cyan glowing boxes, 3D glassmorphism, glossy stock icons.
- Generic 0.5s linear fade-in/fade-out on every element.
- Unreadable micro-text `< 28px` at 1080p.
- AI-garbled Portuguese text baked into raster illustrations (all Portuguese copy lives as crisp, editable HyperFrames DOM overlays + SVG pen paths).
- Empty frame at `t = 0.0s` (thumbnail must open immediately on Scene 1 drafting desk + hand-lettered title).
- Dead stretches `> 3.0s` without visible camera motion, SVG pen drawing, highlighter sweep, or callout progression.

## Shot Plan (7 Modular Sub-Compositions)
1. `scene-01` (Hook — No Best Practices): Warm drafting desk with CS notebook (QuickSort/tree) -> snowflake -> tipping trade-off scale. Camera sweeps left-to-right; teal underline + orange cross-out on "Boas Práticas" + sticky note "Menos pior de trade-offs".
2. `scene-02` (Data as Architecture): Cracked shared-DB monolith -> 3 bounded services with embedded DBs -> analytics stream. Blue dashed boundaries trace on beat; OLTP (orange) vs. OLAP (teal/magenta) sketchnote cards draw in.
3. `scene-03` (ADRs in Git): Open Markdown notebook + Git nodes + 3 stacked Image #3 marker-shadow cards (`Contexto`, `Decisão`, `Consequências`) lighting up sequentially with downward hand-drawn SVG arrows.
4. `scene-04` (Fitness Functions in CI): Left Fig. 1-1 cyclic triangle (orange warning burst) vs. Right Fig. 1-2 strict layers guarded by CI shield (`Controller -> Service -> Persistence`, `ArchUnit` + `JDepend` code note, Equifax 2017 contrast).
5. `scene-05` (Shared Vocabulary): Isometric 2×2 drafting map toured smoothly by camera across 4 quadrants: Coupling, Component vs. Service, Sync vs. Async, Orchestration vs. Choreography.
6. `scene-06` (Sysops Squad Saga): Overheating giant monolith factory over 1 overloaded DB + lost repair vans. 3 crisp stat cards punch in (`18 Componentes ss.*`, `24 Tabelas 3FN`, `Congela 5m–2h`).
7. `scene-07` (4 Keys Mental Map & Ch. 2 Hook): Bird's-eye drafting desk with CS student sketching 4-pillar compass; 4 keys connect via animated teal arrows; closing quote bar + Ch. 2 Quantum Arquitetural teaser.
