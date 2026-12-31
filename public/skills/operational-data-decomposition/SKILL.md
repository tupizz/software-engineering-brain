---
name: operational-data-decomposition
description: "Justify operational database decomposition by weighing 6 Data Disintegrators against 2 Data Integrators, execute the 5-step Data Domain migration process safely with DBAs, govern connection pool quotas, and select optimal database types across 8 operational families. Use when splitting a shared monolithic database or introducing polyglot persistence. Produces a Data Domain map, 5-step migration plan, connection quota strategy, and polyglot ADR."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)"
  source_sections: "Ch. 6: Pulling Apart Operational Data (pp. 131–184 (PDF pp. 149–202))"
  domain: "distributed-systems"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/operational-data-decomposition"
  raw_url: "https://software-engineering-brain.vercel.app/skills/operational-data-decomposition/SKILL.md"
---

# Operational Database Decomposition & Polyglot Selection

> Source: **Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)** — Ch. 6: Pulling Apart Operational Data (pp. 131–184 (PDF pp. 149–202)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Separate logical Data Domains and eliminate cross-schema SQL/views in application code (Steps 1–3) BEFORE moving schemas to physical servers (Steps 4–5); never allow a service to connect to multiple databases or schemas.

## Workflow checklist

Progress:
- [ ] Step 1: Build the DBA/Data-Architect business case weighing 6 Disintegrators (change control, connection pools, scale, fault tolerance, quanta, DB type) vs. 2 Integrators (FK/view relationships, ACID transactions).
- [ ] Step 2: Group coupled tables, FKs, views, and triggers into cohesive Data Domains (soccer-ball hexagons) and assign tables to domain schemas (Steps 1–2).
- [ ] Step 3: Eliminate cross-domain views, triggers, and temporary synonyms by routing cross-domain reads through owning service APIs—achieving data sovereignty (Step 3).
- [ ] Step 4: Move schemas to independent physical servers via backup/restore (downtime) or live replication (zero downtime) and cut over connections (Steps 4–5).
- [ ] Step 5: If adopting polyglot persistence (Relational, KV, Document, Column Family, Graph, NewSQL, Cloud Native, Time-Series), justify via business pain and model single vs. split aggregates.

## Structural blueprint

```text
5-STEP MONOLITHIC DATABASE DECOMPOSITION
  [1. Analyze & Define Data Domains]  --> [2. Assign Tables to Schemas (ALTER SCHEMA)]
                                                        |
                                                        v
  [4. Replicate/Restore to DB Servers] <-- [3. Separate Service Connections (1 Schema/Svc)]
                  |                                      (Drop cross-domain views & synonyms!)
                  v
  [5. Switch Over & Drop Legacy Schemas] --> Independent Quanta + Polyglot Persistence Ready
```

## Gotchas & LLM anti-patterns

- Autoscaling distributed services against one shared DB rapidly multiplies connection pools (50 svcs x 10 conn x 2 inst = 1,000+ connections) and causes silent timeouts.
- Separate schemas on the SAME physical DB server still form a single architecture quantum (shared SPOF and scaling ceiling).
- Forgetting to remove Step-2 DB synonyms leaves permanent hidden cross-domain coupling.
- Assuming NoSQL is 'schema-less' causes runtime bugs—the schema is simply implicit and must be versioned in application code.
- In graph databases, edge direction matters semantically and changing relationship types later is expensive.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every service connects exclusively to one bounded-context schema/server, zero cross-domain SQL views/synonyms remain, connection wait alerts are zero at peak load, and every non-RDBMS engine has an aggregate-modeled ADR.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI assistants routinely bypass bounded contexts by writing convenience SQL JOINs across schemas or migrating tables to MongoDB without modeling embedded vs. referenced aggregates; require explicit Step-3 connection isolation and aggregate trade-offs in PR reviews.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#pulling-apart-operational-data
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/arch-hard-parts.md
