# DLWP3 Chapter 4: Getting started with neural networks: classification and regression

- **Book:** Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)
- **Edition:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Pages:** pp. 128–164 (PDF 133–169)
- **URL:** https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch04-classification-regression
- **Verification:** 10/10 (2026-12-31) · Ledger 64/75 extracted

> **Plain-language summary:** Three canonical vector-data templates cover the majority of supervised ML workflows: binary classification (`Dense(1, sigmoid)` + `binary_crossentropy`), single-label multiclass classification (`Dense(N, softmax)` + `categorical_crossentropy`/`sparse_categorical_crossentropy`, avoiding hidden bottlenecks `< N`), and scalar regression (train-only normalization, scaled targets, unconstrained linear `Dense(1)` + `mean_squared_error` / MAE + K-fold CV on small data).

## §4.1 · Classification/Regression Glossary & Binary Classification on IMDb (Multi-Hot Encoding, ReLU, Sigmoid) (pp. 129–137)

> **Plain idea:** Before building your first real-world models, lock down the exact ML glossary (sample, target, class, label, binary/multiclass/multilabel, scalar/vector regression, mini-batch) and wire a binary text classifier: multi-hot encode top-10,000 word sequences into float vectors, stack two `Dense(16, relu)` layers plus a `Dense(1, sigmoid)` output, and compile with `adam` + `binary_crossentropy`.

Chapter 4 opens with a 13-term Classification and Regression Glossary (pp. 129–130): sample/input, prediction/output, target, prediction error/loss, classes, label, ground-truth/annotations, binary classification (2 exclusive categories), categorical/multiclass classification (>2 exclusive categories), multilabel classification (variable number of labels per sample, e.g., both cat and dog), scalar regression (single continuous value), vector regression (continuous vector such as bounding-box coordinates), and mini-batch (or batch: typically 8–128 samples, often a power of 2 to facilitate GPU memory allocation; when training, a mini-batch is used to compute a single gradient-descent update applied to the weights of the model, p. 130).

Sec. 4.1.1 introduces the IMDb dataset: 50,000 highly polarized movie reviews split evenly into 25,000 train and 25,000 test reviews (50% negative `0`, 50% positive `1`). `imdb.load_data(num_words=10000)` keeps only the top 10,000 most frequent words (discarding rare single-occurrence words out of 88,585 unique words; max index `9999`, Listing 4.1). Decoding back to text (Listing 4.2, p. 131) fetches `word_index = imdb.get_word_index()`, reverses it via `reverse_word_index = dict([(value, key) for (key, value) in word_index.items()])`, and joins `" ".join([reverse_word_index.get(i - 3, "?") for i in train_data[0]])`—subtracting 3 because indices `0`, `1`, and `2` are reserved for padding, start-of-sequence, and unknown.

Sec. 4.1.2 explains why variable-length integer lists cannot be fed directly into a neural network: you either (a) pad to `(samples, max_length)` for an `Embedding` layer, or (b) multi-hot encode into a `(N, 10000)` binary presence vector (Listing 4.3) and cast labels to `float32`. Sec. 4.1.3 builds a three-layer stack (`Dense(16, relu)` → `Dense(16, relu)` → `Dense(1, sigmoid)`, Listing 4.4, Fig. 4.1): the first argument (`16` units) is the **dimensionality of representation space** of the layer (pp. 134–135): `output = relu(dot(input, W) + b)` means weight matrix `W` has shape `(input_dimension, 16)`, projecting inputs onto a 16-dimensional representation space—intuitively, how much freedom you allow the model when learning internal representations; adding more units lets the model learn more complex representations, but makes it **more computationally expensive** AND increases the risk of learning unwanted patterns (overfitting training data without generalizing to test data); ReLU (Fig. 4.2) breaks affine collapse so stacked layers expand the hypothesis space (alternatives include `prelu`, `elu`); sigmoid (Fig. 4.3) squashes outputs into `(0, 1)` probabilities. `binary_crossentropy` (from Information Theory, measuring distance between probability distributions) paired with `adam` (Listing 4.5) is the canonical binary classification setup.

### Principle: Match Output Head & Loss to Probability Semantics
- **Rule:** For binary classification over vector inputs, end with `Dense(1, activation='sigmoid')` and compile with `binary_crossentropy` and `adam`.
- **Rationale:** Cross-entropy directly penalizes confident wrong probabilities and pairs cleanly with sigmoid gradients, whereas MSE saturates and trains slower on probability outputs.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Defines all 13 glossary terms including multilabel vs. multiclass and scalar vs. vector regression (pp. 129–130).
- Loads IMDb with `num_words=10000` (out of 88,585 unique words, ~80 MB download; reserved indices 0=padding, 1=start, 2=unknown, pp. 130–131).
- Multi-hot encodes variable-length word-index sequences into `(N, 10000)` float vectors and builds `Dense(16, relu)` -> `Dense(16, relu)` -> `Dense(1, sigmoid)` compiled with `adam` + `binary_crossentropy` (pp. 132–137).

