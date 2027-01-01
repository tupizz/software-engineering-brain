---
name: dl-scale-ensemble-quantize
description: "Use when scaling model training across multiple GPUs/TPUs or accelerating inference latency and memory without sacrificing accuracy (Ch. 18). Replaces naive same-seed ensembling, I/O-starved multi-GPU runs, and destructive unscaled int8 casts with Chollet's verified Keras 3 + JAX production playbook."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book-ledger-v1.1"
  source_work: "Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)"
  source_sections: "Ch. 18: Best practices for the real world (pp. 663–691, MEAP V03)"
  domain: "distributed-systems"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/dl-scale-ensemble-quantize"
  raw_url: "https://software-engineering-brain.vercel.app/skills/dl-scale-ensemble-quantize/SKILL.md"
---

# Production Scaling: Diverse Ensembling, Distributed Sharding, Mixed Precision & Int8 Quantization

> Source: **Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)** — Ch. 18: Best practices for the real world (pp. 663–691, MEAP V03).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Before buying more GPUs, eliminate host I/O bottlenecks (`tf.data` prefetch/cache) and enable mixed precision (`mixed_float16` + `LossScaleOptimizer`); scale models that fit on 1 device with `DataParallel`, shard larger models vertically via `DeviceMesh`+`LayoutMap`, ensemble only genuinely diverse model families, and quantize inference with abs-max `model.quantize('int8')`.

## Workflow checklist

Progress:
- [ ] Step 1: Profile first: wrap data loading in `tf.data.Dataset` with `.cache()` (when RAM allows) and `.prefetch(tf.data.AUTOTUNE)` so accelerators never stall on disk/GCS reads.
- [ ] Step 2: Enable mixed precision BEFORE defining the model (`keras.config.set_dtype_policy('mixed_float16')` or benchmark `'mixed_bfloat16'` on TPUs), wrap the optimizer in `LossScaleOptimizer`, and opt out numerically sensitive `softmax`/`crossentropy` heads with `dtype='float32'`.
- [ ] Step 3: Choose distributed mode on JAX BEFORE model creation: use `DataParallel()` whenever the model fits on 1 GPU (scaling global batch size proportionally); use 2D `DeviceMesh` + vertical `LayoutMap` (sharding the last kernel axis along `'model'`) + `ModelParallel` when weights exceed 1 GPU's VRAM.
- [ ] Step 4: On TPUs with small models, set `steps_per_execution=8` in `compile()` (step fusing) instead of inflating batches past 10,000 without scaling learning rate upward.
- [ ] Step 5: For peak offline/batch accuracy, ensemble structurally diverse model families (e.g., GBDTs + deep nets or distinct backbones) using validation-optimized weights (Nelder-Mead / simplex search)—never waste compute averaging identical architectures from different random seeds.
- [ ] Step 6: For faster, smaller production inference on Transformer/Dense models, apply `model.quantize('int8')` (or `int4`/GPTQ in Keras 3.8+) using abs-max scaling—never naive unscaled integer casting—and verify test accuracy stays within tolerance.

## Structural blueprint

```text
Slow Training / Heavy Inference
  ├─ 1. I/O Fix: tf.data.Dataset.cache().prefetch(AUTOTUNE)
  ├─ 2. Precision: set_dtype_policy('mixed_float16') + LossScaleOptimizer (BEFORE model)
  ├─ 3. Multi-Device (JAX): Fits 1 GPU? -> DataParallel() | Too Big? -> DeviceMesh + LayoutMap + ModelParallel
  ├─ 4. Accuracy Push: Diverse Model Families + Val-Tuned Weights (avoid same-seed ensembles)
  └─ 5. Fast Serving: model.quantize('int8') (abs-max scaling) + Test-Set Regression Check
```

## Gotchas & LLM anti-patterns

- Calling `set_dtype_policy(...)` or `keras.distribution.set_distribution(...)` AFTER instantiating the model—silently leaving weights unsharded or in float32.
- Training in pure `float16` without `mixed_float16` + `LossScaleOptimizer`: tiny `1e-5`–`1e-6` gradients round down to zero and stall learning.
- Turning on `float8` training on small models (<5B params) or pre-H100 GPUs, where activation/gradient rescaling overhead causes a net slowdown.
- Averaging 5 copies of the exact same architecture from different random seeds and expecting large ensemble gains.
- Casting float weights/activations directly to `int8` without abs-max scaling, wiping out fractional values into zeros and destroying matmul accuracy.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Confirm `layer.compute_dtype == 'float16'` & `layer.variable_dtype == 'float32'`, inspect `v.value.sharding` (`NamedSharding`) on multi-GPU runs, verify diverse ensemble beats every single constituent on untouched test data, and assert quantized `int8` MAE/accuracy delta stays inside SLA.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** Mixed linear/radial/interaction classification (ensemble) + 64x64 float32 matmul (int8 quantization)
- **Without skill:** 3 same-seed linear models -> 69.3% test acc; naive unscaled int8 cast -> matmul MAE=1.2871
- **With skill:** 3 diverse model families with val-optimized weights -> 87.3% test acc (+18.0pp); abs-max int8 quantization -> matmul MAE=0.0148 (87x lower error)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-dlwp3.mjs`

## Why this matters in the AI coding era

Agents often reach for deprecated Keras 2 `mixed_precision.set_global_policy`, copy MEAP's `step_fusing=8` typo instead of `steps_per_execution=8`, or ensemble identical seeds; this skill locks in exact Keras 3 + JAX production defaults.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch18-best-practices-real-world
- Full chapter Markdown mirror: https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch18-best-practices-real-world.md
- Book overview Markdown mirror: https://software-engineering-brain.vercel.app/books/deep-learning-python-3e.md
