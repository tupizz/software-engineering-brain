---
name: concurrency-actors-temporal-coupling
description: "Use when optimizing serial I/O or build workflows, diagnosing intermittent race conditions or deadlocks, designing multi-resource transactions, or architecting concurrent/distributed event systems. Produces workflow concurrency maps and safe share-nothing actor or event-log designs."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "The Pragmatic Programmer (David Thomas, Andrew Hunt)"
  source_sections: "Ch. 6: Concurrency (pp. 289–323)"
  domain: "pragmatic-craft"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/concurrency-actors-temporal-coupling"
  raw_url: "https://software-engineering-brain.vercel.app/skills/concurrency-actors-temporal-coupling/SKILL.md"
---

# Breaking Temporal Coupling, Share-Nothing Actors & Blackboard Workflows

> Source: **The Pragmatic Programmer (David Thomas, Andrew Hunt)** — Ch. 6: Concurrency (pp. 289–323).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Map true workflow dependencies to eliminate unnecessary temporal coupling, never rely on fragile caller-managed locks over shared mutable state, and default to share-nothing Actors/Processes or traced Blackboard event logs for safe concurrency.

## Workflow checklist

Progress:
- [ ] Step 1: Draw an Activity Diagram with synchronization bars to separate truly sequential steps from independent I/O waits (concurrency) and independent CPU chunks (parallelism).
- [ ] Step 2: Audit for ALL shared mutable state—not only RAM variables, but shared DB rows, files, temp directories, and process-global state like `chdir`/`cwd`.
- [ ] Step 3: Whenever random, non-deterministic failures appear under load, immediately suspect a concurrency race condition ('Random Failures Are Often Concurrency Issues').
- [ ] Step 4: Prefer share-nothing concurrency (Actors with private state + mailboxes, Erlang/Elixir processes, Go channels, Rust ownership, or immutable data); if shared locks are unavoidable, encapsulate them inside exception-safe transactional APIs and composite resources.
- [ ] Step 5: For multi-actor or Blackboard/Kafka/NATS event-log systems, enforce a central message schema registry and propagate a unique correlation `trace_id` across every hop.

## Structural blueprint

```text
  [Serial Steps] --Activity Diagram--> [Parallel Independent Tasks]
                                                |
                 +------------------------------+------------------------------+
                 v                                                             v
  [ACTOR MODEL (Share Nothing)]                              [BLACKBOARD / EVENT LOG]
  Msg -> [Mailbox] -> Actor(Private State) -> Msg            Agents <-> Pattern-Matched
  (1 msg at a time, zero locks, supervisor trees)            Durable Log + TraceID
```

## Gotchas & LLM anti-patterns

- Awaiting independent network/DB calls one after another (`await a(); await b();`) out of linear coding habit.
- Splitting check and act (`if (count > 0) take()`) on a shared counter or database record without atomic serialization.
- Locking a mutex without `try/finally`/`protect`, leaving the entire system permanently deadlocked after one exception.
- Acquiring two resources (`pie` then `ice_cream`) in inconsistent orders across code paths, creating classic AB/BA deadlocks.
- Shipping an actor or Kafka blackboard architecture without a central message contract registry or correlation trace IDs.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Concurrent stress/load tests show zero double-allocations or deadlocks under parallel requests, independent I/O calls execute concurrently, and any async business flow can be reconstructed end-to-end from logs using one correlation `trace_id`.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI agents default to sequential `await` loops and naive read-modify-write DB updates that pass single-threaded unit tests yet fail under production concurrency. Always audit AI-generated async handlers for temporal coupling and non-atomic shared state.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/pragmatic-programmer#concurrency
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/pragmatic-programmer.md
