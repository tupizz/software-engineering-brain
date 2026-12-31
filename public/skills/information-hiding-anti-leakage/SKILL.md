---
name: information-hiding-anti-leakage
description: "Use when decomposing parsers, codecs, protocols, multi-layer backends, or auditing PRs for coupling. Eliminates information leakage, temporal decomposition, pass-through methods/variables, and shallow decorators so each secret lives in one layer."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "A Philosophy of Software Design (John K. Ousterhout)"
  source_sections: "Ch. 5: Information Hiding (and Leakage) (pp. 44–53); Ch. 7: Different Layer, Different Abstraction (pp. 65–74); Ch. 9: Better Together Or Better Apart? (pp. 79–90)"
  domain: "software-design"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/information-hiding-anti-leakage"
  raw_url: "https://software-engineering-brain.vercel.app/skills/information-hiding-anti-leakage/SKILL.md"
---

# Information Hiding, Anti-Leakage & Layer Integrity

> Source: **A Philosophy of Software Design (John K. Ousterhout)** — Ch. 5: Information Hiding (and Leakage) (pp. 44–53); Ch. 7: Different Layer, Different Abstraction (pp. 65–74); Ch. 9: Better Together Or Better Apart? (pp. 79–90).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Decompose modules by knowledge secrets rather than runtime execution order, ensure every layer introduces a genuinely different abstraction, and never leak internal representations via getters or pass-through plumbing.

## Workflow checklist

Progress:
- [ ] Step 1: List every format, protocol, schema, or storage secret in the feature and verify each secret lives inside EXACTLY ONE module (no back-door leakage between Reader and Writer).
- [ ] Step 2: Replace temporal decomposition ('read class -> parse class -> write class') with knowledge-centered modules (e.g., one `HttpRequest` reading, framing, parsing, and URL-decoding).
- [ ] Step 3: Eliminate getters returning mutable internal collections (`getParams()` returning internal `Map`) in favor of typed domain queries (`getIntParameter(name)`).
- [ ] Step 4: Eliminate pass-through methods across adjacent layers via direct lower-class exposure, responsibility redistribution, or class merging (APOSD Fig 7.1).
- [ ] Step 5: Audit every Decorator/Wrapper against four alternatives (add to base, merge with caller, combine decorators, or standalone class) before keeping it.
- [ ] Step 6: Replace multi-hop pass-through variables with a shared object or an immutable per-instance `Context` injected strictly via constructors.

## Structural blueprint

```text
  BAD (Temporal + Pass-Through)        GOOD (Knowledge-Centered + Context)
  [SocketReader] --leaks HTTP-->       [HttpRequest] (owns ALL HTTP wire format)
  [HttpParser]   --leaks Map--->         - hides framing, headers, URL-encoding
  [Service]      --pass-through->        - exposes typed getIntParameter(name)
  [m1(cert)->m2(cert)->m3(cert)]       [Immutable AppContext] -> injected in ctors
```

## Gotchas & LLM anti-patterns

- Confusing `private` fields + public getters/setters with real information hiding—exposing private state through getters still leaks internal representation.
- Splitting format reading and format writing into separate modules that duplicate wire-format knowledge (classic back-door leakage).
- Removing legitimate dispatchers/routers or peer interface implementations (like disk drivers) when hunting pass-through methods.
- Letting a `Context` object mutate freely or accumulate undocumented random globals instead of keeping fields immutable and cohesive.
- Exposing a public API that mirrors internal storage layout (e.g., line-oriented API over line-array storage).

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Changing any wire format, file schema, or internal collection impacts at most 1 module; zero adjacent classes have >30% pass-through methods; zero raw internal collections are returned.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When asked to build a 'clean layered architecture' or 'data pipeline', LLMs habitually generate temporal Reader/Parser/Validator pipelines and Controller->Service->Repo pass-through stacks—this skill explicitly blocks both.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#information-hiding-and-leakage
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#different-layer-different-abstraction
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#better-together-or-better-apart
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/philosophy-design.md
