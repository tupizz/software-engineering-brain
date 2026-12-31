---
name: deep-modules-interface-design
description: "Use when designing new classes, packages, libraries, or service APIs, or refactoring over-fragmented 'classitis' codebases. Produces deep, somewhat general-purpose modules with minimal common-case interfaces and zero shallow or conjoined wrappers."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "A Philosophy of Software Design (John K. Ousterhout)"
  source_sections: "Ch. 4: Modules Should Be Deep (pp. 34–43); Ch. 6: General-Purpose Modules are Deeper (pp. 54–64); Ch. 9: Better Together Or Better Apart? (pp. 79–90); Ch. 21: Decide What Matters (pp. 184–187)"
  domain: "software-design"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/deep-modules-interface-design"
  raw_url: "https://software-engineering-brain.vercel.app/skills/deep-modules-interface-design/SKILL.md"
---

# Deep Modules & Interface Depth Design

> Source: **A Philosophy of Software Design (John K. Ousterhout)** — Ch. 4: Modules Should Be Deep (pp. 34–43); Ch. 6: General-Purpose Modules are Deeper (pp. 54–64); Ch. 9: Better Together Or Better Apart? (pp. 79–90); Ch. 21: Decide What Matters (pp. 184–187).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Maximize the ratio of hidden functionality to interface complexity: prefer fewer, deeper, somewhat general-purpose modules over many tiny shallow classes or length-split conjoined methods.

## Workflow checklist

Progress:
- [ ] Step 1: Evaluate each module's rectangle: compare its interface surface (signatures + informal rules) against the real complexity hidden inside.
- [ ] Step 2: Eliminate classitis and trivial one-line wrappers whose documentation would be longer than their implementation.
- [ ] Step 3: Make interfaces 'somewhat general-purpose'—implementing today's functionality behind clean reusable primitives rather than caller-specific methods (e.g., `insert`/`delete` range instead of `backspace`).
- [ ] Step 4: Build universally desired features (like buffering or sequential access) in by default, separating rare opt-outs from the main path.
- [ ] Step 5: Merge Conjoined Methods that require flipping back and forth to understand; split a method ONLY to extract a standalone subtask or simplify caller APIs.
- [ ] Step 6: Push specialization UP into top-level application/UI policies or DOWN into pluggable drivers/action objects.

## Structural blueprint

```text
  [Caller / UI Policy (Specialized)]   <-- Push app-specific policy UP
                |
        ========+========   <-- Narrow, somewhat general-purpose interface
        |  DEEP MODULE  |       (Common case works automatically by default)
        |  Substantial  |
        |    Hidden     |   <-- Large hidden area (benefit >> interface cost)
        | Functionality |
        +-------+-------+
                |
        [Pluggable Drivers / Actions]  <-- Push concrete variants DOWN
```

## Gotchas & LLM anti-patterns

- Following Clean Code's '<10 lines per function' dogma blindly, shattering one clear 60-line deep method into 8 shallow conjoined helpers.
- Over-generalizing into overly primitive APIs (like char-by-char text ops) that force every caller to write boilerplate loops.
- Creating 'false abstractions' that look deceptively simple while omitting critical caller-needed semantics (e.g., durability or concurrency guarantees).
- Mixing general-purpose infrastructure (e.g., undo history list) with application-specific callbacks inside the same class (Special-General Mixture).
- Forcing common callers to assemble 3+ wrapper objects (Java FileInputStream + BufferedInputStream + ObjectInputStream style).

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every public class/module has an interface markedly simpler than its implementation, common-case usage takes 1–2 calls with automatic defaults, and zero Conjoined Methods or single-use UI-leaking helpers exist.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

LLMs default to enterprise-style classitis (Manager/Helper/Mapper/Wrapper chains) and Clean Code micro-fragmentation unless explicitly instructed to design deep modules with narrow, general-purpose interfaces.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#modules-should-be-deep
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#general-purpose-modules
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#better-together-or-better-apart
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#decide-what-matters
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/philosophy-design.md
