---
name: transactional-saga-designer
description: "Design resilient distributed transactions by selecting from all 8 Transactional Saga patterns (Epic, Phone Tag, Fairy Tale, Time Travel, Fantasy Fiction, Horror Story, Parallel, Anthology), avoiding Async+Atomic anti-patterns, building explicit Finite State Machines for forward recovery, and annotating participating services for impact tracking. Use whenever a business transaction spans multiple service-owned databases. Produces a saga classification, state-transition table, failure/side-effect analysis, and @Saga governance metadata."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)"
  source_sections: "Ch. 12: Transactional Sagas (pp. 323–364 (PDF pp. 341–382))"
  domain: "distributed-systems"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/transactional-saga-designer"
  raw_url: "https://software-engineering-brain.vercel.app/skills/transactional-saga-designer/SKILL.md"
---

# 8-Pattern Transactional Saga & State Machine Designer

> Source: **Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)** — Ch. 12: Transactional Sagas (pp. 323–364 (PDF pp. 341–382)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Avoid Async+Atomic sagas (Horror Story(aac) & Fantasy Fiction(aao)) completely; favor eventual-consistency sagas with explicit Finite State Machines (Fairy Tale(seo), Parallel(aeo), or Anthology(aec)) over brittle synchronous compensating rollbacks (Epic(sao)) whenever business reality permits.

## Workflow checklist

Progress:
- [ ] Step 1: Challenge whether strict global atomicity is truly mandatory (Starbucks Two-Phase-Commit test) or whether consolidation into 1 ACID service is better.
- [ ] Step 2: Pick the exact pattern from the 8-saga matrix: Fairy Tale(seo) (simplest orchestrated eventual), Parallel(aeo) (scalable complex eventual), Anthology(aec) / Time Travel(sec) (linear high-scale), avoiding Fantasy Fiction(aao) & Horror Story(aac).
- [ ] Step 3: Build a complete Finite State Machine and state-transition table (Initiating State -> Transition State -> Action), including non-blocking error states (e.g., NO_SURVEY) and async retry/escalation paths.
- [ ] Step 4: If atomic compensating updates (Epic Saga) are unavoidable, audit leaked downstream side effects, design idempotent compensations, and handle compensation-failure recovery explicitly.
- [ ] Step 5: Annotate all participating service entrypoints with @Saga metadata and wire a CI/CLI code-walker to report saga blast radius.

## Structural blueprint

```text
8 TRANSACTIONAL SAGA PATTERNS (Comm / Consist / Coord)
  +---------------------------------------+-----------------------------------------+
  | ATOMIC (Hardest — avoid if possible)  | EVENTUAL (Preferred + State Machine!)   |
  +---------------------------------------+-----------------------------------------+
  | Sync + Orch:   Epic Saga (sao)        | Sync + Orch:   Fairy Tale (seo) [Easy]  |
  | Sync + Choreo: Phone Tag (sac)        | Sync + Choreo: Time Travel (sec)        |
  | Async + Orch:  Fantasy Fiction [TRAP] | Async + Orch:  Parallel (aeo)   [Best!] |
  | Async + Choreo:Horror Story   [AVOID] | Async + Choreo:Anthology (aec)  [Scale] |
  +---------------------------------------+-----------------------------------------+
  State Machine Recovery: [COMPLETED] -> [NO_SURVEY] (reply OK to user; retry async -> CLOSED)
```

## Gotchas & LLM anti-patterns

- Optimizing a slow Epic Saga by flipping to async + choreography without relaxing atomicity lands you straight in Horror Story(aac).
- Distributed sagas have NO transaction isolation—downstream services (like Analytics) may act on committed step-1 data before step-2 fails and triggers compensation.
- Compensating updates themselves can fail, leaving records stuck in inconsistent states unless explicit reconciliation exists.
- Locking participating services during an in-flight saga destroys throughput and creates distributed deadlocks.
- Semantically coupling end users to non-critical downstream failures (blocking ticket close when survey email fails) ruins UX.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every distributed saga specifies its exact pattern tag (e.g., Parallel(aeo)), implements a persisted Finite State Machine table, passes injected mid-flight failure tests without orphaned state, and is discoverable via @Saga metadata.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

LLMs frequently write naive in-memory `try { callA(); callB(); } catch { undoA(); }` rollback blocks that break catastrophically on process crashes or failed compensations; require a persisted Finite State Machine table and explicit saga pattern classification before coding.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#transactional-sagas
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/arch-hard-parts.md
