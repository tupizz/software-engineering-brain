---
name: non-oo-c-legacy-seams
description: "Use when bringing procedural C, embedded firmware, or non-object-oriented legacy systems under fast host-machine unit tests. Orchestrates procedural Pinch Points, Link Seams, separated Preprocessing Seams, Function Pointer runtime seams, and incremental C-to-C++ `extern \"C\"` object wrapping."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Working Effectively with Legacy Code (Michael C. Feathers)"
  source_sections: "Ch. 4: The Seam Model (pp. 29–44); Ch. 19: My Project Is Not Object Oriented. How Do I Make Safe Changes? (pp. 231–244); Ch. 25: Dependency-Breaking Techniques (All 24 Techniques) (pp. 325–414)"
  domain: "legacy-evolution"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/non-oo-c-legacy-seams"
  raw_url: "https://software-engineering-brain.vercel.app/skills/non-oo-c-legacy-seams/SKILL.md"
---

# Non-OO & Procedural C Legacy Seams and Modernization

> Source: **Working Effectively with Legacy Code (Michael C. Feathers)** — Ch. 4: The Seam Model (pp. 29–44); Ch. 19: My Project Is Not Object Oriented. How Do I Make Safe Changes? (pp. 231–244); Ch. 25: Dependency-Breaking Techniques (All 24 Techniques) (pp. 325–414).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Test pure struct functions directly; intercept external I/O/library calls via Link Seams, isolated `#ifdef TESTING` headers, or Function Pointers—keeping test code out of production `.c` files—and evolve explicit runtime seams or C++ object wrappers for new behavior.

## Workflow checklist

Progress:
- [ ] Step 1: Check whether the target C function operates purely on passed structs/globals—if so, unit-test it directly on the host machine first.
- [ ] Step 2: For functions calling external hardware/OS/vendor routines, find a Pinch Point to minimize seam incisions.
- [ ] Step 3: Choose the cleanest non-OO seam: Link Seam (fake `.o` in test Makefile), separated Preprocessing Seam (`scannertestdefs.h` + `.tst` include under `-DTESTING`), or Replace Function with Function Pointer.
- [ ] Step 4: Write all new procedural logic in pure functions accepting data structs and function-pointer callbacks.
- [ ] Step 5: Where C++ compilation is feasible, apply `extern "C"` + Encapsulate Global References incrementally to unlock Object Seams and long-term modularization.

## Structural blueprint

```text
  Procedural C Function
    ├── Pure struct logic ──> Call directly in host C unit-test runner (Unity/CppUnitLite)
    └── Calls external I/O / library
          ├── Zero prod-edit needed? ──> [Link Seam (.o stub in test Makefile)]
          ├── Macro/static access?   ──> [Preprocessing Seam (separate testdefs.h + -DTESTING)]
          ├── Runtime flexibility?   ──> [Function Pointer Seam (typedef + swappable ptr)]
          └── C++ path available?    ──> [extern "C" + Encapsulate Global References -> Object Seam]
```

## Gotchas & LLM anti-patterns

- Embedding `#ifdef TESTING` test runners and assertions directly inside production `.c` files instead of separate header/test includes.
- Forgetting to keep production vs. test Makefile link targets glaringly distinct when using Link Seams.
- Overusing `#define` macro seams where fragile text expansion introduces subtle operator-precedence or argument-double-evaluation bugs.
- Using `Definition Completion` permanently and letting duplicate test-vs-prod C++ definitions drift out of sync.
- Assuming C code cannot be unit-tested off target hardware instead of cross-compiling logic modules on the host workstation.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Host-compiled C unit tests pass in <2 seconds with zero hardware attached, production `.c` files remain clean of inline test assertions, and new behavior uses explicit struct + function-pointer seams.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When prompting AI agents on legacy C/embedded codebases, explicitly forbid inline `#ifdef TESTING` clutter and specify whether to use Link Substitution, an isolated seam header, or Function Pointers so the agent respects embedded/ABI constraints.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#the-seam-model
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#non-oo-legacy-code
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#dependency-breaking-techniques
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/legacy-code.md
