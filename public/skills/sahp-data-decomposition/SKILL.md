---
name: sahp-data-decomposition
description: "Use when justifying and executing monolithic database splits, tuning shared-DB connection quotas, or selecting among the 8 database families. Enforces Dana's no-multi-DB/schema rule, tunes Variable Distribution quotas via continuous fitness metrics, executes the 5-step Data Domain migration removing cross-domain FKs/views/synonyms, and evaluates RDBMS/KV/Document/Column/Graph/NewSQL/Cloud Native/Time-Series trade-offs."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)"
  source_sections: "Ch. 6: Pulling Apart Operational Data (pp. 131–184 (PDF pp. 149–202))"
  domain: "distributed-systems"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/sahp-data-decomposition"
  raw_url: "https://software-engineering-brain.vercel.app/skills/sahp-data-decomposition/SKILL.md"
---

# SAHP Operational Data Decomposition (5-Step Roadmap & Polyglot Selection)

> Source: **Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)** — Ch. 6: Pulling Apart Operational Data (pp. 131–184 (PDF pp. 149–202)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Preserve all intra-domain FKs/views inside Data Domains, prohibit any single service from connecting to multiple databases or schemas, delete all Step-2 synonyms in Step 3, and pick database types strictly by workload trade-offs.

## Workflow checklist

Progress:
- [ ] Step 1: Justify splitting with concrete Data Disintegrators (change control, connection pool math, scalability, fault tolerance, architectural quantum, DB type optimization) balanced against Data Integrators (relationships, ACID transactions).
- [ ] Step 2: Govern shared-DB connections by starting with Even Distribution and tuning to Variable Distribution via continuous fitness functions streaming per-service concurrent connections + external config server (manual or simple ML adjustments).
- [ ] Step 3: Execute the 5-Step Process: (1) Create Data Domains, (2) Move tables into logical schemas (temporary synonyms still need read/write privileges), (3) Separate DB connections per domain & DELETE all synonyms, (4) Move schemas to separate DB servers (Backup/Restore vs. Replicate), (5) Switch over.
- [ ] Step 4: Enforce Dana's strict architectural rule: multiple services may share one schema, NEVER one service connecting to multiple databases or schemas.
- [ ] Step 5: Select polyglot engines using Chapter 6's 7 criteria—accounting for Graph Gremlin vs. Cypher, NewSQL multi-active nodes vs. RDBMS single leader, Amazon Redshift's single-AZ caveat, and InfluxDB cluster meta vs. data nodes.

## Structural blueprint

```text
[Monolith DB] -> Step 1: Group Tables into Data Domains (keep intra-domain FKs!)
              -> Step 2: ALTER SCHEMA TRANSFER (+ temp synonyms)
              -> Step 3: Split Connections + Credentials + DELETE ALL SYNONYMS (Data Sovereignty)
              -> Step 4: Separate DB Servers (Backup/Restore or Replicate)
              -> Step 5: Switch Over -> Independent Quanta + Polyglot DB Selection
```

## Gotchas & LLM anti-patterns

- Leaving Step-2 SQL synonyms in production permanently, silently preserving cross-schema coupling.
- Allowing a service to open connections to two databases/schemas to avoid remote calls (violating Dana's no-go rule).
- Assuming 'schema-less' NoSQL databases have no schema—an implicit schema always exists and shifts versioning onto application code.
- Deploying Amazon Redshift expecting multi-AZ failover without multiple clusters, or packing composite tags in Time-Series DBs.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Zero services hold credentials to more than one database schema, zero cross-domain FKs/views/synonyms remain after Step 3, connection waits equal zero under peak load, and every non-relational choice has an ADR citing the 7 evaluation criteria.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** 100-connection shared DB across 5 services (Tables 6-1..6-3), multi-DB connection attempt, Step-3 synonym audit, and 3 polyglot DB selection cases
- **Without skill:** Even Distribution (20 each) caused 2 waiting services (B & D), allowed multi-DB service, left Step-2 synonyms, missed single-AZ Redshift trap -> 0/4 clean
- **With skill:** Variable Distribution (8/29/20/25/18) achieved 0 waits, enforced Dana no-multi-DB rule, 0 remaining synonyms, 3/3 accurate polyglot DB picks -> 4/4 clean (100%)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-sahp.mjs`

## Why this matters in the AI coding era

Give AI migration assistants your exact Data Domain table-ownership table (like Sysops Squad Table 6-5) and explicitly forbid generating cross-schema SQL joins or multi-datasource configs so generated PRs honor Data Sovereignty.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#pulling-apart-operational-data
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/arch-hard-parts.md
