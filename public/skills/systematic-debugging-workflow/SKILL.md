---
name: systematic-debugging-workflow
description: "Use when triaging crashes, intermittent production bugs, regressions across releases, failing data pipelines, or mysterious library errors. Enforces a disciplined, evidence-driven debugging workflow (reproduce via failing test, read full error, binary chop, trace, rubber duck, prove assumptions) instead of guesswork."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "The Pragmatic Programmer (David Thomas, Andrew Hunt)"
  source_sections: "Ch. 3: The Basic Tools (pp. 143–187); Ch. 7: While You Are Coding (pp. 324–402)"
  domain: "pragmatic-craft"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/systematic-debugging-workflow"
  raw_url: "https://software-engineering-brain.vercel.app/skills/systematic-debugging-workflow/SKILL.md"
---

# Systematic Debugging, Binary Chop & Root-Cause Proof

> Source: **The Pragmatic Programmer (David Thomas, Andrew Hunt)** — Ch. 3: The Basic Tools (pp. 143–187); Ch. 7: While You Are Coding (pp. 324–402).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never edit code to fix a bug until you have read the full error message, reproduced the failure with a single-command failing test, localized the root cause via binary chop or structured tracing, and proven your broken assumption.

## Workflow checklist

Progress:
- [ ] Step 1: Suppress panic and blame ('fix the problem, not the blame'); ensure the codebase compiles cleanly with warnings enabled.
- [ ] Step 2: Read the entire error message, stack trace, and exact user reproduction steps (watch the reporter directly if third-hand details are fuzzy).
- [ ] Step 3: Write a single-command automated failing test that reliably reproduces the bug BEFORE touching production code.
- [ ] Step 4: Localize in O(log2 N) via Binary Chop: run `git bisect run` for release regressions, halve crashing datasets, or bisect long stack traces; use consistent timestamped trace logs for async/concurrency bugs.
- [ ] Step 5: Apply 'select isn't broken' (check your own calls and docs before blaming OS/frameworks) and Rubber Duck every assumption aloud until proven; after fixing, search for sibling larval bugs and keep the permanent regression test ('Find Bugs Once').

## Structural blueprint

```text
  [Bug Report] -> [Read Full Error + Clean Build] -> [1-Command Failing Test]
                                                             |
        +------------------------+---------------------------+
        v                        v                           v
  [Binary Chop O(log n)]   [Timestamped Trace]      [Rubber Duck / Docs]
  git bisect / halve data  async / race / leaks     prove every assumption
        +------------------------+---------------------------+
                                 v
             [Fix Root Cause + Check Sibling Bugs + Keep Test]
```

## Gotchas & LLM anti-patterns

- Tabbing straight to source code without reading the actual exception text, line number, or inner cause.
- Patching the visible symptom (like adding `+1` to an off-by-one timezone glitch) instead of proving and fixing the root model.
- Blaming the compiler, database, OS, or library ('select is broken') and wasting days writing workarounds for your own API misuse.
- Using interactive breakpoints on race conditions or event-driven timing bugs where pausing execution hides the failure (Heisenbug).
- Deleting the ad-hoc reproduction script after fixing the bug instead of turning it into a permanent automated regression test.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every bug-fix PR includes a deterministic regression test that fails before the patch and passes after, names the proven root cause (not a guess), and documents any sibling occurrences fixed.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI agents frequently fall into shotgun-debugging loops—mutating code repeatedly without isolating a failing test or blaming library bugs. Force the agent to reproduce with a single failing command and run `git bisect`/proof checks before proposing any patch.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/pragmatic-programmer#the-basic-tools
- Interactive chapter: https://software-engineering-brain.vercel.app/books/pragmatic-programmer#while-you-are-coding
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/pragmatic-programmer.md
