---
name: property-based-testing-refactoring
description: "Use when designing new domain APIs, strengthening test suites beyond happy-path unit tests, eliminating author confirmation bias, or planning safe incremental refactoring without regressions. Delivers decoupled testable APIs, invariant property generators, saboteur checks, and tiny safe refactoring steps."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "The Pragmatic Programmer (David Thomas, Andrew Hunt)"
  source_sections: "Ch. 7: While You Are Coding (pp. 324–402); Ch. 9: Pragmatic Projects (pp. 435–473)"
  domain: "pragmatic-craft"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/property-based-testing-refactoring"
  raw_url: "https://software-engineering-brain.vercel.app/skills/property-based-testing-refactoring/SKILL.md"
---

# Test-to-Code API Design, Property-Based Testing & Safe Continuous Refactoring

> Source: **The Pragmatic Programmer (David Thomas, Andrew Hunt)** — Ch. 7: While You Are Coding (pp. 324–402); Ch. 9: Pragmatic Projects (pp. 435–473).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Treat tests as the first user of your API, pair deterministic contract unit tests with randomized Property-Based Tests that freeze every falsifying counterexample, verify tests with saboteurs, and refactor continuously in tiny green-test steps without mixing in new features.

## Workflow checklist

Progress:
- [ ] Step 1: Sketch the first test BEFORE finalizing function signatures so hidden dependencies (DB, clock, field names) become explicit injected parameters.
- [ ] Step 2: Write contract unit tests covering subcomponents first, boundary conditions, and critical logical states (State Coverage > vanity 100% Line Coverage).
- [ ] Step 3: Add Property-Based Tests (Hypothesis, fast-check, QuickCheck) asserting universal domain invariants (conservation of stock/money, round-trip encode/decode, sortedness/length preservation).
- [ ] Step 4: Whenever a property test uncovers a falsifying example—or any human finds a bug—immediately lock those exact inputs into a permanent deterministic unit regression test ('Find Bugs Once').
- [ ] Step 5: Run a Saboteur check (temporarily inject a fault or run mutation testing to prove tests actually turn red), and follow Fowler's Refactoring rules: separate refactoring commits from feature commits, keep tests green after every tiny step, and rename misleading symbols immediately.

## Structural blueprint

```text
  [Think About Test] -> Decoupled API -> [Contract Unit Tests]
                                                  |
                                                  v
  [Property-Based Generator (100s inputs)] -> Finds counterexample?
        | pass                                    | YES!
        v                                         v
  [Saboteur Check: Break code -> Test RED?]   [Freeze into Unit Regression]
        | verified
        v
  [Tiny Refactoring Step (0 new features)] -> All Tests GREEN -> Rename Drift
```

## Gotchas & LLM anti-patterns

- Chasing 100% line coverage while missing fatal logical states (like `a + b == 0` in `a / (a + b)`).
- Fixing a bug surfaced by a randomized property test without freezing the falsifying seed/inputs into a deterministic unit test.
- Combining a sweeping structural refactoring with new feature changes in the same PR, making failures impossible to diagnose.
- Writing fragile tests coupled to exact GUI pixel coordinates, server timestamps, or raw error string wording.
- Tolerating 'always failing' skipped tests or deferring tests to 'Test Later' (which reliably becomes 'Test Never').

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: 100% of test suites pass on every commit, core domain invariants are verified by automated property-based generators, intentional saboteur mutations trigger immediate test failures, and refactoring PRs preserve identical external behavior.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When an LLM writes both implementation and example-based unit tests, it mirrors its own bugs into the tests (double confirmation bias). Property-based invariant tests and saboteur mutation checks break this echo chamber immediately.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/pragmatic-programmer#while-you-are-coding
- Interactive chapter: https://software-engineering-brain.vercel.app/books/pragmatic-programmer#pragmatic-projects
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/pragmatic-programmer.md
