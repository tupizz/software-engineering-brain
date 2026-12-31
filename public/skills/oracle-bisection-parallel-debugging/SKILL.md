---
name: oracle-bisection-parallel-debugging
description: "Use when multiple parallel coding agents (or engineers) collide on the exact same failure in a monolithic build, compiler, migration, or rewrite. Uses an independent known-good reference oracle across random subsets of work units to create non-overlapping parallel bugs, followed by pairwise delta debugging for cross-unit interaction faults."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Building a C compiler with a team of parallel Claudes (Nicholas Carlini (Safeguards team) · Anthropic, 2026-02-05)"
  source_sections: "Sec. 4: Breaking Monolithic Bottlenecks with a Known-Good Oracle and Role Specialization"
  domain: "ai-native-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/oracle-bisection-parallel-debugging"
  raw_url: "https://software-engineering-brain.vercel.app/skills/oracle-bisection-parallel-debugging/SKILL.md"
---

# Oracle-Partitioned Parallel Debugging & Delta Isolation

> Source: **Building a C compiler with a team of parallel Claudes (Nicholas Carlini (Safeguards team) · Anthropic, 2026-02-05)** — Sec. 4: Breaking Monolithic Bottlenecks with a Known-Good Oracle and Role Specialization.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never throw N parallel agents at one unpartitioned monolithic failure; mix an independent known-good oracle over random subsets so each agent isolates and fixes a different failing unit concurrently.

## Workflow checklist

Progress:
- [ ] Step 1: Confirm a genuine independent reference oracle exists (e.g., GCC, legacy production service, battle-tested library) sharing a clean unit boundary (object file, RPC contract, query plan, or endpoint).
- [ ] Step 2: Build a hybrid execution harness that runs the candidate implementation on a per-worker random subset (e.g., 10%–30%) of units and the oracle on the remaining complement.
- [ ] Step 3: When a worker's hybrid run fails, binary-search that worker's candidate subset against the oracle until isolating a single minimal failing unit.
- [ ] Step 4: Have the worker claim a lock for that specific unit (`current_tasks/<unit>.txt`), reproduce locally, fix, and push.
- [ ] Step 5: When both halves of a failing subset pass independently against the oracle, escalate that subset to delta debugging (`ddmin`) to isolate the minimal interacting pair of units.
- [ ] Step 6: Gradually raise candidate ratio toward 100% until the full monolithic target passes standalone with zero oracle fallback (or explicitly document any remaining oracle boundary).

## Structural blueprint

```text
Monolithic Target (M units, all failing on Bug #1)
  │
  ▼ Hybrid Harness (per Worker k, random subset S_k of ratio p)
  ├── Candidate executes S_k    ┐
  └── Known-Good Oracle runs !S_k ┘──> End-to-End Check
                                         ├── PASS -> resample / increase p
                                         └── FAIL -> Bisect S_k against Oracle
                                               ├── Single unit u fails -> Lock & Fix u
                                               └── Both halves pass   -> Delta Debug (ddmin) pair (u_i, u_j)
```

## Gotchas & LLM anti-patterns

- Using another LLM-written implementation as the oracle—the same model often reproduces identical bugs on both sides (zero differential signal).
- Sharding units statically by directory instead of randomly, leaving most workers idle while one directory hides dozens of bugs.
- Assuming single-unit bisection catches everything: ABI, calling-convention, or shared-state bugs can pass individually and fail only when two candidate units interact.
- Forgetting to audit silent oracle fallbacks at the end (e.g., secretly shelling out to the oracle for a hard edge case like 16-bit x86 real mode).

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Track unique locked failure units per parallel batch (target: >=80% of active workers isolating distinct units with zero overwrite collisions) and verify final 100% standalone pass rate with oracle disabled.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Whenever migrating a legacy codebase with AI coding agents, the old working system is your highest-leverage asset—wire it as a differential oracle before letting parallel agents loose.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-parallel-c-compiler#gcc-oracle-and-agent-roles
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/anthropic-parallel-c-compiler.md
- Original primary source: https://www.anthropic.com/research/building-c-compiler
