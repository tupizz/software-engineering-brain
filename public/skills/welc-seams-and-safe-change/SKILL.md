---
name: welc-seams-and-safe-change
description: "Enforce Feathers' Cover-and-Modify discipline on legacy codebases: audit candidate unit tests against all 4 strict unit-test rules (no DB, network, filesystem, or special env config; <100ms), verify both a Seam and an Enabling Point before editing, and choose cleanly among Sprout Method, Sprout Class, Wrap Method, Wrap Class (Decorator), and Programming by Difference (with both LSP rules)."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Working Effectively with Legacy Code (Michael C. Feathers)"
  source_sections: "Ch. 1: Changing Software (pp. 3–8); Ch. 2: Working with Feedback (pp. 9–20); Ch. 3: Sensing and Separation (pp. 21–28); Ch. 4: The Seam Model (pp. 29–44); Ch. 6: I Don't Have Much Time and I Have to Change It (pp. 57–76); Ch. 8: How Do I Add a Feature? (pp. 87–104)"
  domain: "legacy-evolution"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/welc-seams-and-safe-change"
  raw_url: "https://software-engineering-brain.vercel.app/skills/welc-seams-and-safe-change/SKILL.md"
---

# WELC Seams, Unit-Test Rules & Safe Change Tactics

> Source: **Working Effectively with Legacy Code (Michael C. Feathers)** — Ch. 1: Changing Software (pp. 3–8); Ch. 2: Working with Feedback (pp. 9–20); Ch. 3: Sensing and Separation (pp. 21–28); Ch. 4: The Seam Model (pp. 29–44); Ch. 6: I Don't Have Much Time and I Have to Change It (pp. 57–76); Ch. 8: How Do I Add a Feature? (pp. 87–104).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Reject slow/I/O-coupled tests as unit tests, verify an Enabling Point exists for every seam, and isolate urgent new behavior via Sprout or Wrap (preserving signatures and checking LSP) instead of editing uncovered legacy methods inline.

## Workflow checklist

Progress:
- [ ] Step 1: Verify candidate unit tests violate ZERO of Feathers' 4 rules (no database, no network, no filesystem, no special environment editing; individual test <100ms).
- [ ] Step 2: Identify both Sensing and Separation needs plus the exact Seam and Enabling Point (eliminating inline `new Concrete()` blockers).
- [ ] Step 3: Select Sprout Method (small logic) vs. Sprout Class (host class uninstantiable) vs. Wrap Method (temporal coupling before/after) vs. Wrap Class/Decorator (independent responsibility without bloating original class).
- [ ] Step 4: When using Programming by Difference (subclassing), honor both LSP rules of thumb: avoid overriding concrete methods, and if unavoidable, check whether `super` should be called.

## Structural blueprint

```text
[Untested Legacy Method]
  |-- Audit 4 Unit-Test Rules (DB=0, Net=0, FS=0, Env=0, <100ms)
  |-- Verify Seam + Enabling Point (Object > Link > Preprocessing)
  +-- Pick Safe Change Tactic:
       |-- New logic inline?       --> Sprout Method / Sprout Class
       |-- Before/After behavior?  --> Wrap Method / Wrap Class (Decorator)
       +-- Variant subclass?       --> Programming by Difference (LSP Check)
```

## Gotchas & LLM anti-patterns

- Treating a 400ms SQLite/Docker database test as a fast unit test and skipping in-memory seams.
- Calling a method on a locally constructed `new MailSender()` and thinking it is an Object Seam (zero enabling point!).
- Using Wrap Method when the new behavior has nothing conceptually to do with the original method (use Wrap Class / Decorator instead).
- Overriding a concrete method without calling `super` in Programming by Difference (`AnonymousMessageForwarder` LSP bug).

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: All unit tests pass all 4 isolation rules under 100ms each, every seam names its enabling point, and Sprout/Wrap/LSP selections match the exact structural context.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** Enforcing Feathers' 4 strict unit-test rules (<100ms, no DB/net/FS/env), detecting missing Enabling Point on inline `new Concrete()`, choosing Wrap Class (Decorator) vs. Wrap Method, and catching both LSP rules on Programming by Difference
- **Without skill:** Accepted 3 DB/FS/Env tests as unit tests, mistook inline `new` for an Object Seam, bloated host with Wrap Method, missed both LSP violations -> 0/4 checks passed
- **With skill:** Enforced all 4 strict unit-test rules (<100ms), flagged missing Enabling Point, selected Wrap Class (Decorator), caught both LSP violations -> 4/4 checks passed (100%)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-welc.mjs`

## Why this matters in the AI coding era

AI agents love editing 300-line legacy methods inline; requiring them to declare Seam + Enabling Point + Sprout/Wrap choice upfront eliminates Edit-and-Pray diffs.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#changing-software
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#working-with-feedback
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#sensing-and-separation
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#the-seam-model
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#not-much-time-sprout-wrap
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#adding-a-feature-tdd-difference
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/legacy-code.md
