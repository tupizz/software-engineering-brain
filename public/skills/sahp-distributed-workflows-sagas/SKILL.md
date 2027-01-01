---
name: sahp-distributed-workflows-sagas
description: "Use when assigning write ownership, resolving read-only cross-domain data access, choosing orchestration vs. choreography, or designing distributed transactions. Applies Single/Common/Joint ownership rules, BASE eventual consistency patterns (preferring Event-Based w/ durable subscribers & DLQ), the 4 distributed data access patterns, and the 3D 8-Saga matrix—steering clear of Horror Story(aac) and Fantasy Fiction(aao) in favor of explicit Saga State Machines."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)"
  source_sections: "Ch. 9: Data Ownership and Distributed Transactions (pp. 249–282 (PDF pp. 267–300)); Ch. 10: Distributed Data Access (pp. 283–298 (PDF pp. 301–316)); Ch. 11: Managing Distributed Workflows (pp. 299–322 (PDF pp. 317–340)); Ch. 12: Transactional Sagas (pp. 323–364 (PDF pp. 341–382))"
  domain: "distributed-systems"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/sahp-distributed-workflows-sagas"
  raw_url: "https://software-engineering-brain.vercel.app/skills/sahp-distributed-workflows-sagas/SKILL.md"
---

# SAHP Data Ownership, Distributed Access, Workflows & 8 Transactional Sagas

> Source: **Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)** — Ch. 9: Data Ownership and Distributed Transactions (pp. 249–282 (PDF pp. 267–300)); Ch. 10: Distributed Data Access (pp. 283–298 (PDF pp. 301–316)); Ch. 11: Managing Distributed Workflows (pp. 299–322 (PDF pp. 317–340)); Ch. 12: Transactional Sagas (pp. 323–364 (PDF pp. 341–382)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Assign table ownership strictly by who writes, prefer Event-Based eventual consistency (with durable subscribers + DLQ) over Background Sync, and place every distributed workflow on the 3D Saga cube using explicit FSM state management over fragile atomic rollbacks.

## Workflow checklist

Progress:
- [ ] Step 1: Resolve write ownership in order: Single Ownership first, Common Ownership via dedicated service (e.g., Audit Service + persistent queue), Joint Ownership via Table Split, Data Domain, Delegate, or Service Consolidation.
- [ ] Step 2: For read-only cross-domain data access (Ch. 10), choose among Interservice Communication, Column Schema Replication, Replicated Caching (in-memory data grid), or Data Domain based on volume, staleness tolerance, and read/write ratio.
- [ ] Step 3: Choose BASE eventual consistency carefully (Ch. 9): reject Background Sync inside microservices (breaks bounded contexts & duplicates rules); if using Orchestrated Request-Based, execute critical precondition deletes synchronously first (consistency over responsiveness); default to Event-Based with durable subscribers (ActiveMQ/RabbitMQ) or Kafka retention + DLQ.
- [ ] Step 4: Select Orchestration (complex error handling, state visibility, multi-domain workflows) vs. Choreography (high scale/responsiveness, simple error flows, no coupling singularity) per workflow (Ch. 11).
- [ ] Step 5: Place every workflow on the 8-Saga cube (Ch. 12): favor Parallel Saga(aeo), Fairy Tale Saga(seo), or Anthology Saga(aec); avoid Horror Story(aac) and Fantasy Fiction(aao); prefer explicit Saga State Machines (FSM) or durable execution over compensating rollbacks that can fail mid-undo.

## Structural blueprint

```text
[Data Ownership]  Single -> Own | Common -> Dedicated Svc + Queue | Joint -> Split/Domain/Delegate/Merge
[Read Access]     Interservice Call | Column Replication | Replicated Cache | Shared Data Domain
[3D Saga Cube]    Sync+Atomic+Orch=Epic(sao)   | Async+Atomic+Chor=Horror Story(aac) [AVOID!]
                  Sync+Eventual+Orch=Fairy(seo)| Async+Eventual+Orch=Parallel(aeo)   [WORKHORSE]
                  Async+Eventual+Chor=Anthology(aec) [MAX SCALE] -> Govern w/ FSM State Table
```

## Gotchas & LLM anti-patterns

- Accidentally designing a Horror Story(aac) or Fantasy Fiction(aao) by combining async messaging with strict atomic rollback requirements.
- Using nightly Background Synchronization between microservices, duplicating retention/business rules and shattering bounded contexts.
- Assuming compensating updates cannot fail or ignoring irreversible downstream side effects (e.g., Analytics/Emails already emitted).
- Forgetting durable subscribers on pub/sub topics (RabbitMQ/ActiveMQ), silently losing events during consumer restarts.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every distributed workflow names its exact 3D Saga vertex, defines an explicit state-transition table (including retry/DLQ/compensation-failure paths), and has zero unowned or double-written tables without a documented joint-ownership pattern.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** 3 distributed workflow topologies (high-scale complex, one-way pipeline, simple orchestrated), Unsubscribe Orchestrator ordering, and microservice eventual consistency
- **Without skill:** Picked Horror Story(aac), Fantasy Fiction(aao) & Epic(sao) (0/3 right), ran Profile delete in parallel causing needless rollbacks, used Background Sync
- **With skill:** Selected Parallel(aeo), Anthology(aec) & Fairy Tale(seo) (3/3 right), ran sync Customer Profile delete first, used Event-Based with durable subscribers + DLQ
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-sahp.mjs`

## Why this matters in the AI coding era

When prompting an AI to implement a multi-service saga, force it to output a Table 12-10-style State Machine matrix (Initiating State -> Transition State -> Action + Failure State) BEFORE writing handlers so partial failures and async race conditions are handled explicitly.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#data-ownership-distributed-transactions
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#distributed-data-access
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#managing-distributed-workflows
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#transactional-sagas
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/arch-hard-parts.md
