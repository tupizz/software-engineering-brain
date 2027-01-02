---
name: welc-big-classes-and-monster-methods
description: "Decompose 50+ method God classes and 500+ line monster methods safely without big-bang rewrites or refactoring binges. Applies Feathers' 7 SRP heuristics, Feature Sketches (arrows FROM user TO used, flipping circles when extraction steals host identity), Implementation-SRP-first + ISP, automated tool-only extraction, and manual Coupling Count / Sensing Variable / Skeletonize-vs-Find-Sequences strategies."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Working Effectively with Legacy Code (Michael C. Feathers)"
  source_sections: "Ch. 15: My Application Is All API Calls (pp. 199–208); Ch. 16: I Don't Understand the Code Well Enough to Change It (pp. 209–214); Ch. 20: This Class Is Too Big and I Don't Want It to Get Any Bigger (pp. 245–268); Ch. 22: I Need to Change a Monster Method and I Can't Write Tests for It (pp. 289–308); Ch. 24: We Feel Overwhelmed. It Isn't Going to Get Any Better (pp. 319–322)"
  domain: "legacy-evolution"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/welc-big-classes-and-monster-methods"
  raw_url: "https://software-engineering-brain.vercel.app/skills/welc-big-classes-and-monster-methods/SKILL.md"
---

# WELC Big Classes (SRP/ISP & Feature Sketches) & Monster Method Taming

> Source: **Working Effectively with Legacy Code (Michael C. Feathers)** — Ch. 15: My Application Is All API Calls (pp. 199–208); Ch. 16: I Don't Understand the Code Well Enough to Change It (pp. 209–214); Ch. 20: This Class Is Too Big and I Don't Want It to Get Any Bigger (pp. 245–268); Ch. 22: I Need to Change a Monster Method and I Can't Write Tests for It (pp. 289–308); Ch. 24: We Feel Overwhelmed. It Isn't Going to Get Any Better (pp. 319–322).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Understand via Scratch Refactoring (discarded!), split God classes incrementally on demand (Implementation SRP first, Interface SRP/ISP later) using Feature Sketches, and tame monster methods with either strictly tool-only automated `Extract Method` OR low/0 Coupling-Count manual chunks + temporary Sensing Variables.

## Workflow checklist

Progress:
- [ ] Step 1: Draw a 10-minute Feature Sketch (arrows FROM method TO used field/method — REVERSED from Effect Sketches!) and flip the circle if the extracted cluster steals the host class's name (`Reservation` -> extract `FeeCalculator`, not `?`).
- [ ] Step 2: Fix Implementation-level SRP first (internal delegation behind host facade) before Interface-level SRP via Interface Segregation Principle (`JobController`), avoiding risky refactoring binges.
- [ ] Step 3: Classify monster methods as Bulleted (shallow chunks -> lean toward `Find Sequences`) vs. Snarled (deep nesting vertigo -> lean toward `Skeletonize Methods`).
- [ ] Step 4: With automated `Extract Method` and no tests, use the tool EXCLUSIVELY (zero manual line reordering or expression edits); without tools, favor 2–5 line chunks with Coupling Count 0 (instance vars excluded!), temporary Sensing Variables, Gleaning Dependencies, or `Break Out Method Object`.
- [ ] Step 5: Always `Extract to the Current Class First` (even with an awkward name like `recalculateOrder`) before moving methods, and build team morale by putting the ugliest class cluster under test as an 'oasis of good code'.

## Structural blueprint

```text
[Big Class] -> Feature Sketch (user -> used) -> Flip Circle if '?' -> Impl SRP -> ISP
[Monster Method]
  |-- Trusted IDE Tool (0 tests)?  -> Tool-ONLY Extract Method (NO manual reorder!)
  +-- Manual (no tool)?            -> Coupling Count = 0 first | Sensing Variable | Gleaning | Method Object
  +-- Strategy                     -> Snarled: Skeletonize | Bulleted: Find Sequences | Current Class First
```

## Gotchas & LLM anti-patterns

- Checking in a Scratch Refactoring commit instead of discarding 100% of it and redoing safely under tests.
- Counting instance variable accesses inside a method's Coupling Count (only values passing in + out through parameters/return count!).
- Reordering lines manually right before automated `Extract Method` without tests (IDE tools cannot prove reordering safety).
- Launching a multi-week refactoring binge or green-field rewrite instead of extracting on demand and growing oases of good code.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Feature Sketch circles map cleanly to domain-named classes, zero manual edits mixed into tool-only automated extraction passes, Coupling Counts verified before manual cuts, and all temporary sensing flags removed after tests stabilize.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** Feature Sketch circle flipping (`Reservation` -> `FeeCalculator`), exact Coupling Count excluding instance fields (`max(a,b)` = 3), tool-only automated extraction without manual reordering, and Skeletonize (snarls) vs. Find Sequences (bulleted)
- **Without skill:** Extracted nameless `?` host cluster, miscounted Coupling Count=7 with fields, reordered statements manually without tests, applied wrong strategy to snarls -> 0/4 checks passed
- **With skill:** Flipped circle to `FeeCalculator`, computed exact Coupling Count=3, enforced zero manual edits in tool-only pass, matched Skeletonize/Find Sequences -> 4/4 checks passed (100%)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-welc.mjs`

## Why this matters in the AI coding era

Instruct AI coding agents to compute the exact Coupling Count (in + out locals, excluding fields) and separate tool-verified extractions from manual refactors in distinct commits.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#application-all-api-calls
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#understanding-unfamiliar-code
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#big-class-responsibilities
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#monster-methods
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#overwhelmed-morale-improvement
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/legacy-code.md
