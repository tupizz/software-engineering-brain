---
name: architecture-quantum-scoping
description: "Use when deciding between monolithic and distributed architectures, defining service boundaries, or auditing whether existing 'microservices' are actually a 1-quantum distributed monolith. Traces static coupling (shared DBs/libs) and dynamic synchronous entanglement to map true quantum boundaries."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Fundamentals of Software Architecture (Mark Richards, Neal Ford)"
  source_sections: "Ch. 7: Scope of Architecture Characteristics (pp. 163–181); Ch. 14: Service-Based Architecture Style (pp. 332–361); Ch. 18: Microservices Architecture (pp. 545–596)"
  domain: "architecture-foundations"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/architecture-quantum-scoping"
  raw_url: "https://software-engineering-brain.vercel.app/skills/architecture-quantum-scoping/SKILL.md"
---

# Architecture Quantum Scoping & Monolith-vs-Distributed Analysis

> Source: **Fundamentals of Software Architecture (Mark Richards, Neal Ford)** — Ch. 7: Scope of Architecture Characteristics (pp. 163–181); Ch. 14: Service-Based Architecture Style (pp. 332–361); Ch. 18: Microservices Architecture (pp. 545–596).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

If one uniform set of architectural characteristics satisfies the entire system, stay monolithic (1 quantum); create multiple quanta only where divergent operational or release '-ilities' justify distributed complexity.

## Workflow checklist

Progress:
- [ ] Step 1: Cluster system capabilities by their required operational and engineering '-ilities' (like Go Green's Public, Assessment, and Back-Office clusters).
- [ ] Step 2: Count true Static Quanta by tracing shared databases, shared UIs, and shared domain libraries—any shared DB merges services into 1 static quantum.
- [ ] Step 3: Trace Dynamic Quantum Entanglement: identify synchronous calls linking high-elasticity quanta to slow/low-throughput quanta.
- [ ] Step 4: Decouple mismatched operational quanta using asynchronous message queues (buffering bursts and preserving independent fault tolerance).
- [ ] Step 5: Match persistence topology (Monolithic DB, Domain DBs, or DB-per-Service) to the required quantum count.

## Structural blueprint

```text
[Capability Analysis] -> Divergent '-ilities' Profiles?
   |-- NO  (1 profile)  --> 1 Quantum  --> Monolithic Style (Modular Monolith / Microkernel)
   |-- YES (>1 profile) --> N Quanta   --> Distributed Style (Service-Based / Microservices / EDA)

   Quantum Integrity Audit:
   [Q1: Public (Scale 5)] ==async queue==> [Q2: Payment (500ms/tx)]  (DECOUPLED QUANTA)
   [Svc A] --sync--> [Svc B] ---> (Shared DB)                        (ACTUALLY 1 QUANTUM!)
```

## Gotchas & LLM anti-patterns

- Counting Git repos instead of static/dynamic coupling—20 services sharing 1 DB still form 1 quantum.
- Ignoring Dynamic Quantum Entanglement: a synchronous HTTP call to a slow legacy payment service drags the caller down to the slowest link.
- Splitting quanta solely by functional nouns (Entity Trap) when all parts share the exact same scaling and security profile.
- Forgetting that blocking Request-Reply over async queues still creates dynamic synchronous coupling.
- Overlooking cloud vendor constraints (shared VPC/AZ or managed DB ceilings) inside quantum boundaries.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every claimed architectural quantum has independent deployment, its own data store (or explicitly documented shared zone), high functional cohesion, and zero unbuffered synchronous calls to slower quanta.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Before asking an AI agent to scaffold microservices, run a quantum count explicitly—otherwise LLMs default to creating 8–12 unnecessary services that collapse into a 1-quantum distributed monolith over a shared database.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#scope-of-architecture-characteristics
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#service-based-architecture
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#microservices-architecture
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/fundamentos-arq.md
