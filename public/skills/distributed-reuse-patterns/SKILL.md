---
name: distributed-reuse-patterns
description: "Select the optimal reuse mechanism across distributed services—Code Replication, fine-grained versioned Shared Library, Shared Service, or Sidecar/Service Mesh—based on rate of change, stack homogeneity, and orthogonal operational vs. domain coupling. Use whenever multiple services share domain rules, data-access code, or operational plumbing (logging, auth, observability). Produces a reuse decision scorecard, versioning/deprecation policy, and sidecar boundary ADR."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)"
  source_sections: "Ch. 8: Reuse Patterns (pp. 219–248 (PDF pp. 237–266))"
  domain: "distributed-systems"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/distributed-reuse-patterns"
  raw_url: "https://software-engineering-brain.vercel.app/skills/distributed-reuse-patterns/SKILL.md"
---

# Distributed Code & Infrastructure Reuse Selection

> Source: **Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)** — Ch. 8: Reuse Patterns (pp. 219–248 (PDF pp. 237–266)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Reuse requires abstraction PLUS slow rate of change: route universal operational plumbing to Sidecars/Service Mesh, use fine-grained explicitly versioned Shared Libraries (never LATEST) for stable homogeneous code, reserve Shared Services for polyglot or high-churn logic, and prefer duplication over coupling for volatile domain models.

## Workflow checklist

Progress:
- [ ] Step 1: Separate orthogonal operational plumbing (logging, metrics, discovery, authn/authz, circuit breakers) from business domain logic.
- [ ] Step 2: Place universal operational plumbing (>50% of teams) into a platform-governed Sidecar / Service Mesh; forbid domain classes inside sidecars.
- [ ] Step 3: Verify actual rate of change from git history (never intuition) and check whether consumers share one language stack or are polyglot.
- [ ] Step 4: Choose Code Replication (tiny immutable annotations), fine-grained Shared Libraries (homogeneous + low/medium churn), or Shared Services (polyglot and/or high churn via composition).
- [ ] Step 5: Enforce explicit semantic versions (banning LATEST), custom per-library deprecation cadences, and automated sidecar fitness tests.

## Structural blueprint

```text
SHARED CAPABILITY DECISION FLOW
  Is it orthogonal operational plumbing used by >50% of services?
    ├── YES -> [Sidecar / Service Mesh] (Platform-owned; ZERO domain classes!)
    └── NO (Domain / Utility code)
          ├── Tiny immutable marker/annotation? -------> [Code Replication]
          ├── Homogeneous stack + Low/Med git churn? --> [Fine-Grained Versioned Shared Lib]
          └── Polyglot stack OR High git churn? -------> [Shared Service] (Accept latency/SPOF)
                                                      OR [Duplicate per Bounded Context]
```

## Gotchas & LLM anti-patterns

- Pinning LATEST in shared library dependencies triggers surprise breaks during urgent production hotfixes.
- Global deprecation rules (e.g., max 3 versions for every lib) cause massive churn on fast-changing libraries.
- A single coarse-grained 'Common.jar' forces unnecessary retesting and redeployment across unrelated services.
- Centralizing volatile enterprise entities (like an all-division CustomerService) creates extreme brittleness and bloat.
- Adding minority utilities (<50% teams) or domain DTOs into a sidecar bloats every service and re-couples domains.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: CI rejects LATEST dependency tags, sidecar bundles contain zero domain entities, and every shared library/service choice has git churn metrics recorded in an ADR.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI agents aggressively apply monolithic DRY by creating a giant shared-types or shared-utils library across microservices; guardrails must remind agents that duplication is preferable to volatile domain coupling in distributed systems.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#reuse-patterns
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/arch-hard-parts.md
