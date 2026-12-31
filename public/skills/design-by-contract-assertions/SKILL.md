---
name: design-by-contract-assertions
description: "Use when specifying module interfaces, hardening error-handling boundaries, reviewing exception/assertion misuse, or preventing file/connection/lock leaks. Produces clear Pre/Post/Invariant contracts, clean fail-fast error propagation, production-safe assertions, and exception-safe resource scopes."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "The Pragmatic Programmer (David Thomas, Andrew Hunt)"
  source_sections: "Ch. 4: Pragmatic Paranoia (pp. 188–225)"
  domain: "pragmatic-craft"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/design-by-contract-assertions"
  raw_url: "https://software-engineering-brain.vercel.app/skills/design-by-contract-assertions/SKILL.md"
---

# Design by Contract, Crash-Early Assertions & Scoped Resource Balancing

> Source: **The Pragmatic Programmer (David Thomas, Andrew Hunt)** — Ch. 4: Pragmatic Paranoia (pp. 188–225).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Validate untrusted external inputs gracefully at the perimeter, enforce internal module rights/obligations via Design by Contract, keep side-effect-free assertions active in production to crash early on impossibilities, and balance every resource inside its allocating lexical scope.

## Workflow checklist

Progress:
- [ ] Step 1: Separate Perimeter Input Validation (expected bad external input -> friendly error) from Design by Contract Preconditions (caller bug -> fail fast).
- [ ] Step 2: Document and enforce Preconditions, Postconditions, and State/Class Invariants (plus inviolate Semantic Invariants like 'never double-charge') using guard clauses, types, or contract checks.
- [ ] Step 3: Eliminate catch-log-rethrow clutter and silent sentinel fallbacks (`NaN`, swallowed errors); add explicit `default` clauses to switches and let fatal invariant violations crash cleanly under supervisors.
- [ ] Step 4: Verify every assertion is 100% side-effect-free and keep assertions ENABLED in production (disabling only hot-path checks proven costly by profiling).
- [ ] Step 5: Balance every finite resource (files, DB transactions, sockets, locks, rotating logs) in the same lexical scope (`with`/RAII/blocks); when using `try...finally`, always call `allocate()` BEFORE `try`, acquire multi-resources in consistent order, and release in reverse.

## Structural blueprint

```text
  External Input -> [Perimeter Validator] --bad--> Graceful 4xx Error
                           | ok
                           v
  Internal Call  -> [DBC Precondition / Guards] --violated--> Crash Early!
                           | met
                           v
  Resource = alloc()  # OUTSIDE try!
  try { Core Logic + Side-Effect-Free Production Assertions }
  finally { release(Resource) }  # Reverse order for nested resources
```

## Gotchas & LLM anti-patterns

- Using `assert` to validate untrusted user form input instead of proper error handling.
- Putting mutating calls like `iter.nextElement()` inside `assert(...)`, creating Heisenbugs.
- Turning off assertions in production builds—discarding your safety net right when real-world chaos begins.
- Placing `thing = allocate_resource()` inside `try { ... } finally { deallocate(thing); }`, causing a crash in `finally` when allocation fails.
- Forgetting long-lived 'balancing over time' resources: unrotated log files, unbounded temp folders, and unpruned audit tables.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Zero side effects inside assertion predicates, assertions enabled in staging/production config, zero catch-and-swallow blocks, and leak/stress tests confirm flat open-handle counts under forced exception paths.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Coding LLMs habitually wrap generated code in overly broad `try/catch` blocks that log and swallow errors, hiding corrupt state. Use this skill to strip defensive clutter, enforce crisp contracts, and guarantee fail-fast correctness.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/pragmatic-programmer#pragmatic-paranoia
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/pragmatic-programmer.md
