---
name: architecture-quantum-coupling
description: "Audit distributed architectures for hidden static coupling points (shared databases, monolithic UIs, global mediators) and dynamic synchronous entanglement across services. Use when evaluating microservices readiness, diagnosing cascading latency/elasticity bottlenecks, or verifying whether services actually form independent architecture quanta. Produces a quantum boundary map, static bootstrap inventory, and async decoupling plan."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)"
  source_sections: "Ch. 2: Discerning Coupling in Software Architecture (pp. 25–44 (PDF pp. 43–62)); Ch. 6: Pulling Apart Operational Data (pp. 131–184 (PDF pp. 149–202)); Ch. 14: Managing Analytical Data (pp. 381–398 (PDF pp. 399–416))"
  domain: "distributed-systems"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/architecture-quantum-coupling"
  raw_url: "https://software-engineering-brain.vercel.app/skills/architecture-quantum-coupling/SKILL.md"
---

# Architecture Quantum & Static/Dynamic Coupling Audit

> Source: **Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)** — Ch. 2: Discerning Coupling in Software Architecture (pp. 25–44 (PDF pp. 43–62)); Ch. 6: Pulling Apart Operational Data (pp. 131–184 (PDF pp. 149–202)); Ch. 14: Managing Analytical Data (pp. 381–398 (PDF pp. 399–416)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Count true architecture quanta by tracing every bootstrap dependency (DBs, UIs, brokers, orchestrators)—never confuse container count with independent quanta, and use async buffers whenever cross-quantum elasticity or fault-tolerance profiles diverge.

## Workflow checklist

Progress:
- [ ] Step 1: List every static bootstrap dependency per service: OS/runtime, transitive packages, database/schema, message broker presence, and frontend coupling.
- [ ] Step 2: Draw quantum boundaries enclosing any shared database, global orchestrator/ESB, or monolithic UI—confirm actual quantum count (1 vs. N).
- [ ] Step 3: Map runtime calls between quanta and compare operational profiles (scalability, elasticity/MTTS, availability) on caller and callee.
- [ ] Step 4: Classify every cross-quantum interaction on the 3D dynamic coupling space (Communication x Consistency x Coordination).
- [ ] Step 5: Replace synchronous cross-quantum calls with asynchronous message queues wherever operational envelopes differ significantly (e.g., 10x burst mismatch).

## Structural blueprint

```text
STATIC QUANTUM CHECK (Bootstrap Test)          DYNAMIC QUANTUM CHECK (Runtime)
  +--- Quantum 1 ---+    +--- Quantum 2 ---+     If Q1 elasticity >> Q2 elasticity:
  | [Micro-FE 1]    |    | [Micro-FE 2]    |     BAD:  [Q1] ===sync REST===> [Q2] (entangled!)
  | [Service 1]     |    | [Service 2]     |     GOOD: [Q1] --async queue--> [Q2] (buffered!)
  | [Isolated DB 1] |    | [Isolated DB 2] |
  +-----------------+    +-----------------+
  Warning: Shared DB OR Monolithic UI OR Global ESB collapses Q1+Q2 back into Quantum = 1!
```

## Gotchas & LLM anti-patterns

- Deploying 20 microservices against 1 shared database still yields Quantum = 1.
- A tightly coupled monolithic SPA synchronously calling backend microservices collapses multiple backend quanta back into 1.
- Broker presence is a static coupling dependency; sending a message across it is dynamic coupling.
- Analytical Data Product Quanta (DPQs) must stay operationally decoupled via async feeds, never inside operational ACID transactions.
- Decoupling absolutism ('zero coupling') creates unbuildable systems—coupling is about the right dosage.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every declared architecture quantum can boot, pass tests, deploy, and autoscale independently in staging without deploying sibling services or running shared schema migrations.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI coding agents routinely introduce hidden coupling by wiring new services with direct synchronous fetch/gRPC calls or querying another service's database directly; running a quantum audit catches these silent regressions before they harden in production.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#discerning-coupling
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#pulling-apart-operational-data
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#managing-analytical-data
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/arch-hard-parts.md
