---
name: dl-overfit-regularize-loop
description: "Use when training, debugging, or regularizing any neural network whose loss stalls, fails to beat a baseline, underfits, or overfits. Guides engineers and AI coding agents through Chollet's gated loop: verify baseline -> unstick gradient descent -> match architecture priors -> scale capacity to overfit -> apply EarlyStopping, capacity pruning, AdamW decoupled weight decay, and Dropout."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book-ledger-v1.1"
  source_work: "Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)"
  source_sections: "Ch. 5: Fundamentals of Machine Learning (pp. 165–207, MEAP V03)"
  domain: "ai-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/dl-overfit-regularize-loop"
  raw_url: "https://software-engineering-brain.vercel.app/skills/dl-overfit-regularize-loop/SKILL.md"
---

# Overfit-First & Regularize Training Loop

> Source: **Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)** — Ch. 5: Fundamentals of Machine Learning (pp. 165–207, MEAP V03).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never add dropout or weight decay before a clean unregularized model beats the common-sense baseline and visibly overfits; once it overfits, maximize generalization in ROI order (data/features -> EarlyStopping -> capacity -> AdamW/L2 -> Dropout).

## Workflow checklist

Progress:
- [ ] Step 1: Compute and log the non-ML common-sense baseline on your frozen validation split before writing model v1.
- [ ] Step 2: Start with a clean unregularized architecture matching the data modality (Conv2D for images, Conv1D/GRU for timeseries, Embedding/Transformer for text, TabPFN/GBDT/MLP for tabular).
- [ ] Step 3: If training loss stalls or stays flat (Mode 1), hold architecture fixed and run a 3-epoch logarithmic learning-rate sweep (1e-1 to 1e-5) and check larger batch sizes.
- [ ] Step 4: If training drops but validation stays at random chance (Mode 2), audit input-target predictability and replace generic dense layers with modality-appropriate architecture priors.
- [ ] Step 5: If validation beats baseline yet flattens without turning upward (Mode 3), scale layers/width or train longer until clear overfitting appears after epoch 4-15 (avoid epoch-1 sawtooth explosion).
- [ ] Step 6: Switch to generalization phase: enable EarlyStopping(monitor='val_loss', patience=4, restore_best_weights=True), then ablate capacity reduction, decoupled AdamW weight_decay (compact models), and Dropout(0.2-0.5) (larger models) one lever at a time.

## Structural blueprint

```text
Gate 1: Common-sense baseline logged?
  └─ YES -> Gate 2: Train loss drops?  --NO--> Sweep LR (1e-1..1e-5) & batch_size
              └─ YES -> Gate 3: Beats baseline? --NO--> Audit signal / switch architecture prior
                          └─ YES -> Gate 4: Overfits? --NO--> Add depth/width/epochs
                                      └─ YES -> Regularize in ROI order:
                                                Data/Features -> EarlyStopping(restore_best_weights)
                                                -> Right-size -> AdamW(weight_decay) -> Dropout(0.2-0.5)
```

## Gotchas & LLM anti-patterns

- Adding Dropout(0.5) and heavy L2 before verifying the base model can fit the training set hides capacity bugs and stalls convergence.
- Using EarlyStopping(patience=5) without restore_best_weights=True silently deploys degraded post-overfit weights.
- Assuming layer L2 penalty equals weight decay under Adam/RMSprop: adaptive optimizers rescale L2 gradients by sqrt(v_t); use keras.optimizers.AdamW instead.
- Placing a Dropout layer after the final prediction layer or forgetting training=False during custom inference loops.
- Using short-patience early stopping blindly on algorithmic/grokking tasks where generalization can emerge non-monotonically.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Experiment log shows: (1) common-sense baseline beaten, (2) an unregularized overfit milestone run with U-shaped val_loss, (3) per-lever ablation table showing lower min val_loss after EarlyStopping/regularization, and (4) model.evaluate(X_val) matching min(val_loss) with deterministic inference.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** Noisy non-linear 2-layer ReLU MLP (220 train, 40 features)
- **Without skill:** Oversized hidden=128, lr=3.5, no early stopping, no weight decay -> val_loss=1.6181, val_acc=70.5%
- **With skill:** Right-sized hidden=24, calibrated lr=0.25, EarlyStopping + decoupled wd=0.05 -> val_loss=0.5134 (-68.3%), val_acc=74.0% (+3.5pp)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-dlwp3.mjs`

## Why this matters in the AI coding era

Coding agents love pasting kitchen-sink architectures loaded with Dropout(0.5), L2(0.01), and arbitrary LR=1e-1 on the first try; this skill forces staged diagnosis so agents never debug three broken knobs at once.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch05-fundamentals-of-ml
- Full chapter Markdown mirror: https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch05-fundamentals-of-ml.md
- Book overview Markdown mirror: https://software-engineering-brain.vercel.app/books/deep-learning-python-3e.md