**What we infer:**
- Multi-hot encoding discards word order and word counts (bag-of-words presence only), which works remarkably well on polarized sentiment (~88%) but cannot distinguish 'not bad' from 'bad, not good'—a trade-off resolved later with sequence/Transformer models.
- Notice in 3rd Edition Chollet updated the default optimizer throughout Chapter 4 from `rmsprop` (2nd Edition) to `adam`.

*Created example extends multi-hot encoding to support-ticket urgency detection where presence of high-signal tokens immediately separates urgent incidents.*

### Worked Example (Created): IMDb Multi-Hot Vectorization & 3-Layer Binary Classifier (Listings 4.1–4.5)
- **Scenario:** 25,000 IMDb reviews of varying word counts mapped to top-10,000 integer vocab indices.
- **Implementation:** Convert each sequence `[8, 5]` to a 10,000-dim 0/1 vector, cast targets to `float32`, stack `Dense(16, relu) -> Dense(16, relu) -> Dense(1, sigmoid)`, and compile with `adam` + `binary_crossentropy`.

```text
def multi_hot_encode(sequences, num_classes=10000):
    results = np.zeros((len(sequences), num_classes))
    for i, seq in enumerate(sequences):
        results[i][seq] = 1.
    return results

model = keras.Sequential([
    layers.Dense(16, activation='relu'),
    layers.Dense(16, activation='relu'),
    layers.Dense(1, activation='sigmoid')
])
model.compile(optimizer='adam', loss='binary_crossentropy', metrics=['accuracy'])
```

- **Outcome:** Dense model accepts uniform `(batch, 10000)` tensors and outputs calibrated probabilities in `(0, 1)` ready for hold-out validation.

### How to Apply
1. Cap vocabulary size (`num_words=10000`) to drop single-occurrence noise words and bound vector memory.
2. Vectorize variable-length sequences into fixed-shape `float32` tensors via multi-hot encoding (or pad for `Embedding`).
3. Stack `Dense(..., activation='relu')` hidden layers and terminate with `Dense(1, activation='sigmoid')`.
4. Compile with `optimizer='adam'` and `loss='binary_crossentropy'`.
- **Where to use:** Fast, strong baseline for binary classification over bags of tokens or sparse binary features.
- **When NOT to use:** Do not use multi-hot encoding when word order, negation scope, or multi-sentence semantics dominate the label.
- **Verification:** Verify `x_train.shape == (25000, 10000)`, `y_train.dtype == float32`, and initial untrained loss sits near `ln(2) ≈ 0.693`.

### Trade-Offs & Common Mistakes
- **Multi-hot bag-of-words vs. padded sequence + Embedding** Multi-hot is ultra-fast (2s/epoch on CPU) and easy to debug, but throws away word order and frequency; sequence embeddings preserve order at higher compute cost.
- **16 hidden units vs. 64+ hidden units** More units increase representational freedom for subtle patterns, but also accelerate memorization of training noise.
- [Anti-pattern] Forgetting the index offset of 3 when decoding Keras IMDb/Reuters sequences (`0`=pad, `1`=start, `2`=unknown), producing garbled words.
- [Anti-pattern] Omitting nonlinear activations (e.g., `relu`) between `Dense` layers, collapsing the whole stack into a single linear transformation.

### Links
- [prerequisite] **deep-learning-python-3e/sec-2-8-geometric-interpretation**: Chapter 2 proves algebraically why stacking linear Dense layers without ReLU collapses back into one affine transform.
- [extends] **deep-learning-python-3e/sec-4-2-4-5-imdb-validation-overfitting-retrain**: Sec. 4.2 validates this exact IMDb model on a 10,000-sample hold-out set and spots overfitting after epoch 4.

- **Search terms:** IMDb binary classification, multi-hot encoding, num_words=10000, offset by 3, Dense(16 relu), sigmoid, binary_crossentropy, adam, glossary binary multiclass multilabel scalar vector regression mini-batch

---

## §4.2–4.5 · IMDb Validation, Spotting Overfitting at Epoch 4, Retraining from Scratch & Inference (pp. 137–143)

> **Plain idea:** Hold out 10,000 training reviews (never touch the test set while tuning!), plot training vs. validation loss and accuracy over 20 epochs, see overfitting kick in right after epoch 4, retrain a fresh model on all 25,000 training samples for exactly 4 epochs, and score ~88.3% on the untouched test set.

Sec. 4.2 explains WHY you need a separate validation set instead of tuning on test data: every hyperparameter decision (model size, epoch count) leaks information from the evaluation set into your design, biasing scores upward—so the test set must stay completely untouched for final unbiased measurement. Listing 4.6 holds out the first 10,000 samples (`x_val = x_train[:10000]`, `partial_x_train = x_train[10000:]`), and Listing 4.7 trains for 20 epochs (`batch_size=512`, <2 s/epoch on CPU). Chollet also introduces `validation_split=0.2` as a shorthand alternative inside `fit()`.

