---
name: gpu-fair-share-budget-scheduling
description: "Use when designing, migrating, or fixing a multi-tenant GPU or batch compute cluster scheduler suffering from priority inflation, GPU squatting, idle hardware silos, slow debug queues, or manual on-call host-drain toil. Produces a hierarchical GPU-time budget tree, 7-day sliding fair-share policy, bounded minimum-runtime time-slicing contract, free unallocated backfill tier, automated unhealthy-host draining, transparent queue-sorting dashboards, and isolated CPU tiers for stateful dev sessions."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Impactful scheduling for GPU clusters (Jeremy Tryba · Ai2, 2026-10-09)"
  source_sections: "Sec. 1: The Four-Metric Compute Pyramid and Priority-Queue Tragedy of the Commons; Sec. 2: Budgets Not Schedules: Hierarchical GPU Time Ownership and Governance; Sec. 3: Sliding-Window Hierarchical Fair-Share and the Time-Slicing Scheduling Contract; Sec. 5: Rollout Friction, Stateful Dev-Session Regressions, Fragmentation Risk, and the Utilization Capstone"
  domain: "performance-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/gpu-fair-share-budget-scheduling"
  raw_url: "https://software-engineering-brain.vercel.app/skills/gpu-fair-share-budget-scheduling/SKILL.md"
---

# Budgeted Hierarchical Fair-Share GPU Cluster Scheduling

> Source: **Impactful scheduling for GPU clusters (Jeremy Tryba · Ai2, 2026-10-09)** — Sec. 1: The Four-Metric Compute Pyramid and Priority-Queue Tragedy of the Commons; Sec. 2: Budgets Not Schedules: Hierarchical GPU Time Ownership and Governance; Sec. 3: Sliding-Window Hierarchical Fair-Share and the Time-Slicing Scheduling Contract; Sec. 5: Rollout Friction, Stateful Dev-Session Regressions, Fragmentation Risk, and the Utilization Capstone.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Replace free global priorities and static GPU monopolies with hierarchical GPU-time budgets, a 7-day sliding fair-share tree, free preemptible backfill (`min_runtime=0`), and a bounded minimum-runtime contract (<=8h) wired to automated host draining.

## Workflow checklist

Progress:
- [ ] Step 1: Separate infrastructure telemetry into the four-layer pyramid: Availability, Occupancy, Impact (hour-by-hour demand-capped owed GPU hours delivered), and Utilization.
- [ ] Step 2: Model organizational programs and projects as a hierarchical proportional budget tree summing to 100% at every branch, with context-localized owners (lead researcher, PI, program manager/exec) and regular budget-review cadences.
- [ ] Step 3: Implement sliding-window hierarchical fair-share (default 7-day lookback) sorting under-utilized allocations above over-utilized ones, and scope user-declared job priority strictly intra-team.
- [ ] Step 4: Enforce a scheduling contract requiring `min_runtime` (hard cap e.g. 8h) and `resumable`: charge allocated occupancy during and after `min_runtime`, protect only during `min_runtime`, and offer `min_runtime = 0` as free, immediately preemptible unallocated backfill.
- [ ] Step 5: Wire host health-check cordoning directly to `elapsed >= min_runtime` so unhealthy hosts automatically preempt, requeue resumable jobs, and enter automated repair without on-call negotiation.
- [ ] Step 6: Rename legacy UI terminology (e.g., 'priority' -> 'intra-team priority'), run live walkthrough sessions during rollout, expose the exact queue-sorting metric on every job/preemption view, and route stateful interactive dev sessions onto storage-adjacent CPU clusters with restorable sessions.

## Structural blueprint

```text
Cluster Capacity (100%)
  └─> Hierarchical Budget Tree (Programs -> Projects, sum=100%/branch)
        └─> 7-Day Sliding Fair-Share Queue (sort by actual/allocated ratio; priority intra-team only)
              ├─> Allocated Job (`0 < min_runtime <= 8h`, `resumable`)
              │     ├─ Protected & budget-charged during `min_runtime`
              │     ├─ Preemptible & auto-requeued after `min_runtime` (for fairness or host drain)
              │     └─ Unhealthy host auto-drains at `elapsed >= min_runtime` -> auto-repair
              └─> Unallocated Backfill (`min_runtime = 0`)
                    └─ Zero budget cost, immediately preemptible -> keeps occupancy ~98%
Companion Safeguards: Exposed sorting-metric UI + Live Q&A + CPU-only cluster for stateful dev sessions
```

## Gotchas & LLM anti-patterns

- Leaving an unbudgeted 'VIP non-preemptible' escape hatch or charging idle backfill to team budgets, which immediately breaks incentive alignment or collapses occupancy.
- Keeping legacy UI labels like 'workload priority' after narrowing their scope to intra-team sorting, causing user confusion and folk theories during rollout.
- Assuming written documentation alone will explain a budget-based scheduler without live walkthrough sessions using real production examples and an exposed queue-sorting metric.
- Overlooking researchers' reliance on volatile state in multi-day interactive dev sessions and poking non-preemptible holes back into GPU clusters instead of moving dev sessions to storage-adjacent CPU clusters.
- Ignoring size-bucketed p90 wait telemetry for the largest multi-node jobs, allowing `min_runtime` protection on smaller jobs to cause silent capacity fragmentation.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run a 30-day post-rollout audit verifying >=95% hour-by-hour demand-capped owed-hour delivery across teams, steady ~98% occupancy with active unallocated backfill, sub-minute p90 debug launch latency, automatic host-drain completion within <=8h without on-call intervention, and flat/improving p90 wait times in the largest multi-node GPU bucket.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Use coding agents to enforce hierarchical budget-tree sum invariants in CI and generate per-team weekly budget-vs-actual anomaly summaries, while keeping strategic allocation changes under human context-rich owners (lead researchers, PIs, program managers).

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/ai2-impactful-gpu-cluster-scheduling#metrics-pyramid-and-commons-pathologies
- Interactive section: https://software-engineering-brain.vercel.app/articles/ai2-impactful-gpu-cluster-scheduling#hierarchical-gpu-time-budgets
- Interactive section: https://software-engineering-brain.vercel.app/articles/ai2-impactful-gpu-cluster-scheduling#fair-share-and-scheduling-contract
- Interactive section: https://software-engineering-brain.vercel.app/articles/ai2-impactful-gpu-cluster-scheduling#adoption-challenges-fragmentation-and-utilization
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/ai2-impactful-gpu-cluster-scheduling.md
- Original primary source: https://allenai.org/blog/impactful-scheduling
