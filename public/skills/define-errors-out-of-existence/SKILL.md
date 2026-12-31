---
name: define-errors-out-of-existence
description: "Use when designing API error contracts, refactoring try-catch-heavy handlers, or hardening distributed failure paths. Slashes exception-handling sites using semantic error elimination, low-level masking, top-level aggregation, and fail-fast crashes."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "A Philosophy of Software Design (John K. Ousterhout)"
  source_sections: "Ch. 6: General-Purpose Modules are Deeper (pp. 54–64); Ch. 10: Define Errors Out Of Existence (pp. 91–105)"
  domain: "software-design"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/define-errors-out-of-existence"
  raw_url: "https://software-engineering-brain.vercel.app/skills/define-errors-out-of-existence/SKILL.md"
---

# Define Errors Out of Existence & Exception Simplification

> Source: **A Philosophy of Software Design (John K. Ousterhout)** — Ch. 6: General-Purpose Modules are Deeper (pp. 54–64); Ch. 10: Define Errors Out Of Existence (pp. 91–105).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Minimize the total number of places where exceptions must be handled: first redefine semantics so edge inputs are valid normal cases, then mask transient errors low, aggregate remaining errors at one high boundary, or crash cleanly on unrecoverable bugs.

## Workflow checklist

Progress:
- [ ] Step 1: Audit every thrown exception or error return: can operation semantics be redefined so the edge case is normal (e.g., idempotent `unset`, Unix open-file `unlink`, clamped `substring`, empty selection `start == end`)?
- [ ] Step 2: Eliminate boolean existence flags (`hasSelection`, `isNull`) by modeling empty/absent states as valid normal values that flow through regular code.
- [ ] Step 3: For transient infrastructure failures shared by many callers (lost packets, brief server stalls), mask and retry internally in the lowest shared layer.
- [ ] Step 4: For request-driven servers, define a request-abort exception hierarchy carrying clear messages and catch it ONCE in the top-level dispatcher (APOSD Fig 10.2), separating per-request errors from fatal process bugs.
- [ ] Step 5: Consider error promotion for very rare faults (like RAMCloud promoting corrupt objects to server crash recovery) so one heavily tested recovery path handles multiple failure modes.
- [ ] Step 6: Fail fast with clear diagnostics (`ckalloc`/abort) on unrecoverable bugs or OOM in non-replicated apps—never silently swallow critical failures callers genuinely need to know.

## Structural blueprint

```text
  Error Simplification Hierarchy (Fewest Handlers = Fewest Bugs):
  1. DEFINE AWAY  --> Normal semantics handle edges (0 handlers!)
  2. MASK LOW     --> Shared low-level lib retries/recovers (1 handler at bottom)
  3. AGGREGATE HI --> Top dispatcher catches RequestError subclasses (1 handler at top)
  4. JUST CRASH   --> Log diagnostics & abort on rare unrecoverable invariant/OOM faults
```

## Gotchas & LLM anti-patterns

- Over-defensive throwing on benign edge cases (deleting a missing key, out-of-range slicing), forcing every caller to write bug-prone clamping or catch blocks.
- Taking masking too far: catching and discarding genuine network/consensus/payment failures that upper layers MUST handle.
- Duplicating identical `try/catch` error-response blocks around every `getParameter` or DB call inside individual route handlers (APOSD Fig 10.1).
- Promoting frequent errors (like dropped network packets) into expensive full-server restarts.
- Leaving untested exception-recovery branches in production ('code that hasn't been executed doesn't work' — >90% of catastrophic distributed failures).

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Business handlers contain zero duplicated error-formatting try/catch blocks, edge inputs like empty ranges/idempotent deletes succeed cleanly without exceptions, and every remaining exception handler has an automated test.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

LLMs strongly over-generate defensive `try/catch` blocks and custom exception classes on every method—requiring this skill prevents AI-generated code from drowning in rarely executed error boilerplate.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#general-purpose-modules
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#define-errors-out-of-existence
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/philosophy-design.md
