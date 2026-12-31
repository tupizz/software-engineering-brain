---
name: test-harness-dependency-breakers
description: "Use whenever a legacy class refuses to compile or instantiate in a unit test, a method is trapped behind private/sealed/void barriers, or builds take forever. Maps exact obstacles (Irritating/Onion/Aliased Params, Hidden Deps, Blobs, Singletons, C++ Includes) to the safest Chapter 25 breaker."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Working Effectively with Legacy Code (Michael C. Feathers)"
  source_sections: "Ch. 7: It Takes Forever to Make a Change (pp. 77–86); Ch. 9: I Can't Get This Class into a Test Harness (pp. 105–136); Ch. 10: I Can't Run This Method in a Test Harness (pp. 137–150); Ch. 25: Dependency-Breaking Techniques (All 24 Techniques) (pp. 325–414)"
  domain: "legacy-evolution"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/test-harness-dependency-breakers"
  raw_url: "https://software-engineering-brain.vercel.app/skills/test-harness-dependency-breakers/SKILL.md"
---

# Test-Harness Instantiation & 24 Dependency-Breaking Techniques

> Source: **Working Effectively with Legacy Code (Michael C. Feathers)** — Ch. 7: It Takes Forever to Make a Change (pp. 77–86); Ch. 9: I Can't Get This Class into a Test Harness (pp. 105–136); Ch. 10: I Can't Run This Method in a Test Harness (pp. 137–150); Ch. 25: Dependency-Breaking Techniques (All 24 Techniques) (pp. 325–414).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Attempt `new TargetClass()` in a test immediately so the compiler names exact blockers, then apply the lowest-risk Chapter 25 technique that preserves production callers and avoids parallel interface hierarchies or reflection cheats.

## Workflow checklist

Progress:
- [ ] Step 1: Write a bare `testCreate()` instantiating the target class and let the compiler/runtime report the first actual blocker.
- [ ] Step 2: Match the obstacle to the minimal breaker: unused param -> Pass Null; concrete param -> Extract Interface; hidden `new` -> Parameterize Constructor; sealed param -> Adapt Parameter; deep aliased hierarchy -> Subclass & Override Method.
- [ ] Step 3: For Construction Blobs: use Extract & Override Factory Method in Java/C#, or Extract & Override Getter / Supersede Instance Variable in C++.
- [ ] Step 4: For Singletons/Globals: use Replace Global Reference with Getter (local) or Introduce Static Setter + `tearDown()` reset (shared); for static utility cling -> Introduce Instance Delegator.
- [ ] Step 5: For slow builds: apply Extract Implementer + package separation to install a Compilation Firewall.

## Structural blueprint

```text
  Compiler / Runtime Blocker?
    ├── Irritating/Onion Param ──> Pass Null  OR  Extract Interface / Implementer
    ├── Sealed/Final Param     ──> Adapt Parameter (thin wrapper interface)
    ├── Hidden `new` in Ctor   ──> Parameterize Constructor (keep delegating overload)
    ├── Construction Blob      ──> Factory Method (Java/C#) | Lazy Getter / Supersede (C++)
    ├── Singleton / Static     ──> Global->Getter | Static Setter+tearDown | Instance Delegator
    ├── Aliased Hierarchy      ──> Subclass & Override Method (NO parallel interfaces!)
    └── Void UI Side Effect    ──> Command/Query Extraction + Subclass & Override
```

## Gotchas & LLM anti-patterns

- Using `Extract and Override Factory Method` inside a C++ constructor—virtual dispatch will NOT call the subclass override.
- Forgetting to reset static singletons in `tearDown()` after `Introduce Static Setter`, causing order-dependent flaky tests.
- Building ugly mirrored parallel interface hierarchies (`IPermit`/`IFacilityPermit`/`IOriginationPermit`) instead of Subclass & Override Method.
- Relying on reflection (`setAccessible(true)`) to test private methods, permanently hiding god-class SRP violations.
- Leaving `Supersede Instance Variable` or `Primitivize Parameter` scars in production callers instead of isolating them strictly to tests.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: The target class instantiates and target method executes in <10ms with zero real DB/network/UI windows, zero production caller regressions, and clean static state reset in `tearDown()`.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Give AI agents the exact Chapter 25 technique name in your prompt (e.g., 'Apply Parameterize Constructor preserving the existing constructor overload')—named surgical patterns dramatically reduce speculative multi-file agent rewrites.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#takes-forever-build-dependencies
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#class-into-test-harness
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#method-into-test-harness
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#dependency-breaking-techniques
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/legacy-code.md
