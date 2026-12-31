---
name: ml-feature-curation-audit
description: "Use before scaling model capacity or tuning regularizers when validation accuracy lags despite good training fit, especially on tabular, noisy crowd-labeled, or small-data problems. Operationalizes Chollet's dataset curation, mutual-information noise pruning, logit-margin label auditing, and coordinate-change feature engineering."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book-ledger-v1.1"
  source_work: "Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)"
  source_sections: "Ch. 5: Fundamentals of Machine Learning (pp. 165–207, MEAP V03)"
  domain: "ai-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/ml-feature-curation-audit"
  raw_url: "https://software-engineering-brain.vercel.app/skills/ml-feature-curation-audit/SKILL.md"
---

# Noise-Channel, Label-Error & Coordinate-Change Audit

> Source: **Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)** — Ch. 5: Fundamentals of Machine Learning (pp. 165–207, MEAP V03).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Audit data before scaling models: strip zero-signal noisy features on the training split, rank and proofread high-disagreement training labels, check for intrinsic ambiguity, and apply known geometric/cyclical coordinate transforms before asking a neural net to re-learn known math.

## Workflow checklist

Progress:
- [ ] Step 1: Verify the task lives on a smooth learnable manifold (do not use pure deep learning for discrete combinatorial rules like sorting or exact arithmetic).
- [ ] Step 2: Score feature usefulness strictly on X_train/y_train (mutual information or permutation importance) and drop near-zero-signal noise channels and ultra-rare spurious tokens.
- [ ] Step 3: Run out-of-fold probability/logit-margin ranking on the training set and visually inspect the top 1%-2% highest-disagreement samples to surface corrupted inputs and mislabeled records.
- [ ] Step 4: Separate fixable label errors from intrinsic aleatoric ambiguity (where multiple human experts validly disagree) so you do not overfit uncertain boundary zones.
- [ ] Step 5: Apply domain coordinate changes (polar angles, sin/cos cyclical time, Haversine distance, log-scaled skewed amounts) when data or compute is limited—checking if the transform simplifies or even eliminates ML.
- [ ] Step 6: On <=50k-row tabular datasets, benchmark a strong modern prior (LightGBM or TabPFN v2/2.5) alongside your cleaned features before hand-tuning deep MLPs.

## Structural blueprint

```text
Raw Training Data -> [1. MI / Usefulness Filter (train-only)] -> Drop noise channels
                  -> [2. OOF Logit-Margin Audit (top 1-2%)]   -> Proofread & fix mislabels
                  -> [3. Domain Coordinate Transform]          -> Smooth latent manifold
                  -> [4. Re-eval on Frozen Validation Split]   -> Confirm genuine val gain
```

## Gotchas & LLM anti-patterns

- Leaving raw IDs, random hashes, or dozens of uninformative columns in the feature matrix—neural nets actively overfit noise channels (~1pp+ drop as in MNIST Fig. 5.6).
- Computing mutual-information feature selection across the combined train+val dataset, silently leaking validation labels.
- Cleaning or relabeling the test set using model predictions instead of blind ground-truth QA, corrupting unbiased measurement.
- Aggressive univariate feature dropping on raw image pixels or tightly coupled interaction features where signal exists only jointly.
- Using raw clock/hour integers [0..23] or raw lat/lon pairs on small datasets instead of cyclical sin/cos or spherical distance.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Ablation on the exact frozen validation split demonstrates: (1) noise-feature count reduced with equal or higher validation metric, (2) audited label error rate documented on a random training sample, and (3) engineered coordinate features lower validation error or shrink model size.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** Circular angle target with 80 white-noise channels + 8% injected training mislabels
- **Without skill:** 82 raw features + uncleaned labels -> val_loss=0.3512, val_acc=87.2%
- **With skill:** Train-only usefulness filter drops 79/80 noise channels (6 features left) + polar transform + 5-fold OOF label audit -> val_loss=0.1271 (-63.8%), val_acc=98.8% (+11.6pp)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-dlwp3.mjs`

## Why this matters in the AI coding era

AI agents default to 'make the neural network bigger' whenever validation accuracy lags; this skill redirects effort to high-ROI noise pruning, label auditing, and coordinate simplification first.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch05-fundamentals-of-ml
- Full chapter Markdown mirror: https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch05-fundamentals-of-ml.md
- Book overview Markdown mirror: https://software-engineering-brain.vercel.app/books/deep-learning-python-3e.md
