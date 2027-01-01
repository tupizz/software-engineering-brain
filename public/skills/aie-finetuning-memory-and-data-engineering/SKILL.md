---
name: aie-finetuning-memory-and-data-engineering
description: "Execute Chip Huyen's Chapters 7–8 playbook before spending GPU hours: decide RAG vs. finetuning by diagnosing information vs. behavior gaps, compute exact GPU VRAM footprints (weights + gradients + AdamW optimizer + activations) vs. LoRA/QLoRA savings, avoid BF16-to-FP16 silent overflow traps, apply all 6 data-quality criteria + deduplication, and guard synthetic data pipelines against model collapse and license taint."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "AI Engineering: Building Applications with Foundation Models (Chip Huyen)"
  source_sections: "Ch. 7: Finetuning (pp. 307–362 (PDF pp. 331–386)); Ch. 8: Dataset Engineering (pp. 363–404 (PDF pp. 387–428))"
  domain: "ai-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/aie-finetuning-memory-and-data-engineering"
  raw_url: "https://software-engineering-brain.vercel.app/skills/aie-finetuning-memory-and-data-engineering/SKILL.md"
---

# AIE Finetuning Decision, GPU Memory/LoRA Math & Synthetic Dataset Engineering

> Source: **AI Engineering: Building Applications with Foundation Models (Chip Huyen)** — Ch. 7: Finetuning (pp. 307–362 (PDF pp. 331–386)); Ch. 8: Dataset Engineering (pp. 363–404 (PDF pp. 387–428)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Use RAG for missing/fresh facts and finetuning only for persistent behavioral/style/format shifts or distillation; verify exact VRAM and native BF16/FP16 precision before training, curate small clean deduplicated datasets over massive noisy dumps, and gate synthetic data with programmatic verification + real-data mixing.

## Workflow checklist

Progress:
- [ ] Step 1: Diagnose failure type first: factual/freshness gaps -> RAG; persistent style, domain syntax, strict schema, or model distillation -> Finetuning (or combine RAG + Finetuning).
- [ ] Step 2: Calculate GPU VRAM BEFORE provisioning: Full AdamW FP16/BF16 training needs ~16 bytes/param (2B weights + 2B grads + 12B FP32 AdamW states) + activations (~112 GB+ for 7B!), whereas QLoRA 4-bit NF4 + LoRA cuts 7B training well below 16 GB.
- [ ] Step 3: Match model native floating-point format (NEVER load BF16-trained Llama 2/3 in FP16—values >65,504 overflow to INF causing silent quality collapse) and tune LoRA rank r (8–64) + alpha across all linear layers.
- [ ] Step 4: Enforce all 6 data quality criteria (Relevant, Aligned with task requirements, Consistent, Correctly formatted, Unique/deduplicated via exact+MinHash, Compliant) and inspect raw examples manually before training.
- [ ] Step 5: Guard synthetic post-training data with verifiable filters (unit tests, back-translation, position-swapped AI judges), check teacher-model license/TOS lineage taint, and mix real human data to prevent model collapse.

## Structural blueprint

```text
[Error Diagnosis] -> Info/Freshness Gap? -> RAG | Behavior/Format/Distill? -> Finetune
[Memory Sizing]   -> Full AdamW (16B/param: 7B ~= 112GB+) vs LoRA/QLoRA (4-bit NF4: 7B < 12GB)
[Precision Guard] -> Native BF16 (max 3e38) != FP16 (max 65,504 -> INF overflow!)
[Data Pipeline]   -> 6 Quality Criteria + Dedup + Programmatic Verify + Real-Data Mix (No Collapse)
```

## Gotchas & LLM anti-patterns

- Finetuning an LLM to memorize fast-changing company FAQs or real-time inventory instead of using RAG.
- Sizing training VRAM by inference weight size alone (7B × 2B = 14 GB) and hitting immediate OOM from 12B/param AdamW states + activations.
- Loading BF16-trained weights in FP16, silently turning activations >65,504 into INF.
- Training recursively on 100% unverified synthetic LLM outputs, inducing distribution tail loss (model collapse).
- Fine-tuning an open-weight commercial model on outputs distilled from a teacher API whose TOS prohibits derivative training (lineage taint).

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Memory budget script verifies VRAM headroom with native precision, dataset audit confirms 0 train/test duplicates and verified compliance, and post-FT eval beats RAG/prompt baseline on target slices without catastrophic forgetting.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** RAG vs. FT diagnosis (live pricing vs. strict JSON style), 7B VRAM sizing (Full AdamW 112GB+ vs QLoRA on 24GB GPU), BF16->FP16 overflow check (123456.789 > 65504), and synthetic data dedup + collapse guard
- **Without skill:** Finetuned for live pricing, budgeted 14GB for full 7B AdamW (OOM!), loaded BF16 model in FP16 causing INF overflow, trained on 100% unverified duplicated synthetic data -> 0/4 checks passed
- **With skill:** Routed live pricing to RAG & style to QLoRA, accurately sized Full 112GB+ vs QLoRA <12GB, preserved native BF16 avoiding INF overflow, deduplicated & mixed verified synthetic + real data -> 4/4 checks passed (100%)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-aie.mjs`

## Why this matters in the AI coding era

Before launching any fine-tuning run, manually inspect 50 randomly sampled formatted training records printed with exact chat-template tokens—this 15-minute check catches >80% of silent formatting and label bugs.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#finetuning
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#dataset-engineering
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/ai-engineering.md
