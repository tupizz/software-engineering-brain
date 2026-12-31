---
name: coding-agent-llm-replica-tuning
description: "Use when optimizing GPU inference latency (interactivity) and tokens/min/GPU throughput on a single replica serving coding agents or long-context multi-turn sessions (high input:output ratios such as 200:1). Walks through workload profiling, compact NVLink TP sizing (TP4 vs. TP8), representation-reusing speculative decoding (DFlash) fine-tuned on raw token IDs, HBM buffer cleanup, eval-gated FP8/NVFP4 quantization, CPU RAM L2 HiCache spillover, and stratified benchmarking."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "How to serve trillions of tokens for trillion-parameter coding agents (Janelle Cai, Charles Frye, James Liu, Timothy Feng, Richard Gong · Modal, 2026-09-23)"
  source_sections: "Sec. 1: Workload & Sequence Model Anatomy: Hybrid MoE Transformers, NVFP4, and 200:1 Prefix-Heavy Sessions; Sec. 2: Interactivity-First Optimization, Little's Law, and Compact NVLink Domains (TP4 vs. TP8 vs. NVL72); Sec. 3: Custom DFlash Speculative Decoding: Re-Using Target State, KL Fine-Tuning, and Raw Token Logging; Sec. 4: Breaking the HBM Concurrency Wall: Buffer Cleanup, Eval-Gated Quantization, and HiCache L2; Sec. 6: 'Science Is a Liar Sometimes': Controlled Experiments and Data-Dependent Inference Benchmarking"
  domain: "performance-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/coding-agent-llm-replica-tuning"
  raw_url: "https://software-engineering-brain.vercel.app/skills/coding-agent-llm-replica-tuning/SKILL.md"
---

# Single-Replica LLM Tuning for Prefix-Heavy Coding Agents

> Source: **How to serve trillions of tokens for trillion-parameter coding agents (Janelle Cai, Charles Frye, James Liu, Timothy Feng, Richard Gong · Modal, 2026-09-23)** — Sec. 1: Workload & Sequence Model Anatomy: Hybrid MoE Transformers, NVFP4, and 200:1 Prefix-Heavy Sessions; Sec. 2: Interactivity-First Optimization, Little's Law, and Compact NVLink Domains (TP4 vs. TP8 vs. NVL72); Sec. 3: Custom DFlash Speculative Decoding: Re-Using Target State, KL Fine-Tuning, and Raw Token Logging; Sec. 4: Breaking the HBM Concurrency Wall: Buffer Cleanup, Eval-Gated Quantization, and HiCache L2; Sec. 6: 'Science Is a Liar Sometimes': Controlled Experiments and Data-Dependent Inference Benchmarking.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Lift single-replica bottlenecks in strict order—profile 200:1 prefix shape, maximize interactivity on compact single-host NVLink TP + raw-token DFlash specdec, then expand KV capacity via HBM cleanup, eval-gated FP8/NVFP4 quantization, and CPU RAM L2 HiCache.

## Workflow checklist

Progress:
- [ ] Step 1: Profile real session trajectories first: compute input:output token ratio, turn depth, theoretical prefix-cache hit ceiling, and separate server-side vs. client-side TTFT and TPS.
- [ ] Step 2: Run HBM napkin math (`weights + kv_elements × bytes × layers`) and empirically test compact single-host NVLink TP degrees (TP4 vs. TP8, including upper-bound falsification like TP8 prefill-only vs. TP4 PD) before provisioning multi-node NVL72 clusters.
- [ ] Step 3: Enable representation-reusing speculative decoding (DFlash/DSpark), log raw token IDs directly from the inference engine (avoiding string retokenization drift), and fine-tune the drafter with KL loss on target-generated coding traces.
- [ ] Step 4: Audit peak HBM at 100k-token contexts to eliminate redundant intermediate copies (pre-allocate contiguous draft buffers), then quantize the drafter to FP8 (zero target distribution shift).
- [ ] Step 5: Gate target-model KV cache quantization (BF16→FP8) and shared-expert quantization (FP8→NVFP4) behind multi-seed coding evals and external verifiers (e.g., Kimi Vendor Verifier).
- [ ] Step 6: Enable CPU RAM L2 KV caching (HiCache) and sweep concurrency up to 2–3x target users on a pinned stratified suite (output-length buckets, code vs. prose, zero-edit vs. post-hoc edits) to confirm >90% CHR without a cliff.

## Structural blueprint

```text
1. WORKLOAD PROFILE  -> 200:1 in/out (~100k -> ~500), server vs. client TTFT/TPS, baseline cliff
2. INTERACTIVITY     -> Compact NVLink TP (TP4 vs. TP8 ablation) + NVFP4 native Tensor Cores
                     -> DFlash specdec (pre-train + KL fine-tune on engine raw token IDs)
3. KV CAPACITY       -> Pre-allocate DFlash HBM buffers (-50% peak) + FP8 drafter (0 quality risk)
                     -> Eval-gated BF16->FP8 KV (2x tokens) + FP8->NVFP4 shared experts
                     -> SGLang HiCache L2 (host CPU RAM) to smooth overload cliff (>90% CHR)
4. BENCHMARK GATE    -> Pinned replay + controlled ablations (stratify length / code-prose / edits)
```

## Gotchas & LLM anti-patterns

- Training a domain speculator on re-tokenized HTTP string logs—detokenizing and re-tokenizing is not an identity map and silently degrades acceptance length.
- Choosing TP8 or DP-attention solely because raw KV capacity looks larger on paper, without checking whether communication/latency overhead lowers actual tokens/min/GPU at your interactivity target.
- Shipping BF16→FP8 KV or NVFP4 shared-expert quantization without multi-seed coding evals, risking silent capability degradation.
- Comparing speculative decoding benchmarks across mismatched prose vs. code datasets (code yields ~2x the accept length of prose) or ignoring post-hoc edited messages that invalidate prefix caches.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run a concurrency sweep (1 to 16 users) on a pinned 200:1 coding-trace snapshot confirming improved tok/s/user and tok/min/GPU Pareto frontier, >90% CHR past peak load with HiCache L2, zero raw-token mismatch, and eval scores within run-to-run variance.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Keep coding-agent system prompts, tool schemas, and prior turns strictly append-only in your client harness—one post-hoc edit at turn 1 wipes out 100k tokens of GPU KV cache and nullifies weeks of server-side inference tuning.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/modal-trillion-tokens-coding-agents#coding-agent-workload-anatomy
- Interactive section: https://software-engineering-brain.vercel.app/articles/modal-trillion-tokens-coding-agents#interactivity-first-and-replica-sizing
- Interactive section: https://software-engineering-brain.vercel.app/articles/modal-trillion-tokens-coding-agents#custom-dflash-speculative-decoding
- Interactive section: https://software-engineering-brain.vercel.app/articles/modal-trillion-tokens-coding-agents#kv-cache-capacity-hbm-quantization-hicache
- Interactive section: https://software-engineering-brain.vercel.app/articles/modal-trillion-tokens-coding-agents#workload-dependent-benchmarking-discipline
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/modal-trillion-tokens-coding-agents.md
- Original primary source: https://modal.com/blog/trillion-tokens-trillion-parameters
