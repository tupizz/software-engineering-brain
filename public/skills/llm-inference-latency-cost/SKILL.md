---
name: llm-inference-latency-cost
description: "Diagnose and optimize LLM serving latency and cost across Prefill (compute-bound, TTFT) and Decode (memory-bandwidth-bound, TPOT/ITL). Use when fixing slow streaming responses, cutting high token/GPU bills, sizing KV caches, configuring prompt caching and Batch APIs, or tuning vLLM/TensorRT-LLM clusters."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "AI Engineering: Building Applications with Foundation Models (Chip Huyen)"
  source_sections: "Ch. 9: Inference Optimization (pp. 405–448 (PDF pp. 429–472))"
  domain: "ai-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/llm-inference-latency-cost"
  raw_url: "https://software-engineering-brain.vercel.app/skills/llm-inference-latency-cost/SKILL.md"
---

# LLM Inference Latency, Throughput & Serving Optimization

> Source: **AI Engineering: Building Applications with Foundation Models (Chip Huyen)** — Ch. 9: Inference Optimization (pp. 405–448 (PDF pp. 429–472)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Separate latency by phase (p95 TTFT vs. p95 TPOT) and optimize Goodput under explicit SLOs; exhaust lossless wins (prompt caching, Batch APIs, continuous batching, PagedAttention, FlashAttention) before lossy quantization or complex parallelism.

## Workflow checklist

Progress:
- [ ] Step 1: Track p50/p95/p99 TTFT (or 'time to publish' for hidden CoT/agents), TPOT (target <=120 ms/token for human reading), total latency, and Goodput—never raw averages or `nvidia-smi` busy %.
- [ ] Step 2: Route non-interactive workloads (evals, nightly summaries, synthetic data, bulk reindexing) to Batch APIs for an immediate ~50% cost cut.
- [ ] Step 3: Structure prompts for prefix/prompt caching: place invariant system instructions, tool schemas, and shared docs strictly at the start (avoiding dynamic timestamps before cached prefixes) and instruct concise outputs.
- [ ] Step 4: For self-hosted clusters, deploy serving engines with Continuous Batching, PagedAttention, and FlashAttention, sizing KV cache via 2 × B × S × L × H × M and monitoring MFU and MBU.
- [ ] Step 5: Add lossless speculative decoding (or inference with reference for RAG/coding) to accelerate bandwidth-bound decode using idle FLOPs, and apply FP8/INT8/INT4 weight quantization with quality regression evals.
- [ ] Step 6: Scale large models using Tensor + Replica parallelism for low latency (avoiding Pipeline parallelism on strict-latency paths) and disaggregate Prefill vs. Decode GPUs at high long-context scale.

## Structural blueprint

```text
[Workload Triage]
  |-- Async / Offline? ----> [Batch API (-50% Cost)]
  +-- Interactive Online --> [Prefix-Stable Prompt (Prompt Cache: -70% TTFT / -90% Input)]
                                    |
                                    v
          +----------------------------------------------------+
          | Prefill (Compute-Bound) | Decode (Bandwidth-Bound) |
          | -> Prompt Cache         | -> FP8/INT8/INT4 Quant   |
          | -> Tensor Parallel      | -> Speculative Decoding  |
          | -> Disaggregated GPUs   | -> PagedAttn + ContBatch |
          +----------------------------------------------------+
                                    |
                                    v
          [Monitor: p95 TTFT, p95 TPOT, Goodput @ SLO, MFU, MBU]
```

## Gotchas & LLM anti-patterns

- Injecting `Current time: {{now}}` on line 1 of the system prompt, destroying prefix cache hit rate on every request.
- Celebrating 100% `nvidia-smi` utilization when MFU is 8% and memory bandwidth is bottlenecked by unquantized FP16 weights.
- Switching inference API providers for cheaper tokens without re-running quality evals—provider quantization/kernels can alter accuracy.
- Over-batching interactive chat to maximize TPS until tail TTFT and TPOT collapse Goodput.
- Ignoring that 1 output token costs 2×–4× more money and ~100× more latency impact than 1 input token.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Load test confirms Goodput >=95% at peak RPM against p95 TTFT and TPOT SLOs, prefix cache hit rate >70% on repetitive prompts, and <=1% quality delta after any quantization or provider switch.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When AI agents generate system prompts or batch jobs, explicitly enforce prefix stability (dynamic context goes last) and Batch API routing for offline tasks—these two habits routinely cut AI bills by 50–80%.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#inference-optimization
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/ai-engineering.md
