---
name: characterization-testing-safety-net
description: "Use before refactoring or modifying undocumented legacy logic whose real production behavior is uncertain. Runs Feathers' 5-step empirical characterization probe loop, exercises branches and numeric/type conversions, and organizes readable living documentation tests."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Working Effectively with Legacy Code (Michael C. Feathers)"
  source_sections: "Ch. 13: I Need to Make a Change, but I Don't Know What Tests to Write (pp. 185–196); Ch. 16: I Don't Understand the Code Well Enough to Change It (pp. 209–214); Ch. 18: My Test Code Is in the Way (pp. 227–230)"
  domain: "legacy-evolution"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/characterization-testing-safety-net"
  raw_url: "https://software-engineering-brain.vercel.app/skills/characterization-testing-safety-net/SKILL.md"
---

# Characterization Testing & Empirical Behavior Lock-Down

> Source: **Working Effectively with Legacy Code (Michael C. Feathers)** — Ch. 13: I Need to Make a Change, but I Don't Know What Tests to Write (pp. 185–196); Ch. 16: I Don't Understand the Code Well Enough to Change It (pp. 209–214); Ch. 18: My Test Code Is in the Way (pp. 227–230).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Record what deployed legacy code actually produces today via intentional failing-assertion probes—never guess requirements or silently 'fix' suspected production bugs during characterization.

## Workflow checklist

Progress:
- [ ] Step 1: Execute the 5-step loop: call SUT -> write intentional failing assertion -> read observed runtime value -> update test to expect observed value -> repeat.
- [ ] Step 2: Target the exact branches, edge inputs, and invariants touching your planned change rather than exhaustively testing untouched methods.
- [ ] Step 3: Choose non-trivial inputs that actively exercise numeric/string/null conversions (e.g., fractional decimals that catch accidental integer truncation).
- [ ] Step 4: Annotate any seemingly defective observed behavior as `// SUSPICIOUS` and escalate to stakeholders rather than silently altering deployed semantics.
- [ ] Step 5: Order tests pedagogically (main intent first, quirks second) using ergonomic `*Test`/`Fake*`/`Testing*` naming.

## Structural blueprint

```text
  [Call Legacy SUT] -> [Assert Dummy Value (FAILS)] -> [Read Actual Runtime Output]
          ^                                                        |
          |                                                        v
  [Next Branch / Conversion / Edge Case] <--------- [Lock Actual Value (PASSES)]
```

## Gotchas & LLM anti-patterns

- Writing 'sunny day' integer inputs that pass even when refactoring silently narrows `double` to `long`.
- Silently 'fixing' an odd legacy quirk in deployed software when downstream scripts rely on that exact output.
- Generating giant opaque golden-master JSON blobs without knowing which conditional paths were actually covered.
- Applying the Method Use Rule inconsistently—calling untested legacy methods from new code without characterizing them first.
- Letting tests drift into unreadable random ordering instead of serving as executable class documentation.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every target branch and type conversion has a passing characterization test proven by temporarily mutating the branch/cast and confirming the test turns red.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

LLMs love writing 'speculative' unit tests based on what a function name sounds like it SHOULD do—and then editing production code when tests fail! Explicitly force agents to run the 5-step empirical characterization loop first with zero production edits allowed.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#characterization-tests
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#understanding-unfamiliar-code
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#test-code-organization
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/legacy-code.md