Plotting `history.history` keys (`accuracy`, `loss`, `val_accuracy`, `val_loss`, Listings 4.8–4.9, Figs. 4.4–4.5) reveals classic overfitting: training loss falls smoothly to near 0 and training accuracy hits ~100%, while validation loss bottoms around epoch 3–4 (~0.28) and rises to ~0.58 by epoch 20 (validation accuracy peaks at ~88.8% and declines to ~86.5%).

Listing 4.10 retrains a fresh model from scratch on ALL 25,000 training samples for `epochs=4`, achieving test loss `0.293` and test accuracy `88.33%` (vs. ~95% for state-of-the-art). Sec. 4.3 inspects `model.predict(x_test)` showing high-confidence (`0.99`, `0.028`) vs. uncertain (`0.65`, `0.82`) probability scores. Sec. 4.4 suggests systematic ablation experiments (1 vs. 3 layers, 32/64 units, `mean_squared_error` vs. `binary_crossentropy`, `tanh` vs. `relu`), and Sec. 4.5 distills the binary classification takeaways.

### Principle: Detect Overfitting on Validation, Then Retrain Fresh to the Peak Epoch
- **Rule:** Always diagnose overfitting from validation curves—never training curves—and retrain a fresh model on the full training set for the optimal epoch count before a single final test evaluation.
- **Rationale:** Retraining on 100% of training data recovers the 10,000 samples previously held out for validation, while keeping the test set completely free of tuning leakage.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Holds out 10,000 samples from 25,000 training reviews (`validation_data`, Listing 4.6) and notes `validation_split=0.2` shorthand (p. 138).
- Shows training vs. validation loss/accuracy curves (Figs. 4.4–4.5) peaking at epoch 4, defines overfitting precisely, and retrains from scratch for 4 epochs to reach `0.293` loss / `88.33%` test accuracy (pp. 139–142).
- Demonstrates `model.predict(x_test)` calibrated likelihoods and proposes ablations on layer count, units, MSE loss, and `tanh` activation (pp. 142–143).

