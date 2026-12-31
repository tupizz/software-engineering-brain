# Software Engineering Brain — Canonical Knowledge Schema (v1)

Every book in `knowledge/books/<slug>.json` is a single, self-contained, bilingual (`en` + `pt`) structured knowledge artifact designed to be:
1. **Human-first**: clear theory, real practical examples, inspected book diagrams, trade-off tables, and big-picture connections.
2. **LLM-native**: deterministic structure, exact source citations (chapter + pages + figure refs), search keywords/symptoms, and `agentskills.io`-compliant Agent Skills.
3. **100% Bilingual from Day 0**: every prose field is `{ "en": "...", "pt": "..." }` (Brazilian Portuguese, natural technical pt-BR, never robotic literal translation).

## Valid Book Slugs & Codes
| Slug | Code | Pillar | Book |
|---|---|---|---|
| `fundamentos-arq` | `FSA2` | `architecture` | Fundamentals of Software Architecture, 2nd Ed. (Mark Richards & Neal Ford) |
| `arch-hard-parts` | `SAHP` | `architecture` | Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod Sadalage, Zhamak Dehghani) |
| `ai-engineering` | `AIE` | `ai-engineering` | AI Engineering: Building Applications with Foundation Models (Chip Huyen) |
| `philosophy-design` | `APOSD` | `design-craft` | A Philosophy of Software Design, 2nd Ed. (John Ousterhout) |
| `pragmatic-programmer` | `PRAG` | `design-craft` | The Pragmatic Programmer, 20th Anniversary Ed. (David Thomas & Andrew Hunt) |
| `legacy-code` | `WELC` | `legacy-evolution` | Working Effectively with Legacy Code (Michael C. Feathers) |

## Valid Skill Domains
- `architecture-foundations` (Architecture styles, characteristics, fitness functions, team & decision craft)
- `distributed-systems` (Decomposing monoliths, service granularity, distributed data, sagas, contracts)
- `ai-engineering` (Foundation models, evaluation, prompting, RAG, agents, fine-tuning, inference & UX)
- `software-design` (Complexity management, deep modules, information hiding, abstractions, comments, naming)
- `pragmatic-craft` (Orthogonality, tracer bullets, design by contract, concurrency, decoupling, automation)
- `legacy-evolution` (Seams, characterization tests, dependency breaking, safe refactoring in production)

## JSON Schema (`knowledge/books/<slug>.json`)

