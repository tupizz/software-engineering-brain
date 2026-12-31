---
name: event-driven-topology-design
description: "Use when designing asynchronous event-driven workflows, choosing Broker vs. Mediator topology, sizing event payloads (Data-Based vs. Key-Based), preventing async data loss, handling errors reactively, or deciding Single-Broker vs. Domain-Broker ownership."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Fundamentals of Software Architecture (Mark Richards, Neal Ford)"
  source_sections: "Ch. 15: Event-Driven Architecture Style (pp. 362–462); Ch. 20: Architecture Patterns (pp. 617–639)"
  domain: "architecture-foundations"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/event-driven-topology-design"
  raw_url: "https://software-engineering-brain.vercel.app/skills/event-driven-topology-design/SKILL.md"
---

# Event-Driven Architecture Topology, Payload & Reliability Design

> Source: **Fundamentals of Software Architecture (Mark Richards, Neal Ford)** — Ch. 15: Event-Driven Architecture Style (pp. 362–462); Ch. 20: Architecture Patterns (pp. 617–639).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Use EDA only for genuinely event/action-driven workflows requiring high responsiveness, scale, and evolvability; calibrate payload granularity per event and enforce zero-data-loss Event Forwarding + Workflow Event error delegation.

## Workflow checklist

Progress:
- [ ] Step 1: Verify event semantics: Events announce past facts (1-to-many topics/streams, no reply); Messages issue directed commands/queries (1-to-1 queues).
- [ ] Step 2: Choose Broker (choreographed max scale/decoupling), Mediator (ordered steps/state/error recovery via Simple/BPEL/BPM), or Hybrid.
- [ ] Step 3: Calibrate each event individually between Key-Based (single source of truth, low bandwidth) and Data-Based (zero DB reads), avoiding both Anemic Events (include before/after on updates) and Swarm of Gnats.
- [ ] Step 4: Eliminate all 3 data-loss points: Persistent Queues + Synchronous Send (producer->broker), Client Acknowledge Mode (broker->consumer), and ACID DB Commit + LPS (consumer->DB).
- [ ] Step 5: Design reactive Workflow Event error delegation (auto-repair or human ops dashboard), check for Poison Event cycles, use Correlation IDs for Request-Reply, and evaluate Single-Broker vs. Domain-Broker fault isolation.

## Structural blueprint

```text
[Producer] --(Sync Send)--> [Persistent Queue/Topic (Domain-Broker)]
                                         |
                            (Client Ack) v
                                   [Event Processor]
                           /              |              \
                    (Success)      (Parse/Data Err)   (Extensible Hook)
                       |                  |                   |
            [ACID DB Commit + LPS]  [Error Queue]      (Derived Event)
                                          v
                                  [Workflow Processor]
                               (Auto-Fix -> Replay | Ops UI)
```

## Gotchas & LLM anti-patterns

- Poison Events: cyclic derived-event triggers looping infinitely across processors.
- Anemic Events on updates (sending only `customer_id` without changed fields/previous values) vs. Swarm of Gnats (firing one tiny event per field).
- Stamp Coupling: broadcasting 500 KB full-order payloads when consumers only need 30 bytes, exploding cloud bandwidth cost.
- Stalling consumer queues debugging malformed messages instead of delegating immediately via Workflow Event.
- Using temporary queues instead of Correlation IDs in high-volume Request-Reply, or assuming shared-DB EDA has multiple quanta.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Event tree has zero cyclic Poison Event paths, every critical flow passes crash-injection tests across all 3 Event Forwarding failure points with zero lost messages, and governance logs track unused contract fields and unintended sync calls.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI agents frequently generate toy pub/sub examples with `auto-ack`, untyped giant JSON payloads, and no error queues; explicitly prompt for persistent queues, client-ack/LPS, Workflow Event repair queues, and minimal non-anemic payloads.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#event-driven-architecture
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#architecture-patterns
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/fundamentos-arq.md
