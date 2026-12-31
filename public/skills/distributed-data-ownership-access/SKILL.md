---
name: distributed-data-ownership-access
description: "Resolve table write ownership (Single, Common, Joint via Table Split, Data Domain, Delegate, or Consolidation), design BASE eventual consistency (Event-Based pub/sub with durable subscribers + DLQ vs. Orchestrated Request vs. Background Sync), and choose cross-context read access patterns (Interservice Comm, Column Schema Replication, Replicated Caching, or Data Domain). Use when wiring distributed services to separated databases. Produces a write-ownership matrix, consistency pattern ADR, and read-access sizing plan."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)"
  source_sections: "Ch. 9: Data Ownership and Distributed Transactions (pp. 249–282 (PDF pp. 267–300)); Ch. 10: Distributed Data Access (pp. 283–298 (PDF pp. 301–316))"
  domain: "distributed-systems"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/distributed-data-ownership-access"
  raw_url: "https://software-engineering-brain.vercel.app/skills/distributed-data-ownership-access/SKILL.md"
---

# Distributed Data Ownership, Eventual Consistency & Read Access

> Source: **Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)** — Ch. 9: Data Ownership and Distributed Transactions (pp. 249–282 (PDF pp. 267–300)); Ch. 10: Distributed Data Access (pp. 283–298 (PDF pp. 301–316)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Writers own tables: clear Single Ownership first, dedicate a queued writer for Common Ownership, resolve Joint Ownership explicitly, prefer Event-Based eventual consistency with durable subscribers + DLQ (never Background DB Sync in microservices), and size RAM/update rate before selecting Replicated Caching.

## Workflow checklist

Progress:
- [ ] Step 1: Build a service-to-table Write Ownership matrix: assign Single Ownership first, dedicate a persistent-queued writer for Common Ownership (e.g., Audit).
- [ ] Step 2: For every Joint Ownership table, evaluate Table Split, Data Domain, Delegate (preferring primary domain priority or piggybacking on existing events), and Service Consolidation.
- [ ] Step 3: For multi-service writes (BASE transactions), select Event-Based pub/sub (durable subscribers + DLQ) or dedicated Orchestrator; forbid cross-DB Background Sync jobs in microservices.
- [ ] Step 4: For cross-context read access, quantify dataset bytes x max instances, update rate, latency budget, and fault-tolerance SLA.
- [ ] Step 5: Select Interservice Comm (simple, low-freq), Replicated In-Memory Cache (<~500 MB/inst, low churn, manage startup order), Column Schema Replication (large volume/reporting, read-only governance), or Data Domain (same domain, strong consistency).

## Structural blueprint

```text
WRITE OWNERSHIP (Ch. 9)                    READ ACCESS (Ch. 10)
  1 Writer  -> Single Ownership (direct)     Low freq / simple   -> Interservice Comm (~1s risk)
  All Write -> Dedicated Service + Queue     <500MB + low churn  -> Replicated In-Memory Cache
  Few Write -> Table Split | Data Domain     Large / reporting   -> Column Schema Replication
               | Delegate | Consolidate      Strong ACID / join  -> Data Domain (shared schema)
  Cross-Service Sync: Event-Based (Durable Sub + DLQ) >> Orchestrated >> [NO Background DB Sync]
```

## Gotchas & LLM anti-patterns

- Background DB sync jobs break bounded contexts by writing directly across microservice schemas and duplicating business rules like soft-delete retention.
- External Distributed Cache (e.g., Redis) does NOT eliminate network latency or SPOF like an in-memory Replicated Cache (Hazelcast/Ignite/Coherence).
- Replicated caching creates an initial startup dependency (owner must boot before the first consumer instance) and multiplies RAM across all instances.
- Forgetting durable subscribers on pub/sub topics silently drops consistency events during deployments or outages.
- Interservice read calls stack network + security + DB latency (easily 300ms–1,000ms per hop) and couple uptime.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every table has an ADR-documented single/governed write owner, every async consistency flow has durable subscriptions + DLQ replay verified, and cross-context read latency and RAM footprints stay within ADR budgets under simulated owner downtime.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI agents in monorepos routinely fix cross-domain bugs by importing another service's repository to run direct writes or dropping synchronous `await fetch(...)` calls inside hot loops; require ownership and read-pattern checks on every cross-domain PR.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#data-ownership-distributed-transactions
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#distributed-data-access
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/arch-hard-parts.md
