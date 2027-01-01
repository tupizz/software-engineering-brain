---
name: dl-transfer-learning-finetune
description: "Use whenever adapting a pretrained vision backbone (VGG/ConvNeXt/ResNet, Ch. 8), encoder Transformer (RoBERTa, Ch. 15), or generative LLM (Gemma, Ch. 16) to a smaller downstream dataset. Prevents catastrophic forgetting, BatchNorm statistics corruption, and GPU OOM crashes by enforcing the freeze-then-unfreeze / LoRA decision tree."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book-ledger-v1.1"
  source_work: "Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)"
  source_sections: "Ch. 8: Image classification (pp. 282–331, MEAP V03); Ch. 15: Language models and the Transformer (pp. 518–572, MEAP V03); Ch. 16: Generative large language models (pp. 573–620, MEAP V03)"
  domain: "ai-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/dl-transfer-learning-finetune"
  raw_url: "https://software-engineering-brain.vercel.app/skills/dl-transfer-learning-finetune/SKILL.md"
---

# Staged Transfer Learning, Backbone Freezing & LoRA Fine-Tuning

> Source: **Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)** — Ch. 8: Image classification (pp. 282–331, MEAP V03); Ch. 15: Language models and the Transformer (pp. 518–572, MEAP V03); Ch. 16: Generative large language models (pp. 573–620, MEAP V03).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never unfreeze a pretrained backbone alongside an untrained random head at a high learning rate: freeze the backbone first to warm up the classifier head, then unfreeze only top layers (keeping BatchNorm in inference mode) at 10x-100x lower LR—or use all-linear-layer LoRA for billion-parameter LLMs.

## Workflow checklist

Progress:
- [ ] Step 1: Audit dataset size and VRAM budget first: if training an LLM (>1B params) on a single 40 GB GPU, calculate weights + Adam optimizer memory (4x weight footprint) and choose LoRA instead of full fine-tuning.
- [ ] Step 2: Stage 1 (Feature Extraction): set `backbone.trainable = False`, attach your task-specific head (with dropout/data augmentation for vision), and train ONLY the randomly initialized head until validation loss stabilizes.
- [ ] Step 3: Stage 2A (Vision / Medium Encoder Fine-Tuning): unfreeze ONLY the top 1-4 semantic blocks (`layer.trainable = True`), keep ALL `BatchNormalization` layers frozen (`training=False` so moving mean/var aren't destroyed), and recompile with a very low learning rate (`1e-5` to `5e-5`).
- [ ] Step 4: Stage 2B (Billion-Parameter LLM Fine-Tuning): freeze base weights and enable LoRA adapters (`rank=4..16`) across ALL linear layers (attention + MLP/MoE per 2025 'LoRA Without Regret' findings, not only `query`/`key`), using ~10x higher LR than full fine-tuning and small/moderate batches.
- [ ] Step 5: Verify padding masks and `sample_weight` zero out padded tokens during sequence/LLM fine-tuning so padding never corrupts gradients.
- [ ] Step 6: Monitor validation loss with `EarlyStopping(restore_best_weights=True)` and verify the adapted model beats the Stage 1 frozen baseline before shipping.

## Structural blueprint

```text
Pretrained Backbone -> [Stage 1: Freeze Backbone, Train New Head]
                               |
                 Beats baseline & head converged?
                               |
      +------------------------+------------------------+
      v (Vision / <500M Enc.)                           v (LLM >=1B / Tight VRAM)
[Stage 2A: Unfreeze Top Blocks]                  [Stage 2B: LoRA All Linear Layers]
- Keep BatchNorm frozen (training=False)         - rank=4..16, ~10x FullFT LR
- Very low LR (1e-5..5e-5) + EarlyStopping       - sample_weight zeroes [PAD] loss
```

## Gotchas & LLM anti-patterns

- Unfreezing the whole backbone immediately with a freshly initialized random head: huge initial gradients propagate backward and wreck pretrained filters/embeddings (catastrophic forgetting).
- Setting `conv_base.trainable = True` without keeping `BatchNormalization` layers non-trainable corrupts ImageNet running mean/variance statistics on small batches.
- Attempting full Adam fine-tuning of a 2B+ float32 LLM on a 40 GB GPU: 10 GB weights + 30 GB Adam state = 40 GB OOM before activations even allocate (Ch. 16.8).
- Restricting LoRA only to `query_dense`/`key_dense` on supervised tasks leaves substantial accuracy on the table compared to all-linear-layer LoRA (Thinking Machines Lab 2025).
- Forgetting to call `model.compile()` AFTER toggling `layer.trainable` (Keras freezes the trainable weight list at compile time).

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Verify `model.summary()` shows only head params trainable in Stage 1 and only top-block or LoRA adapter params trainable in Stage 2; confirm `val_loss` drops smoothly below the frozen Stage 1 baseline without OOM or BatchNorm instability.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** Pretrained 256->12 representation encoder adapted to scarce downstream task (44 train / 356 val)
- **Without skill:** Immediate full-backbone unfreeze with random head at lr=1.5 -> catastrophic feature drift: val_loss=2.3004, val_acc=71.6%, 3,072 trainable params
- **With skill:** Stage 1 frozen head warmup + Stage 2 rank-2 LoRA adapter at low lr + EarlyStopping -> val_loss=0.4584 (-80.1%), val_acc=77.3% (+5.6pp), 536 trainable params (5.7x fewer)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-dlwp3.mjs`

## Why this matters in the AI coding era

Coding agents frequently emit `base_model.trainable = True` before the first `fit()` call or forget `compile()` after unfreezing; enforcing this 2-stage skill prevents silent catastrophic forgetting on small datasets.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch08-image-classification
- Interactive chapter: https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch15-language-models-transformer
- Interactive chapter: https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch16-generative-llms
- Full chapter Markdown mirror: https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch08-image-classification.md
- Book overview Markdown mirror: https://software-engineering-brain.vercel.app/books/deep-learning-python-3e.md
