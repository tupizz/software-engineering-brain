# DLWP3 Chapter 6: The universal workflow of machine learning

- **Book:** Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)
- **Edition:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Pages:** pp. 208–228 (PDF 213–233)
- **URL:** https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch06-universal-workflow
- **Verification:** 9.5/10 (2026-12-31) · Ledger 20/34 extracted

> **Plain-language summary:** Real-world ML is a three-stage loop—Define the task, Develop a model, Deploy & maintain—where problem framing, representative data collection, target-leakage checks, stakeholder expectation setting, inference optimization (`model.export()`, `model.quantize('int8')`), and continuous post-launch monitoring against concept drift matter far more than squeezing out minor architecture tweaks.

## §6.1 · Stage 1 (Define the Task): Framing Business Problems as ML Tasks, Constraints, Hypotheses & Ethics (pp. 208–211)

> **Plain idea:** Real ML projects never start from `keras.datasets`—they start from an ambiguous business problem. Before touching code, map inputs, targets, exact ML task type (or non-ML alternative!), existing baselines, deployment constraints (privacy/latency), explicit predictability hypotheses, and ethical impact.

Chollet structures the Universal Workflow of Machine Learning into three macro stages: (1) Define the task, (2) Develop a model, and (3) Deploy the model (p. 209). He walks through seven realistic consulting projects to show how framing translates business goals into exact technical formulations: (1) personalized photo search -> multiclass, multilabel classification; (2) chat spam/offensive flagging -> binary or 3-way classification (constrained to on-device due to E2E encryption!); (3) online radio music recommender -> matrix factorization / collaborative filtering (NOT deep learning!); (4) credit card fraud -> binary classification; (5) display-ad CTR -> scalar regression; (6) anomalous cookies on a conveyor belt -> object detection crop + binary classification (NOT generic 'anomaly detection'!, plus embedded factory latency constraint); and (7) archeological sites from satellite imagery -> image-similarity ranking.

Every ML framing rests on two unverified hypotheses until a model beats a baseline: (a) targets can actually be predicted from inputs, and (b) the available/collectable data is sufficiently informative (e.g., predicting stock movements from recent price history fails because price history lacks predictive signal).

Note on Ethics (p. 211): Chollet explicitly warns against ethically dubious tasks such as 'rating someone's trustworthiness from a photo of their face'. Such projects lack scientific validity and encode human annotator biases into a black-box algorithm with a thin veneer of legitimacy: in a largely tech-illiterate society, 'the AI algorithm said this person cannot be trusted' appears to carry more weight and objectivity than 'John Smith said this person cannot be trusted', even though the former is merely a learned approximation of the latter—laundering and operationalizing human bias at scale (p. 211). Technology is never neutral—technical choices are ethical choices.

### Principle: Frame Task, Constraints & Ethics Before Modeling
- **Rule:** Always map business problem -> exact ML task (or simpler non-ML method) -> hard privacy/latency constraints -> explicit predictability hypotheses -> ethical review BEFORE collecting data or writing a model.
- **Rationale:** Misframing the task (e.g., anomaly detection instead of crop + binary classification) or ignoring E2E encryption constraints invalidates months of modeling work.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Introduces the 3-stage Universal Workflow (Define, Develop, Deploy) and maps 7 consulting projects to exact ML/non-ML formulations and constraints (pp. 208–211).
- States the two implicit framing hypotheses and warns in Note on Ethics that black-box models launder human bias under a false veneer of objectivity (p. 211).

**What we infer:**
- Notice how Chollet rejects deep learning for music recommendations (preferring collaborative filtering / matrix factorization) and rejects generic anomaly detection for defective cookies (because labeled defective examples exist, making supervised crop + binary classification far stronger).

*Created example translates a SaaS customer-churn request into a framing brief checking data availability, latency, and ethical fairness.*

### Worked Example (Created): Framing the 7 Consulting Projects (Sec. 6.1.1)
- **Scenario:** Seven incoming client briefs with different data sources, privacy boundaries, and latency budgets.
- **Implementation:** Produce a 1-page framing sheet naming inputs, targets, exact task type, existing heuristic/human baseline, deployment constraints, and ethical check.

