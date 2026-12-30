# Software Engineering Brain (`SE·BRAIN`)

Bilingual (**English + Brazilian Portuguese**) Software Engineering Knowledge Brain built from Day 0 for **both humans and LLMs**.

Distilled chapter-by-chapter, section-by-section, and diagram-by-diagram from **6 foundational software engineering books** (**3,052 source pages**):

| Code | Book | Authors | Chapters | Sections | Inspected Diagrams | Tables | Agent Skills |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| **FSA2** | *Fundamentals of Software Architecture (2nd Ed.)* | Mark Richards & Neal Ford (2025) | 27 | 76 | 28 | 16 | 10 |
| **SAHP** | *Software Architecture: The Hard Parts* | Ford, Richards, Sadalage & Dehghani (2021) | 15 | 62 | 20 | 13 | 10 |
| **AIE** | *AI Engineering* | Chip Huyen (2025) | 10 | 36 | 26 | 10 | 10 |
| **APOSD** | *A Philosophy of Software Design (2nd Ed.)* | John K. Ousterhout (2021) | 22 | 76 | 15 | 10 | 8 |
| **PRAG** | *The Pragmatic Programmer (20th Anniversary Ed.)* | David Thomas & Andrew Hunt (2019) | 9 (53 Topics + Postface) | 54 | 18 | 9 | 9 |
| **WELC** | *Working Effectively with Legacy Code* | Michael C. Feathers (2004) | 25 (24 DBTs) | 67 | 19 | 9 | 9 |
| **Total** | **6 Foundational Books (3,052 pages)** | — | **108** | **371** | **126** | **67** | **56** |

## What's Inside

- **Interactive Bilingual Web Workbench (`public/` EN + `public/pt/` PT-BR):**
  - **Live Brain Topology** connecting all 6 books and engineering pillars on the home hub (`/`, `/pt/`).
  - **6 HyperFrames Animated Concept Explainers** (`hyperframes/` → `public/media/explainers/*.mp4` + posters):
    1. `architecture-styles` — Layered vs. Modular Monolith vs. Event-Driven vs. Microservices + Fitness Functions
    2. `architecture-quanta` — Monolith Decomposition into Architecture Quanta & Async Sagas
    3. `ai-engineering-stack` — 5-Step Progressive Production AI Architecture & Continuous Eval Loop
    4. `deep-modules` — Shallow vs. Deep Modules & Tactical vs. Strategic Investment Curve
    5. `pragmatic-pipelines` — Tracer Bullets & Transforming Programming Pipelines
    6. `legacy-seams` — The Seam Model & 5-Step Legacy Code Change Algorithm
  - **6 Deep-Dive 3-Column Book Readers** (`/books/<slug>`, `/pt/books/<slug>`): sticky filterable chapter TOC with scrollspy, Human vs. LLM pedagogy tabs, every section mapped with takeaways, theory, principles, visually inspected PDF diagrams with ASCII schematics, worked practical code examples, trade-offs, comparison tables, anti-patterns, and cross-book links.
  - **Principles & Concept Graph** (`/concepts`, `/pt/concepts`): all **56 enduring principles** filterable by pillar and linked to exact source chapters.
  - **56 Installable Agent Skills & Pack Builder** (`/skills`, `/skills/<name>`): `agentskills.io`-compliant `SKILL.md` + `references/chapter.md` with 6 curated 1-command role presets.
  - **Interactive Engineering Decision Workbench** (`/workbench`): live Architecture Characteristics Radar (FSA2 + SAHP), AI Adaptation Stack Picker (AIE), and Legacy & Complexity Rescue Triage (WELC + APOSD + PRAG).
  - **Global `⌘K` / `Ctrl+K` Command Palette** searching all books, chapters, principles, concepts, and skills (`Shift+Enter` on a skill copies its raw `SKILL.md` directly).

- **LLM-Native Endpoints from Day 0:**
  - `/llms.txt` — concise LLM index
  - `/llms-full.txt` — full English structured corpus across all 6 books and 56 skills
  - `/books/<slug>.md` & `/pt/books/<slug>.md` — clean Markdown mirror for every book
  - `/concepts.md` & `/pt/concepts.md` — all enduring principles in Markdown
  - `/skills/manifest.json` + `/skills/<name>/SKILL.md` + `/skills/<name>/references/chapter.md`
  - `/search-index.json` & `/knowledge/brain.json`

## Architecture & Commands

Zero runtime npm dependencies (requires Node.js `>= 20.11`).

```bash
# Validate all structured book knowledge JSONs against knowledge/SCHEMA.md
npm run validate

# Build EN (public/) + PT-BR (public/pt/) HTML, Markdown mirrors, llms.txt & Agent Skills
npm run build

# Run full build, schema, bilingual purity, link integrity, and agentskills.io tests (7,008 assertions)
npm test

# Serve locally at http://127.0.0.1:8795
npm run serve

# Re-render HyperFrames animated concept explainers (requires HyperFrames CLI + FFmpeg)
node scripts/render-explainers.mjs
```

## Project Structure

| Path | Purpose |
| --- | --- |
| `knowledge/SCHEMA.md` | Canonical bilingual knowledge schema specification |
| `knowledge/books/<slug>.json` | Validated bilingual knowledge extraction for each book (plus modular `part-*.json` sources) |
| `hyperframes/<slug>/` | Editable HyperFrames HTML/GSAP animated concept explainer compositions |
| `docs/DESIGN-SPEC.md` | Refero + Refcat research summary, reference lock, and design decision ledger |
| `src/` | Zero-dependency site builder, LLM/Markdown/Skill exporters, SVG diagrams, styles, and interactive workbench |
| `scripts/` | Local PDF text/figure extraction, modular merger, validator, and HyperFrames batch renderer |
| `test/` | Automated assertions (`run-all.mjs`), static HTTP server (`server.mjs`), and headless browser QA (`browser-qa.mjs`) |
| `public/` | Built static site, Markdown mirrors, Agent Skills, and rendered MP4 explainers |
| `sources/` | Local gitignored vault for original PDFs and raw extracted page dumps |

## License

Original synthesized notes, structured schemas, SVG diagrams, HyperFrames explainers, Agent Skills, and source code are MIT licensed. Original book PDFs remain strictly local (gitignored) and belong to their respective authors and publishers.
