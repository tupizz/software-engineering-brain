---
name: welc-effect-sketches-and-pinch-points
description: "Use before making multi-point changes in unfamiliar legacy code. Traces forward & backward effect propagation (returns, mutated parameters, fields, globals, superclass/subclass paths), identifies narrow Pinch Points for Encapsulation-Boundary tests, and applies the 4-step Characterization Test loop plus targeted edge-case tests without shrinking into brittle over-coupled suites."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Working Effectively with Legacy Code (Michael C. Feathers)"
  source_sections: "Ch. 11: I Need to Make a Change. What Methods Should I Test? (pp. 151–172); Ch. 12: I Need to Make Many Changes in One Area (pp. 173–184); Ch. 13: I Need to Make a Change, but I Don't Know What Tests to Write (pp. 185–196)"
  domain: "legacy-evolution"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/welc-effect-sketches-and-pinch-points"
  raw_url: "https://software-engineering-brain.vercel.app/skills/welc-effect-sketches-and-pinch-points/SKILL.md"
---

# WELC Effect Sketches, Pinch Points & Characterization Testing

> Source: **Working Effectively with Legacy Code (Michael C. Feathers)** — Ch. 11: I Need to Make a Change. What Methods Should I Test? (pp. 151–172); Ch. 12: I Need to Make Many Changes in One Area (pp. 173–184); Ch. 13: I Need to Make a Change, but I Don't Know What Tests to Write (pp. 185–196).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Draw a 10-minute Effect Sketch (cause -> impacted), locate the narrowest Pinch Point covering all change points, lock current behavior via the 4-step Characterization Test loop (actual behavior, not imagined specs), and migrate to finer unit tests as you refactor.

## Workflow checklist

Progress:
- [ ] Step 1: Trace every effect path from each change point: return values, mutated reference/object parameters, instance fields, static/global data, and superclass/subclass calls (arrows point FROM cause TO impacted!).
- [ ] Step 2: Locate an Interception Point close to the edits—or a narrow Pinch Point (natural encapsulation boundary) when multiple edits fan into one funnel.
- [ ] Step 3: Run the 4-step Characterization Test loop: write test -> put bogus assertion -> let failure tell you actual behavior -> update test to assert actual behavior.
- [ ] Step 4: Check for Pinch-Point Traps: don't confuse pinch-point tests with permanent unit tests, don't let them grow into slow mini-integration suites, and verify suspected bugs with stakeholders before 'fixing' them.

## Structural blueprint

```text
[Change Points A, B, C] --(Effect Sketch: cause -> impacted)--> [Narrow Pinch Point]
                                                                       |
       [4-Step Characterization Loop: Bogus Assert -> Observe Actual -> Lock Test]
                                                                       |
                                  [Make Changes] --> [Shrink to Focused Unit Tests]
```

## Gotchas & LLM anti-patterns

- Reversing arrow direction between Effect Sketches (cause -> impacted, Ch. 11) and Feature Sketches (user -> used, Ch. 20).
- Silently 'fixing' a weird legacy quirk discovered during characterization testing without checking whether downstream clients depend on that exact quirk.
- Picking an Interception Point 6 layers away (high-level controller) when a local Pinch Point 1 layer away costs 1/10th the setup.
- Forgetting to check superclass/subclass hooks and mutated in-out parameters when reasoning about effects.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Effect graph covers every change point including indirect state/parameter mutations, chosen Pinch Point covers 100% of edit sites with minimum setup cost, and characterization tests lock actual observed behavior.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** Tracing forward effects across fields, mutated in-out parameters, and superclass hooks; selecting minimum-dependency Pinch Point covering 3 edits; locking ACTUAL behavior via 4-step Characterization loop; escalating legacy quirks
- **Without skill:** Tracked only direct field writes (1/3), tested at 14-dep controller, asserted guessed spec, silently broke downstream quirk -> 0/4 checks passed
- **With skill:** Tracked 3/3 effect paths, picked 2-dep `AccountLedger.postEntry` Pinch Point, locked observed actual output, escalated quirk pending approval -> 4/4 checks passed (100%)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-welc.mjs`

## Why this matters in the AI coding era

Have AI agents trace forward effects and emit a candidate Pinch Point plus characterization-test assertions first—never let an agent guess 'expected' legacy behavior from method names alone.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#reasoning-about-effects
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#many-changes-pinch-points
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#characterization-tests
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/legacy-code.md
