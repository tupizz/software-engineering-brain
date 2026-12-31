---
name: workload-mix-skew-load-testing
description: "Use when designing load tests, interpreting database/cache benchmarks, investigating lab-vs-production performance gaps, or auditing concurrency/storage architectures for workload sensitivity. Prevents uniform-key lock blind spots and hot-key cache illusions by testing across a 3-regime Zipf skew and SKU matrix and checking for bimodal cliffs or lock-holding worker starvation."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Traffic mix matters (Marc Brooker · Marc Brooker, 2026-11-18)"
  source_sections: "Sec. 1: Why Traffic Mix Makes or Breaks Load Tests—and How Hot Keys Collapse Lock-Table Throughput; Sec. 2: The Opposite Curve: How LRU Caching Makes Skew Swing Throughput Orders of Magnitude Both Ways; Sec. 3: Designing Workload-Insensitive Systems: Optimistic Concurrency Control, Single-Mode Latency, and Aurora DSQL"
  domain: "performance-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/workload-mix-skew-load-testing"
  raw_url: "https://software-engineering-brain.vercel.app/skills/workload-mix-skew-load-testing/SKILL.md"
---

# Workload-Mix & Bidirectional Skew Load-Test Engineering

> Source: **Traffic mix matters (Marc Brooker · Marc Brooker, 2026-11-18)** — Sec. 1: Why Traffic Mix Makes or Breaks Load Tests—and How Hot Keys Collapse Lock-Table Throughput; Sec. 2: The Opposite Curve: How LRU Caching Makes Skew Swing Throughput Orders of Magnitude Both Ways; Sec. 3: Designing Workload-Insensitive Systems: Optimistic Concurrency Control, Single-Mode Latency, and Aurora DSQL.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never sign off on a load test using a single synthetic key distribution; match production traffic mix and SKUs, sweep Zipf key skew in both directions (uniform cache-miss cliff vs. high-skew lock contention), and prefer single-mode latency plus OCC where workload predictability matters.

## Workflow checklist

Progress:
- [ ] Step 1: Extract production traffic mix before writing the load test: key-frequency histogram (Zipf exponent / top-1% and top-0.1% hot-key share), read/write ratio, and SKU/tier distribution.
- [ ] Step 2: Preserve the real ratio of dataset keyspace (`N`) to in-memory cache capacity (`% of keys`) in the test environment so cache-hit rates cannot artificially inflate to ~100%.
- [ ] Step 3: Run a 3-regime skew sweep: (1) low/uniform skew (`Zipf = 0`) to expose bimodal cache-miss cliffs, (2) production-fitted skew + SKU mix for true baseline capacity, and (3) adversarial high skew to expose hot-key lock queues and global worker-pool starvation.
- [ ] Step 4: Instrument active worker time vs. lock-blocked wait time and cache-hit vs. backing-store latency separately, plotting throughput on a log scale when cache speedups span orders of magnitude.
- [ ] Step 5: Audit critical write paths for pessimistic locks held inside bounded thread/connection pools and evaluate optimistic concurrency control (OCC) plus single cost/latency storage layers to flatten workload sensitivity.

## Structural blueprint

```text
1. TELEMETRY SNAPSHOT (Prod)
   └─ Measure: Zipf key skew + top-K hot share + R/W mix + SKU ratios + working-set/RAM %

2. 3-REGIME LOAD-TEST MATRIX (Staging)
   ├─ Regime A (Zipf = 0.0, Uniform)   -> Stress LRU cache misses & backing-store cliff
   ├─ Regime B (Zipf = Prod, Real SKU) -> Validate true steady-state capacity & SLA
   └─ Regime C (Zipf = High, Hot Keys) -> Stress per-key FIFO locks & global worker pool

3. SENSITIVITY DIAGNOSTICS
   ├─ Plot throughput (log scale for cached tiers) vs. Zipf skew
   └─ Split worker utilization: [Active Work] vs. [Blocked on Lock] vs. [Storage Wait]

4. ARCHITECTURAL HARDENING (Reduce Sensitivity)
   ├─ Replace long-held pessimistic locks in worker pools -> Versioned OCC + jittered retry
   └─ Replace fragile bimodal cache/slow-disk cliffs     -> Single fast storage mode (DSQL pattern)
```

## Gotchas & LLM anti-patterns

- Assuming uniform random keys (`Zipf = 0`) are a worst-case stress test—uniform keys completely hide hot-key lock contention and global concurrency-pool starvation.
- Running benchmarks where the entire synthetic keyspace fits inside the database buffer pool or LRU cache, hiding multi-order-of-magnitude slow-storage cliffs.
- Ignoring SKU mix differences in lab environments (different tiers alter concurrency limits, tenant density, and lock/cache footprints, as seen in the M365 outage report).
- Reading low CPU utilization during a skewed load test as 'plenty of headroom' when worker threads are actually stalled waiting in FIFO lock queues.
- Adopting OCC on an extreme single-key global counter without bounded retries, jitter, or key partitioning, turning lock stalls into CPU-burning abort/retry storms.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Confirm the load-test harness outputs explicit Zipf skew, SKU ratios, cache-hit ratio, and lock-wait worker share across all three regimes, and verify that deliberately injecting either a hot-key write storm or a uniform cold-read shift triggers a measurable failure gate.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When asking an AI coding agent to generate a load test (k6, Locust, Gatling, or custom Rust/Go harness), never prompt generically for 'generate a load test with random IDs'—agents default to uniform distributions that blindside lock-heavy services; explicitly require a Zipf key generator, production SKU weights, and a 3-regime skew sweep.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/marc-brooker-traffic-mix-matters#lock-contention-and-traffic-mix
- Interactive section: https://software-engineering-brain.vercel.app/articles/marc-brooker-traffic-mix-matters#cache-amplification-and-bidirectional-skew
- Interactive section: https://software-engineering-brain.vercel.app/articles/marc-brooker-traffic-mix-matters#workload-insensitive-architectures-occ-dsql
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/marc-brooker-traffic-mix-matters.md
- Original primary source: https://brooker.co.za/blog/2026/11/18/workload-mix.html
