# Software Engineering Brain — Visual Design Specification & Reference Lock

> Grounded in live **Refero MCP** + **Refcat MCP** research before implementation.

## 1. Research Summary

### Refero Styles Reviewed
1. **Next.js — outlined engineering confidence** (`97790a14-9efe-4406-bc44-a0ccc3e61d7a`) — Light off-white `#fafafa` canvas, crisp `1px` `#e6e6e6` structural outlines, tight neo-grotesk display tracking (`-0.04em`), electric cobalt `#0057ff` reserved strictly for actions & focal signals, diagrammatic 5:4 technical artifacts, command capsules.
2. **Firecrawl — embers on graph paper** (`65cb9c89-e617-4393-b0e0-e473c907b4d0`) — Technical workbench on continuous light ruled grid (`#f9f9f9`, `1px` `#ededed` rails), monospaced equipment chapter markers (`[01 / 15] · MODULE`), compact square-ish `8px–10px` controls, warm heat accent `#fa5d19` used strictly as signal heat rather than wallpaper.
3. **LocalCan — a ruled digital workbench** (`2061b03f-4d5e-4805-93c0-b40f9d2d7456`) — Continuous outer frame with `1px` vertical rails, dark technical demonstration stages (`#0f172a` / `#171717`) reserved specifically for live animated diagrams & videos, keyboard-cap shortcut badges (`⌘K`).
4. **V–A–C — a wired cultural index** (`f8a0de9f-438a-442f-b7d4-5e48e977be96`) — Diagrammatic connective wiring linking concepts & sections across whitespace, unboxed catalogue structure, stark typographic clarity.

### Concrete Screens Reviewed (Refero + Refcat)
- **Refero — Factory Docs** (`cbccf094-418c-45ec-850a-4d46d960676f`, `docs.factory.ai`): 3-column reader layout (`240px` left chapter tree + `~760px` central reading pane with `"Copy page"` Markdown action right next to H1 + `260px` right contextual rail for connections/skills), centered top `Search... ⌘K` trigger, light/dark toggle.
- **Refcat — Twilio Knowledge Base Article** (`imp-web-twilio__unknown__saaspages-twilio-knowledge-base-article__saaspages-twilio-knowledge-base-article-s0`, captured `2026-10-11`): Clean light reading canvas (`#ffffff` 70%), high-contrast dark syntax blocks inside prose (`#0c112b`), breadcrumb trail above H1, compact right-hand related articles list.
- **Refcat — Atlassian Knowledge Base** (`imp-web-atlassian__unknown__saaspages-atlassian-knowledge-base__saaspages-atlassian-knowledge-base-s0`, captured `2026-10-11`): Crisp cobalt `#0052cc` brand navigation anchor, clean search-first hub, 2-column browse-by-pillar + high-signal curated list without bloated card grids.
- **Refcat — Stripe Knowledge Base** (`eb1841ea-0570-46eb-941f-a8e5299355b9__440663ee-4753-46d5-9e1f-da18626239df__saaspages-stripe-knowledge-base__saaspages-stripe-knowledge-base-s0`, captured `2025-01-29`): Ultra-clean `#ffffff` / `#f8fafb` reading hierarchy, restrained `#d7d8da` dividers, dense scannable index.

## 2. Reference Lock

- **Primary foundation:** Next.js + Firecrawl ruled technical workbench (light-first continuous `#f8f9fa` canvas, visible `1px` architectural hairlines, tight grotesk display headings, monospaced equipment indices, crisp dark technical stages strictly for diagrams, code, and HyperFrames video explainers).
- **Preserve:**
  1. Light-first technical clarity (`#f8f9fa` canvas, `#ffffff` interactive controls & focused reading sheets, `#e2e5e9` `1px` structural grid rules) with full accessible dark mode toggle.
  2. Sharp typographic hierarchy: `Space Grotesk` / `Inter` display & UI sans paired with `JetBrains Mono` technical indices, chapter markers (`[04 / 15]`), code snippets, and `⌘K` keycaps.
  3. Strict token roles: Cobalt `#0052cc` ONLY for primary actions, active nav/chapter states, and primary diagram signal flows; Signal Heat `#d9480f` ONLY for architectural trade-offs, red flags, and anti-pattern callouts. Zero indigo/violet anywhere.
  4. Contiguous ruled sections, structured tables, and open typographic columns instead of generic rounded card grids.
  5. Every big idea has real visual proof: live animated interactive SVG diagrams + 6 **HyperFrames** rendered concept explainer videos (`public/media/explainers/*.mp4`) + interactive Decision Workbench.