```text
Photo search      -> Multiclass multilabel (10k tags) | REST API
Chat spam (E2EE)  -> Binary / 3-way classification    | On-device / Browser (external training data!)
Music radio       -> Matrix factorization (not DL!)   | REST API
Credit fraud      -> Binary classification            | REST API (fast daily concept drift)
Ad CTR            -> Scalar regression                | REST API
Cookie factory    -> Object crop + Binary classif.    | Embedded factory GPU (strict latency)
Archeology sat.   -> Image-similarity ranking         | REST API
```

- **Outcome:** Prevents building an unusable server-side model for E2EE chat or wasting months on deep learning where matrix factorization wins.

### How to Apply
1. Interview stakeholders to specify inputs, targets, and current manual/rule-based workflow.
2. Map to the exact ML task (or confirm non-ML/statistical solution is better).
3. Document hard constraints (E2E encryption, offline/edge latency, hardware limits).
4. Write down the two predictability hypotheses and run an explicit ethics/bias gate.
- **Where to use:** Day 1 of every machine learning project before data collection or prototyping begins.
- **When NOT to use:** Do not proceed to dataset collection if the project fails scientific validity or ethics review (e.g., physiognomy-style scoring).
- **Verification:** Confirm a written framing doc exists naming inputs, targets, task type, existing baseline, deployment constraints, and ethical sign-off.

### Trade-Offs & Common Mistakes
- **Deep learning vs. classical/statistical methods** Deep learning excels on perception/language, while collaborative filtering or statistical models often win on interaction matrices or tiny structured tables.
- [Anti-pattern] Accepting vague stakeholder framing ('use AI to detect bad cookies') without decomposing into object crop + supervised binary classification.
- [Anti-pattern] Treating ethically harmful or pseudoscientific tasks as 'just a technical problem'—laundering human bias into automated decisions.

### Links
- [related] **ai-engineering/ai-engineering-intro**: Both Chollet and Chip Huyen insist that problem framing and deciding whether AI is even appropriate come before choosing a model.

- **Search terms:** universal workflow of machine learning, Define Develop Deploy, frame the problem, 7 consulting projects, cookie factory, E2EE chat spam, music recommender matrix factorization, note on ethics trustworthiness face, technology is never neutral

---

## §6.2–6.4 · Data Collection, Annotation Infrastructure, Sampling Bias, Concept Drift, EDA, Target Leakage & Success Metrics (pp. 212–216)

> **Plain idea:** Data collection and annotation are the hardest, highest-ROI part of ML ('The Unreasonable Effectiveness of Data'): train on data truly representative of production, guard against sampling bias ('DEWEY DEFEATS TRUMAN') and concept drift, inspect raw samples/histograms/maps/class balance/target leakage before training, and pick a success metric tied to business goals.

Sec. 6.2 emphasizes that generalization comes almost entirely from data volume, label reliability, and feature quality—citing Google's 2009 paper 'The Unreasonable Effectiveness of Data' (a riff on Eugene Wigner's 1960 essay). If you have an extra 50 hours, spend them collecting/cleaning data rather than tweaking architectures. Sec. 6.2.1 (p. 213) evaluates three annotation options and their trade-offs: (1) annotating in-house (full control; if you label in-house, ask what software will record annotations—you may need to build it yourself, and productive custom annotation software saves a lot of time, making it worth investing in early); (2) crowdsourcing like Mechanical Turk (inexpensive and scales well, but annotations can be quite noisy); and (3) specialized data-labeling companies (outsourcing can save time and money, but **takes away control**). Choose using three diagnostic questions: (a) Do labelers need subject-matter expertise, or can anyone label (cats vs. dogs = anyone; dog breeds = specialized knowledge; bone-fracture CT scans = medical degree)? (b) If specialized knowledge is needed, **can you train people to do it? If not, how can you get access to relevant experts?** (c) **Do you yourself understand how experts arrive at the annotations?** If not, you will have to **treat your dataset as a black box** and **won't be able to perform manual feature engineering** (not critical, but limiting).

