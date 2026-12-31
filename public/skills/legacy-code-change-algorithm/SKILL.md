---
name: legacy-code-change-algorithm
description: "Use whenever asked to modify, fix a bug in, or add a feature to untested or poorly tested production code. Enforces Feathers' 5-step Legacy Code Change Algorithm to replace 'Edit and Pray' with fast (<10ms) isolated unit-test coverage before altering business behavior."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Working Effectively with Legacy Code (Michael C. Feathers)"
  source_sections: "Ch. 1: Changing Software (pp. 3–8); Ch. 2: Working with Feedback (pp. 9–20); Ch. 8: How Do I Add a Feature? (pp. 87–104); Ch. 24: We Feel Overwhelmed. It Isn't Going to Get Any Better (pp. 319–322)"
  domain: "legacy-evolution"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/legacy-code-change-algorithm"
  raw_url: "https://software-engineering-brain.vercel.app/skills/legacy-code-change-algorithm/SKILL.md"
---

# Legacy Code Change Algorithm (Cover and Modify)

> Source: **Working Effectively with Legacy Code (Michael C. Feathers)** — Ch. 1: Changing Software (pp. 3–8); Ch. 2: Working with Feedback (pp. 9–20); Ch. 8: How Do I Add a Feature? (pp. 87–104); Ch. 24: We Feel Overwhelmed. It Isn't Going to Get Any Better (pp. 319–322).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never edit untested legacy business logic directly; follow the strict 5-step sequence: Identify change points -> Find test points -> Break dependencies conservatively -> Write fast isolated unit tests -> Make changes and refactor.

## Workflow checklist

Progress:
- [ ] Step 1: Classify the change across Structure, Functionality, and Resource Usage so structural prep never mixes with functional edits.
- [ ] Step 2: Identify the exact change points and confirm whether existing fast unit tests (<100ms, zero DB/network/filesystem/env setup) cover them.
- [ ] Step 3: Locate test points and apply the minimal conservative dependency break needed to instantiate the class in memory.
- [ ] Step 4: Write characterization tests locking current behavior before altering logic.
- [ ] Step 5: Implement the requested change via Legacy TDD (Step 0 covered -> failing test -> green -> refactor duplication).

## Structural blueprint

```text
  [1. Identify Change Points] --> [2. Find Test Points (Effect Sketch / Pinch Point)]
                                             |
                                             v
  [5. Make Changes & Refactor] <-- [4. Write Fast Unit Tests (<10ms)] <-- [3. Break Dependencies]
```

## Gotchas & LLM anti-patterns

- Calling slow database/network integration tests 'unit tests' and skipping fast in-memory isolation.
- Mixing opportunistic drive-by refactoring into the same commit as an uncovered bug fix.
- Attempting a big-bang rewrite instead of growing tested islands around active hotspots.
- Skipping Step 4 (verifying characterization tests pass before changing production logic).
- Refusing minor temporary surgical scars (like a delegating constructor overload) and stalling on aesthetic perfection.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Unit tests run completely offline (no DB/network/filesystem) in <50ms total, fail immediately on intentional mutation of the change point, and structural vs. functional commits remain cleanly separated.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI coding agents default to 'Edit and Pray' at 100x speed—eagerly editing uncovered files and rationalizing correctness by reading code. Binding agents to this 5-step state machine forces empirical verification before every behavioral edit.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#changing-software
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#working-with-feedback
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#adding-a-feature-tdd-difference
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#overwhelmed-morale-improvement
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/legacy-code.md
