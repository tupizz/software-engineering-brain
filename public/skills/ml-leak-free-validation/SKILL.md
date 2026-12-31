---
name: ml-leak-free-validation
description: "Use whenever splitting a dataset, evaluating an ML/DL model, running K-fold cross-validation, or setting up forecasting/classification benchmarks. Prevents validation information leaks, temporal leakage, duplicate/entity overlap, and misleading accuracy claims on imbalanced data."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book-ledger-v1.1"
  source_work: "Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)"
  source_sections: "Ch. 5: Fundamentals of Machine Learning (pp. 165–207, MEAP V03)"
  domain: "ai-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/ml-leak-free-validation"
  raw_url: "https://software-engineering-brain.vercel.app/skills/ml-leak-free-validation/SKILL.md"
---

# Leak-Free Validation Splits & Baseline Hygiene

> Source: **Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)** — Ch. 5: Fundamentals of Machine Learning (pp. 165–207, MEAP V03).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Deduplicate and group entities BEFORE splitting, enforce strict chronological cutoffs for future-prediction tasks (never shuffle), fit all scalers/encoders strictly inside each training partition, re-instantiate a fresh model per K-fold, and lock away an untouched test set.

## Workflow checklist

Progress:
- [ ] Step 1: Deduplicate exact/near-duplicate records and group by entity ID (user, patient, device) before creating any split.
- [ ] Step 2: Check the arrow of time: if predicting future outcomes from past data, use strict chronological cutoffs (max(train_time) < min(val_time) < min(test_time)) and forbid random shuffling.
- [ ] Step 3: For non-temporal data, randomly shuffle and stratify by class so train, validation, and test are equally representative.
- [ ] Step 4: Choose split protocol by sample size: simple hold-out for large data; K-fold (K=4 or 5) if shuffle-to-shuffle variance is high; iterated K-fold with shuffling (P*K models) for tiny high-stakes datasets.
- [ ] Step 5: Inside every fold, instantiate a brand-new untrained model (get_model()) and fit all normalization/imputation/feature-selection statistics strictly on the training fold only.
- [ ] Step 6: Compute the trivial common-sense baseline (majority class, proportional random, training mean, or timeseries persistence) and evaluate the final frozen model ONCE on the locked test set.

## Structural blueprint

```text
Raw Data -> [1. Deduplicate + Group Entities] -> [2. Lock Untouched Test Set]
                                                       |
        Temporal? --YES--> Chronological Cutoff -------+
            |                                          |
           NO --> Stratified Shuffle -> Hold-Out / K-Fold / Iterated K-Fold
                                        (fresh get_model() + train-only scalers per fold)
                                                       |
                                        [3. Single Final Test Eval (post-freeze)]
```

## Gotchas & LLM anti-patterns

- Calling train_test_split(..., shuffle=True) on time-series or transaction logs creates a silent temporal leak that collapses in production.
- Computing mean/std normalization or mutual-information feature selection across train+val before splitting leaks validation statistics.
- Reusing the same Keras model object across K-fold iterations leaks weights from previous folds into later validation scores.
- Augmenting images/text before splitting scatters near-duplicate views across train and validation.
- Iterating dozens of times on the test set or static public benchmarks leaks test bits into hyperparameters.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Automated split-hygiene assertions pass in CI: zero row/entity hash intersection across train/val/test, strict chronological inequality when temporal, fresh model instantiation inside K-fold, train-only scaler fit, and baseline score recorded alongside val score.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** Time-ordered regime-shift series with 80 injected duplicate rows
- **Without skill:** Random shuffle + duplicates -> deceptive 77.8% reported val_acc vs 6.7% true future acc (71.1pp leakage illusion gap)
- **With skill:** Deduplicate (80 removed) + strict chronological cutoff -> honest 17.1% val_acc vs 5.0% future acc (12.1pp gap, 5.9x lower illusion — catches shift before ship)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-dlwp3.mjs`

## Why this matters in the AI coding era

LLMs routinely generate `StandardScaler().fit_transform(X)` followed by `train_test_split(X, y, shuffle=True)` even on timestamped data; enforcing this skill catches silent evaluation fraud before a single training run starts.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch05-fundamentals-of-ml
- Full chapter Markdown mirror: https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch05-fundamentals-of-ml.md
- Book overview Markdown mirror: https://software-engineering-brain.vercel.app/books/deep-learning-python-3e.md
