# Reference Chapter for `dl-scale-ensemble-quantize`

# DLWP3 Chapter 18: Best practices for the real world

- **Book:** Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)
- **Edition:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Pages:** pp. 663–691 (PDF 668–696)
- **URL:** https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch18-best-practices-real-world
- **Verification:** 9/10 (2026-12-31) · Ledger 33/39 extracted

> **Plain-language summary:** Chapter 18 bridges student prototypes and real-world ML engineering across two axes: maximizing predictive performance and maximizing hardware speed/scale. First, Chollet and Watson replace manual hyperparameter fiddling with KerasTuner (model-building functions, HyperModel subclasses, RandomSearch/BayesianOptimization/Hyperband, executions_per_trial, overwrite=False crash recovery, retraining on full data for 1.2x best_epoch, validation-set overfitting, and premade search spaces like HyperXception/HyperResNet) and explain why model ensembling works only when candidate models are genuinely diverse (the blind men and the elephant parable, Nelder-Mead weighted averaging, and Chollet's 2014 Kaggle Higgs Boson 4th-place ensemble). Second, framed around the 'loop of progress' (Idea -> Keras -> Experiment -> GPUs/TPUs -> Results -> TensorBoard), they cover Keras 3 distributed training on the JAX backend: DataParallel (single-line setup, ~2x/3.8x/7.3x scaling across 2/4/8 GPUs), horizontal vs. vertical model partitioning, 2D DeviceMesh + LayoutMap + ModelParallel sharding across 8 devices, TPU training (15x faster than P100, 3x more cost-effective, dataset.cache(), step fusing via steps_per_execution=8), floating-point precision (IEEE 754 float32 Pi encoding, float16 vs. bfloat16 bit layouts), mixed-precision training (keras.config.set_dtype_policy('mixed_float16'), variable_dtype vs. compute_dtype, fixed and dynamic LossScaleOptimizer), float8 training (>5B models on H100), and post-training int8 quantization (abs-max scaling from scratch and one-line model.quantize('int8')).

## §18.1–18.2 · 18.1–18.2 Getting the Most Out of Your Models: Hyperparameter Optimization, KerasTuner & Search-Space Design (pp. 664–672)

> **Plain idea:** Architecture choices (layer counts, widths, activations, BatchNorm placement, dropout rates, optimizer choice) are hyperparameters—not weights learned by backprop. Because your initial hand-picked choices are almost always suboptimal, use KerasTuner to search well-crafted discrete/continuous ranges systematically on validation metrics, average multiple executions per trial to tame noise, retrain the top configurations on full training data for 1.2x best_epoch, and stay alert to validation-set overfitting.

Unlike model weights—which sit in a smooth, continuous, differentiable space optimized cheaply per mini-batch via backpropagation—hyperparameter optimization faces three fundamental obstacles (p. 665): (1) the search space consists mostly of discrete, non-differentiable choices, forcing far less efficient gradient-free algorithms (RandomSearch, BayesianOptimization, Hyperband, genetic algorithms); (2) evaluating one feedback signal is wildly expensive because it requires instantiating and training a full model from scratch; and (3) the feedback signal is noisy (a +0.2% gain might simply be a lucky random weight initialization). KerasTuner solves the engineering plumbing by letting you replace hardcoded constants with typed ranges (`hp.Int`, `hp.Float`, `hp.Boolean`, `hp.Choice`) either in a standalone `build_model(hp)` function (Listing 18.1) or an object-oriented `kt.HyperModel` subclass with constructor arguments like `num_classes` (Listing 18.2). A tuner acts as a smart search loop—`kt.BayesianOptimization` models the relationship between past hyperparameter choices and validation scores to propose promising next trials. Key configuration parameters (p. 668): `objective` (always a validation metric such as `'val_accuracy'`; built-in metrics infer maximize/minimize automatically, whereas custom metrics require `kt.Objective(name='...', direction='max'|'min')`), `max_trials=100`, `executions_per_trial=2` (trains each configuration multiple times and averages results to reduce initialization variance), `directory` (disk log path), and `overwrite` (`True` when changing `build_model`, `False` to resume crashed multi-day runs). During `tuner.search(...)` (p. 669), pass a high `epochs=100` paired with `EarlyStopping(monitor='val_loss', patience=5)` and NEVER pass the test set as validation data.

Once finished, `tuner.get_best_hyperparameters(top_n)` (Listing 18.3) retrieves the best `HyperParameters` objects. Because aggressive search-time `patience=5` can slightly underfit, find `best_epoch` with a generous `patience=10`, then retrain a fresh model on the full training+validation dataset (`x_train_full`, `y_train_full`, 20% larger in the 50k/10k MNIST split) for `int(best_epoch * 1.2)` epochs—or take the shortcut `tuner.get_best_models(top_n)` if slight underperformance is acceptable. Critically, large-scale tuning creates validation-set overfitting (p. 671): hyperparameters are effectively trained on the validation signal and specialize to it. Finally, Sec. 18.2 emphasizes that search spaces grow combinatorially—tuning is automation, not magic. It elevates the engineer from micro-decisions (layer width) to macro-architectural templates (residual connections, premade hypermodels like `kt.applications.HyperXception` and `kt.applications.HyperResNet`).

### Principle: 18.1–18.2 Getting the Most Out of Your Models: Hyperparameter Optimization, KerasTuner & Search-Space Design
- **Rule:** Automate micro-level hyperparameter search over a small, domain-informed search space using validation metrics and multi-execution averaging, never touch the test set during search, and retrain top configurations on full training data with relaxed early stopping.
- **Rationale:** Because discrete search spaces scale combinatorially and each trial costs a full training run, uninformed exhaustive search wastes compute and leaks validation information into hyperparameters, whereas curated macro-templates focus Bayesian search where real generalization gains live.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet and Watson identify three reasons hyperparameter optimization is harder than weight training (discrete non-differentiable space, expensive full-retrain feedback, noisy signal), walk through Listings 18.1–18.3 (`build_model`, `SimpleMLP(kt.HyperModel)`, `kt.BayesianOptimization`, `kt.Objective`, `tuner.search`, `get_best_hyperparameters`, `get_best_epoch` with `patience=10`, retraining on `x_train_full` for `int(best_epoch * 1.2)`, `get_best_models`), warn about validation-set overfitting, and recommend constrained search spaces and `kt.applications.HyperXception`/`HyperResNet` (pp. 664–672).

**What we infer:**
- Three MEAP V03 errata were caught directly during PDF inspection: (1) p. 665 refers to 'code listing 13.1' (2nd-edition chapter numbering) instead of Listing 18.1; (2) p. 668's `search_space_summary()` output displays `min_value: 128, max_value: 1024, step: 128` even though Listing 18.1 defined `16..64, step=16`; (3) p. 671's `get_best_trained_model(hp)` omits `model = build_model(hp)` before calling `model.fit(...)`.

*The worked code merges Listings 18.1–18.3 and pp. 668–671 directly from the book while explicitly noting the missing `build_model(hp)` instantiation on p. 671.*

### Worked Example (Created): Worked Example — Hyperparameter Optimization, KerasTuner & Search-Space Design
- **Scenario:** Listings 18.1–18.3 & pp. 666–671 (KerasTuner on MNIST, 50k train / 10k val / 10k test):
- **Implementation:** Listings 18.1–18.3 & pp. 666–671 (KerasTuner on MNIST, 50k train / 10k val / 10k test):

(Note on MEAP V03 p. 671 bug: the printed snippet `get_best_trained_model(hp)` omits `model = build_model(hp)` before `model.fit(x_train_full, ...)`, which must be instantiated fresh in real code.)

```text
import keras
from keras import layers
import keras_tuner as kt

class SimpleMLP(kt.HyperModel):
    def __init__(self, num_classes):
        self.num_classes = num_classes
    def build(self, hp):
        units = hp.Int(name="units", min_value=16, max_value=64, step=16)
        model = keras.Sequential([
            layers.Dense(units, activation="relu"),
            layers.Dense(self.num_classes, activation="softmax"),
        ])
        optimizer = hp.Choice(name="optimizer", values=["rmsprop", "adam"])
        model.compile(
            optimizer=optimizer,
            loss="sparse_categorical_crossentropy",
            metrics=["accuracy"],
        )
        return model

tuner = kt.BayesianOptimization(
    SimpleMLP(num_classes=10),
    objective=kt.Objective(name="val_accuracy", direction="max"),
    max_trials=100,
    executions_per_trial=2,
    directory="mnist_kt_test",
    overwrite=True,
)
tuner.search(
    x_train, y_train,
    batch_size=128,
    epochs=100,
    validation_data=(x_val, y_val),
    callbacks=[keras.callbacks.EarlyStopping(monitor="val_loss", patience=5)],
)
top_n = 4
best_hps = tuner.get_best_hyperparameters(top_n)
# Find best_epoch with patience=10 on (x_train, x_val), then retrain fresh model on
# x_train_full (60k = 20% more data) for int(best_epoch * 1.2) epochs and evaluate on x_test.
```

- **Outcome:** Run `tuner.search_space_summary()` before launching to verify finite, sane bounds; verify `directory` checkpoints persist and resume cleanly with `overwrite=False`; confirm the final retrained model's untouched test score tracks closely with validation score (no severe validation-set overfitting).

### How to Apply
1. Start from a solid architecture family (or premade `HyperXception` / `HyperResNet`) rather than turning every choice into a hyperparameter.
2. Define a `build_model(hp)` or `kt.HyperModel` subclass using `hp.Int`, `hp.Float`, `hp.Boolean`, `hp.Choice`, returning a compiled model.
3. Configure `kt.BayesianOptimization` (or `Hyperband` / `RandomSearch`) with a validation `objective` (explicit `kt.Objective` for custom metrics), `executions_per_trial>=2` when variance matters, and a disk `directory`.
4. Run `tuner.search()` with high `epochs` and `EarlyStopping(patience=5)` on `validation_data`—never `x_test`; set `overwrite=False` if resuming after a crash.
5. Inspect `tuner.get_best_hyperparameters(top_n)`, run a higher-patience (`patience=10`) validation pass to find `best_epoch`, retrain fresh models on `train+val` for `~1.2 * best_epoch` (scaled to data increase), and evaluate once on the untouched test set.
- **Where to use:** When you already have a working baseline model that beats common sense and want to push toward state-of-the-art validation/test performance without wasting engineer-days hand-tweaking layer widths, learning rates, or dropout.
- **When NOT to use:** Do not run massive hyperparameter sweeps before verifying data cleanliness, label quality, and basic fitting power (Ch. 5–6), or on enormous foundation models where a single training run costs weeks of multi-GPU compute.
- **Verification:** Run `tuner.search_space_summary()` before launching to verify finite, sane bounds; verify `directory` checkpoints persist and resume cleanly with `overwrite=False`; confirm the final retrained model's untouched test score tracks closely with validation score (no severe validation-set overfitting).

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Passing the test set as `validation_data` to `tuner.search()`, corrupting final evaluation.
- [Anti-pattern] Optimizing a training metric (e.g. `'accuracy'`) instead of a validation metric (`'val_accuracy'`).
- [Anti-pattern] Leaving `overwrite=True` when restarting an interrupted multi-day search, wiping saved trials.
- [Anti-pattern] Treating KerasTuner as magic by turning every architectural detail into a free parameter.
- [Anti-pattern] Copying p. 671's `get_best_trained_model` verbatim without instantiating `model = build_model(hp)` inside it.

### Links
- [undefined] **undefined/undefined**: Operationalizes Chapter 5's information-leak warning—automated hyperparameter search accelerates validation-set overfitting, making an untouched test set mandatory.
- [undefined] **undefined/undefined**: Reinforces Chip Huyen's evaluation discipline: automating iteration requires clean separation between tuning splits and held-out evaluation splits.

- **Search terms:** hyperparameter optimization, KerasTuner, build_model, HyperModel, BayesianOptimization, RandomSearch, Hyperband, executions_per_trial, kt.Objective, search_space_summary, overwrite=False, get_best_hyperparameters, get_best_models, validation-set overfitting, HyperXception, HyperResNet, otimização de hiperparâmetros, espaço de busca

---

## §18.3 · 18.3 Model Ensembling: Pooling Diverse Models to Beat Any Single Model (pp. 672–674)

> **Plain idea:** Model ensembling combines predictions from multiple independently trained models at inference time—like the blind men each touching a different part of an elephant—so individual biases cancel out. What matters most is diversity across model families and architectures, not just averaging the same network from different random seeds.

In competitive machine learning (especially Kaggle), winning solutions almost universally deploy ensembles that beat every single constituent model. The theoretical foundation is captured by the parable of the blind men and the elephant (p. 672): each trained model approximates the underlying data manifold from its own partial perspective—shaped by its unique architecture inductive biases and initialization—capturing part of the truth while carrying distinct systematic biases. Pooling perspectives cancels uncorrelated errors. For classification, the simplest ensemble averages predicted probability arrays equally (`0.25 * (preds_a + preds_b + preds_c + preds_d)`), which only helps when all classifiers have roughly comparable quality—one weak classifier can drag down the mean.

A stronger baseline computes a weighted average (`0.5 * preds_a + 0.25 * preds_b + 0.1 * preds_c + 0.15 * preds_d`) with weights tuned on the validation set via random search or a derivative-free optimizer like Nelder-Mead (p. 673); exponential-prediction averages are another variant. The decisive lever is diversity: you want models that are *as good as possible while being as different as possible*. Ensembling identical architectures trained from different random weight initializations and data shuffling orders yields low diversity and tiny gains because they share the same structural bias. Conversely, combining genuinely different paradigms—such as tree-based models (random forests, gradient-boosted trees) alongside deep neural networks—creates large gains. Chollet illustrates this with his and Andrei Kolev's 4th-place finish in the 2014 Kaggle Higgs Boson decay detection challenge (p. 674): one constituent model (a regularized greedy forest) had a noticeably worse individual score and received a small ensemble weight, yet boosted the combined ensemble dramatically because it contributed distinct information unavailable to the neural networks and other tree models.

### Principle: 18.3 Model Ensembling: Pooling Diverse Models to Beat Any Single Model
- **Rule:** Optimize ensemble diversity over homogeneous duplication: combine models with distinct inductive biases using validation-tuned weights (e.g., Nelder-Mead).
- **Rationale:** If all models share the same architectural biases, averaging preserves that shared error; when models err on different regions of the data manifold, weighted pooling reduces both variance and structural bias.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet explains ensembling via the blind men and the elephant parable, shows unweighted (`0.25 * ...`) and empirically weighted (`0.5, 0.25, 0.1, 0.15`) prediction averaging with Nelder-Mead or random search, argues diversity beats re-seeding the same model, and recounts placing 4th with Andrei Kolev in the 2014 Kaggle Higgs Boson challenge where a weaker regularized greedy forest strongly lifted the ensemble (pp. 672–674).

**What we infer:**
- Production teams often pair offline diverse ensembles with knowledge distillation when latency SLAs prohibit serving multiple heavy models online.

*Model-family inline comments in the weighted-average snippet illustrate concrete heterogeneous candidates alongside the book's exact weighting expression from p. 673.*

### Worked Example (Created): Worked Example — Pooling Diverse Models to Beat Any Single Model
- **Scenario:** Weighted probability ensembling (p. 673) + Created Nelder-Mead weight search example:
- **Implementation:** Weighted probability ensembling (p. 673) + Created Nelder-Mead weight search example:

Even a weaker fourth model (`weight=0.10` or `0.15`) improves ensemble accuracy whenever its errors are weakly correlated with models A and B (as in Chollet & Kolev's 2014 Kaggle Higgs Boson 4th-place solution, p. 674).

```text
# Book pattern (p. 673): weighted average across four diverse models
preds_a = model_a.predict(x_val)  # e.g., ConvNet
preds_b = model_b.predict(x_val)  # e.g., Vision Transformer
preds_c = model_c.predict(x_val)  # e.g., Gradient-Boosted Trees
preds_d = model_d.predict(x_val)  # e.g., Regularized Greedy Forest
final_preds = 0.5 * preds_a + 0.25 * preds_b + 0.1 * preds_c + 0.15 * preds_d
```

- **Outcome:** Compare ensemble validation and test scores against the strongest single constituent model; inspect pairwise error correlation matrices between candidates to confirm genuine diversity.

### How to Apply
1. Train 3–5 genuinely distinct model families (e.g., GBDTs/random forests + MLP + ConvNet/Transformer, or architecturally distinct backbones).
2. Generate out-of-fold / validation probability predictions for every candidate.
3. Optimize nonnegative ensemble weights summing to 1 on validation predictions using random search or Nelder-Mead.
4. Check that adding each candidate improves validation metrics—keep diverse lower-scoring models if they boost the blend.
5. Confirm final ensemble gain on the untouched test set and verify inference latency/memory fits production SLAs.
- **Where to use:** High-stakes accuracy targets, ML competitions, tabular+deep hybrid problems, or batch/offline scoring where extra inference compute is affordable in exchange for reliable accuracy gains.
- **When NOT to use:** Strict low-latency / edge / mobile serving budgets where running N models breaks latency or cost budgets (recall the Netflix Prize lesson in Ch. 19: an unmaintainable mega-ensemble may never ship to production unless distilled into a single student model).
- **Verification:** Compare ensemble validation and test scores against the strongest single constituent model; inspect pairwise error correlation matrices between candidates to confirm genuine diversity.

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Averaging the exact same architecture trained with 5 random seeds and expecting large ensemble gains.
- [Anti-pattern] Using unweighted averaging when one constituent model is substantially weaker than the others.
- [Anti-pattern] Dropping a structurally different model solely because its standalone validation score is lower than the best single model.
- [Anti-pattern] Optimizing ensemble weights on the test set instead of the validation set.

### Links
- [undefined] **undefined/undefined**: Chapter 19's Shortcut Rule cites the 2009 Netflix Prize mega-ensemble that won on accuracy but was never deployed due to compute and maintainability costs—reminding engineers to weigh ensemble accuracy against production constraints.
- [undefined] **undefined/undefined**: Aligns with Ford & Richards' trade-off analysis: ensembling trades inference cost and operational simplicity for predictive accuracy.

- **Search terms:** model ensembling, blind men and the elephant, diversity, weighted average, Nelder-Mead, random forests, gradient-boosted trees, regularized greedy forest, Kaggle Higgs Boson 2014, Andrei Kolev, ensemble de modelos, diversidade arquitetural, média ponderada

---

## §18.4–18.6 · 18.4–18.6 Scaling Training Across Multiple Devices: Loop of Progress, Multi-GPU Data & Model Parallelism (JAX), and TPU Step Fusing (pp. 674–684)

> **Plain idea:** Once Keras removes coding as your bottleneck in the 'loop of progress', training speed becomes the bottleneck. Scale throughput with synchronous DataParallel (replicate a model that fits on one device), scale model size with vertical ModelParallel sharding via Keras 3 + JAX's DeviceMesh and LayoutMap (combining both in a 2D mesh with zero changes to model/fit code), and unlock massive TPU speedups by avoiding I/O starvation (tf.data prefetch/cache) and fusing steps via steps_per_execution.

Reprising Chapter 7's 'loop of progress' (Fig. 18.1, p. 674: Idea -> Keras -> Experiment -> GPUs/TPUs -> Results -> TensorBoard -> Idea), model quality grows with iteration count; fast hardware turning hours into 10–15 minute runs directly improves final solution quality. Distributed training splits into two paradigms (pp. 675–678): (1) **Data Parallelism** (the default when the model fits on one GPU): replicate the full model on N GPUs, split a global batch (e.g. 128) into N local sub-batches (e.g. 2×64), concatenate predictions at inference, and during training average gradients across replicas synchronously so every replica stays identical to single-device training on the full batch (asynchronous training is less efficient and obsolete in practice). With Keras 3 on the JAX backend—which Chollet strongly recommends as 'the most performant and most scalable of the various Keras backends, by a mile' (p. 678)—data parallelism takes a single line before model creation: `keras.distribution.set_distribution(keras.distribution.DataParallel())` (or pass explicit `keras.distribution.list_devices()` subsets). Real-world speedups scale sub-linearly due to gradient-sync overhead: ~2× on 2 GPUs, ~3.8× on 4 GPUs, ~7.3× on 8 GPUs (provided global batch size keeps every GPU saturated).

(2) **Model Parallelism** (sharding/partitioning, used when a model is too large for a single device—illustrated by Listing 18.4, a two-layer Dense network with ~1B + ~512M parameters): **horizontal partitioning** places different layers on different GPUs, creating heavy inter-device activation transfer bottlenecks and idle GPUs; **vertical partitioning** splits each layer's weight tensors along their parallelizable last axis (e.g. splitting a `(16000, 64000)` kernel into two `(16000, 32000)` halves across `gpu:0` and `gpu:1`) and is almost always preferred for large models. Real large-scale runs combine both in a **2D DeviceMesh** (Fig. 18.2, pp. 678–682): e.g. `DeviceMesh(shape=(2, 4), axis_names=['data', 'model'])` organizes 8 GPUs into 2 model replicas each sharded across 4 GPUs. Using **LayoutMap**, you map each variable path (discoverable via `[v.path for v in model.variables]`, e.g. `'sequential/dense/kernel'`) to a per-dimension tuple where `None` means replicate and `'model'` means shard along the `'model'` mesh axis—rule of thumb for simple dense layers: shard the last dimension along `'model'` (`(None, 'model')` for kernels, `('model',)` for biases) and replicate all others. Wrapping in `keras.distribution.ModelParallel(layout_map=layout_map, batch_dim_name='data')` and calling `set_distribution(...)` before model instantiation distributes both `fit()` and custom loops with zero model-code changes; verify sharding via `variable.value.sharding` (`NamedSharding`) or `jax.debug.visualize_sharding(...)` (p. 683). Always feed distributed jobs via `tf.data.Dataset` with `dataset.prefetch(tf.data.AUTOTUNE)`. Finally, **TPU training** (Secs. 18.5–18.6, pp. 683–684): Google's ASICs offer ~15× speed over an NVIDIA P100 (on free Colab TPU v2; Cloud offers TPU v3–v5) and ~3× better cost-effectiveness on average, using the exact same JAX `set_distribution(...)` API. Two TPU essentials: call `dataset.cache()` in VM RAM when datasets fit so GCS I/O doesn't starve the TPU, and when small models would otherwise need huge batches (>10,000 samples, requiring scaled-up learning rates), enable **step fusing** via `compile(..., steps_per_execution=8)` to run multiple training steps per VM-to-TPU roundtrip.

Vertical Partitioning Output Concatenation (p. 677), ASIC/TPU Acronyms (p. 683), and Large-Batch Learning-Rate Scaling Rationale (p. 684): In the two-GPU vertical Dense example (p. 677), after computing `half_output_0 = matmul(inputs, half_kernel_0) + half_bias_0` on `gpu:0` and `half_output_1` on `gpu:1`, **merge the two split outputs by concatenating them** along the feature axis. In Sec. 18.5 (p. 683), single-purpose deep-learning chips are **ASICs (Application-Specific Integrated Circuits)**, with Google's **TPU (Tensor Processing Unit)** as the flagship example. In Sec. 18.6 (p. 684), when scaling to huge TPU batch sizes (`>10,000` samples), **you must increase the optimizer learning rate accordingly because you perform fewer weight updates per epoch, yet each gradient update is more accurate (computed over far more data points), justifying moving weights by a larger magnitude each step**.

### Principle: 18.4–18.6 Scaling Training Across Multiple Devices: Loop of Progress, Multi-GPU Data & Model Parallelism (JAX), and TPU Step Fusing
- **Rule:** Use DataParallel whenever your model fits on one device; combine vertical ModelParallel sharding (DeviceMesh + LayoutMap) with DataParallel on JAX when models exceed single-device VRAM; feed accelerators with prefetched/cached tf.data pipelines and fuse TPU steps.
- **Rationale:** Vertical sharding aligns with parallelizable matmul/conv axes to minimize inter-GPU stalls, JAX's SPMD compiler moves compute automatically to where sharded variables live, and prefetching/caching/step-fusing eliminate host-to-accelerator starvation.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet and Watson present Fig. 18.1 (loop of progress), compare data vs. model parallelism and horizontal vs. vertical partitioning (Listing 18.4, ~1B + ~512M Dense params), depict 2×4 hybrid distribution across 8 GPUs (Fig. 18.2), demonstrate JAX `DataParallel` (~2×/3.8×/7.3× speedup on 2/4/8 GPUs) and `DeviceMesh` + `LayoutMap` + `ModelParallel` + `NamedSharding`/`visualize_sharding`, recommend `tf.data.Dataset.prefetch(tf.data.AUTOTUNE)`, and detail TPU training (15× faster than P100, 3× more cost-effective, `dataset.cache()`, and step fusing via `steps_per_execution=8`) (pp. 674–684).

**What we infer:**
- Four MEAP V03 draft artifacts were caught via PDF inspection: (1) prose on pp. 675, 677, 680, 682 contains 'figure TODO' / 'listing TODO' placeholders pointing to Fig. 18.2 and Listing 18.4; (2) p. 680 names the mesh variable `mesh` while p. 682 passes `device_mesh` to `LayoutMap(device_mesh)`; (3) p. 684's prose correctly specifies `steps_per_execution=8` in `compile()`, whereas the one-line code block right below prints `model.compile(..., step_fusing=8)`—a draft typo; `steps_per_execution` is the real Keras 3 kwarg.

*The worked code unifies the exact snippets from pp. 676 and 680–684 with consistent `device_mesh` naming and the verified `steps_per_execution=8` argument.*

### Worked Example (Created): Worked Example — Loop of Progress, Multi-GPU Data & Model Parallelism (JAX), and TPU Step Fusing
- **Scenario:** Listing 18.4 & pp. 679–684 (2D hybrid Data + Model Parallelism on 8 GPUs with Keras 3 + JAX):
- **Implementation:** Listing 18.4 & pp. 679–684 (2D hybrid Data + Model Parallelism on 8 GPUs with Keras 3 + JAX):

```text
import keras, jax

# 1) Create 2x4 mesh: 2 replicas (axis 'data') x 4 model shards (axis 'model')
device_mesh = keras.distribution.DeviceMesh(
    shape=(2, 4),
    axis_names=["data", "model"],
)
# 2) Rule of thumb: shard last dim along 'model', replicate others (None)
layout_map = keras.distribution.LayoutMap(device_mesh)
layout_map["sequential/dense/kernel"] = (None, "model")
layout_map["sequential/dense/bias"] = ("model",)
layout_map["sequential/dense_1/kernel"] = (None, "model")
layout_map["sequential/dense_1/bias"] = ("model",)

# 3) Set distribution BEFORE instantiating the model
model_parallel = keras.distribution.ModelParallel(
    layout_map=layout_map,
    batch_dim_name="data",
)
keras.distribution.set_distribution(model_parallel)

# 4) Listing 18.4 (~1.5B params) — unchanged Keras model definition!
model = keras.Sequential([
    keras.layers.Input(shape=(16000,)),
    keras.layers.Dense(64000, activation="relu"),   # ~1B params
    keras.layers.Dense(8000, activation="sigmoid"), # ~512M params
])
# Verify sharding & TPU step fusing:
print(model.layers[0].kernel.value.sharding)
# NamedSharding(mesh=Mesh('data': 2, 'model': 4), spec=PartitionSpec(None, 'model'))
# On TPU for small models: model.compile(..., steps_per_execution=8)
```

- **Outcome:** Inspect `variable.value.sharding` and `jax.debug.visualize_sharding(...)` to confirm exact `PartitionSpec` placement; benchmark throughput scaling against 1 GPU (expect ~2×/3.8×/7.3× on 2/4/8 GPUs) and verify GPU/TPU utilization isn't flatlining on host I/O.

### How to Apply
1. Rent a preconfigured multi-GPU or TPU cloud VM (Google Cloud, AWS, Azure) unless training 24/7 on-prem.
2. Select the JAX backend (`KERAS_BACKEND=jax`) for large-scale distributed runs.
3. If the model fits on 1 GPU/TPU core, call `keras.distribution.set_distribution(keras.distribution.DataParallel())` BEFORE building the model and scale global batch size so each device stays full.
4. If the model exceeds 1 device's VRAM, build a 2D `DeviceMesh`, print `[v.path for v in model.variables]`, populate `LayoutMap` with vertical sharding along `'model'`, and register `ModelParallel(layout_map, batch_dim_name='data')` BEFORE building the model.
5. Inspect `v.value.sharding` / `jax.debug.visualize_sharding`, feed data via `tf.data.Dataset.cache().prefetch(tf.data.AUTOTUNE)`, and on TPUs pass `steps_per_execution=8` (or adjust learning rate upward if scaling batch size >10,000).
- **Where to use:** DataParallel whenever single-GPU epoch times slow your iteration loop beyond ~10–15 minutes; ModelParallel when training multi-billion-parameter models that exceed single-device memory; TPUs for heavy JAX workloads needing top throughput per dollar.
- **When NOT to use:** Do not use ModelParallel merely to speed up a small model that already fits comfortably on one GPU (communication overhead hurts); do not distribute before optimizing an I/O-bound data loader or turning on mixed precision first.
- **Verification:** Inspect `variable.value.sharding` and `jax.debug.visualize_sharding(...)` to confirm exact `PartitionSpec` placement; benchmark throughput scaling against 1 GPU (expect ~2×/3.8×/7.3× on 2/4/8 GPUs) and verify GPU/TPU utilization isn't flatlining on host I/O.

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Calling `keras.distribution.set_distribution(...)` AFTER instantiating the model (variables won't be distributed!).
- [Anti-pattern] Keeping a tiny global batch size across 8 GPUs, leaving local per-GPU batches too small to saturate compute.
- [Anti-pattern] Using horizontal (layer-by-layer) partitioning for massive Dense/Transformer layers instead of vertical partitioning.
- [Anti-pattern] Starving TPUs by streaming uncached data repeatedly from GCS instead of calling `dataset.cache()` and `dataset.prefetch(tf.data.AUTOTUNE)`.
- [Anti-pattern] Copying MEAP V03 p. 684's code typo `step_fusing=8` literally instead of the real Keras argument `steps_per_execution=8` named in the paragraph right above it.

### Links
- [undefined] **undefined/undefined**: Expands Chapter 7's 'loop of progress' (Fig. 18.1) from Keras API ergonomics to distributed multi-GPU and TPU infrastructure.
- [undefined] **undefined/undefined**: Builds on Chapter 3's JAX stateless/compiled execution model, explaining why Chollet selects JAX as the premier Keras 3 backend for large-scale distributed training.

- **Search terms:** loop of progress, multi-GPU training, data parallelism, synchronous training, model parallelism, horizontal partitioning, vertical partitioning, sharding, Keras JAX backend, keras.distribution.DataParallel, list_devices, DeviceMesh, LayoutMap, variable path, ModelParallel, NamedSharding, visualize_sharding, tf.data prefetch AUTOTUNE, TPU training, ASIC, dataset.cache, step fusing, steps_per_execution, paralelismo de dados, paralelismo de modelo

---

## §18.7–18.13 · 18.7–18.13 Lower-Precision Computing: IEEE 754 Floating-Point, Float16/BFloat16 Inference, Mixed-Precision + Loss Scaling, Float8 Training & Int8 Quantization (pp. 685–691)

> **Plain idea:** Lower-precision arithmetic can nearly double GPU/TPU speed and halve memory virtually for free—once you respect how floating-point resolution behaves. Pure float16/bfloat16 accelerates inference (~2x), mixed-precision training keeps weights and updates in float32 while running forward ops in 16-bit (using LossScaleOptimizer so tiny float16 gradients don't underflow to zero), float8 training pays off only for >5B-parameter models on H100-class GPUs, and post-training int8 abs-max quantization speeds up Transformer/Dense inference in one line: `model.quantize('int8')`.

Floating-point numbers are non-uniformly spaced binary encodings of the form `{sign} * (2 ** ({exponent} - 127)) * 1.{mantissa}` (Fig. 18.3, pp. 685–686, illustrating `float32` Pi: sign `0` -> `+1`, 8-bit exponent `10000000` -> `128`, 23-bit mantissa `10010010000111111011011` -> `1.5707963705062866`, yielding `3.1415927410125732`). Crucially, the exact same number of representable values exist between `2^N` and `2^(N+1)` as between `1` and `2`—so larger magnitudes have coarser precision. Practical resolution limits (p. 686): `float64` ~`1e-16`, `float32` ~`1e-7` (safe for `1e-3` learning rates and `1e-6` weight updates), and `float16` only ~`1e-3`.

**Float16 / BFloat16 inference (Sec. 18.8, pp. 686–687):** Calling `keras.config.set_dtype_policy('float16')` before model definition gives nearly a 2× inference speedup on modern GPUs/TPUs. `bfloat16` (often preferred on TPUs) rearranges the 16 bits to **8 exponent bits + 7 mantissa bits + 1 sign bit** versus `float16`'s **5 exponent + 10 mantissa + 1 sign** (Table p. 687), trading step resolution for `float32`-wide dynamic range.

**Mixed-precision training (Sec. 18.9, pp. 687–688):** Pure 16-bit training breaks gradient descent because small `1e-5`–`1e-6` weight updates vanish. `keras.config.set_dtype_policy('mixed_float16')` separates each Keras layer's `compute_dtype` (`float16`, running forward ops on half-precision weight copies) from its `variable_dtype` (`float32`, storing weights and receiving accurate cast-to-float32 gradient updates). Opt out numerically unstable layers (like softmax/crossentropy) via `dtype='float32'` on the layer constructor.

**Loss scaling (Sec. 18.10, p. 688):** Because backward gradients are still computed in `float16`, tiny gradients can underflow to zero. Multiplying the loss by a large scalar lifts gradients into representable `float16` range—either fixed (`keras.optimizers.Adam(learning_rate=1e-3, loss_scale_factor=10)`) or preferably dynamic via `keras.optimizers.LossScaleOptimizer(keras.optimizers.Adam(learning_rate=1e-3))`, which adapts the factor over training.

**Float8 training (Sec. 18.11, pp. 688–689):** `float16` is the lowest precision that 'just works'. Below it, `float8` loses too much information to simply toggle `compute_dtype`; Keras implements built-in `float8` training specifically for Transformer layers (`Dense`, `EinsumDense` used in `MultiHeadAttention`, and `Embedding`), tracking past activation histories to dynamically rescale activations and overriding part of the backward pass for gradients. Because rescaling adds overhead, `float8` slows down small models or older GPUs and is viable only for very large models (`>5B` parameters) on recent hardware like NVIDIA H100.

**Int8 quantization (Sec. 18.12, pp. 689–691):** For even faster inference, scale trained `float32` matmul inputs into `int8` range `[-127, 127]` (256 discrete values) via abs-max scaling (`scale = 127 / (abs_max + 1e-7)`, round, clip, cast to `int8`), run fast `int8` `ops.matmul(int_x, int_kernel)`, cast back to `float32`, and divide by `x_scale * kernel_scale`—linearity cancels the scale factors, leaving only tiny rounding error (`[[0.984, 0.393], [-1.015, -3.197]]` vs. exact `[[0.98, 0.41], [-1.0, -3.2]]`). In Keras 3, one call activates built-in `int8` quantization across `Dense`, `EinsumDense`, and `Embedding`: `model.quantize('int8')`.

### Principle: 18.7–18.13 Lower-Precision Computing: IEEE 754 Floating-Point, Float16/BFloat16 Inference, Mixed-Precision + Loss Scaling, Float8 Training & Int8 Quantization
- **Rule:** Match numeric precision to the sensitivity of the operation: use mixed_float16 (+ LossScaleOptimizer) or mixed_bfloat16 for training, float16/bfloat16 or int8 abs-max quantization for inference, and reserve float8 training for >5B foundation models on H100-class GPUs.
- **Rationale:** Forward matmuls tolerate 16-bit or rescaled 8-bit quantization noise well, while optimizer weight accumulations and softmax/crossentropy require 32-bit dynamic range and resolution (~1e-7) so small gradient updates do not underflow or diverge.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet and Watson explain non-uniform floating-point encoding and Fig. 18.3 (Pi in `float32`), give safe resolutions (`1e-16`, `1e-7`, `1e-3`), compare `float16` (5 exp / 10 mantissa) vs. `bfloat16` (8 exp / 7 mantissa) in the p. 687 table, show Keras 3 `keras.config.set_dtype_policy('float16'|'mixed_float16')`, `variable_dtype` vs. `compute_dtype`, per-layer `dtype='float32'`, fixed `loss_scale_factor=10` and `LossScaleOptimizer`, Keras built-in `float8` training (`Dense`/`EinsumDense`/`Embedding`, viable only >5B on H100), abs-max `int8` matmul from scratch with exact numerical verification, and `model.quantize('int8')` (pp. 685–691).

**What we infer:**
- Note that Keras 3 also supports `int4` quantization in newer releases, though MEAP V03 Ch. 18 specifically covers `int8` quantization (`model.quantize('int8')`). Also note minor MEAP typos on p. 687 (`bloat16`, `bfloa16`, `table TODO`) which refer to `bfloat16` and the p. 687 comparison table.

*All API calls, `abs_max_quantize` code, and numerical comparison matrices are taken verbatim in logic and values from pp. 687–691.*

### Worked Example (Created): Worked Example — IEEE 754 Floating-Point, Float16/BFloat16 Inference, Mixed-Precision + Loss Scaling, Float8 Training & Int8 Quantization
- **Scenario:** Mixed precision + LossScaleOptimizer (pp. 687–688) and abs-max int8 quantization from scratch + 1-line Keras 3 API (pp. 690–691):
- **Implementation:** Mixed precision + LossScaleOptimizer (pp. 687–688) and abs-max int8 quantization from scratch + 1-line Keras 3 API (pp. 690–691):

```text
import keras
from keras import ops

# 1) Mixed-precision training with dynamic loss scaling (Keras 3 API)
keras.config.set_dtype_policy("mixed_float16")
optimizer = keras.optimizers.LossScaleOptimizer(
    keras.optimizers.Adam(learning_rate=1e-3)
)
# Keep numerically sensitive final softmax in float32 if needed:
# outputs = keras.layers.Dense(num_classes, activation="softmax", dtype="float32")(x)

# 2) Abs-max int8 quantized matmul from scratch (p. 690)
x = ops.array([[0.1, 0.9], [1.2, -0.8]])
kernel = ops.array([[-0.1, -2.2], [1.1, 0.7]])

def abs_max_quantize(value):
    abs_max = ops.max(ops.abs(value), keepdims=True)
    scale = ops.divide(127, abs_max + 1e-7)
    scaled = ops.clip(ops.round(value * scale), -127, 127)
    return ops.cast(scaled, dtype="int8"), scale

int_x, x_scale = abs_max_quantize(x)
int_k, k_scale = abs_max_quantize(kernel)
int_y = ops.matmul(int_x, int_k)
y = ops.cast(int_y, dtype="float32") / (x_scale * k_scale)
# y       ~= [[ 0.9843736,  0.3933239], [-1.0151455, -3.1965137]]
# float32 == [[ 0.98,       0.40999997], [-1.0,       -3.2      ]]

# 3) Built-in Keras 3 post-training quantization (Dense, EinsumDense, Embedding)
model.quantize("int8")
predictions = model.predict(x_test)
```

- **Outcome:** Check `layer.compute_dtype` (`float16`) vs `layer.variable_dtype` (`float32`) on a built model; confirm no `NaN` losses during mixed-precision runs; measure end-to-end throughput speedup (~1.5×–2×) and compare `int8` quantized vs `float32` test metrics before shipping.

### How to Apply
1. For GPU/TPU training, call `keras.config.set_dtype_policy('mixed_float16')` (or benchmark `mixed_bfloat16` on TPUs / Ampere+ GPUs) BEFORE defining the model.
2. Keep unstable output layers (e.g., `softmax`) in `dtype='float32'`.
3. Wrap your optimizer in `keras.optimizers.LossScaleOptimizer(...)` when training in `mixed_float16` so small gradients never underflow to zero.
4. For inference speed/memory, benchmark `keras.config.set_dtype_policy('float16')` vs `'bfloat16'`, and for Transformer/Dense-heavy models call `model.quantize('int8')` and verify accuracy degradation on your test split.
5. Only consider `float8` training if your model exceeds ~5B parameters and runs on H100-class hardware.
- **Where to use:** Mixed precision (`mixed_float16`/`mixed_bfloat16`) is almost universally beneficial on modern Tensor-Core GPUs and TPUs; `float16`/`bfloat16` and `model.quantize('int8')` are ideal for production inference latency and VRAM reduction.
- **When NOT to use:** Do not use pure `float16` for training (gradients vanish); do not use `float8` training on small models (<5B params) or older GPUs (rescaling overhead slows training down); do not deploy `int8` quantization without checking task accuracy on edge-case inputs.
- **Verification:** Check `layer.compute_dtype` (`float16`) vs `layer.variable_dtype` (`float32`) on a built model; confirm no `NaN` losses during mixed-precision runs; measure end-to-end throughput speedup (~1.5×–2×) and compare `int8` quantized vs `float32` test metrics before shipping.

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Calling `keras.config.set_dtype_policy(...)` AFTER creating the model.
- [Anti-pattern] Using the deprecated 2nd-edition `keras.mixed_precision.set_global_policy(...)` instead of Keras 3's `keras.config.set_dtype_policy(...)`.
- [Anti-pattern] Naively casting float tensors to `int8` without abs-max scaling first (turns `[[0.1, 0.9], [1.2, -0.8]]` into `[[0, 0], [1, 0]]`, destroying signal!).
- [Anti-pattern] Forgetting `LossScaleOptimizer` with `mixed_float16` and misdiagnosing stalled loss as a bad learning rate.
- [Anti-pattern] Turning on `float8` on a small model or T4 GPU and getting a net slowdown.

### Links
- [undefined] **undefined/undefined**: Directly aligns with Chip Huyen's Chapter 9 inference optimization stack (quantization and low-precision serving to cut VRAM and boost token/image throughput).
- [undefined] **undefined/undefined**: Explains the mechanics behind Chapter 17's `dtype='float16'` flag on Stable Diffusion 3 (`TextToImage.from_preset`), which halves VRAM and nearly doubles generation speed.

- **Search terms:** floating-point precision, IEEE 754, sign bit, exponent, mantissa, Pi float32, float16, bfloat16, mixed_float16, keras.config.set_dtype_policy, variable_dtype, compute_dtype, loss scaling, loss_scale_factor, LossScaleOptimizer, float8 training, H100, int8 quantization, abs_max_quantize, model.quantize, EinsumDense, precisão mista, quantização int8

---

## All 3 Inspected Figures (Original Redraws)

### Figure 18.1 (p. 674, PDF 679) — Figure 18.1 — The loop of progress
- **What it shows:** A three-stage engineering cycle connecting Idea -> Experiment (enabled by Keras) -> Results (accelerated by GPUs and TPUs) -> Idea (analyzed via TensorBoard), illustrating how iteration speed drives model quality.
- **How to read:** Follow the clockwise cycle from Idea at the top to Experiment (bottom-right) and Results (bottom-left), reading each edge label as the tooling layer that removes that transition's bottleneck; read the right panel to see why training hardware becomes the dominant bottleneck once Keras fluency is reached.
- **Key insight:** Faster multi-GPU/TPU training infrastructure doesn't just save wall-clock time—it increases the number of hypothesis-refinement cycles per day, which directly raises final model quality.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-18-01.svg

```text
           [ Idea ]
          ^        \
TensorBoard         Keras
        /            v
[ Results ] <-- GPUs/TPUs -- [ Experiment ]
```

### Figure 18.2 (p. 678, PDF 683) — Figure 18.2 — Distributing a model across 8 devices: 2 model replicas each handled by a group of 4 devices
- **What it shows:** Hybrid 2D distributed execution across 8 GPUs (`DeviceMesh(shape=(2, 4), axis_names=['data', 'model'])`): a Global Batch splits into two Local Batches feeding Model Replica 0 (GPU:0–GPU:3) and Model Replica 1 (GPU:4–GPU:7), with each replica vertically sharded across 4 GPUs before merging outputs/gradients.
- **How to read:** Read horizontally across the two replica columns for the 'data' axis (2× data parallelism) and vertically down GPU:0..3 / GPU:4..7 for the 'model' axis (4-way vertical sharding controlled by LayoutMap).
- **Key insight:** Real LLM/foundation-model training almost always combines data parallelism (for throughput) and vertical model parallelism (to fit massive weights across VRAM), expressed declaratively in Keras 3 + JAX without rewriting model or training code.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-18-02.svg

```text
             [ Global Batch ]
              /            \
      Local batch 0     Local batch 1
      +-----------+     +-----------+
      | Replica 0 |     | Replica 1 |
      | GPU:0..3  |     | GPU:4..7  |
      +-----------+     +-----------+
              \            /
             [ Merged Output ]
```

### Figure 18.3 (p. 686, PDF 691) — Figure 18.3 — The number Pi encoded in single precision via a sign bit, an integer exponent, and an integer 'mantissa'
- **What it shows:** IEEE 754 float32 bit decomposition of Pi (1 sign bit `0` -> `+1`, 8 exponent bits `10000000` -> `128`, 23 mantissa bits `10010010000111111011011` -> `1.5707963705062866`, giving `3.1415927410125732`) paired with practical resolution limits and the `float16` vs `bfloat16` bit-budget trade-off.
- **How to read:** Read top-to-bottom from the 32-bit binary blocks to their decoded decimal components and reconstructed value; then compare the bottom-left resolution thresholds (`1e-16` / `1e-7` / `1e-3`) with the bottom-right 16-bit layout trade-off (`float16` vs `bfloat16`).
- **Key insight:** Because floating-point spacing doubles with every power of 2 and float16 resolution bottoms out near 1e-3, pure float16 cannot accumulate tiny 1e-6 gradient steps—motivating mixed precision (float32 weights + 16-bit compute + loss scaling).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-18-03.svg

```text
[0] (1b Sign:+1) | [10000000] (8b Exp:128) | [10010010000111111011011] (23b Mantissa)
=> +1 * 2^(128 - 127) * 1.5707963705062866 = 3.1415927410125732
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [UPDATES] NVIDIA 'Pretraining Large Language Models with NVFP4' (Sept 2025): 4-Bit FP4 Pretraining Matches FP8 Across 12B Params & 10T Tokens (2025-09-29)
- **Primary source:** https://arxiv.org/abs/2509.25149 (NVIDIA Research & Engineering (Bryan Catanzaro, Mohammad Shoeybi, Paulius Micikevicius et al.) · arXiv:2509.25149)
- **What changed:** In Chapter 18.11 (pp. 688–689), Chollet & Watson describe `float16` as the lowest precision that 'just works' and frame `float8` training as an experimental high-overhead floor limited to >5B models on H100s. In September 2025, NVIDIA demonstrated full end-to-end 4-bit **NVFP4** pretraining of a 12B-parameter LLM over 10 trillion tokens on Blackwell-class hardware—matching FP8 loss and downstream accuracy via Random Hadamard Transforms (to bound block outliers), 2D block quantization, stochastic rounding for unbiased gradients, and keeping sensitive layers in higher precision (delivering 2×–3× arithmetic throughput over FP8).
- **Relation to Ch. 5:** Updates Chapter 18.11's lower bound on viable training precision from `float8` down to hardware-native `NVFP4`, while confirming Chollet's core principle that sub-16-bit training requires explicit outlier rescaling and selective high-precision layers.
- **Engineering takeaway:** Keep `mixed_float16`/`mixed_bfloat16` for standard GPU/TPU training, but plan FP8 and NVFP4 recipes (with selective high-precision layers) when budgeting frontier-scale pretraining on Hopper/Blackwell clusters.

