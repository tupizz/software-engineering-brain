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