```json
{
  "schemaVersion": "1.0.0",
  "book": {
    "id": "philosophy-design",
    "code": "APOSD",
    "pillar": "design-craft",
    "title": { "en": "...", "pt": "..." },
    "subtitle": { "en": "...", "pt": "..." },
    "authors": ["John K. Ousterhout"],
    "publisher": "Yaknyam Press",
    "year": 2021,
    "edition": { "en": "2nd Edition (2021 · 21 chapters)", "pt": "2ª Edição (2021 · 21 capítulos)" },
    "totalPages": 200,
    "accentColor": "#2563eb",
    "thesis": { "en": "3-5 sentence core thesis of the entire book...", "pt": "..." },
    "structureOverview": { "en": "How the parts/chapters progress logically...", "pt": "..." },
    "howToExplain": {
      "forHumans": { "en": "Best mental model & teaching sequence for engineers...", "pt": "..." },
      "forLLMs": { "en": "How an AI coding/architecture agent should operationalize this book...", "pt": "..." }
    },
    "parts": [
      {
        "id": "part-1",
        "num": "I",
        "title": { "en": "...", "pt": "..." },
        "summary": { "en": "...", "pt": "..." }
      }
    ],
    "corePrinciples": [
      {
        "id": "deep-modules",
        "name": { "en": "...", "pt": "..." },
        "statement": { "en": "...", "pt": "..." },
        "chapterIds": ["modules-should-be-deep"]
      }
    ]
  },
  "chapters": [
    {
      "id": "kebab-case-slug",
      "num": 1,
      "partId": "part-1",
      "pages": "pp. 1–12",
      "focus": { "en": "2-4 word focus tag", "pt": "..." },
      "title": { "en": "...", "pt": "..." },
      "coreIdea": { "en": "Crisp 1-2 sentence synthesis of the chapter.", "pt": "..." },
      "sections": [
        {
          "num": "1.1",
          "title": { "en": "...", "pt": "..." },
          "summary": { "en": "Rich 2-4 sentence summary of the section's concrete content.", "pt": "..." },
          "keyTakeaways": { "en": ["..."], "pt": ["..."] }
        }
      ],
      "theory": {
        "en": ["Paragraph 1...", "Paragraph 2...", "Paragraph 3..."],
        "pt": ["Parágrafo 1...", "Parágrafo 2...", "Parágrafo 3..."]
      },
      "principles": [
        {
          "name": { "en": "...", "pt": "..." },
          "rule": { "en": "...", "pt": "..." },
          "rationale": { "en": "...", "pt": "..." }
        }
      ],
      "diagramsAndVisuals": [
        {
          "figRef": "Figure 4.1",
          "page": 23,
          "title": { "en": "...", "pt": "..." },
          "whatItShows": { "en": "...", "pt": "..." },
          "keyInsight": { "en": "...", "pt": "..." },
          "asciiDiagram": "Clean original ASCII/box schematic representing the concept"
        }
      ],
      "practicalExamples": [
        {
          "title": { "en": "...", "pt": "..." },
          "scenario": { "en": "...", "pt": "..." },
          "implementation": { "en": "...", "pt": "..." },
          "codeOrBlueprint": "Concrete code snippet, before/after refactoring, or architectural blueprint",
          "outcome": { "en": "...", "pt": "..." }
        }
      ],
      "howToApply": {
        "steps": { "en": ["Step 1...", "Step 2..."], "pt": ["Passo 1...", "Passo 2..."] },
        "whereToUse": { "en": "...", "pt": "..." },
        "whenToAvoid": { "en": "...", "pt": "..." },
        "verificationCheck": { "en": "...", "pt": "..." }
      },
      "tradeOffs": [
        {
          "decision": { "en": "Question or design fork?", "pt": "..." },
          "analysis": { "en": "Nuanced trade-off answer...", "pt": "..." }
        }
      ],
      "comparisonTable": {
        "title": { "en": "...", "pt": "..." },
        "columns": { "en": ["Col A", "Col B", "Col C"], "pt": ["Col A", "Col B", "Col C"] },
        "rows": [
          { "en": ["...", "...", "..."], "pt": ["...", "...", "..."] }
        ]
      },
      "antiPatterns": {
        "en": ["Concrete mistake or LLM trap..."],
        "pt": ["Erro concreto ou armadilha de LLM..."]
      },
      "bigPictureConnections": [
        {
          "targetBook": "arch-hard-parts",
          "targetTopic": "Service granularity & modularity",
          "relationship": { "en": "...", "pt": "..." }
        }
      ],
      "searchTerms": "bilingual keywords, acronyms, and problem symptoms in EN and PT"
    }
  ],
  "skills": [
    {
      "name": "kebab-case-skill-name",
      "domain": "software-design",
      "chapterIds": ["modules-should-be-deep"],
      "title": { "en": "...", "pt": "..." },
      "description": "Concise English trigger-rich agentskills.io description (when to use + what it produces).",
      "descriptionPt": "Descrição em português claro de quando usar e o que entrega.",
      "defaultRule": "Clear default engineering rule in English.",
      "defaultRulePt": "Regra padrão de engenharia em português.",
      "checklist": {
        "en": ["Step 1...", "Step 2...", "Step 3...", "Step 4...", "Step 5..."],
        "pt": ["Passo 1...", "Passo 2...", "Passo 3...", "Passo 4...", "Passo 5..."]
      },
      "blueprint": "Clean ASCII architectural / workflow diagram",
      "gotchas": {
        "en": ["Gotcha 1...", "Gotcha 2...", "Gotcha 3...", "Gotcha 4...", "Gotcha 5..."],
        "pt": ["Armadilha 1...", "Armadilha 2...", "Armadilha 3...", "Armadilha 4...", "Armadilha 5..."]
      },
      "validation": {
        "en": "Concrete measurable acceptance gate / verification check.",
        "pt": "Critério mensurável de verificação e aceite."
      },
      "aiEraTip": {
        "en": "Why this skill is critical when collaborating with or governing AI coding agents.",
        "pt": "Por que esta skill é crítica ao colaborar ou governar agentes de código com IA."
      }
    }
  ]
}
```

---

## v1.1 Extension — Book Ledgers, Modular Understanding & Deep Chapter Extraction (Backwards Compatible)

