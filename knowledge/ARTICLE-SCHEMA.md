# Software Engineering Brain — Canonical Article Knowledge Schema (v1)

Every field-report article in `knowledge/articles/2026/<slug>.json` is a self-contained, bilingual (`en` + `pt`) structured extraction of a primary-source engineering article (2026 Hungry Minds Top 50 corpus), built for both humans and LLMs.

## Design Guarantees
1. **Complete Inventory First (Ledger):** Every article has a matching ledger in `knowledge/articles/2026/ledgers/<num>-<slug>.ledger.json`. Every section, subsection, figure/visual, code listing, table, and named concept/metric from the original source MUST end with an explicit `status` (`extracted`, `merged`, or `skipped` with reason). The validator fails if any item lacks a valid status.
2. **Strict Provenance Separation:** Every extracted section visibly separates:
   - `authorSays`: concrete facts, numbers, architecture, and arguments stated by the author (never invented quotes, pages, or metrics)
   - `inferred`: engineering implications, generalizations, and connections inferred during analysis
   - `createdExamples`: original worked examples, checklists, or code blueprints authored for teaching
3. **100% Bilingual (EN + natural PT-BR):** Every prose field is `{ "en": "...", "pt": "..." }` using natural Brazilian Portuguese technical writing (zero European Portuguese slips).
4. **Independent 10-Question Proof Test:** Every published article must score at least `9 / 10` on an independent verification test (Session B writes 10 hard questions from the original source; Session C answers using ONLY our stored knowledge).
5. **Cross-Book 2026 Evidence Bridges:** Each article explicitly maps where its 2026 primary-source evidence `confirms`, `updates`, or `contradicts` chapters in the 6 foundational books (`FSA2`, `SAHP`, `AIE`, `APOSD`, `PRAG`, `WELC`). Stored separately from book prose and rendered with date + link.
6. **Actionable Agent Skills Only:** Skills are emitted only where the article's lessons translate into concrete, verifiable engineering actions (`agentskills.io` `SKILL.md` + `references/article.md`).

## Valid Article Tracks
| Track ID | Section | Title (EN) | Title (PT-BR) |
|---|---|---|---|
| `ai-native-se` | `0` | AI-Native Software Engineering | Engenharia de Software Nativa de IA |
| `applied-ai-evals` | `1` | Applied AI & Experimentation | IA Aplicada e Experimentação |
| `performance-engineering` | `2` | Performance Engineering | Engenharia de Performance |
| `systems-reliability` | `3` | Systems Reliability | Confiabilidade de Sistemas |
| `engineering-practice` | `4` | Engineering Practice | Prática de Engenharia |

## Valid Article Skill Domains (extending Book Domains)
- `ai-native-engineering`
- `applied-ai-evals`
- `performance-engineering`
- `systems-reliability`
- `engineering-practice`
- (Plus the 6 existing book domains when an article skill directly extends them.)

## JSON Structure (`knowledge/articles/2026/<slug>.json`)

