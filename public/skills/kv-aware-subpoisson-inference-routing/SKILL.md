---
name: kv-aware-subpoisson-inference-routing
description: "Use when scaling stateful, low-concurrency LLM inference replicas (~4–16 active long-context sessions/replica) and seeing tail TTFT spikes, queueing, or lower-than-expected fleet throughput from 'regrettably cold prefills'. Replaces stateless consistent/rendezvous session hashing with fine-grained live load placement (running requests + KV utilization), per-session concurrency splitting for 'thicc sessions' (such as parallel `/btw` trees), and scale-up warm-cache protection."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "How to serve trillions of tokens for trillion-parameter coding agents (Janelle Cai, Charles Frye, James Liu, Timothy Feng, Richard Gong · Modal, 2026-09-23)"
  source_sections: "Sec. 4: Breaking the HBM Concurrency Wall: Buffer Cleanup, Eval-Gated Quantization, and HiCache L2; Sec. 5: Scaling Beyond Unlucky Hashing: Sub-Poisson KV-Aware Routing for Agent Fleets; Sec. 6: 'Science Is a Liar Sometimes': Controlled Experiments and Data-Dependent Inference Benchmarking"
  domain: "performance-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/kv-aware-subpoisson-inference-routing"
  raw_url: "https://software-engineering-brain.vercel.app/skills/kv-aware-subpoisson-inference-routing/SKILL.md"
---

# Sub-Poisson Stateful KV-Aware Routing for Multi-Replica LLM Fleets

> Source: **How to serve trillions of tokens for trillion-parameter coding agents (Janelle Cai, Charles Frye, James Liu, Timothy Feng, Richard Gong · Modal, 2026-09-23)** — Sec. 4: Breaking the HBM Concurrency Wall: Buffer Cleanup, Eval-Gated Quantization, and HiCache L2; Sec. 5: Scaling Beyond Unlucky Hashing: Sub-Poisson KV-Aware Routing for Agent Fleets; Sec. 6: 'Science Is a Liar Sometimes': Controlled Experiments and Data-Dependent Inference Benchmarking.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never rely on stateless session hashing for low-concurrency KV-cached fleets; achieve sub-Poisson load balance (variance < 0.5x mean) via live running-request + KV-utilization placement, thicc-session spilling, and zero-churn scale-up routing.

## Workflow checklist

Progress:
- [ ] Step 1: Instrument per-replica active request distribution and compute its variance-to-mean ratio (Fano factor) plus repeat-turn cold-prefill rate to detect Poisson tails and over-dispersion.
- [ ] Step 2: Collect live fine-grained replica load signals—specifically running requests in flight and KV cache utilization percentage—rather than static assigned-session counts.
- [ ] Step 3: Maintain a stateful session-affinity map that preserves sticky routing for normal closed-loop turns to protect >90% Cache Hit Rate.
- [ ] Step 4: Add a per-session in-flight concurrency threshold that detects 'thicc sessions' (e.g., parallel `/btw` branches sharing one session ID) and intentionally spills excess concurrent requests to least-loaded peers.
- [ ] Step 5: Disable consistent/rendezvous-hashing remapping of active in-flight sessions during scale-ups; let load-aware placement steer newly arriving sessions onto zero-load fresh replicas first, applying load-aware reassignment only if imbalance lags.

## Structural blueprint

```text
Incoming Request (session_id)
  ├─> Known session & affinity replica healthy?
  │     ├─> session_inflight < threshold AND kv_util < cap  -> Route to affinity replica (CHR hit)
  │     └─> Thicc session burst (e.g., concurrent /btw)     -> Spill to min(running_reqs + w*kv_util)
  └─> New session
        └─> Place on min(running_reqs + w*kv_util)          -> Fresh scale-up replicas (score 0)
                                                               absorb new load with 0 cold evictions
Target SLI: Per-replica active-request Variance < 0.5 * Mean (strongly sub-Poisson)
```

## Gotchas & LLM anti-patterns

- Believing adding more replicas fixes 'unlucky hashing'—Poisson variance equals target concurrency lambda and is completely independent of fleet size (at lambda=5, ~0.5% of replicas always hit >=12 sessions).
- Trusting clients to enforce closed-loop 1-request-per-session behavior—clients control session IDs and tree-structured agent features like `/btw` will silently create hot replicas.
- Using rendezvous/consistent hashing during autoscaling bursts, which still relocates ~1/N of warm sessions and triggers avoidable cold-prefill TTFT storms.
- Placing new sessions by count of assigned sessions instead of live running requests and KV utilization, ignoring massive token-length heterogeneity (3k vs. 200k tokens).

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run a multi-replica load test with mixed short/long sessions, synthetic concurrent `/btw` bursts, and a +25% scale-up event; verify variance-to-mean active request ratio stays <0.5, p99 TTFT remains flat, and fleet throughput tracks single-replica projections.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Coordinate agent harness developers with inference SREs: give independent background sub-agents distinct session IDs, and reserve shared session IDs strictly for prefix-sharing branches so the router only splits genuine concurrent forks.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/modal-trillion-tokens-coding-agents#kv-cache-capacity-hbm-quantization-hicache
- Interactive section: https://software-engineering-brain.vercel.app/articles/modal-trillion-tokens-coding-agents#kv-aware-stateful-routing-at-scale
- Interactive section: https://software-engineering-brain.vercel.app/articles/modal-trillion-tokens-coding-agents#workload-dependent-benchmarking-discipline
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/modal-trillion-tokens-coding-agents.md
- Original primary source: https://modal.com/blog/trillion-tokens-trillion-parameters
