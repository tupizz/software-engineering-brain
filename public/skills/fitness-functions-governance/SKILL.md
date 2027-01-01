---
name: fitness-functions-governance
description: "Use when preventing architectural drift, enforcing layer or modular-monolith boundaries, blocking cyclic dependencies, monitoring Cyclomatic Complexity, or verifying runtime SLAs and LLM evals. Produces executable CI fitness tests (ArchUnit/NetArchTest/PyTestArch/TSArch) and operational monitors."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Fundamentals of Software Architecture (Mark Richards, Neal Ford)"
  source_sections: "Ch. 6: Measuring and Governing Architecture Characteristics (pp. 144–162); Ch. 10: Layered Architecture Style (pp. 251–267); Ch. 11: Modular Monolith Architecture Style (pp. 268–287); Ch. 26: Architectural Intersections (pp. 776–800)"
  domain: "architecture-foundations"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/fitness-functions-governance"
  raw_url: "https://software-engineering-brain.vercel.app/skills/fitness-functions-governance/SKILL.md"
---

# Automated Architectural Fitness Functions & CI Governance

> Source: **Fundamentals of Software Architecture (Mark Richards, Neal Ford)** — Ch. 6: Measuring and Governing Architecture Characteristics (pp. 144–162); Ch. 10: Layered Architecture Style (pp. 251–267); Ch. 11: Modular Monolith Architecture Style (pp. 268–287); Ch. 26: Architectural Intersections (pp. 776–800).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Encode every critical structural and operational architectural invariant as an automated CI or runtime fitness function, and explain its 'why' to developers before gating builds.

## Workflow checklist

Progress:
- [ ] Step 1: Map each Top 3 characteristic and accepted ADR Compliance rule to an objective operational, structural, or process metric.
- [ ] Step 2: Add build-time structural fitness tests (ArchUnit, NetArchTest, PyTestArch, TSArch, dependency-cruiser) blocking cyclic dependencies and illegal layer/module imports.
- [ ] Step 3: Set Cyclomatic Complexity thresholds (<5 ideal, <10 ceiling) and anti-gaming checks (e.g., banning assertion-free unit tests).
- [ ] Step 4: Pair averages with tail-latency percentiles (p95/p99), page weight budgets, or cache/memory/sync-lag operational monitors.
- [ ] Step 5: Review fitness-function rationale collaboratively with developers so checks act as safety nets rather than Ivory Tower policing.

## Structural blueprint

```text
[Commit / PR] ---> [Build-Time Structural Fitness Functions (CI)]
                       |- Zero Package/Module Cycles
                       |- Layer & Domain Module Boundaries (ArchUnit/TSArch)
                       |- Cyclomatic Complexity (<10) + Test Assertion Check
                       v
[Production]  ---> [Runtime Operational Fitness Functions]
                       |- p95/p99 Latency & Statistical Anomaly Alerts
                       |- Cache RAM / Sync Lag / Queue Depth / LLM Evals
                       |- Controlled Chaos & Conformity/Security Sweeps
```

## Gotchas & LLM anti-patterns

- Relying on manual code reviews alone—IDE auto-imports introduce cyclic dependencies weeks before review catches them.
- Goodhart's Law / metric gaming: developers writing assertion-less tests to satisfy naive code-coverage gates.
- Measuring only average response times while 1% tail-latency outliers ruin user experience.
- Turning on obscure build-breaking checks without explaining their rationale to the team.
- Deploying production chaos experiments before observability and automated recovery exist.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Intentionally adding one forbidden cross-module import or cyclic dependency fails CI automatically with a clear error message pointing to the violated ADR.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** 12-module repo with 6 structural defects (cycle, 2 closed-layer bypasses, Ex 11-4 pair, Ex 11-3 cap >5, CC=14) + p99=1,850ms tail latency
- **Without skill:** Manual review + average-only SLA check -> 0/6 structural violations caught, avg=81.80ms (<100ms) misses 1,850ms p99 tail breach
- **With skill:** Automated CI structural suite + p99 tail monitor -> 6/6 structural violations caught (100%) and catches 1,850ms p99 SLA breach immediately
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-fsa2.mjs`

## Why this matters in the AI coding era

Generative AI coding tools routinely brute-force complex functions (high CC) and auto-import across forbidden module boundaries; CI fitness functions are the fastest, most reliable guardrail to govern AI-generated PRs.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#measuring-and-governing-architecture-characteristics
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#layered-architecture
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#modular-monolith-architecture
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#architectural-intersections
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/fundamentos-arq.md
