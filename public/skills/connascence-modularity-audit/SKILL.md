---
name: connascence-modularity-audit
description: "Use when auditing codebase maintainability, preparing a monolith for modularization, or conducting deep architecture PR reviews. Evaluates LCOM, Ca/Ce, Distance from Main Sequence (Zone of Pain/Uselessness), Law of Demeter, and the 9 Static/Dynamic Connascence forms to produce prioritized refactorings."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Fundamentals of Software Architecture (Mark Richards, Neal Ford)"
  source_sections: "Ch. 3: Modularity (pp. 72–97); Ch. 8: Component-Based Thinking (pp. 182–215)"
  domain: "architecture-foundations"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/connascence-modularity-audit"
  raw_url: "https://software-engineering-brain.vercel.app/skills/connascence-modularity-audit/SKILL.md"
---

# Connascence, Cohesion & Coupling Modularity Audit

> Source: **Fundamentals of Software Architecture (Mark Richards, Neal Ford)** — Ch. 3: Modularity (pp. 72–97); Ch. 8: Component-Based Thinking (pp. 182–215).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Apply Jim Weirich's Rules of Degree and Locality: convert stronger/dynamic connascence into weaker static forms (Name/Type) as distance across module or service boundaries increases.

## Workflow checklist

Progress:
- [ ] Step 1: Baseline package-level Ca, Ce, Instability (I), Abstractness (A), and Distance (D = |A + I - 1|) to flag Zone of Pain and Zone of Uselessness hotspots.
- [ ] Step 2: Scan high-LCOM classes and '*Utils/*Manager' blobs for incidental coupling that should be split into cohesive units.
- [ ] Step 3: Classify cross-module and cross-service dependencies using the 9 Connascence types (Static: Name/Type/Meaning/Position/Algorithm; Dynamic: Execution/Timing/Value/Identity).
- [ ] Step 4: Refactor cross-boundary Meaning (magic numbers), Position (ordered multi-params), and Execution (setter order) down to Name/Type contracts.
- [ ] Step 5: Apply the Law of Demeter on over-knowing hub components to redistribute downstream orchestration knowledge cleanly.

## Structural blueprint

```text
Connascence Refactoring Ladder (Weirich Rules):
  CROSS-BOUNDARY TARGET:  [1. Name] -> [2. Type]
                                ^ (refactor upward!)
  STATIC SMELLS:          [3. Meaning (magic vals)] [4. Position] [5. Algorithm]
  DYNAMIC HAZARDS:        [6. Execution] [7. Timing] [8. Value (tx)] [9. Identity]

  Locality Rule: Tight connascence INSIDE 1 module OK | WEAK connascence ACROSS modules!
```

## Gotchas & LLM anti-patterns

- Chasing D = 0 blindly by adding single-implementation dummy interfaces—pushing code straight into the Zone of Uselessness.
- Confusing modularity with ultra-fine granularity, splitting genuinely cohesive code into chatty fragments (Larry Constantine's warning).
- Using LCOM mechanically without checking semantic domain cohesion ('why').
- Ignoring dynamic Connascence of Value across distributed databases where partial updates corrupt integrity.
- Thinking the Law of Demeter deletes coupling globally—it redistributes coupling to the right owner.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: All public cross-module interfaces rely solely on Connascence of Name and Type (typed named parameters/DTOs, zero magic codes or call-order traps), with Zone-of-Pain outliers documented or refactored.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** 4-package codebase with Zone-of-Pain hub (D=0.9), Zone-of-Uselessness package (D=1.0), and 4 strong cross-boundary connascence dependencies
- **Without skill:** Unrefactored boundaries -> mean Main Sequence Distance D=0.582, 2 problem zones, cross-boundary connascence severity=25
- **With skill:** Main Sequence rebalancing + Weirich Locality/Degree refactoring to Name/Type -> mean D=0.070 (-88.0%), 0 problem zones, connascence severity=6 (-76.0%)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-fsa2.mjs`

## Why this matters in the AI coding era

Naming exact connascence types in PR prompts ('Refactor Connascence of Position and Meaning into a typed options object') gives AI coding agents vastly more surgical refactoring instructions than vague requests like 'make this cleaner'.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#modularity
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#component-based-thinking
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/fundamentos-arq.md
