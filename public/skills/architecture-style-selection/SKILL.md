---
name: architecture-style-selection
description: "Use when selecting a macro architecture style (Layered, Modular Monolith, Pipeline, Microkernel, Service-Based, EDA, Space-Based, SOA, Microservices) or evaluating modernization targets. Applies the 7 decision criteria, Domain/Architecture Isomorphism, 2nd Edition star ratings, and weighted trade-off matrices."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Fundamentals of Software Architecture (Mark Richards, Neal Ford)"
  source_sections: "Ch. 9: Foundations (pp. 217–250); Ch. 14: Service-Based Architecture Style (pp. 332–361); Ch. 16: Space-Based Architecture Style (pp. 463–520); Ch. 18: Microservices Architecture (pp. 545–596); Ch. 19: Choosing the Appropriate Architecture Style (pp. 597–616); Ch. 27: The Laws of Software Architecture, Revisited (pp. 801–816)"
  domain: "architecture-foundations"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/architecture-style-selection"
  raw_url: "https://software-engineering-brain.vercel.app/skills/architecture-style-selection/SKILL.md"
---

# Weighted Architecture Style Selection & Hybridization

> Source: **Fundamentals of Software Architecture (Mark Richards, Neal Ford)** — Ch. 9: Foundations (pp. 217–250); Ch. 14: Service-Based Architecture Style (pp. 332–361); Ch. 16: Space-Based Architecture Style (pp. 463–520); Ch. 18: Microservices Architecture (pp. 545–596); Ch. 19: Choosing the Appropriate Architecture Style (pp. 597–616); Ch. 27: The Laws of Software Architecture, Revisited (pp. 801–816).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Choose the least worst style matching your quantum count, Top 3 weighted '-ilities', team DevOps maturity, and Domain/Architecture Isomorphism—defaulting to synchronous communication and monolithic/service-based stepping stones before full microservices.

## Workflow checklist

Progress:
- [ ] Step 1: Gather all 7 decision criteria: Domain, Top 3 Structural '-ilities', Data Architecture, Cloud costs/constraints, Organizational factors, Process/DevOps maturity, and Domain/Architecture Isomorphism.
- [ ] Step 2: Resolve the 3 structural forks: Monolith vs. Distributed (quantum count), Data Placement (Monolith/Domain/Per-Service), and Sync-by-Default vs. Async-When-Necessary.
- [ ] Step 3: Shortlist 2–3 candidate styles from the 2nd Edition 9-style star-rating matrix and assign explicit contextual weights (preventing the Out-of-Context Antipattern).
- [ ] Step 4: Inspect the chosen style's 1–2★ weak spots and design targeted hybrid mitigations (e.g., async queues for Microservices resilience, BFF for Microkernel, logical DB partitioning for Service-Based).
- [ ] Step 5: Audit alignment across all 9 Architectural Intersections (Implementation, Infra, Data, Engineering Practices, Teams, Integration, Enterprise, Business, GenAI) and record in ADRs.

## Structural blueprint

```text
7 Decision Criteria + Quantum Count
   |-- 1 Quantum ($):     Layered (tech swaps) | Modular Monolith (domain/DDD)
   |                      Pipeline (1-way ETL) | Microkernel (volatile rules/plug-ins)
   |-- 1..N Quanta ($$):  Service-Based (4-12 domain svcs, ACID, stepping stone!)
   |-- Extreme Ops ($$$$):EDA (5* async/evol)  | Space-Based (5* >10k burst RAM grid)
   |-- Max Agility ($$$$$):Microservices (5* Eng/Scale/FT, DB-per-svc, mature DevOps)
   |-- Avoid General Use: Orchestration-Driven SOA (use ESB ONLY as bounded legacy hub)
```

## Gotchas & LLM anti-patterns

- Resume-Driven Development: jumping straight to `$$$$$` Microservices for a small team without CI/CD or multiple quanta.
- Out-of-Context Antipattern: picking a style by counting raw star totals instead of weighting by actual business drivers.
- Forgetting that 'Not every part of an application needs to be a microservice'—Service-Based is often the smarter destination or stepping stone.
- Choosing Microservices for a domain dominated by tight cross-entity ACID transactions (forcing painful Sagas everywhere).
- Ignoring the 11 Fallacies of Distributed Computing when crossing from monolithic to distributed topologies.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: The selected style is justified by a context-weighted comparison of >=2 alternatives, explicit quantum count, mitigation plans for its 1–2★ weaknesses, and alignment across all 9 intersections.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** 3 real architecture-style scenarios (EasyMeals $, Ticketing 100x burst, Medical monitoring) + polyglot volatile Table 27-1 trade-off
- **Without skill:** Hype default (Microservices everywhere) + unweighted Table 27-1 count -> 1/4 right decisions, 2 over-budget styles, commits Out-of-Context Antipattern (picks shared library)
- **With skill:** Budget-bounded + context-weighted FSA2 rating selector -> 4/4 right decisions (+75pp), 0 over-budget styles, flips Table 27-1 accurately to shared-service
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-fsa2.mjs`

## Why this matters in the AI coding era

Never ask an AI model 'Which architecture style is best for X?'—supply your weighted Top 3 '-ilities', quantum count, budget, and team DevOps maturity so the LLM helps expose missed trade-offs instead of parroting microservices hype.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#architecture-styles-foundations
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#service-based-architecture
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#space-based-architecture
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#microservices-architecture
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#choosing-the-appropriate-architecture-style
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#laws-of-software-architecture-revisited
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/fundamentos-arq.md