- **Borrow only:**
  1. From Factory Docs: sticky 3-column reader layout with instant `"Copy .md"` + `"SKILL.md"` buttons right beside the chapter/book header.
  2. From LocalCan & Twilio: dark high-contrast technical stages (`#0f172a`) exclusively housing code blocks, ASCII/SVG blueprints, and HyperFrames explainer stages.
- **Reject (Anti-AI-Slop):**
  - NO indigo/violet (`#6366f1`, `#7c3aed`, `#8b5cf6`).
  - NO generic rounded card soup with drop shadows on non-interactive text.
  - NO decorative left accent stripes on cards.
  - NO emojis as UI icons (crisp 1.5px stroke SVG icons only).
  - NO decorative one-word serif/italic color swaps in headlines.
  - NO fade-up-everything scroll bloat or opacity-0 traps (pages render 100% readable with JS disabled and respect `prefers-reduced-motion`).

## 3. Decision Ledger

| Decision | Source | Source Rule / Role | Why |
|---|---|---|---|
| Light `#f8f9fa` canvas + `1px` `#e2e5e9` grid rails | Next.js + Firecrawl styles | Workbench level-0 ground & shared dividing rules | Signals a serious daily engineering instrument, reduces fatigue across 108 chapters |
| Cobalt `#0052cc` primary + Rust `#d9480f` warning heat | Next.js (`#0057ff`), Atlassian (`#0052cc`), Firecrawl (`#fa5d19`) | Cobalt = CTA & active nav; Rust = trade-offs, red flags & warnings | High contrast (>4.5:1), domain-authentic blueprint + signal-heat semantics, zero AI indigo |
| `Space Grotesk` + `Inter` + `JetBrains Mono` | Firecrawl + Factory Docs + Refcat type guidance | Display tight tracking `-0.03em`; body `15.5px/1.6`; mono for indices, code, CLI, `⌘K` | Clear 4-step typographic ladder separating headings, prose, metadata, and code |
| 3-column book reader with top `"Copy .md"` action | Factory Docs (`cbccf094`) + Twilio KB | Left sticky TOC `240px`, center prose `≤760px`, right connections/skills `260px` | Fast chapter traversal for humans + 1-click Markdown/Skill extraction for LLMs |
| Dark `#0f172a` stages for diagrams & HyperFrames videos | LocalCan (`#171717` demo stages) + Twilio dark code blocks | Dark stage reserved strictly for visual proof, code, and video explainers | Makes animated SVG paths, data packets, and HyperFrames scenes pop with precision |
| Motion spec (`120–240ms` UI, CSS `linear()` spring, SVG path flow, 6 HyperFrames explainers) | Refcat `motion` + `interactive` + HyperFrames skill | Every movement explains a concept ("it moves so the user sees...") + `prefers-reduced-motion` | Illustrates distributed flows, complexity curves, seams, and AI pipelines visually |

## 4. Six HyperFrames Animated Concept Explainers (`hyperframes/`)

Each explainer is an editable HyperFrames HTML/GSAP timeline composition (`1280×720`, `30fps`, `12s`, verified via `hyperframes check --json` and rendered via FFmpeg to `public/media/explainers/*.mp4` + crisp poster PNG):

1. `deep-modules` (*A Philosophy of Software Design*): Animates Shallow vs. Deep Module rectangles (interface width vs. hidden implementation depth) and the Tactical Tornado vs. Strategic Investment productivity crossover curve.
2. `architecture-quanta` (*Software Architecture: The Hard Parts*): Animates a coupled monolith decomposing into independent Architecture Quanta, contrasting Synchronous vs. Asynchronous Saga compensation flows.
3. `ai-engineering-stack` (*AI Engineering*): Animates a user query flowing through the 5-step Production AI Architecture (Context/RAG → Input Guardrail → Model Router → Semantic Cache → Output Guardrail → Eval/Feedback Loop).
4. `architecture-styles` (*Fundamentals of Software Architecture 2e*): Animates the partitioning shift from Technical Layers to Modular Monolith → Event-Driven → Microservices with live Architecture Characteristics radar gauges & Fitness Functions.
5. `legacy-seams` (*Working Effectively with Legacy Code*): Animates the 5-step Legacy Code Change Algorithm — locating a Seam, inserting a Fake via Enabling Point, locking behavior with Characterization Tests, then safely refactoring.
6. `pragmatic-pipelines` (*The Pragmatic Programmer*): Animates Tracer Bullets cutting end-to-end through all layers vs. throwaway Prototypes, plus a Transforming Programming data pipeline eliminating mutable shared state.

## 5. 2026 Field Reports (`/articles` Hub & `/articles/<slug>` Reader)