To support incremental, audit-grade book ingestion (Step 1 Full Book Ledger → Step 2 Book Understanding → Step 3 Deep Chapter Extraction with Visual Inspection & Original Redraws → Step 4 Strict Ledger Completeness Gate & Blind 10-Question Proof) without breaking any existing books or URLs, a book directory `knowledge/books/<slug>/` may additionally contain:

1. **`knowledge/books/<slug>/ledger.json`** — Complete Step 1 inventory built directly from the source PDF before any summary:
   - Top-level metadata: `schemaVersion` (`"1.1.0"`), `bookId`, `code`, `title`, `authors`, `publisher`, `edition`, `totalPdfPages`, `totalPrintedPages`, `pageOffset`, `pageNumberNote`, `activeChapters` (chapter numbers extracted / under validation), `completedChapters` (chapter numbers that passed independent blind Q&A), `chapters[]`, and `items[]`.
   - Every item in `items[]` represents a single chapter element (`kind`: `"section" | "subsection" | "subheading" | "figure" | "table" | "code-listing" | "concept"`) with `id`, `chapterNum`, `ref`, `title`, `printedPage`, `pdfPage`, `summary`, `status`, `targetPath`, `mergedInto`, and `skipReason`.
   - **Strict Step 4 Validator Rule:** For every chapter listed in `activeChapters` or `completedChapters` (or any chapter that has an extracted file in `chapters/`), **every** ledger item belonging to that chapter MUST have a valid `status`:
     - `"extracted"` — requires non-empty `targetPath` pointing to where the item lives in the stored extraction.
     - `"merged"` — requires non-empty `mergedInto` pointing to another valid ledger item `id` in the same ledger.
     - `"skipped"` — requires non-empty `skipReason` (`>= 10` chars explaining why it was skipped).
     - Any item in an active/completed chapter with `null`, missing, `"pending"`, or unknown status **fails validation**. Minimum text length alone is never accepted as proof of completeness.

2. **`knowledge/books/<slug>/meta.json`** — Step 2 bilingual book-level understanding (`en` + `pt`):
   - Compatible with v1 `book` fields (`id`, `code`, `pillar`, `title`, `subtitle`, `authors`, `publisher`, `year`, `edition`, `totalPages`, `accentColor`, `thesis`, `structureOverview`, `howToExplain.forHumans`, `howToExplain.forLLMs`, `parts`, `corePrinciples`) plus extended `understanding`: `problemSolved`, `targetAudience`, `centralArgument`, `chapterProgression`, and `learningOrder` (explicit chapter dependency graph & prerequisites).

3. **`knowledge/books/<slug>/chapters/chNN-<chapter-slug>.json`** — Step 3 deep bilingual extraction for an individual chapter (`en` + `pt`):
   - Explicitly separates provenance in every extracted section via `provenance`:
     - `authorSays`: what the author explicitly states (facts, experiments, arguments, caveats — zero invented quotes/numbers; exact MEAP/edition page citations).
     - `inferred`: engineering implications, generalizations, and cross-framework insights inferred during analysis.
     - `createdExamples`: original worked examples, code, numbers, or situations created for teaching (marked `isOriginalCreation: true`).
   - Every section includes `plainIdea`, `fullTheory`, `principle` (`name`, `rule`, `rationale`), `provenance`, `workedExample`, `howToApply` (`steps`, `whereToUse`, `whenToAvoid`, `verificationCheck`), `tradeOffs`, `antiPatterns`, `links` (related, opposing, or prerequisite ideas in this book and across existing Brain books, each with a single-sentence explanation), `searchTerms`, and `source` (`book`, `edition`, `chapter`, `section`, `printedPages`, `pdfPages`).
   - Every chapter figure in `diagramsAndVisuals[]` records `figRef`, `printedPage`, `pdfPage`, `title`, `whatItShows`, `howToRead`, `keyInsight`, original copyable `asciiDiagram`, and optional original `svgRedraw` path under `knowledge/books/<slug>/figures/fig-N-M.svg` (matching the repo's dark-blueprint `#0f172a` vector style — never copying original raster images).

4. **Valid Book Pillars (v1.1):**
   - Existing: `architecture`, `ai-engineering`, `design-craft`, `legacy-evolution` (plus `ai-engineering` covers both LLM/foundation-model engineering and deep learning foundations).