**What we infer:**
- Watch out for `validation_split=0.2` in Keras: Keras slices the LAST 20% of the array BEFORE shuffling! If your dataset is sorted by class (like Chapter 3's stacked blobs), `validation_split` would silently create a single-class validation set—always shuffle first.
- Notice in Fig. 4.5 that validation accuracy peaks very early (epoch 2–4), while loss keeps rising monotonically after epoch 4—confirming why validation loss is a sharper early-warning sensor of overconfidence than accuracy.

*Created example shows how an email spam filter uses predicted probability thresholds (`>0.85` auto-block, `0.35–0.85` review queue) instead of a blind `0.5` cutoff.*

### Worked Example (Created): IMDb 20-Epoch Diagnostic Run & 4-Epoch Production Retrain (Listings 4.6–4.10)
- **Scenario:** Initial 20-epoch run overfits badly after epoch 4 (`val_loss` doubles from 0.28 to 0.58).
- **Implementation:** Instantiate a brand-new `keras.Sequential` model, compile identically, fit on full `(x_train, y_train)` for `epochs=4`, then call `model.evaluate(x_test, y_test)` once.

```text
model = build_imdb_model()
model.fit(x_train, y_train, epochs=4, batch_size=512)
test_loss, test_acc = model.evaluate(x_test, y_test)
# [0.29299, 0.88328] (~88.3% accuracy)
```

- **Outcome:** Recovers peak generalization (`88.3%` test accuracy) without overfitting or leaking test data.

### How to Apply
1. Split training data into `partial_train` and `val` (leaving `test` sealed).
2. Train long enough (e.g., 20 epochs) to clearly observe validation loss bottoming out and rising.
3. Record the minimum-`val_loss` epoch (`epochs=4`).
4. Instantiate a fresh model, train on 100% of training data for that epoch count, and evaluate once on `test`.
- **Where to use:** Any dataset large enough for a low-variance hold-out split when tuning epochs and basic architecture.
- **When NOT to use:** Do not tune on a tiny dataset (<1,000 samples) with a single hold-out split—use K-fold cross-validation instead (Sec. 4.11).
- **Verification:** Confirm training loss decreases monotonically while `val_loss` shows a clear minimum (epoch 4), and verify test accuracy (`~88.3%`) closely matches epoch-4 validation accuracy.

### Trade-Offs & Common Mistakes
- **Retraining on full training data vs. keeping early-stopped partial model** Retraining uses 100% of labeled training data (often +1–2% accuracy), though changing dataset size slightly shifts the optimal epoch count.
- [Anti-pattern] Calling `model.fit()` again on the SAME already-overfitted model object instead of creating a fresh model instance.
- [Anti-pattern] Peeking at `x_test` repeatedly to choose epochs or hidden units, turning the test set into an overfitted validation set.

### Links
- [extends] **deep-learning-python-3e/sec-5-2-evaluating-ml-models**: Chapter 5 (§5.2) formalizes information leakage from repeated validation tuning and expands hold-out into K-fold and iterated K-fold.

- **Search terms:** IMDb validation overfitting epoch 4, validation_split=0.2, history.history val_loss val_accuracy, retrain from scratch, 88.3% test accuracy, model.predict probabilities

---

## §4.6 · Single-Label Multiclass Classification on Reuters (46 Topics): Softmax, Top-K Metrics, Sparse Loss & Information Bottlenecks (pp. 143–154)

> **Plain idea:** To classify Reuters newswires into 46 mutually exclusive topics, widen intermediate layers to 64 units (avoiding an information bottleneck below 46!), end with `Dense(46, softmax)` + `categorical_crossentropy` (or integer labels + `sparse_categorical_crossentropy`), track `TopKCategoricalAccuracy(k=3)`, beat the ~19% imbalanced random baseline to ~80% test accuracy, and verify how a 4-unit bottleneck crashes accuracy by ~8%.

Sec. 4.6 distinguishes single-label multiclass classification (each newswire belongs to exactly 1 of 46 topics) from multilabel multiclass classification (multiple topics per sample). The 1986 Reuters dataset has 8,982 training and 2,246 test newswires across 46 imbalanced topics (each with >=10 training samples, capped to `num_words=10000`, Listings 4.11–4.12). Inputs use the same 10,000-dim multi-hot encoding (Listing 4.13); labels use either one-hot/categorical encoding (`from keras.utils import to_categorical`; `y_train = to_categorical(train_labels)`, shape `(N, 46)`, Listing 4.14, p. 146) with `categorical_crossentropy`, OR raw integer tensors (`np.array(train_labels)`) with `sparse_categorical_crossentropy` (Sec. 4.6.6 — mathematically identical, different interface).

Crucial architectural insight (Sec. 4.6.3 & 4.6.7): in a `Sequential` stack of `Dense` layers, each layer only sees the previous layer's output—any discarded information is permanently lost! Since the output must separate 46 classes, 16 hidden units would create an information bottleneck. Using `Dense(64, relu)` → `Dense(64, relu)` → `Dense(46, softmax)` (Listing 4.15) outputs a 46-entry probability distribution summing to `1.0` (`np.argmax(predictions[0])` gives the predicted topic, Sec. 4.6.5). Because top-1 accuracy is crude across 46 topics, Listing 4.16 adds `keras.metrics.TopKCategoricalAccuracy(k=3, name='top_3_accuracy')`.

Holding out 1,000 validation samples (Listing 4.17) and training 20 epochs (`batch_size=512`, Listing 4.18), Figs. 4.6–4.8 show overfitting starting after epoch 9 (val loss bottoms ~0.88, val top-1 ~82%, val top-3 ~92%). Retraining fresh for 9 epochs (Listing 4.22) achieves test loss `0.957` and test accuracy `~79.7%` (~80%)—far above the empirical imbalanced random baseline of `~18.7%` (~19%, p. 151). Deliberately shrinking the second hidden layer to 4 units (`Dense(64) -> Dense(4) -> Dense(46)`, Listing 4.23) drops validation accuracy from ~80% to ~71% (an ~8% absolute drop) because compressing enough information to recover the separation hyperplanes of 46 classes into 4 dimensions loses information—yet it stays far above random chance (~19%) because, as Chollet explains (p. 153), the model is still able to cram most of the necessary information into those 4-dimensional representations, just not all of it.

### Principle: No Information Bottleneck Below Output Dimensionality
- **Rule:** In an N-class `Sequential` classifier ending with `Dense(N, softmax)`, keep every intermediate hidden layer at least as wide as `N` (typically `>= 1.5x–2x N`) so class-separating geometry is not crushed.
- **Rationale:** Information lost inside an overly narrow hidden layer cannot be reconstructed by subsequent layers (Data Processing Inequality).

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Introduces Reuters (8,982 train / 2,246 test, 46 imbalanced topics) and contrasts `categorical_crossentropy` (one-hot) vs. `sparse_categorical_crossentropy` (integer labels) (pp. 144–152).
- Adds `TopKCategoricalAccuracy(k=3)` (Fig. 4.8), retrains for 9 epochs (~80% test acc vs. ~19% imbalanced random baseline), and proves information bottleneck loss with `Dense(4)` (~71%, -8% drop, Listing 4.23, pp. 147–153).

**What we infer:**
- Three MEAP V03 errata caught on pp. 150–152: (1) Fig. 4.8 caption on p. 150 mistakenly prints 'Training and validation accuracy' while the chart title correctly reads 'Training and validation top-3 accuracy'; (2) p. 151 random baseline snippet prints `hits_array = np.array(test_labels)` omitting `== np.array(test_labels_copy)` (the printed output `0.18655...` comes from the comparison!); (3) p. 152 cites 'listing 4.21' instead of Listing 4.16/4.22 for `categorical_crossentropy`.
- Notice why the imbalanced random baseline on 46 classes is ~19% instead of `1/46 = 2.2%`: when one dominant class represents ~35–40% of samples, shuffling labels still collides on that dominant class `sum_c p_c^2 ≈ 0.19` of the time!

*Created example applies the bottleneck check to a 120-category e-commerce product classifier, ensuring hidden layers stay at 256+ units and tracking top-3 suggestions for human merchandising review.*

### Worked Example (Created): Reuters 46-Class Classifier vs. 4-Unit Information Bottleneck (Listings 4.15–4.23)
- **Scenario:** 46 mutually exclusive newswire topics with skewed class frequencies (random baseline ~19%).
- **Implementation:** Compare `Dense(64) -> Dense(64) -> Dense(46, softmax)` against `Dense(64) -> Dense(4) -> Dense(46, softmax)` using `categorical_crossentropy` and `TopKCategoricalAccuracy(k=3)`.

```text
top3 = keras.metrics.TopKCategoricalAccuracy(k=3, name='top_3_accuracy')
model = keras.Sequential([
    layers.Dense(64, activation='relu'),
    layers.Dense(64, activation='relu'),   # Dropping this to 4 cuts val_acc ~80% -> ~71%!
    layers.Dense(46, activation='softmax')
])
model.compile(optimizer='adam', loss='categorical_crossentropy', metrics=['accuracy', top3])
# Integer labels alternative: loss='sparse_categorical_crossentropy'
```

- **Outcome:** 64-unit model reaches `~79.7%` top-1 (~92% top-3) at epoch 9; 4-unit bottleneck caps at `~71%` (-8% drop).

### How to Apply
1. Compute an empirical random/majority baseline first (especially when classes are imbalanced).
2. Choose `Dense(N, activation='softmax')` and keep every intermediate hidden layer wider than `N`.
3. Pair one-hot labels with `categorical_crossentropy`, or integer labels with `sparse_categorical_crossentropy`.
4. Monitor `TopKCategoricalAccuracy(k=3 or 5)` alongside top-1 accuracy whenever `N` is large.
- **Where to use:** Single-label multiclass classification where every sample belongs to exactly one of `N > 2` categories.
- **When NOT to use:** Do NOT use `softmax` + `categorical_crossentropy` for multilabel classification (where a sample can hold multiple labels at once—use `sigmoid` + `binary_crossentropy` instead, see Ch. 6 Table p. 220).
- **Verification:** Assert `np.allclose(preds.sum(axis=-1), 1.0)` for softmax outputs and verify no hidden layer width is smaller than `num_classes`.

### Trade-Offs & Common Mistakes
- **One-hot (`categorical_crossentropy`) vs. integer labels (`sparse_categorical_crossentropy`)** Mathematically identical gradients; sparse saves massive memory when `N` is large (e.g., 50,000-word language model vocabularies), while one-hot supports soft labels / label smoothing directly.
- [Anti-pattern] Inserting a narrow hidden layer (e.g., 4 or 16 units) before a 46-class softmax head, creating an irreversible information bottleneck.
- [Anti-pattern] Using `categorical_crossentropy` with integer labels (or `sparse_categorical_crossentropy` with one-hot vectors), causing shape/loss errors.

### Links
- [related] **deep-learning-python-3e/sec-5-2-evaluating-ml-models**: Reuters's ~19% imbalanced random baseline directly illustrates Chapter 5's rule that common-sense baselines must reflect real class skew rather than `1/N`.

- **Search terms:** Reuters 46 topics, single-label multiclass, softmax, categorical_crossentropy, sparse_categorical_crossentropy, to_categorical, TopKCategoricalAccuracy top-3, information bottleneck Dense(4), imbalanced random baseline 19%

---

## §4.7–4.14 · Scalar Regression on California Housing: Leak-Free Normalization, Target Scaling, Linear Output & K-Fold Validation (pp. 154–164)

> **Plain idea:** For small-data continuous scalar regression (California Housing small: 480 train / 120 test districts, 8 heterogeneous features, $60k–$500k targets), normalize features using ONLY training mean/std, scale targets by `/100000`, use a small two-layer net ending in a linear `Dense(1)` with `mean_squared_error` loss and `mean_absolute_error` metric, evaluate reliably via 4-fold cross-validation, zoom past epoch 10 to find the 120–140 epoch sweet spot, and retrain for 130 epochs (~$31k test MAE).

Sec. 4.7 defines regression (predicting continuous values, explicitly warning NOT to confuse regression with logistic regression, which is a classification algorithm!). Sec. 4.8 introduces the 1990 California Housing Price dataset (`california_housing.load_data(version='small')`, Listing 4.24 — 3rd Edition's replacement for Boston Housing): 600 block groups/districts split into 480 training and 120 test samples (large version has 20,640 districts), each with 8 heterogeneous numeric features (longitude, latitude, median house age, population averaging `1425.5`, households, median income, total rooms, total bedrooms) and median dollar targets from `$60,000` to `$500,000`.

Sec. 4.9 enforces two critical preprocessing steps: (1) feature-wise z-score normalization (`(x - mean) / std`, Listing 4.25) computing `mean` and `std` STRICTLY on `train_data` and reusing them on `test_data` (never compute ANY statistic on test data!), and (2) target scaling (`y / 100000`, Listing 4.26) mapping targets into `[0.6, 5.0]` so small randomly initialized weights don't have to crawl across hundreds of thousands of dollars with tiny learning rates. Sec. 4.10 (p. 156, reinforced in Secs. 4.13–4.14, pp. 163–164) states an explicit small-data capacity rule: the less training data you have, the worse overfitting will be, so using a very small model (typically only one or two small intermediate layers) is a primary way to mitigate severe overfitting. Accordingly, Sec. 4.10 builds a small `get_model()` factory (`Dense(64, relu)` → `Dense(64, relu)` → `Dense(1)` with NO activation so output is unconstrained linear, Listing 4.27), compiled with `adam`, `loss='mean_squared_error'`, and `metrics=['mean_absolute_error']` (an MAE of `0.5` = `$50,000` error).

Sec. 4.11 explains why a single ~100-sample validation split has huge variance on 480 rows and implements 4-fold cross-validation (Fig. 4.9, Listing 4.28): 50-epoch folds yield `[0.298, 0.349, 0.232, 0.305]` (huge fold variance!), averaging `0.296` (`$29,600`). Extending to 200 epochs and averaging per-epoch `val_mean_absolute_error` across all 4 folds (Listings 4.29–4.30) yields Fig. 4.10, whose y-axis is crushed by epoch-1 MAE `~1.03`. Dropping the first 10 epochs (Listing 4.32, Fig. 4.11) zooms into `[0.28..0.41]` and exposes the real plateau/overfitting onset around `120–140` epochs. Retraining fresh on all 480 training samples for `130` epochs (`batch_size=16`, Listing 4.33) scores test MAE `0.31` (`~$31,000`; sample 0 predicts `2.834` ≈ `$283,000`, Sec. 4.12). Sec. 4.13–4.14 summarize all three Chapter 4 workflows.

### Principle: Normalize Strictly on Train, Use Linear Output, and K-Fold Small Data
- **Rule:** For small-data scalar regression, compute feature scaling strictly from training folds, scale large targets near unit magnitude, end with unconstrained linear `Dense(1)` + MSE/MAE, and average K-fold validation curves (cropping noisy early epochs to read convergence).
- **Rationale:** Fitting normalization on test data leaks future distribution info; constraining the output activation truncates valid target ranges; and K-fold averages out split noise when sample counts are tiny.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Loads `california_housing.load_data(version='small')` (480 train / 120 test, 8 features, $60k–$500k targets, pp. 154–155).
- Normalizes features using train-only mean/std (Listing 4.25), divides targets by `100000` (Listing 4.26), uses linear `Dense(1)` + MSE + MAE (Listing 4.27), runs 4-fold CV (`0.296` mean at 50 ep; Figs. 4.9–4.11 show sweet spot at 120–140 ep), and retrains 130 epochs to `0.31` test MAE (`~$31,000`, pp. 156–163).

**What we infer:**
- Four authentic MEAP V03 errata caught on pp. 158–163: (1) p. 158 cites 'figure 4.8' for 3-fold CV (actually Fig. 4.9) and p. 160 cites 'figure 4.9' for MAE plot (actually Fig. 4.10); (2) p. 159 says 'prices range from $10,000 to $50,000'—a leftover sentence from 2nd Edition's Boston Housing dataset (California Housing on p. 155 ranges from $60,000 to $500,000); (3) p. 163 calls `model.predict(test_data)` instead of normalized `x_test`; (4) in strict K-fold production code, `mean` and `std` should be recomputed inside each fold on `fold_x_train` only so fold validation data never leaks into scaling stats.

*Created example applies inside-fold normalization and K-fold MAE logging to predicting cloud infrastructure monthly spend across 400 enterprise accounts.*

### Worked Example (Created): California Housing 4-Fold CV & Zoomed MAE Convergence (Listings 4.24–4.33)
- **Scenario:** Only 480 training districts with 8 heterogeneous features (lat/lon, income, room counts in thousands) and $60k–$500k targets.
- **Implementation:** Z-score normalize features on train only, divide targets by 100,000, run 4-fold CV for 200 epochs, crop epochs 0–9 to inspect Fig. 4.11, and retrain 130 epochs on all 480 samples.

```text
mean, std = train_data.mean(axis=0), train_data.std(axis=0)
x_train, x_test = (train_data - mean) / std, (test_data - mean) / std
y_train, y_test = train_targets / 100000, test_targets / 100000
# 4-fold CV -> crop first 10 epochs -> best around 120-140 epochs
model = get_model()
model.fit(x_train, y_train, epochs=130, batch_size=16, verbose=0)
test_mse, test_mae = model.evaluate(x_test, y_test)  # ~0.31 ($31k)
```

- **Outcome:** Eliminates single-split variance (`0.232–0.349` across folds) and delivers reliable `~$31,000` test MAE.

### How to Apply
1. Normalize heterogeneous numeric columns using training-fold mean and standard deviation only.
2. Scale huge continuous targets (e.g., `/100000`) near unit scale and remember to multiply predictions back.
3. End scalar regression with linear `Dense(1)` (no activation), `loss='mean_squared_error'`, and `metrics=['mean_absolute_error']`.
4. Use K-fold CV (`K=4` or `5`) on small datasets and crop noisy early epochs when plotting convergence.
- **Where to use:** Small-to-medium tabular scalar regression tasks with continuous unbounded targets and heterogeneous feature units.
- **When NOT to use:** Do not use `accuracy` on regression (meaningless for continuous targets), and do not use random K-fold on time-ordered housing/financial forecasts.
- **Verification:** Verify `np.allclose(x_train.mean(axis=0), 0)` and `np.allclose(x_train.std(axis=0), 1)`, verify fold scores are averaged cleanly, and ensure `predict()` receives normalized `x_test`.

### Trade-Offs & Common Mistakes
- **MSE loss vs. MAE metric** MSE has smooth gradients everywhere and penalizes large outliers heavily, while MAE is directly interpretable in original dollar units (`0.31` = `$31,000`).
- [Anti-pattern] Computing `mean` and `std` across `train + test` combined, introducing test-set normalization leakage.
- [Anti-pattern] Putting a `sigmoid` or `relu` activation on a regression output layer when targets exceed `[0, 1]` or can be negative, clipping valid predictions.

### Links
- [extends] **deep-learning-python-3e/sec-5-2-evaluating-ml-models**: Chapter 5 (§5.2) expands this 4-fold protocol into iterated K-fold with shuffling and adds strict leakage audits.

- **Search terms:** California Housing version='small', 480 train 120 test, scalar regression, feature normalization train mean std, target scaling /100000, linear Dense(1), MSE MAE, 4-fold cross validation, crop first 10 epochs, logistic regression is classification

---

## All 11 Inspected Figures (Original Redraws)

### Fig. 4.1 (p. 134, PDF 139) — The three-layer model
- **What it shows:** Sequential flow from vectorized text input through `Dense(16)` -> `Dense(16)` -> `Dense(1)` to scalar probability output.
- **How to read:** Read top to bottom: two 16-unit ReLU representation layers compress 10,000 word indicators into a single sigmoid sentiment score.
- **Key insight:** Two small nonlinear hidden layers plus a sigmoid head form the canonical template for binary vector classification.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-01.svg

```text
Input(10000) -> [Dense(16, relu) -> Dense(16, relu) -> Dense(1, sigmoid)] -> p in (0, 1)
```

### Fig. 4.2 (p. 135, PDF 140) — The rectified linear unit function
- **What it shows:** Plot of `relu(x) = max(0, x)` over `x in [-2, 1.5]`: flat at `0` for `x <= 0`, linear identity slope `1` for `x > 0`.
- **How to read:** Every negative pre-activation is zeroed out while positive signals pass unchanged.
- **Key insight:** ReLU is the minimal piecewise-linear non-linearity needed to break affine collapse and unlock deep hypothesis spaces.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-02.svg

```text
y=1.5 |           /
y=0.0 |_______/
      -2   0   1.5 (relu(x)=max(0,x))
```

### Fig. 4.3 (p. 136, PDF 141) — The sigmoid function
- **What it shows:** S-shaped curve `1 / (1 + exp(-x))` over `x in [-4, 4]`, passing through `(0, 0.5)` and asymptoting to `0` and `1`.
- **How to read:** Large negative inputs approach `0`, zero maps to `0.5`, and large positive inputs approach `1`.
- **Key insight:** Sigmoid squashes unbounded affine logits into `(0, 1)` so binary cross-entropy can interpret outputs as probabilities.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-03.svg

```text
1.0 |         ____
0.5 |       /
0.0 |____/
     -4   0   4  (sigmoid)
```

### Fig. 4.4 (p. 140, PDF 145) — [IMDb] Training and validation loss
- **What it shows:** 20-epoch IMDb loss curves: dashed red training loss drops `0.56 -> ~0.002`; solid blue validation loss bottoms at epoch 3–4 (`~0.28`) and rises to `~0.58`.
- **How to read:** The sharp U-turn in the solid blue curve after epoch 4 is the textbook signature of overfitting.
- **Key insight:** Continuing SGD past the validation minimum drives training loss to zero while steadily harming real-world generalization.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-04.svg

```text
Loss: Train 0.56 -> 0.002 | Val 0.43 -> 0.28 (ep 4 min) -> 0.58 (ep 20 overfit)
```

### Fig. 4.5 (p. 141, PDF 146) — [IMDb] Training and validation accuracy
- **What it shows:** 20-epoch IMDb accuracy curves: training accuracy climbs `0.76 -> ~1.00`; validation accuracy peaks near `~0.888` at epochs 2–4 and drifts down to `~0.865`.
- **How to read:** Compare with Fig. 4.4: validation accuracy degrades gently while validation loss doubles—showing growing overconfidence on errors.
- **Key insight:** Stop and retrain at epoch 4 to lock in peak ~88.3% generalization before memorization dominates.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-05.svg

```text
Acc: Train 0.76 -> 1.00 | Val 0.86 -> 0.888 (ep 2-4) -> 0.865
```

### Fig. 4.6 (p. 148, PDF 153) — [Reuters] Training and validation loss
- **What it shows:** 20-epoch 46-class Reuters loss: training loss drops `~3.3 -> ~0.11`; validation loss bottoms around epoch 9 (`~0.88`) before creeping up to `~1.00`.
- **How to read:** The 46-class task takes more epochs (~9 vs. 4 on IMDb) to reach optimal validation loss before diverging.
- **Key insight:** Optimal stopping epoch depends on task complexity and dataset size—always read it directly from validation loss.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-06.svg

```text
Reuters Loss: Train 3.3 -> 0.11 | Val 2.63 -> 0.88 (ep 9 min) -> 1.00
```

### Fig. 4.7 (p. 149, PDF 154) — [Reuters] Training and validation accuracy
- **What it shows:** 20-epoch Reuters top-1 accuracy: training climbs `0.40 -> ~0.96`; validation plateaus around `~0.81–0.82` starting at epoch 9.
- **How to read:** Validation accuracy stops improving meaningfully after epoch 9 while training accuracy keeps climbing—confirming epoch 9 for retraining.
- **Key insight:** Combining `Dense(64)` hidden layers with 9-epoch retraining delivers ~80% top-1 accuracy across 46 topics (~4x the random baseline).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-07.svg

```text
Reuters Top-1: Train 0.40 -> 0.96 | Val 0.49 -> 0.82 (ep 9-12)
```

### Fig. 4.8 (p. 150, PDF 155) — [Reuters] Training and validation top-3 accuracy
- **What it shows:** 20-epoch Reuters top-3 accuracy (`TopKCategoricalAccuracy(k=3)`): training hits `~1.00`, validation climbs from `~0.675` to `~0.92–0.93` by epoch 9.
- **How to read:** Even when the #1 topic prediction misses among 46 overlapping news topics, the true topic sits in the top 3 over 92% of the time.
- **Key insight:** Top-k accuracy gives a far more nuanced picture of multiclass model quality than binary right/wrong top-1 accuracy.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-08.svg

```text
Reuters Top-3: Train 0.55 -> 1.00 | Val 0.675 -> 0.925 (ep 9+)
```

### Fig. 4.9 (p. 158, PDF 163) — 3-fold cross-validation
- **What it shows:** Data split into 3 equal partitions across 3 folds: each fold holds out a different partition for validation while training on the other 2, then averages all 3 validation scores.
- **How to read:** Every sample acts as validation data exactly once and training data `K-1` times across `K` freshly instantiated models.
- **Key insight:** K-fold cross-validation cuts split-variance noise dramatically when datasets are small (like California Housing's 480 training rows).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-09.svg

```text
Fold 1: [VAL][TRN][TRN] -> S1
Fold 2: [TRN][VAL][TRN] -> S2  => Final = mean(S1, S2, S3)
Fold 3: [TRN][TRN][VAL] -> S3
```

### Fig. 4.10 (p. 161, PDF 166) — Validation MAE by epoch
- **What it shows:** 4-fold mean validation MAE across epochs 1–200 on California Housing: steep drop from `~1.03` (epoch 1) down to `~0.30` by epoch 40, compressing all later variation into a flat line.
- **How to read:** Early huge errors stretch the vertical axis so much that you cannot visually locate the optimal stopping epoch between 50 and 200.
- **Key insight:** Never judge convergence solely on a full-range plot when initial epochs are an order of magnitude higher—zoom past warmup epochs.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-10.svg

```text
Val MAE (ep 1..200): 1.03 -> 0.41 (ep 10) -> 0.30 (ep 40) -> ~0.29 (ep 120-200)
```

### Fig. 4.11 (p. 162, PDF 167) — Validation MAE by epoch, excluding the first 10 data points
- **What it shows:** Zoomed 4-fold validation MAE over epochs 10–200 (`y in [0.28, 0.41]`): falls from `~0.41` to a noisy floor around `~0.285–0.295` at epochs `120–140`, then creeps/oscillates slightly upward.
- **How to read:** Dropping epochs 1–10 restores visual resolution across the `0.28–0.41` band so you can read the `120–140` epoch sweet spot.
- **Key insight:** Good visualization hygiene (trimming scale-distorting early epochs) turns unreadable logs into an actionable `epochs=130` retraining decision.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-4-11.svg

```text
Zoomed Val MAE (ep 10..200): 0.41 -> 0.30 (ep 50) -> min ~0.287 (ep 120-140) -> ~0.295
```