Grounded in live **Refero MCP** research (Cohere Research Blog `2155a8a7-355f-4faa-a913-6fc13fa22520`, Factory Technical Article `454fe1f9-6fde-4bc7-a0d1-da61ad7553fe`) and aligned strictly with the locked Next.js + Firecrawl ruled workbench tokens above:

| Decision | Source | Source Rule / Role | Why |
|---|---|---|---|
| `/articles` Hub: ruled 5-track filter bar + structured table/index rows with status badges (`Verified 10/10` / `Queued`) | Cohere Blog (`2155a8a7`) + Atlassian/Stripe KB (Refcat) | Light `#f8f9fa` canvas, `1px` `#e2e5e9` rules, Cobalt `#0052cc` links/active filter, Rust `#d9480f` stance warnings | Lets engineers scan all 50 primary 2026 field reports by track, org, or problem symptom without card soup |
| `/articles/<slug>` Reader: 3-column workbench (`240px` section TOC + `≤760px` central reading sheet + `260px` right rail for Provenance, Verification Score, Book Bridges & Skills) | Factory Article (`454fe1f9`) + Twilio KB (Refcat) | Preserve Factory's top `"Copy .md"` + `"Download .md"` actions next to H1 and `#0f172a` dark stages for ASCII/SVG diagrams and code | Keeps reading progression from short plain idea -> full theory -> provenance separation -> worked example -> trade-offs effortless |
| Explicit Provenance Band (`Author Says` / `Inferred` / `Created Example`) | User Step 3 requirement + ruled workbench spec | Subtle `1px` hairline split columns using neutral/cobalt/amber badges (zero decorative left stripes) | Makes it impossible to confuse primary-source numbers with inferred guidance or synthesized examples |
| Book Page `"2026 Field Evidence & Updates"` strip | User Step 6 requirement | Rendered visibly apart from original book prose with primary link, date, and stance badge (`Confirms` / `Updates` / `Contradicts`) | Keeps classic books timeless while surfacing dated 2026 evidence directly where readers need it |

## 6. Deep Learning with Python (3e) Modular Reader & Optimization–Generalization Simulator

Grounded in live **Refero MCP** research (Weights & Biases ML Experiment Dashboard `9f673be2-4c84-4658-80ef-0c6c8413a4a0` & Parallel Loss Inspector `bc15ca45-76df-4b01-b383-18c10d2a0971`, plus Factory Docs `cbccf094`) and aligned strictly with the locked Next.js + Firecrawl ruled workbench tokens (`#f8f9fa` / `#ffffff` / `#e2e5e9`, Cobalt `#0052cc`, Signal Heat `#d9480f`, Dark Stage `#0f172a`):

| Decision | Source | Source Rule / Role | Why |
|---|---|---|---|
| Dedicated Book Overview (`/books/deep-learning-python-3e`) + Pilot Deep Chapter Reader (`/books/deep-learning-python-3e/ch05-fundamentals-of-ml`) | Factory Docs 3-column reader + Atlassian KB | Overview holds thesis, learning path & 19-chapter ledger map; Chapter page holds full progressive depth (Plain Idea → Interactive Simulator → HyperFrames → 17 Sections → 22 SVGs → 2025–2026 Updates) | Prevents overwhelming readers on 19-chapter deep extractions while preserving 100% URL compatibility with all 6 existing books |
| Interactive Optimization vs. Generalization Simulator (Capacity, L2/AdamW, Dropout, Noise Channels sliders → live SVG train/val loss curves) | Weights & Biases (`9f673be2`) + LocalCan dark stage (`#0f172a`) | 2-column ruled workbench: left keyboard-accessible range sliders + presets; right dark `#0f172a` SVG curve plot with live optimal-stop marker & regime readout (`Underfit` / `Robust Fit` / `Overfit`) | Lets engineers feel Chollet's core trade-off directly via real mathematical curve dynamics, respecting `prefers-reduced-motion` |
| Embedded Original Dark-Blueprint SVGs (`fig-5-01.svg`..`fig-5-22.svg`) paired with collapsible copyable ASCII | LocalCan dark technical stage + existing `.diagram-stage` | Responsive `width:100%; height:auto` SVG inside `#0f172a` stage bar + `What it shows / How to read / Key insight` metadata + 1-click Copy ASCII | Delivers zero-copyright-risk visual clarity for humans alongside copyable text schematics for LLMs |
| Unified Cross-Book Agreements, Disagreements & Contexts section on `/concepts` | Stripe/Atlassian ruled table clarity | Structured 3-band ruled rows (`Where Authors Agree`, `Where Authors Disagree`, `When Each Author Is Right`) with exact book/chapter/page citations | Resolves apparent contradictions (e.g., Chollet's Overfit-First vs. Ousterhout's Strategic Simplicity) by explicit engineering context |

