---
name: cpu-pipeline-bottleneck-optimization
description: "Use when optimizing a mature multi-threaded CPU pipeline (geometry, rendering, compilers, exporters, or batch data processors) that feels slow or stalls on large inputs. Establishes typical-geomean plus combinatorial high-N stress benchmarks, hunts untested O(n²) lookups (Dawson's First Law), eliminates 16+ thread mutex and allocator contention via per-thread free lists and batch allocation before rewriting spatial structures, and applies a triple-win stopping bar (faster, less memory, less code)."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Blender LineArt optimizations (Aras Pranckevičius · Aras Pranckevičius, 2026-12-16)"
  source_sections: "Sec. 1: Why Blender LineArt Runs on CPU and How Its 7-Stage Geometry Pipeline Works; Sec. 2: Dawson's First Law of Computing: Untested O(n²) Combinations and the 76× Many-Objects Fix; Sec. 3: 12 Incremental Steps, Core-Count Lock Contention, and Why Expert Bottleneck Guesses Fail"
  domain: "performance-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/cpu-pipeline-bottleneck-optimization"
  raw_url: "https://software-engineering-brain.vercel.app/skills/cpu-pipeline-bottleneck-optimization/SKILL.md"
---

# CPU Pipeline Bottleneck Profiling & Core-Scaling Optimization

> Source: **Blender LineArt optimizations (Aras Pranckevičius · Aras Pranckevičius, 2026-12-16)** — Sec. 1: Why Blender LineArt Runs on CPU and How Its 7-Stage Geometry Pipeline Works; Sec. 2: Dawson's First Law of Computing: Untested O(n²) Combinations and the 76× Many-Objects Fix; Sec. 3: 12 Incremental Steps, Core-Count Lock Contention, and Why Expert Bottleneck Guesses Fail.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Profile both typical-workload geomeans and high-N feature-flag stress scenes on modern 16+ thread hardware, eliminating O(n²) lookups and lock contention before rewriting complex data structures.

## Workflow checklist

Progress:
- [ ] Step 1: Audit downstream output contracts first (exact topology, metadata, determinism) so you do not break invariants with premature architectural rewrites.
- [ ] Step 2: Assemble two separate benchmark suites: a multi-workload geometric mean for typical inputs AND dedicated high-N combinatorial stress tests pairing large entity counts with non-default feature flags (e.g., shadows enabled).
- [ ] Step 3: Capture CPU + lock-contention profiles on a modern 16+ thread machine and explicitly test—rather than trust—team folklore about which stage is slowest.
- [ ] Step 4: Eliminate O(n²) complexity first (Dawson's First Law): replace repeated linear scans over entity/object lists with pre-indexed hash maps or dense integer IDs.
- [ ] Step 5: Replace 4-thread-era global mutexes and shared allocators with per-thread free lists, per-thread markers, and contiguous batch allocations, and parallelize serial passes.
- [ ] Step 6: Record every optimization step in a cumulative waterfall chart across both suites, verify exact output parity, and stop at a clean triple win (faster, less memory, equal or smaller code) before over-engineering.

## Structural blueprint

```text
1. Benchmark Split:
   ├── Suite A: 4+ typical workloads -> Geometric Mean (ms)
   └── Suite B: High-N x optional flags (e.g., many objects + shadows) -> Worst-Case (ms)
2. Profile on 16+ Threads (CPU + Lock Contention) -> Reject unverified bottleneck guesses
3. Ordered Optimization Waterfall (measure each commit separately):
   ├── Step 1: O(n^2) Hunt (Map lookups / dense indices -> Dawson's First Law)
   ├── Step 2: 16+ Core Contention (Per-thread free lists, batch allocation, per-thread markers)
   ├── Step 3: Serial & Redundant Work (Object loading, parallel optional passes, skip unused links)
   └── Step 4: Only then tune spatial structures (tile limits, tree build, rounding, chaining)
4. Merge Gate: Output parity PASS + Faster + Less Memory + Smaller/Simpler Code
```

## Gotchas & LLM anti-patterns

- Rewriting the spatial acceleration structure (quad-tree/BVH) first because veteran engineers assume it is the bottleneck, when map lookups and lock contention actually dominate.
- Folding a catastrophic O(n²) outlier into the same geometric mean as normal scenes, masking either the worst-case cliff or smaller 5–10% typical-case wins.
- Benchmarking only on 4 cores or without lock-wait instrumentation, completely missing mutex bottlenecks that explode on 16+ thread CPUs.
- Bundling 12 optimizations into one unmeasured commit so a hidden memory or speed regression cancels out another step's win.
- Chasing the last 5% of theoretical speed with brittle micro-optimizations after already achieving a faster, lower-memory, smaller-code PR.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Produce a commit-by-commit waterfall table showing timings on both the typical-workload geomean and the high-N combinatorial stress suite at 16+ threads, verify N vs. 10×N scaling stays near-linear, confirm peak RSS memory did not regress, and verify bit/geometry output parity.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Use coding agents to generate synthetic high-N combinatorial stress scenes (sweeping entity counts × feature flags) and plot incremental waterfall charts automatically—while reserving human judgment for lock-free ownership invariants and deciding when the PR hits the 'faster + less memory + smaller code' stopping bar.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/blender-lineart-optimizations#lineart-cpu-pipeline-architecture
- Interactive section: https://software-engineering-brain.vercel.app/articles/blender-lineart-optimizations#quadratic-scaling-dawsons-law
- Interactive section: https://software-engineering-brain.vercel.app/articles/blender-lineart-optimizations#profiling-vs-intuition-and-core-scaling
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/blender-lineart-optimizations.md
- Original primary source: https://www.aras-p.info/blog/2026/12/16/Blender-LineArt-optimizations/
