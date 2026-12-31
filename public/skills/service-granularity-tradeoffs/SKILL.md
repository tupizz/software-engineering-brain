---
name: service-granularity-tradeoffs
description: "Determine right-sized service boundaries objectively by balancing 6 Granularity Disintegrators (scope/function, code volatility, scalability/throughput, fault tolerance, security, extensibility) against 4 Granularity Integrators (ACID transactions, workflow chatter, shared domain code, data relationships). Use when splitting domain services into microservices or consolidating chatty nanoservices. Produces a force-balance matrix, stakeholder trade-off question, and granularity ADR."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)"
  source_sections: "Ch. 7: Service Granularity (pp. 185–216 (PDF pp. 203–234))"
  domain: "distributed-systems"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/service-granularity-tradeoffs"
  raw_url: "https://software-engineering-brain.vercel.app/skills/service-granularity-tradeoffs/SKILL.md"
---

# Service Granularity Force-Balance (Disintegrators vs. Integrators)

> Source: **Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)** — Ch. 7: Service Granularity (pp. 185–216 (PDF pp. 203–234)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never split a service on subjective 'Single Responsibility' opinions; split only when quantified Disintegrators outweigh all 4 Integrators, always verify leftover cohesion, and check if design-level controls (internal namespaces, gateway+mesh security) can preserve critical Integrators.

## Workflow checklist

Progress:
- [ ] Step 1: Measure statements, public entrypoints, git commit volatility, per-operation throughput, and table read/write matrices for the candidate service.
- [ ] Step 2: Evaluate all 6 Disintegrators with objective evidence (scope/cohesion, volatility, throughput divergence, crash isolation, PCI/PII access, confirmed extensibility).
- [ ] Step 3: Evaluate all 4 Integrators (mandatory ACID units, >30% or critical-path multi-hop workflow, >40% volatile shared domain code, bidirectional table cross-reads).
- [ ] Step 4: Verify 'leftover cohesion'—ensure no remaining service ends up with an incoherent catch-all name like 'Non-Email Notification Service'.
- [ ] Step 5: Draft a 2-sentence business trade-off statement, explore design-level mitigations (e.g., internal namespaces or gateway+mesh security), and publish the granularity ADR.

## Structural blueprint

```text
     6 DISINTEGRATORS (Split ->)          4 INTEGRATORS (<- Consolidate)
  +-------------------------------+      +----------------------------------+
  | Scope & Weak Cohesion         |      | 1. Mandatory ACID Transactions   |
  | High Code Volatility          |  vs  | 2. Workflow Chatter (>30% / hot) |
  | Throughput / Scale Divergence | <==> | 3. Shared Domain Code (>40%/hot) |
  | Fault Isolation (check name!) |      | 4. Data Relationships (strongest)|
  | PCI / PII Access Security     |      +----------------------------------+
  | Confirmed Extensibility       |
  +-------------------------------+
  Tip: Can design controls (internal namespaces / mesh security) keep ACID intact?
```

## Gotchas & LLM anti-patterns

- Splitting for Fault Tolerance delivers ZERO availability gain if the resulting services still call each other synchronously.
- Data Relationships (mutual cross-reads of owned tables) is the strongest integrator with the fewest viable workarounds.
- Cross-cutting infrastructure code (logging, auth) is NOT a granularity integrator; high-churn shared domain code IS.
- Splitting for speculative future extensibility adds permanent operational tax for variants that may never arrive.
- Not every domain in a microservices architecture needs to be broken into tiny microservices.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every service boundary has an ADR citing measured Disintegrator vs. Integrator scores, clear domain naming with strong cohesion, and <=30% non-critical multi-service workflow chatter.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When generating architectures from specs, LLMs reflexively create one microservice per database noun/entity; enforce this 6-vs-4 force balance so AI agents keep ACID-bound and bidirectionally coupled entities consolidated.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#service-granularity
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/arch-hard-parts.md
