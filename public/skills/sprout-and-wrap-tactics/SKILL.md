---
name: sprout-and-wrap-tactics
description: "Use when urgent deadlines or extreme god-class coupling prevent putting the entire host class into a test harness today. Isolates 100% of newly added behavior into TDD-verified Sprout Method, Sprout Class, Wrap Method, or Wrap Class (Decorator) boundaries with minimal 1–3 line legacy incisions."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Working Effectively with Legacy Code (Michael C. Feathers)"
  source_sections: "Ch. 6: I Don't Have Much Time and I Have to Change It (pp. 57–76); Ch. 20: This Class Is Too Big and I Don't Want It to Get Any Bigger (pp. 245–268)"
  domain: "legacy-evolution"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/sprout-and-wrap-tactics"
  raw_url: "https://software-engineering-brain.vercel.app/skills/sprout-and-wrap-tactics/SKILL.md"
---

# Sprout & Wrap Tactics for Deadline-Constrained Legacy Edits

> Source: **Working Effectively with Legacy Code (Michael C. Feathers)** — Ch. 6: I Don't Have Much Time and I Have to Change It (pp. 57–76); Ch. 20: This Class Is Too Big and I Don't Want It to Get Any Bigger (pp. 245–268).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

When time genuinely forbids harnessing the host class today, never weave untested logic inline—formulate new behavior inside a 100% TDD-tested Sprout or Wrap unit and limit host edits to a single call or decorator boundary.

## Workflow checklist

Progress:
- [ ] Step 1: First attempt a quick 5-minute instantiation test on the host class—use Sprout/Wrap only when harnessing truly exceeds the immediate budget.
- [ ] Step 2: Decide execution position: middle of an existing method -> Sprout; strictly before/after an existing method -> Wrap.
- [ ] Step 3: Decide granularity: host instantiable + same responsibility -> Method; host uninstantiable OR distinct/orthogonal responsibility -> Class.
- [ ] Step 4: Develop the sprouted/wrapped method or class strictly with fast unit tests (TDD) before wiring it in.
- [ ] Step 5: Insert the single minimal call or Decorator wrapper in production and log a follow-up ticket to harness the host class.

## Structural blueprint

```text
  New behavior position?
    ├── Inside existing method ──> Host testable & cohesive? ──Yes──> [Sprout Method]
    │                                                      └──No───> [Sprout Class]
    └── Strictly Before/After  ──> Orthogonal / God class?  ──Yes──> [Wrap Class (Decorator)]
                                                           └──No───> [Wrap Method]
```

## Gotchas & LLM anti-patterns

- Forgetting that Sprout/Wrap tests the NEW unit, NOT the untested call site invoking it—keep the call-site incision trivially verifiable.
- Using poor internal names like `payInternal()` or `doPay2()` during Wrap Method instead of domain names like `dispatchPay()`.
- Applying Sprout/Wrap when you actually need to delete or alter interleaved legacy branches (which requires characterization tests).
- Sprouting endlessly around a god class without ever returning to harness and dismantle the old carcass.
- Breaking polymorphism or `instanceof` checks when introducing a Wrap Class decorator without extracting an interface first.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: 100% of newly introduced logic lives inside the sprouted/wrapped unit with passing unit tests, and the git diff inside the uncovered legacy method is strictly <=3 lines.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When given a deadline hotfix in a 500-line legacy function, explicitly instruct your AI agent: 'Use Sprout Method/Class with TDD—touch at most 2 lines in the existing function.' This prevents the agent from entangling new conditionals inside uncovered loops.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#not-much-time-sprout-wrap
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#big-class-responsibilities
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/legacy-code.md
