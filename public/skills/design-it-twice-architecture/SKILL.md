---
name: design-it-twice-architecture
description: "Use before implementing any non-trivial class, module, API, or major modification to existing code. Forces comparing at least two radically different designs, designing whole cohesive abstractions instead of tactical patches, and investing 10–20% strategically."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "A Philosophy of Software Design (John K. Ousterhout)"
  source_sections: "Ch. 3: Working Code Isn't Enough (Strategic vs. Tactical Programming) (pp. 27–33); Ch. 11: Design it Twice (pp. 106–108); Ch. 16: Modifying Existing Code (pp. 150–155); Ch. 19: Software Trends (pp. 166–172)"
  domain: "software-design"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/design-it-twice-architecture"
  raw_url: "https://software-engineering-brain.vercel.app/skills/design-it-twice-architecture/SKILL.md"
---

# Design It Twice & Strategic Abstraction Increments

> Source: **A Philosophy of Software Design (John K. Ousterhout)** — Ch. 3: Working Code Isn't Enough (Strategic vs. Tactical Programming) (pp. 27–33); Ch. 11: Design it Twice (pp. 106–108); Ch. 16: Modifying Existing Code (pp. 150–155); Ch. 19: Software Trends (pp. 166–172).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never implement your first design instinct on a non-trivial module: sketch at least two radically different interface alternatives, evaluate trade-offs explicitly, design whole cohesive abstractions rather than tactical feature patches, and leave modified code cleaner than you found it.

## Workflow checklist

Progress:
- [ ] Step 1: Pause for 30–120 minutes (within your 10–20% strategic design budget) before coding any new core module or major refactor.
- [ ] Step 2: Sketch key method signatures and sample call-site usage for Option A (your instinct) AND Option B (a deliberately radically different paradigm).
- [ ] Step 3: Score both options on caller ease of use, interface simplicity, generality, and achievable performance; if both show friction, synthesize a cleaner Option C.
- [ ] Step 4: Run a second lightweight Design-It-Twice pass separately for internal implementation structures (simplicity + performance).
- [ ] Step 5: Build in increments of whole cohesive abstractions—not tactical feature-by-feature or test-by-test hacks—and back each completed abstraction with strong unit tests (writing a failing test first specifically for bug fixes).
- [ ] Step 6: When modifying existing code, ask 'How would this look if designed with this requirement from day one?' instead of applying the smallest tactical patch.

## Structural blueprint

```text
  Problem / New Requirement
      |
      +---> Option A (Instinct)        ---> Pros/Cons (Caller ease, Simplicity, Generality)
      |
      +---> Option B (Radically Diff)  ---> Pros/Cons (Expose hidden flaws of A!)
      |
      v
  Choose Best OR Synthesize Option C --> Repeat lightly for Implementation --> Unit Tests
```

## Gotchas & LLM anti-patterns

- The 'smart-people trap': assuming your first idea is good enough and skipping Option B out of overconfidence.
- Creating a fake 'strawman' Option B that only renames methods instead of exploring a genuinely different abstraction.
- Confusing 'Design It Twice' with waterfall over-planning—keep sketches lightweight (key signatures + call sites, not 30-page specs).
- Slipping into tactical 'minimal-diff' bug patches until cleanup looks too big to ever schedule.
- Using strict Red-Green TDD to avoid thinking holistically about a new class's abstraction.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: PR or design note documents at least two genuinely distinct interface options with explicit trade-off comparison, explains why the selected design minimizes complexity, and includes comprehensive unit tests.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI coding agents exhibit extreme first-draft anchoring and act as 10x tactical tornadoes if prompted to 'just implement X'—always prompt the agent to propose two radically different interfaces and compare caller ergonomics before writing any implementation.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#working-code-isnt-enough
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#design-it-twice
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#modifying-existing-code
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#software-trends
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/philosophy-design.md
