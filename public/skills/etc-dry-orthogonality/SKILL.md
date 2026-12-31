---
name: etc-dry-orthogonality
description: "Use when designing new modules, reviewing pull requests for premature abstractions or copy-paste drift, untangling coupled 'helicopter' code, or deciding how to isolate third-party vendors and schemas. Produces an ETC/DRY/Orthogonality audit with targeted decoupling and single-source-of-truth actions."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "The Pragmatic Programmer (David Thomas, Andrew Hunt)"
  source_sections: "Ch. 2: A Pragmatic Approach (pp. 73–142); Ch. 1: A Pragmatic Philosophy (pp. 34–72)"
  domain: "pragmatic-craft"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/etc-dry-orthogonality"
  raw_url: "https://software-engineering-brain.vercel.app/skills/etc-dry-orthogonality/SKILL.md"
---

# ETC, Knowledge DRY & Orthogonality Design Audit

> Source: **The Pragmatic Programmer (David Thomas, Andrew Hunt)** — Ch. 2: A Pragmatic Approach (pp. 73–142); Ch. 1: A Pragmatic Philosophy (pp. 34–72).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Judge every design fork by Easier to Change (ETC): keep one authoritative source per domain knowledge concept (never merging coincidentally similar independent rules), and isolate unrelated modules behind narrow replaceable boundaries.

## Workflow checklist

Progress:
- [ ] Step 1: Run the ETC test: ask whether this edit makes future requirements changes easier or harder; if change direction is unknown, make the module cleanly replaceable.
- [ ] Step 2: Run the Knowledge DRY acid test: if one business rule or API schema changes, verify it updates in one authoritative place (OpenAPI/schema codegen, Uniform Access accessors) without updating duplicated comments or structs.
- [ ] Step 3: Protect coincidental code separation: refuse to merge two identical functions if they represent independent domain concepts (e.g., `validate_age` vs. `validate_quantity`) that will evolve separately.
- [ ] Step 4: Run the Orthogonality acid test: verify a dramatic requirement shift in UI, DB, or external vendor affects ideally one module, with zero global/singleton leakage and no external IDs (phone, email, SSN) as primary domain keys.
- [ ] Step 5: Repair or explicitly board up any 'broken windows' discovered along the touched path so entropy does not spread.

## Structural blueprint

```text
  [Design Change] -> (1. ETC? Easier or Replaceable?)
                          |
          +---------------+---------------+
          v                               v
  [2. DRY Check]                  [3. Orthogonality Check]
  Same knowledge? -> Unify        1 req change -> 1 module?
  Coincidental?   -> Keep apart   Globals/Singletons -> Pass context
  Derived field?  -> Accessor     3rd-party API -> Hide behind adapter
```

## Gotchas & LLM anti-patterns

- Treating DRY as 'zero duplicate lines of code' and merging unrelated business validations into one brittle shared helper.
- Leaving redundant comments that restate HOW a function works, guaranteeing code-comment contradiction after the next refactor.
- Exposing raw struct/DB fields instead of accessors, breaking callers when a computed field is later cached (violating Uniform Access).
- Keying database tables on volatile real-world identifiers (email, phone number, tax ID) outside your system's control.
- Evaluating reversibility only inside code while hard-coupling deployment and vendor APIs everywhere across the repo.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Unit tests for any modified module run without booting unrelated subsystems, VCS bug-fix blast radius stays localized (~1–2 modules), and swapping a third-party adapter requires changing only one boundary module.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

LLMs eagerly duplicate API DTOs across frontend/backend (true DRY violation) while simultaneously over-abstracting coincidental helper utilities (false DRY). Use this skill to enforce schema-driven single sources of truth while blocking premature LLM abstractions.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/pragmatic-programmer#a-pragmatic-approach
- Interactive chapter: https://software-engineering-brain.vercel.app/books/pragmatic-programmer#a-pragmatic-philosophy
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/pragmatic-programmer.md
