---
name: welc-dependency-breaking-catalog
description: "Select and execute the exact right Chapter 25 dependency-breaking technique from all 24 catalog patterns while honoring strict C++, Java, C#, and Ruby language rules and Chapter 23 pre-test safety (`Preserve Signatures`, `Lean on the Compiler` inheritance blind spot, `Pair Programming`). Prevents C++ virtual-in-constructor bugs, C++ non-virtual Extract Interface dispatch changes, and Once Dilemma traps."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Working Effectively with Legacy Code (Michael C. Feathers)"
  source_sections: "Ch. 9: I Can't Get This Class into a Test Harness (pp. 105–136); Ch. 10: I Can't Run This Method in a Test Harness (pp. 137–150); Ch. 14: Dependencies on Libraries Are Killing Me (pp. 197–198); Ch. 23: How Do I Know That I'm Not Breaking Anything? (pp. 309–318); Ch. 25: Dependency-Breaking Techniques (All 24 Techniques) (pp. 325–414)"
  domain: "legacy-evolution"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/welc-dependency-breaking-catalog"
  raw_url: "https://software-engineering-brain.vercel.app/skills/welc-dependency-breaking-catalog/SKILL.md"
---

# WELC 24-Technique Dependency-Breaking Catalog & Language-Safe Selection

> Source: **Working Effectively with Legacy Code (Michael C. Feathers)** — Ch. 9: I Can't Get This Class into a Test Harness (pp. 105–136); Ch. 10: I Can't Run This Method in a Test Harness (pp. 137–150); Ch. 14: Dependencies on Libraries Are Killing Me (pp. 197–198); Ch. 23: How Do I Know That I'm Not Breaking Anything? (pp. 309–318); Ch. 25: Dependency-Breaking Techniques (All 24 Techniques) (pp. 325–414).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Match the exact blocker symptom and language to the least-invasive Chapter 25 technique, apply `Preserve Signatures` (except explicitly noted `Adapt Parameter`), check C++ constructor/non-virtual traps, and audit inheritance before trusting `Lean on the Compiler`.

## Workflow checklist

Progress:
- [ ] Step 1: Match blocker to technique: unmodifiable wide param (`HttpServletRequest`) -> `Adapt Parameter`; modifiable concrete param -> `Extract Interface`; ideal interface name on standalone class -> `Extract Implementer`; stateless method on uninstantiable class -> `Expose Static Method`; stateful monster on uninstantiable class -> `Break Out Method Object`.
- [ ] Step 2: Check C++ constructor rules strictly: NEVER use `Extract and Override Factory Method` in C++ (virtual calls don't dispatch to derived classes!); use `Parameterize Constructor`, `Extract and Override Getter` (if member unused in ctor), or `Supersede Instance Variable` (if created AND used in ctor).
- [ ] Step 3: Check C++ `Extract Interface` non-virtual trap: if base class has subclasses defining the same non-virtual signature (`BondRegistry`/`PremiumRegistry`), add a newly named virtual delegator instead of virtualizing the colliding method.
- [ ] Step 4: Guard singletons & globals: own singleton -> `Introduce Static Setter` (+ `setUp`/`tearDown` reset) or `Replace Global Reference with Getter`; unmodifiable vendor singleton (Once Dilemma) -> thin wrapper; co-used C++ globals -> `Encapsulate Global References`.
- [ ] Step 5: Guard `Lean on the Compiler` against its #1 blind spot: inheritance (commenting out an overriding method silently falls back to a concrete superclass method with 0 compile errors!).

## Structural blueprint

```text
[Dependency Blocker] -> Check Language (C++ / Java / C# / C / Ruby)
  |-- Wide unmodifiable param?      -> Adapt Parameter (NO Preserve Signatures)
  |-- Constructor `new` in C++?     -> Parameterize Ctor | Lazy Getter | Supersede Var (NEVER Factory Method!)
  |-- Build-breaking UI/Platform?   -> Push Down Dependency (abstract base + Platform* subclass)
  |-- Singleton (owned vs vendor)?  -> Introduce Static Setter (+ tearDown) vs Thin Wrapper (Once Dilemma)
  +-- Every Pre-Test Edit           -> Preserve Signatures + Lean on Compiler (check inheritance!) + Pair
```

## Gotchas & LLM anti-patterns

- Attempting `Extract and Override Factory Method` inside a C++ constructor (silently calls base class method!).
- Using C++ default constructor arguments (`= new Dep`) in headers instead of chained overloads, destroying forward-declaration compile speed.
- Virtualizing a non-virtual C++ base method during `Extract Interface` when subclasses share the signature (`BondRegistry`/`PremiumRegistry`).
- Assuming 0 compile errors after commenting out a method proves it is unused without checking concrete superclass methods.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Selected technique respects language semantics (C++/Java/C#/Ruby), preserves signatures cleanly where applicable, passes compiler checks with inheritance audited, and leaves zero global test pollution.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** Language-safe Chapter 25 selection: C++ ctor creating+using member (`Supersede Instance Variable`), wide J2EE `HttpServletRequest` (`Adapt Parameter`), C++ non-virtual `Extract Interface` collision (`BondRegistry`), Once Dilemma vendor singleton, and `Lean on the Compiler` inheritance blind spot
- **Without skill:** Suggested broken Factory Method in C++ ctor, impossible Extract Interface on HttpServletRequest, silently broke C++ subclass dispatch, tried static setter on vendor singleton, missed superclass `getX()` fallback -> 0/5 checks passed
- **With skill:** Picked `Supersede Instance Variable`, `Adapt Parameter`, new virtual delegator, thin wrapper for Once Dilemma, and audited superclass before trusting 0 compile errors -> 5/5 checks passed (100%)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-welc.mjs`

## Why this matters in the AI coding era

LLMs routinely suggest `Extract and Override Factory Method` in C++ or C++ default-arg headers that wreck build times. Grounding the agent in Chapter 25's exact language rules prevents silent bugs.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#class-into-test-harness
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#method-into-test-harness
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#library-dependencies
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#safe-editing-without-tests
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#dependency-breaking-techniques
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/legacy-code.md