```json
{
  "schemaVersion": "1.0.0",
  "article": {
    "id": "anthropic-parallel-c-compiler",
    "num": 1,
    "code": "ART-01",
    "track": "ai-native-se",
    "title": { "en": "...", "pt": "..." },
    "subtitle": { "en": "...", "pt": "..." },
    "author": "Nicholas Carlini",
    "org": "Anthropic",
    "publishedDate": "2026-02-05",
    "sourceUrl": "https://www.anthropic.com/research/building-c-compiler",
    "curatedSource": "Hungry Minds — The 50 Best AI & Engineering Articles of 2026",
    "accentColor": "#0052cc",
    "understanding": {
      "problemSolved": { "en": "...", "pt": "..." },
      "targetAudience": { "en": "...", "pt": "..." },
      "centralArgument": { "en": "...", "pt": "..." },
      "progression": { "en": "...", "pt": "..." },
      "prerequisites": { "en": ["..."], "pt": ["..."] }
    },
    "howToExplain": {
      "forHumans": { "en": "...", "pt": "..." },
      "forLLMs": { "en": "...", "pt": "..." }
    },
    "keyMetrics": [
      { "label": { "en": "...", "pt": "..." }, "value": "...", "context": { "en": "...", "pt": "..." } }
    ],
    "corePrinciples": [
      { "id": "...", "name": { "en": "...", "pt": "..." }, "statement": { "en": "...", "pt": "..." } }
    ]
  },
  "sections": [
    {
      "id": "kebab-case-section-id",
      "num": "1",
      "sourceHeading": "Exact heading from original article",
      "title": { "en": "...", "pt": "..." },
      "plainIdea": { "en": "...", "pt": "..." },
      "fullTheory": { "en": ["..."], "pt": ["..."] },
      "principle": {
        "name": { "en": "...", "pt": "..." },
        "rule": { "en": "...", "pt": "..." },
        "rationale": { "en": "...", "pt": "..." }
      },
      "provenance": {
        "authorSays": { "en": ["..."], "pt": ["..."] },
        "inferred": { "en": ["..."], "pt": ["..."] },
        "createdExamplesNote": { "en": "...", "pt": "..." }
      },
      "workedExample": {
        "title": { "en": "...", "pt": "..." },
        "isOriginalCreation": true,
        "scenario": { "en": "...", "pt": "..." },
        "implementation": { "en": "...", "pt": "..." },
        "codeOrBlueprint": "...",
        "outcome": { "en": "...", "pt": "..." }
      },
      "howToApply": {
        "steps": { "en": ["..."], "pt": ["..."] },
        "whereToUse": { "en": "...", "pt": "..." },
        "whenToAvoid": { "en": "...", "pt": "..." },
        "verificationCheck": { "en": "...", "pt": "..." }
      },
      "tradeOffs": [
        { "decision": { "en": "...", "pt": "..." }, "analysis": { "en": "...", "pt": "..." } }
      ],
      "antiPatterns": { "en": ["..."], "pt": ["..."] },
      "links": [
        {
          "targetType": "book|article",
          "targetId": "ai-engineering",
          "targetSection": "agents-and-tool-use",
          "relationType": "confirms|updates|contradicts|extends|prerequisite|opposes",
          "explanation": { "en": "...", "pt": "..." }
        }
      ],
      "searchTerms": "bilingual keywords, acronyms, and problem symptoms"
    }
  ],
  "diagramsAndVisuals": [
    {
      "id": "fig-1",
      "figRef": "Figure 1 (Hero Visual)",
      "sourceContext": "Original visual / architectural flow",
      "title": { "en": "...", "pt": "..." },
      "whatItShows": { "en": "...", "pt": "..." },
      "howToRead": { "en": "...", "pt": "..." },
      "keyInsight": { "en": "...", "pt": "..." },
      "asciiDiagram": "..."
    }
  ],
  "comparisonTable": {
    "title": { "en": "...", "pt": "..." },
    "columns": { "en": ["..."], "pt": ["..."] },
    "rows": [{ "en": ["..."], "pt": ["..."] }]
  },
  "bookUpdates": [
    {
      "targetBook": "ai-engineering",
      "targetChapterId": "agents-and-tools",
      "stance": "updates",
      "summary": { "en": "...", "pt": "..." },
      "evidenceDate": "2026-02-05"
    }
  ],
  "verification": {
    "ledgerFile": "knowledge/articles/2026/ledgers/01-anthropic-parallel-c-compiler.ledger.json",
    "ledgerStats": { "total": 14, "extracted": 12, "merged": 1, "skipped": 1 },
    "testScore": 10,
    "testTotal": 10,
    "testDate": "2026-12-31",
    "remediations": [],
    "questions": [
      { "num": 1, "question": "...", "passed": true, "note": "..." }
    ]
  },
  "skills": [
    {
      "name": "kebab-case-skill-name",
      "domain": "ai-native-engineering",
      "sectionIds": ["..."],
      "title": { "en": "...", "pt": "..." },
      "description": "...",
      "descriptionPt": "...",
      "defaultRule": "...",
      "defaultRulePt": "...",
      "checklist": { "en": ["..."], "pt": ["..."] },
      "blueprint": "...",
      "gotchas": { "en": ["..."], "pt": ["..."] },
      "validation": { "en": "...", "pt": "..." },
      "aiEraTip": { "en": "...", "pt": "..." }
    }
  ]
}
```
