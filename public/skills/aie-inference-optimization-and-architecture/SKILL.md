---
name: aie-inference-optimization-and-architecture
description: "Architect low-latency, cost-efficient, production-hardened AI systems from Chip Huyen's Chapters 9–10: diagnose compute-bound prefill vs. memory-bandwidth-bound decode via Roofline MFU/MBU (never raw nvidia-smi), size KV caches (`2*B*S*L*H*M`), optimize Goodput (TTFT + TPOT SLOs) via quantization/speculative decoding/continuous batching/prefix caching, and evolve applications progressively across Steps 0–5 (Context -> Guardrails + Reversible PII -> Router/Gateway -> Exact/Semantic Caches -> Guarded Agent Write Loops + Unbiased User Feedback)."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "AI Engineering: Building Applications with Foundation Models (Chip Huyen)"
  source_sections: "Ch. 9: Inference Optimization (pp. 405–448 (PDF pp. 429–472)); Ch. 10: AI Engineering Architecture and User Feedback (pp. 449–494 (PDF pp. 473–518))"
  domain: "ai-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/aie-inference-optimization-and-architecture"
  raw_url: "https://software-engineering-brain.vercel.app/skills/aie-inference-optimization-and-architecture/SKILL.md"
---

# AIE Roofline Inference Optimization, Progressive 5-Step Architecture & Feedback Loops

> Source: **AI Engineering: Building Applications with Foundation Models (Chip Huyen)** — Ch. 9: Inference Optimization (pp. 405–448 (PDF pp. 429–472)); Ch. 10: AI Engineering Architecture and User Feedback (pp. 449–494 (PDF pp. 473–518)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Optimize Goodput (requests satisfying both TTFT and TPOT SLOs) using Roofline MFU/MBU diagnostics, size KV caches explicitly, evolve architecture progressively from Step 0 to Step 5 only as bottleneck/risk evidence demands, and collect workflow-native user feedback without sycophancy or reversed-scale traps.

## Workflow checklist

Progress:
- [ ] Step 1: Diagnose bottlenecks with Roofline MFU and MBU (`params * bytes/param * tok/s / peak_bandwidth`) instead of misleading `nvidia-smi` %; remember prefill is compute-bound (high MFU) while decode is bandwidth-bound (high MBU) and optimize Goodput across BOTH TTFT and TPOT SLOs.
- [ ] Step 2: Size exact KV cache memory (`2 * B * S * L * H * M`, shrinking via GQA/MQA/MLA + PagedAttention) and stack model/service wins: weight quantization (INT8/INT4/FP8), `torch.compile`/fused kernels, speculative decoding, continuous batching, disaggregated prefill-decode, and static-first prompt caching.
- [ ] Step 3: Evolve application architecture incrementally across Steps 0–5: Step 1 Context/RAG -> Step 2 Input/Output Guardrails with local Reversible PII Mapping -> Step 3 Intent Router + unified Model Gateway (fallbacks/cost caps) -> Step 4 Exact & carefully gated Semantic Caches -> Step 5 Agent Loops & Write Actions.
- [ ] Step 4: Instrument full end-to-end request traces (per-step latency, token counts, tool calls) alongside metrics and logs so multi-step slowdowns and drift are pinpointed immediately.
- [ ] Step 5: Collect workflow-native implicit signals (Copilot Tab, Midjourney upscale, early stop + rephrase) + targeted low-confidence prompts with 'Not sure' escape hatches; audit ratings vs. text for UX bugs (Luma reversed scale), leniency bias, and sycophancy.

## Structural blueprint

```text
[Inference Roofline]  Prefill (Compute-Bound, MFU) | Decode (BW-Bound, MBU, KV=2*B*S*L*H*M)
                      Optimize Goodput (TTFT <= SLO AND TPOT <= SLO) via Quant + SpecDecode + P/D Split
[Progressive Arch]    User -> Cache -> Context/RAG -> Input Guardrail (Rev PII) -> Model Gateway
                      (Router/Gen/Scorer) -> Output Guardrail -> [Agent Loop / Write Actions]
[Feedback & Traces]   End-to-End Trace + Implicit UX Signals + Anti-Sycophancy Audit
```

## Gotchas & LLM anti-patterns

- Trusting `nvidia-smi` 100% GPU utilization when actual MFU is <20% and MBU is starved.
- Maximizing raw throughput (RPS) via giant batches while blowing TTFT/TPOT SLOs and collapsing Goodput to near zero.
- Enabling semantic caching on personalized/time-sensitive queries (`'my order status'`, `'weather today'`) and leaking another user's cached answer.
- Sending raw secrets/PATs to external LLM APIs without a local Reversible PII Map or streaming unverified toxic outputs before output guardrails run.
- Training directly on raw user thumbs-up without factual checks, creating sycophantic models that flatter users with wrong answers.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Load tests report Goodput under p95 TTFT & TPOT SLOs with verified MBU/KV-cache headroom; staging security checks confirm 0 raw PII egress across gateway logs; trace telemetry covers 100% of multi-step agent spans.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** 7B FP16 MBU diagnosis (700 GB/s on 2 TB/s A100 = 70% vs misleading 100% nvidia-smi), Goodput under TTFT<=200ms & TPOT<=100ms, KV cache sizing (`2*B*S*L*H*M`), Reversible PII masking, and Luma reversed-scale rating audit
- **Without skill:** Trusted 100% nvidia-smi, picked high-RPS batch config with 0 Goodput, omitted KV cache OOM risk, sent raw PAT to external API, ingested reversed 1/5 glowing reviews -> 0/5 checks passed
- **With skill:** Computed exact 70% MBU, selected SLO-compliant config (3x higher Goodput), bounded KV cache within HBM, masked/unmasked PAT locally via Reversible PII Map, flagged reversed-scale corruption -> 5/5 checks passed (100%)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-aie.mjs`

## Why this matters in the AI coding era

Start every new AI feature at Step 1–2 (Context + Guardrails) behind a Model Gateway; add semantic caches and write-enabled agent loops only after traces prove where latency or capability bottlenecks actually sit.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#inference-optimization
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#ai-architecture-user-feedback
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/ai-engineering.md