Sec. 6.2.2 warns against non-representative training data ('machine learning hell'): e.g., training a food-recognition app on studio-lit foodie social-network photos achieves >90% test accuracy yet fails 8 out of 10 times on blurry smartphone restaurant uploads. Collect from the real production environment (new IMDb reviews != Yelp != Tweets). Concept drift occurs as production distributions shift over time (2013 music != today; 2011 IMDb != 2020; adversarial credit-card fraud shifts daily), invalidating the assumption that the future behaves like the past. Sampling bias (Fig. 6.1) occurs when the collection process interacts with the target—famously the 1948 Chicago Tribune 'DEWEY DEFEATS TRUMAN' headline based on phone polls when 1948 phone owners skewed wealthier and more Republican.

Sec. 6.3 forbids treating datasets as black boxes: visually inspect raw images/text + labels, plot numeric histograms, map geolocation, check missing values, print class counts for imbalance, and hunt for TARGET LEAKING (features available in historical data that won't exist at inference time—like 'has been diagnosed with cancer' when predicting future cancer treatment!). Sec. 6.4 pairs success metrics to task/business goals: accuracy & ROC AUC for balanced classification; precision/recall or confusion-matrix metrics for imbalanced, ranking, or multilabel tasks; or domain-specific custom metrics (Kaggle showcases metric diversity).

### Principle: Audit Data Representativeness, Leakage & Metrics Before Modeling
- **Rule:** Treat training data as a first-class engineering asset: verify it mirrors production (zero sampling bias), audit every feature for target leakage, inspect raw samples, and bind evaluation metrics directly to business outcomes.
- **Rationale:** A model trained on biased, drifted, or target-leaking data can score >90% offline while failing catastrophically on day 1 of production.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Cites 'The Unreasonable Effectiveness of Data' (Google 2009 / Wigner 1960) and compares in-house vs. Mechanical Turk vs. specialized annotation (pp. 212–213).
- Illustrates non-representative food-app failure (90% test vs. 20% prod), concept drift (music, IMDb, daily fraud), and 1948 'DEWEY DEFEATS TRUMAN' sampling bias (Fig. 6.1, pp. 213–215).
- Lists 6 mandatory EDA checks including target leakage ('diagnosed with cancer') and maps task types to success metrics (pp. 215–216).

**What we infer:**
- Target leakage is even trickier in modern data warehouses where ETL jobs overwrite mutable status columns (e.g., `account_status='churned'` backfilled onto historical snapshots): always join features using point-in-time timestamps.

*Created example audits a loan-default table and catches a `collections_agency_assigned` column that only populates AFTER default—classic target leakage.*

### Worked Example (Created): Pre-Modeling Data & Leakage Audit Checklist (Sec. 6.2–6.4)
- **Scenario:** Food-photo app scoring >90% offline on curated foodie photos vs. 20% on real smartphone uploads.
- **Implementation:** Inspect 50 real production samples alongside training samples, run point-in-time availability check on every column, verify class distribution, and select precision/recall/ROC AUC.

```text
# Pre-modeling 6-point audit:
# 1. Visual sample check (train vs prod look identical?)
# 2. Numeric histograms & map plots (outliers, ranges)
# 3. Missing-value rates per feature
# 4. Class balance counts
# 5. Point-in-time target-leakage audit (available at inference time?)
# 6. Business-aligned success metric (ROC AUC / PR / custom)
```

- **Outcome:** Eliminates the train-to-production domain gap and target-leakage illusions before writing a single model layer.

### How to Apply
1. Collect training data directly from the production channel whenever possible; otherwise quantify and correct collection bias.
2. Build or choose annotation tooling matched to required domain expertise.
3. Run the 6-point EDA & target-leakage audit before training.
4. Lock a business-aligned success metric (accuracy/AUC for balanced; precision/recall or custom for imbalanced).
- **Where to use:** Mandatory before every model-development sprint.
- **When NOT to use:** Never skip raw sample inspection just because summary statistics look clean—label errors and domain shifts jump out visually in minutes.
- **Verification:** Confirm training samples visually match real production inputs, zero post-outcome columns remain, and class counts match the chosen metric (ROC AUC vs. PR).

### Trade-Offs & Common Mistakes
- **In-house annotation vs. crowdsourcing (Mechanical Turk)** Crowdsourcing scales cheaply for common-sense tasks (cats vs. dogs) but produces noisy labels; specialized domains (medical, fine-grained breeds) require trained in-house or expert annotators.
- [Anti-pattern] Training on pristine curated web photos and deploying to messy real-world smartphone inputs ('machine learning hell').
- [Anti-pattern] Keeping post-outcome columns (e.g., cancer diagnosis, collection agency flags) in training features, creating fake near-100% validation accuracy.

### Links
- [extends] **deep-learning-python-3e/sec-5-4-1-dataset-curation**: Builds directly on Chapter 5's rule that data curation beats algorithmic tweaking, adding production sampling bias and concept drift.

- **Search terms:** Unreasonable Effectiveness of Data, Eugene Wigner, Mechanical Turk, non-representative data, foodie photos vs smartphone, concept drift, sampling bias, Dewey Defeats Truman 1948, target leaking cancer diagnosis, ROC AUC precision recall

---

## §6.5–6.7 · Stage 2 (Develop a Model): Preprocessing, Missing Values, the Canonical Loss Table (p. 220), Beat Baseline -> Overfit -> Regularize (pp. 217–222)

> **Plain idea:** Model development is actually the easier stage once data is clean: vectorize & normalize inputs to small homogeneous ranges, handle missing values without arbitrary zeros (and simulate test-time missingness!), match task -> activation -> differentiable proxy loss -> metrics via the canonical p. 220 table, then execute Chollet's 3-step loop: beat a baseline -> scale up until it overfits -> regularize/tune while guarding against validation overfitting.

Sec. 6.5.1 covers universal preprocessing: (1) vectorization into float32 tensors, (2) value normalization (small ~0–1 and homogeneous across features, or per-feature zero-mean/unit-std `x -= x.mean(axis=0); x /= x.std(axis=0)` to prevent destabilizing gradient updates), and (3) handling missing values: for categorical features, add a dedicated `'missing'` category; for numerical features, NEVER plug in an arbitrary `0` (it creates a discontinuity in latent space!)—instead impute with mean/median or train a predictor for the missing column. Crucial tip (p. 219): if test data will have missing categorical features absent during training, artificially duplicate some training rows and drop those features so the model learns to cope!

Sec. 6.5.2 picks one of Ch. 5's three validation protocols (hold-out, K-fold, iterated K-fold). Sec. 6.5.3 achieves statistical power (beating a simple baseline) via feature engineering, right architecture prior (Dense/CNN/RNN/Transformer or non-DL), and a valid differentiable mini-batch loss. Because metrics like ROC AUC aren't directly differentiable per mini-batch, we optimize proxy losses like crossentropy. The canonical p. 220 table maps: Binary -> Sigmoid + Binary crossentropy (Binary acc, ROC AUC); Multiclass single-label -> Softmax + Categorical crossentropy (Cat acc, Top-k, ROC AUC); Multiclass multilabel -> Sigmoid + Binary crossentropy (Binary acc, ROC AUC); Regression -> None + MSE (MAE). If no reasonable model beats the baseline, the two framing hypotheses may be false—go back to the drawing board.

Sec. 6.6 crosses the underfit/overfit boundary deliberately (add layers, widen layers, train more epochs until validation degrades). Sec. 6.7 spends the bulk of modeling time maximizing generalization via architecture search, dropout, L1/L2 (on small models), hyperparameter tuning (or automated KerasTuner, Ch. 13), and data/feature curation—warning that repeated validation tuning leaks info and overfits to the validation set. Finally retrain on `train + val` and evaluate once on `test`; if test is much worse than val, your validation protocol failed or leaked—upgrade to iterated K-fold.

### Principle: Baseline -> Deliberate Overfit -> Regularize & Verify Once on Test
- **Rule:** Use the canonical task->activation->loss table, handle missing values without latent discontinuities, prove statistical power, deliberately cross into overfitting, then regularize until validation peaks before a single final test check.
- **Rationale:** You cannot know where the optimal capacity border sits until you first cross it, and you cannot optimize non-differentiable metrics without a smooth mini-batch proxy loss.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Explains vectorization, small/homogeneous normalization, and missing-value rules (new category for categorical; mean/median/model—never arbitrary 0—for numeric; artificial missingness injection when missing only at test time, pp. 217–219).
- Provides the canonical 4-row Task / Last-layer activation / Loss function / Metrics table (p. 220) and explains why ROC AUC requires a differentiable mini-batch proxy loss.
- Details scaling up to overfit (Sec. 6.6), regularizing/tuning + KerasTuner + validation-leakage warning, and final retrain on train+val evaluated once on test (pp. 221–222).

**What we infer:**
- MEAP V03 leftover note (p. 218): prose mentions 'the first feature (column index 0) was per capita crime rate', a carryover from 2nd Edition's Boston Housing example (Ch. 4 in 3rd Edition uses California Housing where column 0 is longitude).

*Created example shows a photo auto-tagger (multiclass multilabel over 10k tags) using `Dense(10000, activation='sigmoid')` + `binary_crossentropy` instead of `softmax`.*

### Worked Example (Created): Applying the Canonical p. 220 Loss Table + Missing-Feature Augmentation
- **Scenario:** Photo search engine where each picture can carry multiple tags (`wedding`, `outdoor`, `night`) and user camera EXIF metadata is occasionally missing in production.
- **Implementation:** Configure `Dense(num_tags, activation='sigmoid')` + `binary_crossentropy` (independent Bernoulli per tag!), add an `'EXIF_missing'` category, and randomly drop EXIF on 15% of training copies.

```text
# Multiclass, multilabel head (Table p. 220):
outputs = layers.Dense(num_tags, activation='sigmoid')(x)
model.compile(
    optimizer='adam',
    loss='binary_crossentropy',
    metrics=[keras.metrics.BinaryAccuracy(), keras.metrics.AUC(name='roc_auc')]
)
```

- **Outcome:** Model predicts arbitrary combinations of tags simultaneously and degrades gracefully when production EXIF metadata is absent.

### How to Apply
1. Vectorize, normalize features (small & homogeneous), and impute numeric missing values with mean/median (never arbitrary 0).
2. Select last-layer activation, loss, and metrics directly from the p. 220 canonical table.
3. Beat a simple baseline -> scale capacity until `val_loss` degrades -> regularize (dropout, L1/L2, data curation).
4. Retrain final config on `train + val` and test once; investigate leakage if test << val.
- **Where to use:** Every supervised model-development cycle once dataset and success metric are ready.
- **When NOT to use:** Never keep iterating indefinitely on validation scores without reserving a fresh untouched test set or switching to iterated K-fold.
- **Verification:** Confirm your baseline is beaten, validation degrades when over-scaled, regularized validation peaks cleanly, and final test score closely matches validation.

### Trade-Offs & Common Mistakes
- **Softmax vs. Sigmoid for multi-category outputs** Softmax forces probabilities to sum to 1 (mutually exclusive single-label); Sigmoid scores each label independently (multilabel where 0, 1, or many tags can fire together).
- [Anti-pattern] Imputing missing numeric values (like house age or blood pressure) with `0`, creating an artificial discontinuity in latent space.
- [Anti-pattern] Using `softmax` + `categorical_crossentropy` on a multilabel problem where multiple classes can simultaneously be true.

### Links
- [extends] **deep-learning-python-3e/sec-5-3-improving-model-fit**: Synthesizes Chapter 5's optimization/generalization levers into the full Stage 2 development playbook.

- **Search terms:** picking the right loss function table p 220, binary softmax sigmoid multilabel regression, missing values arbitrary 0 discontinuity, artificial missing training samples, beat a baseline, scale up overfit, regularize tune, KerasTuner, validation leakage

---

## §6.8–6.9 · Stage 3 (Deploy & Maintain): Stakeholder Expectations, Export (TF Serving / ONNX), Edge/Browser, Pruning & int8 Quantization, Monitoring & Drift (pp. 222–228)

> **Plain idea:** Shipping a model is half communication and half systems engineering: show concrete failure cases and concrete daily FP/FN counts (never abstract '98% accuracy'), export out of Python via `model.export()` (TF SavedModel / ONNX) to REST, on-device (TFLite), or browser (TF.js / ONNX JS), compress with pruning and `model.quantize('int8')` (4x smaller), monitor via A/B tests and live manual audits, and plan the next model generation from launch day.

Sec. 6.8.1 (Stakeholders): Non-specialists often expect human common sense and mentally round '98% accuracy' up to 100%. Always show concrete surprising failure modes and translate thresholds into business-grounded daily counts—e.g., '5% FNR and 2.5% FPR -> 200 valid transactions flagged/day for manual review, 14 frauds missed, 266 frauds caught'—and negotiate operating thresholds jointly with stakeholders.

Sec. 6.8.2 (Ship an inference model): Rarely serve raw training Python objects (non-Python hosts, overhead, unoptimized). Keras provides `model.export(path, format='tf_saved_model')` (loaded via `tf.saved_model.load(...).serve(...)`) and `model.export(path, format='onnx')` (loaded via `onnxruntime.InferenceSession(...).run(...)`). Three deployment modes: (1) REST API (reliable internet, ~500 ms roundtrip OK, non-sensitive decrypted server input, self-hosted or fully-managed cloud e.g. Google Cloud AI Platform, which takes care of batching predictions, load balancing, and scaling once you upload a model to GCS, p. 224; fits photo search, music, fraud, satellite); (2) On-device (TFLite / ONNX Runtime on Android, iOS, ARM, Raspberry Pi, MCUs — strict latency, offline, or strictly sensitive E2EE chat spam & factory cookie GPU, trading peak accuracy for memory/power); (3) In-browser (TensorFlow.js — originally 'WebKeras' — or ONNX JS: offloads server compute, keeps data local, avoids ~100 ms network hop, works offline, BUT downloads weights publicly so never ship models trained on confidential data that could be extracted!). Two inference optimizations: weight pruning (keeping only the most significant weights—and by tuning how much pruning you apply, you directly control the size-vs-accuracy trade-off, p. 226) (drop low-significance weights) and weight quantization (`float32` -> `int8`, 4x smaller via `model.quantize('int8')`).

Sec. 6.8.3 (Monitor in the wild): Track business KPIs via randomized A/B testing (new model vs. control), run regular manual audits reusing your annotation pipeline on sampled production traffic, or run user surveys when manual audit is impossible (e.g., E2EE spam). Sec. 6.8.4 (Maintain): No model lasts forever—music recommender lifespan is weeks, fraud detection is days, image search is a couple of years. Continuously collect hard-to-classify production samples and retrain the next generation. Sec. 6.9 recaps all 3 stages.

### Principle: Operationalize Expectations, Export Lean, Monitor & Retrain Continuously
- **Rule:** Ship models by translating error rates into daily business impact, exporting optimized inference artifacts (`tf_saved_model`/`onnx` + `int8` quantization) to the right topology (REST/edge/browser), and running continuous A/B + audit + retraining loops against concept drift.
- **Rationale:** Production ML degrades silently under concept drift, and mismatched stakeholder expectations kill technically strong models faster than small accuracy gaps.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Translates fraud accuracy into concrete daily numbers (5% FNR, 2.5% FPR: 200 reviews, 14 missed, 266 caught, p. 222).
- Shows exact `model.export(..., format='tf_saved_model')`, `format='onnx'`, and `model.quantize('int8')` (4x smaller than float32), compares REST (~500ms) vs. On-device (TFLite/ONNX) vs. Browser (TF.js/WebKeras, warning about weight-data extraction), and gives model lifespans (fraud=days, music=weeks, image search=years, pp. 223–227).

**What we infer:**
- Choosing REST vs. Edge vs. Browser is a first-class software-architecture trade-off linking privacy, latency, server cost, model IP confidentiality, and accuracy.

*Created example exports a Keras 3 classifier with `model.quantize('int8')` and `model.export(..., format='onnx')`, cutting artifact size from 44 MB to 11 MB for factory edge inference.*

### Worked Example (Created): Exporting, Quantizing & Setting Stakeholder Thresholds (Sec. 6.8)
- **Scenario:** Launching a fraud detector and an on-device chat spam classifier cleanly into production.
- **Implementation:** Present daily FP/FN table at 3 candidate thresholds, quantize edge model with `model.quantize('int8')`, export to ONNX/SavedModel, and launch behind a 10% A/B test with weekly manual audits.

```text
# 1. Compress 4x (float32 -> int8):
model.quantize('int8')
# 2. Export portable inference graph:
model.export('artifacts/spam_onnx', format='onnx')
model.export('artifacts/fraud_tf', format='tf_saved_model')
# 3. Monitor in prod: randomized A/B test + manual audit of hard samples -> next-gen retrain
```

- **Outcome:** Aligns business expectations, cuts model footprint 4x, isolates production impact via A/B testing, and creates a self-refreshing data flywheel.

### How to Apply
1. Brief stakeholders with concrete failure cases and daily FP/FN counts tied to operating thresholds.
2. Pick deployment topology (REST vs. On-device vs. Browser) based on privacy, latency, connectivity, and weight confidentiality.
3. Optimize via pruning and `model.quantize('int8')`, then export via `model.export(..., format='tf_saved_model' | 'onnx')`.
4. Launch with A/B testing, periodic manual audits (or user surveys), and scheduled collection of hard samples for retraining.
- **Where to use:** Every production ML launch and post-launch maintenance cadence.
- **When NOT to use:** Never ship a model trained on confidential/PII data into a public browser download (TF.js/ONNX JS) because training information can be recovered from weights.
- **Verification:** Verify exported artifact runs outside Python with matching outputs, `int8` quantization preserves target accuracy, A/B dashboard tracks real KPIs, and live audit pipeline is active.

### Trade-Offs & Common Mistakes
- **REST API vs. On-Device vs. In-Browser** REST maximizes model accuracy and protects weight IP (~500ms latency, needs connectivity); Edge/Browser give offline low-latency privacy and low server cost at the cost of smaller model size and exposed weights.
- [Anti-pattern] Reporting only '98% accuracy' to stakeholders, who mentally round it to 100% and lose trust on the first visible mistake.
- [Anti-pattern] Treating deployment as the finish line instead of launching continuous hard-sample collection against concept drift.

### Links
- [related] **ai-engineering/inference-optimization**: Chollet's pruning/int8 quantization and serving topologies connect directly to Chip Huyen's deep dive on inference optimization and production feedback loops.

- **Search terms:** stakeholder expectations 98% accuracy, FNR FPR daily counts, model.export tf_saved_model onnx, REST API 500ms, TFLite on-device, TensorFlow.js WebKeras browser, weight pruning, model.quantize int8 4x smaller, A/B testing, manual audit, concept drift lifespan

---

## All 1 Inspected Figures (Original Redraws)

### Fig. 6.1 (p. 215, PDF 220) — “DEWEY DEFEATS TRUMAN”: a famous example of sampling bias
- **What it shows:** Schematic comparison of the 1948 US presidential election polling failure: phone-survey sampling selected only wealthier, more conservative 1948 phone owners (predicting Dewey), missing the non-phone majority who elected Truman.
- **How to read:** Read left to right: the orange subset inside the full voting population feeds the biased phone poll -> wrong headline, while the full population produces the true election outcome.
- **Key insight:** Whenever your data-collection mechanism correlates with what you are trying to predict, even huge sample sizes yield confidently wrong models.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-6-01.svg

```text
Full 1948 Voters: [Phone Owners (wealthier/Dewey)] --poll--> 'DEWEY DEFEATS TRUMAN' (WRONG)
                  [Non-Phone Majority (Truman)   ] --vote--> Truman Wins (REALITY)
```
