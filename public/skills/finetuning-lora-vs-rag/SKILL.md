---
name: finetuning-lora-vs-rag
description: "Decide systematically between prompting, RAG, and finetuning, calculate exact inference/training VRAM budgets, and plan PEFT (LoRA/QLoRA) or model-merging workflows. Use when diagnosing information vs. behavior failures, sizing GPUs, preventing BF16/FP16 precision bugs, or distilling large models into small fast ones."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "AI Engineering: Building Applications with Foundation Models (Chip Huyen)"
  source_sections: "Ch. 7: Finetuning (pp. 307–362 (PDF pp. 331–386))"
  domain: "ai-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/finetuning-lora-vs-rag"
  raw_url: "https://software-engineering-brain.vercel.app/skills/finetuning-lora-vs-rag/SKILL.md"
---

# Finetuning vs. RAG Decision, VRAM Math & LoRA/Merging Strategy

> Source: **AI Engineering: Building Applications with Foundation Models (Chip Huyen)** — Ch. 7: Finetuning (pp. 307–362 (PDF pp. 331–386)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Use RAG for dynamic facts and finetuning for form, style, custom DSLs, or cost/latency distillation; compute VRAM math upfront, match native numerical precision (BF16 vs. FP16), and default to LoRA/QLoRA before full finetuning.

## Workflow checklist

Progress:
- [ ] Step 1: Classify remaining eval failures after systematic prompting: fix missing/outdated facts with RAG, and reserve finetuning for format/syntax compliance, style, bias correction, or distilling into smaller models.
- [ ] Step 2: Calculate VRAM before provisioning hardware: Inference ≈ 1.2 × N × bytes; Training = Weights + Activations + (1 + optimizer_states) × trainable_params × bytes (Adam = 3× trainable params).
- [ ] Step 3: Load the base model strictly in its native numerical format (e.g., BF16 for Llama 2/3, never FP16) to avoid silent overflow to INF.
- [ ] Step 4: Default to LoRA/QLoRA across all attention (Q/K/V/O) and MLP matrices with compact rank (r = 8–32), gradient accumulation (effective batch >=8), gradient checkpointing, and prompt loss weight ≈ 10%.
- [ ] Step 5: Follow the Progression Path (smoke-test code on cheapest model → verify loss drop on mid-tier → scale) or Distillation Path (frontier teacher → verified data → small student).
- [ ] Step 6: Evaluate BOTH target task and adjacent general-capability slices against catastrophic forgetting; serve multi-tenant adapters via Multi-LoRA or merge parallel task vectors using TIES/DARE + SLERP.

## Structural blueprint

```text
[Eval Failure Analysis]
   |-- Missing/Fresh Facts? ---> [BM25 -> Hybrid RAG] (Do NOT Finetune!)
   +-- Form / Style / Cost?  --> [VRAM Math + Native Precision (BF16)]
                                        |
                                        v
                   [Smoke Test -> LoRA / QLoRA (Attn + MLP, r=8..32)]
                                        |
                  +---------------------+---------------------+
                  v                                           v
    [Single Task: Merge W' = W+(a/r)AB]      [Multi-Task: Multi-LoRA or TIES/SLERP]
```

## Gotchas & LLM anti-patterns

- Finetuning on company docs expecting real-time factual recall—RAG beats finetuning on fresh knowledge and updates instantly.
- Loading a BF16 model in FP16 and debugging phantom quality degradation for days.
- Forgetting Adam optimizer states (3× trainable params) and activation memory when sizing GPUs, hitting immediate CUDA OOM.
- Finetuning sequentially across Task A → Task B → Task C and suffering catastrophic forgetting instead of parallel training + TIES/SLERP merging.
- Skipping maintenance planning: a finetuned checkpoint can be overtaken by the next base model release within months.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Finetuned adapter beats prompted base and RAG baselines on private evals with <=2% regression on general slices, verified VRAM fits target GPU, and train/val loss shows zero overfitting.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Engineers and AI assistants often propose finetuning prematurely before systematic prompting or RAG; demand a documented failure-mode audit proving behavioral gaps before authorizing GPU training.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#finetuning
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/ai-engineering.md
