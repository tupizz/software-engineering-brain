---
name: control-plane-blast-radius-guardrails
description: "Use when designing, reviewing, or hardening control-plane APIs, automated cleanup task-runners, or global configuration pipelines (BGP, DNS, CDN, WAF, routing). Enforces fail-closed API schemas, real-router worker contract tests, configured-vs-operational snapshot separation, two-phase soft-delete quarantine, and automated withdrawal/health circuit breakers."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Cloudflare outage on February 20, 2026 (David Tuber and Dzevad Trumic · Cloudflare, 2026-02-21)"
  source_sections: "Sec. 2: The Addressing API, the Go `?pending_delete` Fail-Open Bug, and Testing Blind Spots; Sec. 4: Code Orange: Fail Small and Separating Configured State from Operational Snapshots; Sec. 5: Strict API Schema Standardization and Blast-Radius Circuit Breakers"
  domain: "systems-reliability"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/control-plane-blast-radius-guardrails"
  raw_url: "https://software-engineering-brain.vercel.app/skills/control-plane-blast-radius-guardrails/SKILL.md"
---

# Control-Plane Blast-Radius & Safe Rollout Guardrails

> Source: **Cloudflare outage on February 20, 2026 (David Tuber and Dzevad Trumic · Cloudflare, 2026-02-21)** — Sec. 2: The Addressing API, the Go `?pending_delete` Fail-Open Bug, and Testing Blind Spots; Sec. 4: Code Orange: Fail Small and Separating Configured State from Operational Snapshots; Sec. 5: Strict API Schema Standardization and Blast-Radius Circuit Breakers.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never ship automated control-plane deletion or configuration propagation without fail-closed schema validation, versioned operational snapshots, and a blast-radius circuit breaker already live in production.

## Workflow checklist

Progress:
- [ ] Step 1: Eliminate stringly-typed query flags on list/filter endpoints used by destructive workers: use dedicated routes (e.g., `/pending-delete`) or strict OpenAPI/Protobuf boolean schemas (`allowEmptyValue: false`) that return HTTP 400 on missing/invalid values.
- [ ] Step 2: Add defense-in-depth invariants inside every cleanup task-runner: verify an explicit eligibility field (e.g., `pending_delete_at != nil`) on each item before deleting and tag every mutation with a reversible `job_run_id`.
- [ ] Step 3: Test background task-runners against the real HTTP router/handler (`httptest`) with fixtures containing BOTH active customer resources (asserting zero mutation) and pending-delete resources (asserting exact removal)—never rely solely on mocked clients or user self-service tests.
- [ ] Step 4: Decouple the mutable customer configuration database from live data-plane execution by compiling immutable, versioned operational snapshots deployed through health-mediated Canary/ring rollouts.
- [ ] Step 5: Attach an automated Snapshot Arbiter circuit breaker checking absolute deletion counts, fleet-percentage deltas, multi-window cumulative withdrawal rates, and direct customer-service health signals to halt propagation on anomalies.
- [ ] Step 6: Implement two-phase soft-delete quarantine for cascading dependent bindings and a zero-circular-dependency break-glass command to pin the last known-good snapshot (temporarily freezing API writes to keep live traffic serving).

## Structural blueprint

```text
Background Cleanup Worker (typed SDK + eligibility check + job_run_id)
   │  [Strict OpenAPI/Protobuf Schema: allowEmptyValue=false -> HTTP 400]
   ▼
Control-Plane API & Configured State DB (2-Phase Soft-Delete Quarantine)
   │  [Immutable Snapshot Compiler -> vN + diff summary]
   ▼
Snapshot Arbiter Circuit Breaker
   ├── Cap 1: Absolute withdrawals/deletes per window (e.g., <=20)
   ├── Cap 2: Relative % of global fleet per diff & rolling 1h (e.g., <=1%)
   └── Cap 3: Customer service health telemetry (reachability / 403 / 5xx)
   │  [Pass -> Health-Mediated Ring Rollout: Canary 1% -> 10% -> 100%]
   ▼
Global Edge / Data Plane  <-- Break-glass: pin vN-1 + freeze customer API writes
```

## Gotchas & LLM anti-patterns

- Using Go's `req.URL.Query().Get("flag") != ""`: returns empty string both when the key is absent AND when `?flag` is passed with no value, silently triggering default 'return all records' branches.
- Shipping an automated cleanup job *before* the staged snapshot rollout and circuit-breaker safety rails are live—automation accelerates blast velocity compared to manual actions.
- Testing only the customer self-service API flow or mocking the HTTP client in unit tests, which completely misses background worker URL serialization and autonomous data-mutation bugs.
- Setting a circuit breaker only on single-batch size without a cumulative rolling-window cap, allowing a periodic loop to drain 25% of production slowly across consecutive runs.
- Hard-deleting parent objects and all dependent service bindings in one step, breaking customer self-remediation toggles and turning recovery into a multi-hour DB restore plus global fleet rollout.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run CI wire-level tests proving `?pending_delete` (no value) returns HTTP 400 and that a seeded cleanup worker deletes 0 active resources; run a staging fault-injection test confirming a >1% simulated withdrawal trips the circuit breaker before Ring 1 and that break-glass snapshot pinning restores traffic in <60 seconds.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When coding agents write or refactor Go/Python/TypeScript control-plane handlers and cron workers, explicitly prompt them to avoid `Query().Get(k) != ""`, require dedicated destructive queue routes, and generate an end-to-end `httptest` regression case with both active and pending-delete records in the same fixture.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/cloudflare-outage-feb-2026#addressing-api-query-bug-and-testing-gap
- Interactive section: https://software-engineering-brain.vercel.app/articles/cloudflare-outage-feb-2026#code-orange-fail-small-and-state-separation
- Interactive section: https://software-engineering-brain.vercel.app/articles/cloudflare-outage-feb-2026#api-schema-contracts-and-withdrawal-circuit-breakers
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/cloudflare-outage-feb-2026.md
- Original primary source: https://blog.cloudflare.com/cloudflare-outage-february-20-2026/
