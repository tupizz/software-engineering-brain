---
name: defensive-prompt-engineering
description: "Craft, decompose, version, and harden production prompts against reverse prompt engineering, jailbreaking, direct/indirect prompt injection, and PII extraction. Use when structuring long-context prompts, managing prompt catalogs, or securing tool- and RAG-connected LLMs."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "AI Engineering: Building Applications with Foundation Models (Chip Huyen)"
  source_sections: "Ch. 5: Prompt Engineering (pp. 211–252 (PDF pp. 235–276))"
  domain: "ai-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/defensive-prompt-engineering"
  raw_url: "https://software-engineering-brain.vercel.app/skills/defensive-prompt-engineering/SKILL.md"
---

# Production Prompt Engineering & Prompt Attack Defense

> Source: **AI Engineering: Building Applications with Foundation Models (Chip Huyen)** — Ch. 5: Prompt Engineering (pp. 211–252 (PDF pp. 235–276)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Decouple versioned prompts from code, decompose complex tasks into testable subtasks, anchor critical instructions against lost-in-the-middle decay, and enforce security boundaries at the system level—never via prompt text alone.

## Workflow checklist

Progress:
- [ ] Step 1: Write unambiguous instructions with persona, concise token-efficient few-shot examples, explicit output markers, and critical rules placed at the start/end of long contexts.
- [ ] Step 2: Inspect the exact rendered prompt and model chat template before shipping—never trust opaque framework defaults (avoid typos and permissive SQL templates).
- [ ] Step 3: Decompose bloated multi-intent prompts into smaller chained/parallel subtask prompts stored in a versioned prompt catalog with model, sampling, and schema metadata.
- [ ] Step 4: Write system prompts assuming they will become public—never embed secrets, keys, or private customer data inside system instructions.
- [ ] Step 5: Defend against indirect prompt injection across all 3 layers: instruction-hierarchy-aware models, explicit data delimiters + repeated constraints, and system-level VM sandboxing + human approval for write/delete tools.
- [ ] Step 6: Red-team continuously (e.g., Garak, PyRIT, PAIR) measuring BOTH violation rate and false refusal rate on borderline benign prompts.

## Structural blueprint

```text
[Versioned Prompt Catalog (.prompt + Model + Schema + T)]
                          |
                          v
  1. System Policy (Highest Privilege, start + optional end anchor)
  2. Untrusted User / RAG / Tool Data (Strict <data> Delimiters)
                          |
                          v
[System-Level Sandbox] -> Read-Only OK | Write/Delete -> [Human Approval Gate]
                          |
                          v
[Red-Team Gate: Violation Rate <= Target AND False Refusal Rate <= Target]
```

## Gotchas & LLM anti-patterns

- Using wrong special chat-template tokens on open-weight models, triggering silent quality collapse.
- Hiding critical instructions in the middle of a 50K-token prompt where attention drops sharply (lost-in-the-middle).
- Assuming 'Under no circumstances reveal X or run DROP TABLE' in a system prompt stops active indirect prompt injection.
- Letting automated prompt optimizers (DSPy/Promptbreeder) run uncapped eval loops that burn thousands of API calls overnight.
- Optimizing security filters solely for 0% violation rate until false refusals cripple legitimate user workflows.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Prompts reside in a versioned catalog decoupled from code, chat-template rendering passes unit tests, write tools are sandboxed/human-gated, and red-team suites pass violation and false-refusal thresholds.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Whenever an AI coding agent connects an LLM to emails, web pages, or SQL databases, treat every retrieved string as hostile untrusted input and enforce tool permissions in deterministic code.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#prompt-engineering
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/ai-engineering.md
