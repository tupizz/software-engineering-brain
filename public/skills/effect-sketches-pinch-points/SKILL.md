---
name: effect-sketches-pinch-points
description: "Use when unsure which methods to test before making a risky change or coordinated multi-class refactoring. Traces all three effect-propagation channels forward, locates optimal Interception and Pinch Points, and prevents the Pinch Point Trap."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Working Effectively with Legacy Code (Michael C. Feathers)"
  source_sections: "Ch. 11: I Need to Make a Change. What Methods Should I Test? (pp. 151–172); Ch. 12: I Need to Make Many Changes in One Area (pp. 173–184)"
  domain: "legacy-evolution"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/effect-sketches-pinch-points"
  raw_url: "https://software-engineering-brain.vercel.app/skills/effect-sketches-pinch-points/SKILL.md"
---

# Effect Sketches, Propagation Analysis & Pinch Point Targeting

> Source: **Working Effectively with Legacy Code (Michael C. Feathers)** — Ch. 11: I Need to Make a Change. What Methods Should I Test? (pp. 151–172); Ch. 12: I Need to Make Many Changes in One Area (pp. 173–184).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Trace every planned change forward across all three propagation channels (return values, mutated parameters, static/global state) to find close interception points—or a temporary multi-class Pinch Point that you later replace with per-class unit tests.

## Workflow checklist

Progress:
- [ ] Step 1: Circle every planned change point and trace forward arrows (A -> B means 'changes in A can affect B').
- [ ] Step 2: Audit all three propagation channels: (1) return values, (2) mutated object parameters, (3) global/static/singleton state.
- [ ] Step 3: Inspect language escape hatches: superclasses, subclasses, package-visible fields, and C++ `mutable` members.
- [ ] Step 4: Choose close interception points for isolated edits, or locate a 1–2 method Pinch Point funnel for coordinated multi-class changes.
- [ ] Step 5: After refactoring under Pinch Point cover, write isolated unit tests for each class and prune bloated pinch-point tests.

## Structural blueprint

```text
  [Change Point 1] --writes--> (field/param/global) --+
                                                      v
  [Change Point 2] --mutates-> (shared object) -----> [PINCH POINT: 1-2 Methods]
                                                      |
  Phase 1: Cover Pinch Point & Refactor freely   <----+
  Phase 2: Add per-class unit tests & prune bulky Pinch Point tests!
```

## Gotchas & LLM anti-patterns

- Checking only return values while missing silent mutations of passed-in objects or global singletons.
- Trusting `const` in C++ without checking `mutable` fields, or ignoring package/protected field reads in subclasses.
- Falling into the Pinch Point Trap—never replacing coarse multi-class tests with fast isolated unit tests.
- Trying to find one pinch point for too many unrelated changes at once instead of narrowing the change batch.
- Assuming a distant interception point exercises a deep change without proving it via a quick deliberate mutation.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: A deliberate 1-line perturbation at each change point causes at least one interception/pinch-point test to fail, and all three propagation channels are explicitly checked.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Ask an AI agent to output an explicit 3-channel Effect Sketch (returns, parameter mutations, static/global writes + subclass/package references) before writing tests—this prevents agents from missing hidden side effects outside the edited method.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#reasoning-about-effects
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#many-changes-pinch-points
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/legacy-code.md
