---
name: sahp-service-granularity-reuse
description: "Use when deciding whether to split or merge microservices and how to share code across distributed boundaries. Balances the 6 Granularity Disintegrators against the 4 Integrators (including leftover-cohesion naming, 30%/70% workflow latency rule, and Data Relationships' fewest trade-offs), and selects among Code Replication, versioned Shared Libraries, Shared Services, and Sidecars/Service Mesh using the rate-of-change law."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)"
  source_sections: "Ch. 7: Service Granularity (pp. 185–216 (PDF pp. 203–234)); Ch. 8: Reuse Patterns (pp. 219–248 (PDF pp. 237–266))"
  domain: "distributed-systems"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/sahp-service-granularity-reuse"
  raw_url: "https://software-engineering-brain.vercel.app/skills/sahp-service-granularity-reuse/SKILL.md"
---

# SAHP Service Granularity & Distributed Code Reuse Decisions

> Source: **Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)** — Ch. 7: Service Granularity (pp. 185–216 (PDF pp. 203–234)); Ch. 8: Reuse Patterns (pp. 219–248 (PDF pp. 237–266)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Only split services when objective Granularity Disintegrators outweigh Integrators (checking leftover cohesion and critical-path latency), and operationalize code reuse via slow rate of change—never pin LATEST or impose global deprecation churn.

## Workflow checklist

Progress:
- [ ] Step 1: Test all 6 Granularity Disintegrators: scope/cohesion, VCS code volatility, scalability/throughput, fault tolerance (+ leftover-cohesion naming test), security (storage AND access surface), and confirmed extensibility.
- [ ] Step 2: Test all 4 Granularity Integrators: ACID database transactions, east-west workflow/choreography (30%/70% ratio + latency-critical override), >40% volatile domain shared code, and Data Relationships (fewest trade-offs—rarely feasible to reorganize DB entity relationships solely to split a service).
- [ ] Step 3: Match code reuse to volatility and stack homogeneity: Replication (only static markers or tactical fork), Shared Library (homogeneous stack, low-medium volatility, zero runtime latency), Shared Service (polyglot or high-volatility change propagation), Sidecar/Service Mesh (orthogonal operational concerns).
- [ ] Step 4: For Shared Libraries, prefer fine-grained functional partitioning (favoring change control over dependency matrices), ALWAYS use explicit semantic versions (never LATEST), and assign Custom Deprecation windows per library change rate.
- [ ] Step 5: Check actual git commit history empirically before choosing a Shared Service over a Shared Library (ADR-08), and remember Platform APIs still cannot insulate callers from cross-domain semantic changes.

## Structural blueprint

```text
[Split Candidate] -> Check 6 Disintegrators vs 4 Integrators (DB Tx, Workflow, >40% Shared, Data Rels)
                  -> Apply Leftover-Cohesion Naming Check + 30%/70% Latency Rule
[Shared Code]     -> Inspect Git Churn + Stack Polyglotism
                  -> Static Marker: Replicate | Rare Change + Same Stack: Versioned Lib (Custom Deprecation)
                  -> High Churn / Polyglot: Shared Service | Operational Cross-Cutting: Mesh/Ambient
```

## Gotchas & LLM anti-patterns

- Splitting out a crashing sub-feature (e.g., Email) and leaving an uncohesive leftover pair ('Non-Email Service' / 'SMS-Letter Service').
- Using global library deprecation (e.g., max 4 versions for everything), triggering constant retesting and redeploying churn on fast-changing libraries.
- Pinning LATEST on shared libraries, which breaks emergency production hotfixes.
- Building a remote Shared Service for customer-facing SQL logic whose git history shows almost zero churn.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every service split passes the leftover-cohesion naming test and stays within critical-path latency budgets; every shared library has custom deprecation + zero LATEST references; shared-service ADRs include empirical git-churn evidence.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** Email OOM split (leftover cohesion), 5x300ms critical workflow, library deprecation policy (Security vs. weekly Calculators), and low-churn ticketing SQL reuse (ADR-08)
- **Without skill:** Created uncohesive NonEmailService, split 1,500ms critical flow, imposed global 4-version + LATEST churn, built remote SQL service -> 0/4 right decisions
- **With skill:** Split into 3 cohesive Notification services, consolidated 1,500ms flow, applied custom deprecation without LATEST, chose versioned Shared Library -> 4/4 right decisions (100%)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-sahp.mjs`

## Why this matters in the AI coding era

Have coding agents run `git log --stat --since='6 months ago'` on shared modules before proposing a Shared Service vs. Shared Library—empirical change frequency immediately resolves opinionated reuse debates.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#service-granularity
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#reuse-patterns
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/arch-hard-parts.md
