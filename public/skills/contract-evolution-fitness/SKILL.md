---
name: contract-evolution-fitness
description: "Position each service or client integration on the Strict-to-Loose contract spectrum before choosing protocols (gRPC, JSON Schema, GraphQL, REST, JSON KVP), enforce build-time safety on loose contracts via Consumer-Driven Contract (CDC) fitness functions, and eliminate accidental Stamp Coupling and bandwidth waste. Use when designing APIs, event payloads, or mobile/external integrations. Produces a per-link contract matrix, CDC test spec, and payload bandwidth audit."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)"
  source_sections: "Ch. 1: What Happens When There Are No \"Best Practices\"? (pp. 1–22 (PDF pp. 19–40)); Ch. 13: Contracts (pp. 365–380 (PDF pp. 383–398))"
  domain: "distributed-systems"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/contract-evolution-fitness"
  raw_url: "https://software-engineering-brain.vercel.app/skills/contract-evolution-fitness/SKILL.md"
---

# Contract Strictness, Consumer-Driven Contracts & Stamp Coupling Audit

> Source: **Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)** — Ch. 1: What Happens When There Are No "Best Practices"? (pp. 1–22 (PDF pp. 19–40)); Ch. 13: Contracts (pp. 365–380 (PDF pp. 383–398)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Choose contract strictness per integration link based on semantic coupling and deployment cadence (not uniform protocol dogma), pair loose contracts with Consumer-Driven Contract fitness functions in provider CI, and keep payloads strictly need-to-know to avoid accidental Stamp Coupling.

## Workflow checklist

Progress:
- [ ] Step 1: Audit each integration link independently for semantic coupling, rate of change, and release bottlenecks (e.g., mobile app store review delays).
- [ ] Step 2: Place each link on the Strict-to-Loose spectrum BEFORE choosing transport tech (gRPC/Schema vs. GraphQL/REST vs. loose JSON KVP).
- [ ] Step 3: Implement Consumer-Driven Contract (CDC) fitness functions for every loose contract so provider CI pipelines verify consumer expectations on every commit.
- [ ] Step 4: Inspect hot payloads for accidental Stamp Coupling (returning full entities 'just in case') and compute peak bandwidth (payload bytes x peak RPS).
- [ ] Step 5: Use intentional Stamp Coupling ONLY when carrying workflow state across high-scale choreographed services, documented in an ADR.

## Structural blueprint

```text
STRICT <-------------------------------------------------------> LOOSE
[RMI | gRPC | XML/JSON Schema]   [GraphQL | REST]   [Simple JSON | KVP + CDC]
  Use when: Tight semantic          Use when: Read     Use when: Independent svcs,
  coupling + co-deployed            projections        mobile App Store lag, DPQs

CDC FITNESS LOOP:
  [Consumer Team] --publishes minimal contract test--> [Provider CI Pipeline]
                                                       (Must stay GREEN on every PR!)
```

## Gotchas & LLM anti-patterns

- Defaulting to gRPC everywhere imposes tight coupling across slow-releasing clients (like mobile apps gated by public app stores).
- Sending a 500 KB full entity at 2,000 RPS burns 1 GB/s vs. 400 KB/s for a 200-byte need-to-know projection (Bandwidth Fallacy).
- Loose contracts without automated CDC tests in CI silently fail at runtime due to field renames or missing keys.
- Consumer-Driven Contracts fail in low-maturity teams that mute or ignore broken contract tests in CI.
- Versioning strict contracts without an explicit deprecation policy creates permanent multi-version maintenance drag.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every loose service/DPQ boundary has automated Consumer-Driven Contract tests enforced in provider CI, and hot endpoints pass payload-size / non-entity-leakage checks.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI coding assistants routinely serialize full ORM/database entities directly into REST responses or events (`res.json(user)`), causing accidental Stamp Coupling and PII leaks; enforce explicit need-to-know DTO projections and CDC tests in CI.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#no-best-practices
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#contracts
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/arch-hard-parts.md
