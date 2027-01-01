# DLWP3 Chapter 7: Working with Keras: a deep dive

- **Book:** Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)
- **Edition:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Pages:** pp. 229–281 (PDF 234–286)
- **URL:** https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch07-keras-deep-dive
- **Verification:** 9.5/10 (2026-12-31) · Ledger 48/65 extracted

> **Plain-language summary:** Keras delivers progressive disclosure of complexity across one interoperable foundation: use the Functional API + custom `Layer`s for most models, extend `fit()` via custom `Metric`s, `Callback`s, and TensorBoard before abandoning it, and when you need custom gradient math across TensorFlow, PyTorch, or JAX, override `Model.train_step()` with `self.compute_loss()` and `self.metrics` so you keep `fit()`'s batching, callbacks, and automatic JIT compilation.

## §7.1–7.2.1 · Progressive Disclosure of Complexity & The Sequential Model API (pp. 229–234)

> **Plain idea:** Keras is designed as the 'Python of deep learning': easy workflows stay one-liners, and you only drop down to lower-level APIs when your problem genuinely needs custom topologies or custom training math. The Sequential model is the simplest starting point—a linear stack of layers whose weights are created lazily on first call unless you declare `keras.Input(shape=...)` up front.

Sec. 7.1 — Progressive Disclosure of Complexity (pp. 230–231, Fig. 7.1): Chollet rejects the false dichotomy between 'beginner-friendly high-level tools' and 'flexible research frameworks'. Keras exposes a smooth four-step spectrum built on the same `Layer` and `Model` primitives: (1) Sequential API + built-in layers for novices/simple stacks; (2) Functional API + built-in layers for standard engineering DAGs; (3) Functional API + custom `Layer`s, metrics, and losses for niche engineering tasks; and (4) Model Subclassing + custom training loops for researchers who need arbitrary dynamic execution. Crucially, all workflows interoperate seamlessly—you never have to rewrite your codebase when requirements evolve.

Sec. 7.2.1 — The Sequential Model & Lazy Weight Creation (pp. 231–234, Listings 7.1–7.7): You can instantiate `keras.Sequential([layers.Dense(64, activation='relu'), layers.Dense(10, activation='softmax')])` (Listing 7.1) or build it incrementally via `model = keras.Sequential()` followed by `model.add(...)` (Listing 7.2). Because layers only know their weight matrix shape once they see an input shape, an unbuilt `Sequential` model has `model.weights == []` and raises a `ValueError` if you call `model.summary()` before building (Listing 7.3).

Building, Inspecting, Naming, and Eager Input Shapes (Listings 7.4–7.7): Calling `model.build(input_shape=(None, 3))` (where `None` denotes any batch size, Listing 7.4) instantiates `len(model.weights) == 4` (two kernels + two biases): `dense` has `3*64 + 64 = 256` params and `dense_1` has `64*10 + 10 = 650` params, giving `Total params: 906 (3.54 KB)` in `model.summary(line_length=80)` (Listing 7.5). Every Keras object accepts `name=...` (must be a valid Python identifier without spaces, Listing 7.6). Even better: pass `keras.Input(shape=(3,))` as the first element of `Sequential` (Listing 7.7) so the model builds immediately and you can inspect `model.summary()` after every `.add()` step while debugging complex stacks (e.g., ConvNets).

### Principle: Progressive Disclosure & Eager Input Declaration
- **Rule:** Start at the highest Keras abstraction that fits your topology (`Sequential` for single-input/single-output stacks), declare `keras.Input(shape=...)` up front so shapes build eagerly, and descend the spectrum only when a concrete architectural or training requirement forces it.
- **Rationale:** Higher abstractions eliminate entire categories of boilerplate bugs while exposing full graph introspection (`summary()`, shape checks); adding `keras.Input` upfront converts runtime shape errors into immediate construction-time feedback.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet frames Keras around 'progressive disclosure of complexity' (Sec. 7.1, Fig. 7.1, pp. 230–231) and demonstrates `Sequential` list vs. `.add()` construction, empty `.weights` before build, `model.build((None, 3))`, `model.summary()` (`906` params / `3.54 KB`), `name=`, and `keras.Input(shape=(3,))` across Listings 7.1–7.7 (pp. 231–234).

**What we infer:**
- Inferred practice: In Keras 3, passing `input_shape=` directly to the first layer (e.g. `Dense(64, input_shape=(3,))`) triggers a deprecation warning—Chollet's Listing 7.7 pattern (`model.add(keras.Input(shape=(3,)))`) is the canonical Keras 3 idiom.

*Worked example follows Listings 7.1–7.7 directly (verified from PDF pp. 236–238).*

### Worked Example (Created): Incremental Sequential Model with Eager `keras.Input` & Named Layers (Listings 7.4–7.7)
- **Scenario:** Building a 2-layer dense classifier for 3-feature inputs while checking intermediate output shapes and exact parameter counts before running training.
- **Implementation:** Add `keras.Input(shape=(3,))` first, then append named `Dense` layers with `.add()`, calling `model.summary()` at each step.

```text
import keras
from keras import layers

# Listing 7.6 + 7.7: Eagerly built, named Sequential model
model = keras.Sequential(name="my_example_model")
model.add(keras.Input(shape=(3,)))
model.add(layers.Dense(64, activation="relu", name="my_first_layer"))
model.summary()  # Immediately shows (None, 64), 256 params (1.00 KB)

model.add(layers.Dense(10, activation="softmax", name="my_last_layer"))
model.summary(line_length=80)  # Total params: 906 (3.54 KB)
assert len(model.weights) == 4  # 2 kernels + 2 biases
```

- **Outcome:** Every `.add()` call validates shapes immediately and prints exact parameter counts (`256` after layer 1; `906` total / `3.54 KB` after layer 2) without needing a dummy forward pass.

### How to Apply
1. Confirm the architecture is strictly a linear chain (1 input tensor -> 1 output tensor, no branching or residual skips).
2. Create `keras.Sequential(name='...')` using valid Python identifiers (no spaces).
3. Add `keras.Input(shape=sample_shape)` as the first element (omit the batch axis; `shape=(3,)` yields `(None, 3)`).
4. Add layers incrementally and call `model.summary()` to verify output shapes and parameter memory before compiling.
- **Where to use:** Baseline MLPs, simple ConvNets, or single-stream classification/regression pipelines where every layer feeds exclusively into the next.
- **When NOT to use:** Any model with multiple inputs, multiple outputs, shared layers, skip/residual connections, or data-dependent control flow—move immediately to the Functional API or Subclassing.
- **Verification:** Calling `model.summary()` succeeds right after construction and `model.weights` is non-empty before calling `fit()`.

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Calling `model.summary()` on an unbuilt `Sequential` model without `keras.Input` or `model.build()`.
- [Anti-pattern] Putting spaces or hyphens in `name=` strings (breaks Python-identifier rule).
- [Anti-pattern] Forcing branching or multi-modal pipelines into awkward `Sequential` hacks instead of switching to the Functional API.

### Links
- [prerequisite] **deep-learning-python-3e/ch03**: Chapter 3 introduced Keras 3 multi-backend Layers and Model.compile/fit basics that Chapter 7 expands into the full API spectrum.
- [related] **philosophy-design/ch04**: Chollet's progressive disclosure mirrors Ousterhout's deep-module ideal: simple defaults hide complexity while allowing lower-level access only when needed.

- **Search terms:** progressive disclosure of complexity, Sequential API, lazy weight creation, model.build, model.summary, keras.Input, Python of deep learning, model has not been built, weights list is empty

---

## §7.2.2 · The Functional API: Multi-Input/Multi-Output DAGs, Topology Inspection & Feature Extraction (pp. 234–243)

> **Plain idea:** Most real-world deep learning models are not straight lines—they merge heterogeneous inputs (text + metadata + images), predict multiple heads at once, or branch via skip connections. The Functional API treats layers as callable functions over symbolic `KerasTensor` objects, producing a static directed acyclic graph (DAG) that you can plot, validate before training, serialize, and slice to reuse intermediate features.

Symbolic Tensors (`KerasTensor`, pp. 234–235, Listing 7.8): Starting from `inputs = keras.Input(shape=(3,), name='my_input')`, `inputs` holds no real numbers—it is a symbolic `KerasTensor` carrying `shape=(None, 3)` and `dtype='float32'`. Calling `features = layers.Dense(64, activation='relu')(inputs)` passes that symbolic tensor through the layer and returns a new `KerasTensor` with `shape=(None, 64)`. Wrapping `keras.Model(inputs=inputs, outputs=outputs)` traces the graph backward from outputs to inputs.

Multi-Input, Multi-Output Ticket Classifier (pp. 236–239, Listings 7.9–7.11): Chollet builds a customer-support ticket router with three inputs (`title` multi-hot `(None, 10000)`, `text_body` multi-hot `(None, 10000)`, `tags` multi-hot `(None, 100)`), concatenated via `layers.Concatenate()([title, text_body, tags])` into `(None, 20100)`, projected through `Dense(64, activation='relu')`, and routed to two output heads: `priority` (`Dense(1, activation='sigmoid')`, loss `mean_squared_error`, metric `mean_absolute_error`) and `department` (`Dense(4, activation='softmax')`, loss `categorical_crossentropy`, metric `accuracy`, compiled with `optimizer="adam"` in 3rd Edition MEAP V03, pp. 238–239).

Positional Lists vs. Named Dictionaries in `compile()` / `fit()` (Listings 7.10–7.11): You can pass `loss=['mean_squared_error', 'categorical_crossentropy']` and input/target arrays as positional lists matching the `Model(inputs=[...], outputs=[...])` order (Listing 7.10). Better for multi-head maintenance: name every `Input` and output layer (`name='title'`, `name='priority'`, etc.) and pass Python dictionaries `{'title': title_data, ...}` and `{'priority': priority_data, ...}` (Listing 7.11) so argument order bugs become impossible.

Graph Introspection, `plot_model()`, and Feature Extraction (pp. 239–243, Figs. 7.2–7.4, Listings 7.12–7.13): Because a Functional model is an explicit graph data structure, `keras.utils.plot_model(model, 'ticket_classifier.png', show_shapes=True, show_layer_names=True)` renders the full topology and exact tensor shapes (`None` = dynamic batch size, Figs. 7.2–7.3). You can inspect `model.layers` (7 layers: indices 0–2 inputs, 3 `Concatenate`, 4 `dense_10`, 5 `priority`, 6 `department`) and read `model.layers[3].input` / `.output` (Listing 7.12). Even better: reuse `features = model.layers[4].output` to attach a brand-new 3-class `difficulty` head (`quick`, `medium`, `difficult`) via `keras.Model(inputs=[title, text_body, tags], outputs=[priority, department, difficulty])` without recreating the backbone from scratch (Listing 7.13, Fig. 7.4).

### Principle: Explicit Graph Structure Enables Static Safety & Feature Reuse
- **Rule:** Default to the Functional API for any DAG architecture (multi-input, multi-output, skip connections, shared layers), always name inputs/outputs so you can pass dicts, and inspect `plot_model(..., show_shapes=True)` before training.
- **Rationale:** Representing topology as a symbolic graph of `KerasTensor` nodes guarantees shape compatibility at build time, unlocks visual debugging (`plot_model`), enables clean serialization, and lets downstream models tap any intermediate layer via `model.layers[i].output`.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet introduces `KerasTensor` (Listing 7.8), builds the 3-input/2-output support-ticket model (`vocabulary_size=10000`, `num_tags=100`, `num_departments=4`, Listing 7.9), compares list vs. dict training (Listings 7.10–7.11), visualizes the graph via `plot_model()` (Figs. 7.2–7.3), and performs intermediate feature extraction via `model.layers[4].output` to add a 3-class `difficulty` head (Listings 7.12–7.13, Fig. 7.4, pp. 234–243).

**What we infer:**
- MEAP V03 note (p. 236): Chollet remarks that text encoding will be covered in 'chapter 11' (a leftover 2nd-edition reference; in the 3rd Edition text processing is Chapter 14). Also note that `plot_model()` requires `pydot` and system `graphviz` installed; and in multi-output training, Keras sums individual head losses into total loss—when head scales differ widely, pass `loss_weights={...}` in `compile()`.

*Worked example follows Listings 7.9, 7.11, and 7.13 directly (verified from PDF pp. 242–247).*

### Worked Example (Created): Multi-Input / Multi-Output Support Ticket Classifier & Feature-Extraction Extension (Listings 7.9, 7.11, 7.13)
- **Scenario:** Routing customer support tickets using title, text body, and tags to predict priority score and department, then later reusing the trained 64-dim representation to add a 3-class difficulty head.
- **Implementation:** Define named `keras.Input` nodes, merge with `Concatenate`, attach two named output heads, compile/fit with dicts, and later branch `difficulty` from `model.layers[4].output`.

```text
import keras
from keras import layers

vocab_size, num_tags, num_departments = 10000, 100, 4

# Listing 7.9: Multi-input, multi-output Functional model
title = keras.Input(shape=(vocab_size,), name="title")
text_body = keras.Input(shape=(vocab_size,), name="text_body")
tags = keras.Input(shape=(num_tags,), name="tags")

features = layers.Concatenate()([title, text_body, tags])       # (None, 20100)
features = layers.Dense(64, activation="relu")(features)        # (None, 64) = model.layers[4]
priority = layers.Dense(1, activation="sigmoid", name="priority")(features)
department = layers.Dense(num_departments, activation="softmax", name="department")(features)

model = keras.Model(inputs=[title, text_body, tags], outputs=[priority, department])

# Listing 7.11: Dict-based compile/fit (immune to ordering bugs)
model.compile(
    optimizer="adam",
    loss={"priority": "mean_squared_error", "department": "categorical_crossentropy"},
    metrics={"priority": ["mean_absolute_error"], "department": ["accuracy"]},
)
# model.fit({"title": title_data, "text_body": text_body_data, "tags": tags_data},
#           {"priority": priority_data, "department": department_data}, epochs=1)

# Listing 7.13: Feature extraction — add 3-class difficulty head reusing dense_10
shared_features = model.layers[4].output
difficulty = layers.Dense(3, activation="softmax", name="difficulty")(shared_features)
new_model = keras.Model(
    inputs=[title, text_body, tags],
    outputs=[priority, department, difficulty],
)
```

- **Outcome:** Produces an introspectable 7-layer DAG (`plot_model` Figs. 7.2–7.3) that cleanly extends into a 3-head model (`Fig. 7.4`) sharing the trained `dense_10` weights.

### How to Apply
1. Declare one named `keras.Input(shape=..., name=...)` per input modality.
2. Compose layers functionally (`x = layer(x)`) and merge branches with `Concatenate`, `Add`, or `Multiply`.
3. Assign explicit `name=` to every output head and wrap via `keras.Model(inputs=..., outputs=...)`.
4. Run `keras.utils.plot_model(model, show_shapes=True, show_layer_names=True)` to verify wiring visually.
5. Pass dicts keyed by input/output layer names to `compile()`, `fit()`, and `evaluate()`.
6. To extract intermediate representations later, tap `model.get_layer('...').output` (or `model.layers[i].output`) and instantiate a new `keras.Model`.
- **Where to use:** Almost all production and research models representable as a static DAG: multi-modal pipelines, multi-task heads, ResNets, Inception blocks, U-Nets, Siamese networks, and standard Transformers.
- **When NOT to use:** Dynamic architectures whose forward graph changes per sample at runtime (e.g., Tree-RNNs, recursive loops of variable depth, or stochastic branching)—use Model Subclassing there.
- **Verification:** `plot_model(..., show_shapes=True)` displays the exact expected input/output shapes for every node, and dict-based `evaluate()` reports metrics for every named head.

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Indexing intermediate layers by brittle numeric indices (`model.layers[4]`) in production code instead of naming the layer and using `model.get_layer('shared_features').output`.
- [Anti-pattern] Passing raw NumPy/tensor arrays instead of `keras.Input` objects when constructing a Functional graph.
- [Anti-pattern] Training multi-output models with wildly different loss scales (e.g. MSE in `[0, 1000]` vs. crossentropy in `[0, 2]`) without setting `loss_weights`.

### Links
- [related] **deep-learning-python-3e/ch06**: Multi-output Functional models operationalize the task-specific output activations and losses from Chapter 6's Table p. 220 across multiple heads simultaneously.
- [related] **fundamentos-arq/ch04**: Naming inputs/outputs and verifying topology via `plot_model()` acts as a structural fitness function catching wiring defects before expensive training begins.

- **Search terms:** Functional API, KerasTensor, multi-input multi-output, Concatenate, plot_model, show_shapes, feature extraction, model.layers, DAG, ticket classifier

---

## §7.2.3–7.2.5 · Model Subclassing, Its Blind Spots, and Mixing Functional + Subclassed Components (pp. 243–247)

> **Plain idea:** Subclassing `keras.Model` gives you pure Python freedom inside `call()`—loops, conditionals, recursion—at a real cost: Keras can no longer inspect your layer connectivity graph, so `plot_model()`, connectivity in `summary()`, and graph-based feature extraction disappear. The sweet spot for most engineers is hybrid: build the outer DAG with the Functional API and encapsulate exotic internal blocks as custom `Layer` or `Model` subclasses.

Sec. 7.2.3 — Subclassing `keras.Model` (pp. 243–245, Listing 7.14): Define layers as attributes in `__init__()` and wire the forward pass imperatively in `call(self, inputs)` (e.g., `CustomerTicketModel(keras.Model)`). Conceptually, a `Model` subclass is identical to a `Layer` subclass (from Ch. 3) except that `Model` adds top-level lifecycle methods: `fit()`, `evaluate()`, `predict()`, and `save()`—use `Layer` for reusable building blocks and `Model` for the outer object you train and deploy. Note one subtle quirk in Listing 7.14: because `inputs` is passed as a single `dict` (`inputs['title']`, etc.) into `call()`, you do NOT pass a list of three tensors—and `self.concat_layer = layers.Concatenate()` runs eagerly inside `call()`. Crucial contract (p. 245, callouts #1–#2): the structure passed for `loss`, `metrics`, and target arrays to `compile()`/`fit()` must **match exactly what `call()` returns** (e.g., returning a two-element list/tuple `[priority, department]` requires two-element lists for `loss`, `metrics`, and targets), and the input structure passed to `fit()`/`evaluate()`/`predict()` must match exactly what `call()` expects (here, a 3-key dict `{'title', 'text_body', 'tags'}`).

Beware — What Subclassed Models Don't Support (pp. 245–246): Because the forward pass lives inside opaque Python bytecode (`call()`), Keras has NO graph of layers. Consequence: (1) `model.summary()` lists layer names and parameter counts only—never how layers connect; (2) `keras.utils.plot_model()` cannot draw layer connectivity; (3) you CANNOT access intermediate graph nodes (`layer.output`) for feature extraction; and (4) you take on a larger bug surface because Keras cannot statically validate input/output wiring before runtime.

Sec. 7.2.4–7.2.5 — Seamless Interoperability & Right Tool for the Job (pp. 246–247, Listings 7.15–7.16): Every Keras model paradigm shares the same `Layer`/`Model` interface, so you can drop a subclassed `Classifier(keras.Model)` inside a Functional model (Listing 7.15) OR embed a Functional `classifier` inside a subclassed `MyModel(keras.Model)` (Listing 7.16). Chollet's verdict (Sec. 7.2.5): the Functional API hits the ideal trade-off between ease of use and flexibility—use Functional models composed of built-in layers plus custom subclassed `Layer`s whenever you need novel operations, reserving full `Model` subclassing for truly non-DAG dynamic control flow.

### Principle: Functional Shell, Subclassed Cores
- **Rule:** Keep the outer model architecture in the Functional API so you retain static validation, `plot_model()`, and feature extraction, and isolate custom or dynamic computations inside small subclassed `Layer` (or `Model`) blocks.
- **Rationale:** Python bytecode inside `Model.call()` trades away static graph introspection for arbitrary control flow; confining subclassing to self-contained sub-blocks captures 100% of the expressiveness while keeping the outer system debuggable and inspectable.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet rewrites the ticket classifier as `CustomerTicketModel(keras.Model)` (Listing 7.14), contrasts `Layer` vs. `Model` (`fit`/`evaluate`/`predict`/`save`), enumerates what subclassed models cannot do (pp. 245–246), demonstrates bidirectional Functional + Subclassed nesting (Listings 7.15–7.16), and recommends Functional API + custom `Layer`s as the sweet spot (Sec. 7.2.5, p. 247).

**What we infer:**
- Inferred architectural rule: Treat `Model` subclassing like an escape hatch—if your `call()` method contains zero Python `if`/loop control flow that depends on runtime tensor values, rewriting it in the Functional API gives strictly better tooling and zero lost capability.

*Worked example follows Listings 7.14–7.16 directly (verified from PDF pp. 249–252).*

### Worked Example (Created): Subclassed `Classifier` Embedded Inside a Functional Model (Listing 7.15) & Vice Versa (Listing 7.16)
- **Scenario:** Combining a custom classification head that switches activation dynamically (`num_classes == 2` -> sigmoid else softmax) with a standard Functional feature backbone.
- **Implementation:** Subclass `keras.Model` for `Classifier`, call it on a symbolic `KerasTensor` inside a Functional model (Listing 7.15), and show the inverse pattern embedding a Functional model inside a subclassed `MyModel` (Listing 7.16).

```text
import keras
from keras import layers

# Listing 7.15: Functional model containing a subclassed Model
class Classifier(keras.Model):
    def __init__(self, num_classes=2):
        super().__init__()
        if num_classes == 2:
            num_units, activation = 1, "sigmoid"
        else:
            num_units, activation = num_classes, "softmax"
        self.dense = layers.Dense(num_units, activation=activation)

    def call(self, inputs):
        return self.dense(inputs)

inputs = keras.Input(shape=(3,))
features = layers.Dense(64, activation="relu")(inputs)
outputs = Classifier(num_classes=10)(features)
functional_with_subclassed = keras.Model(inputs=inputs, outputs=outputs)

# Listing 7.16: Subclassed model containing a Functional Model
inner_in = keras.Input(shape=(64,))
inner_out = layers.Dense(1, activation="sigmoid")(inner_in)
binary_classifier = keras.Model(inputs=inner_in, outputs=inner_out)

class MyModel(keras.Model):
    def __init__(self):
        super().__init__()
        self.dense = layers.Dense(64, activation="relu")
        self.classifier = binary_classifier

    def call(self, inputs):
        return self.classifier(self.dense(inputs))
```

- **Outcome:** Both directions compile, train, and run identically—allowing teams to mix Functional backbones with subclassed research blocks without rewriting either side.

### How to Apply
1. Ask first: can this forward pass be expressed as a static DAG? If yes, stay in the Functional API.
2. If only one block needs custom math or dynamic branching, subclass `keras.layers.Layer` (not `keras.Model`) and plug it into a Functional model.
3. When subclassing `keras.Model`, instantiate ALL layers inside `__init__()` (never inside `call()`), and wire them in `call(self, inputs)`.
4. Remember that `Model` subclasses require calling on real data (or `.build()`) before `summary()` shows parameters, and provide no `plot_model()` graph.
- **Where to use:** Tree-RNNs, adaptive computation / dynamic routing, recursive neural architectures, or custom research blocks embedded inside larger Functional models.
- **When NOT to use:** Standard feed-forward, residual, or multi-modal DAGs where subclassing needlessly sacrifices static shape verification, `plot_model()`, and easy feature extraction.
- **Verification:** Run a forward pass with dummy inputs matching exact batch/dict structure, verify `model.trainable_weights` count matches expected layers, and confirm no layers are accidentally instantiated inside `call()`.

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Instantiating `layers.Dense(...)` inside `call()` instead of `__init__()` (creates fresh untrained weights on every forward pass!).
- [Anti-pattern] Using `Model` subclassing by habit (coming from PyTorch `nn.Module`) for a plain DAG and wondering why `plot_model()` shows a single opaque box.
- [Anti-pattern] Passing a Python list of 3 inputs to a subclassed model whose `call(self, inputs)` unpacks a dict (`inputs['title']`), or forgetting `super().__init__()`.

### Links
- [prerequisite] **deep-learning-python-3e/ch03**: Model subclassing builds directly on Chapter 3's custom `keras.Layer` mechanics (`__init__`, `build`, `call`, weight tracking).
- [related] **pragmatic-programmer/ch02**: Mixing Functional and subclassed components cleanly exemplifies orthogonality—each abstraction composes without dictating the implementation of its neighbors.

- **Search terms:** Model subclassing, CustomerTicketModel, Layer vs Model, what subclassed models don't support, opaque Python bytecode, mixing Functional and subclassed, nn.Module equivalent, plot_model not working

---

## §7.3 · Extending `fit()`: Custom Metrics, Callbacks (Paper Airplane → Autonomous Drone) & TensorBoard (pp. 247–258)

> **Plain idea:** You rarely need to abandon `model.fit()` just because you want custom monitoring, early stopping, checkpointing, or domain metrics. Keras lets you extend the built-in loop cleanly in three surgical ways: subclass `keras.metrics.Metric` for stateful custom metrics, attach built-in or custom `Callback` objects that turn `fit()` from a 'paper airplane' into an 'autonomous drone', and visualize runs in TensorBoard to tighten the Loop of Progress.

Standard Workflow Baseline (Sec. 7.3, p. 248, Listing 7.17): Chollet establishes a clean MNIST benchmark (`50,000` train / `10,000` validation / `10,000` test, `Dense(512, relu) -> Dropout(0.5) -> Dense(10, softmax)`, `adam`, `sparse_categorical_crossentropy`) run through `compile()` -> `fit()` -> `evaluate()` -> `predict()`. Before writing custom loops, customize `fit()` via custom metrics and callbacks.

Sec. 7.3.1 — Custom Metrics (`keras.metrics.Metric`, pp. 249–250, Listing 7.18): Unlike a stateless loss function, a metric accumulates running statistics across batches over an entire epoch (so batch averages don't drift when the final batch is smaller). Subclass `keras.metrics.Metric` and implement four methods: `__init__()` (allocate state variables via `self.add_weight(..., initializer='zeros')`, e.g., `mse_sum` and `total_samples`), `update_state(y_true, y_pred, sample_weight=None)` (update state via `.assign_add()` using backend-agnostic `keras.ops`—e.g., `ops.one_hot`, `ops.sum`, `ops.square`), `result()` (return `ops.sqrt(self.mse_sum / self.total_samples)`), and `reset_state()` (zero both variables via `.assign(0.0)` between epochs).

Sec. 7.3.2–7.3.3 — Built-in & Custom Callbacks (pp. 250–255, Listings 7.19–7.20, Fig. 7.5): Without callbacks, launching `model.fit()` is like throwing a paper airplane—you cannot steer it once airborne. Even the familiar **`fit()` progress bar is itself implemented as a callback** (p. 251)! Callbacks turn training into an autonomous drone that inspects its own state and acts dynamically: `EarlyStopping(monitor=..., patience=...)`, `ModelCheckpoint(filepath='...keras', monitor='val_loss', save_best_only=True)` (crucial prerequisite, Listing 7.19 callout #8, p. 252: any metric monitored by callbacks such as `'accuracy'` or `'val_accuracy'` **must be included in `model.compile(metrics=[...])`** and `validation_data` must be passed to `fit()` when monitoring validation metrics—otherwise Keras cannot track the metric and raises an error) (you can also save manually after training via `model.save("my_checkpoint_path.keras")` and reload via `keras.models.load_model("checkpoint_path.keras")`, p. 252), `LearningRateScheduler`, `ReduceLROnPlateau`, and `CSVLogger`. To build your own callback, subclass `keras.callbacks.Callback` and implement any of six lifecycle hooks: `on_train_begin(logs)`, `on_train_end(logs)`, `on_epoch_begin(epoch, logs)`, `on_epoch_end(epoch, logs)`, `on_batch_begin(batch, logs)`, and `on_batch_end(batch, logs)`, where `logs` is a dictionary containing information about the previous batch, epoch, or training run—such as training and validation metrics—and `on_epoch_*`/`on_batch_*` also receive the integer epoch or batch index as first argument (p. 253)—as in `LossHistory` (Listing 7.20, Fig. 7.5), which records per-batch losses across all `1,563` batches of MNIST epoch 0 and saves `plot_at_epoch_{epoch}.png` (`dpi=300`) at epoch end.

Sec. 7.3.4 — Monitoring with TensorBoard & The Loop of Progress (pp. 255–258, Figs. 7.6–7.7): Good research and engineering depend on shortening the Loop of Progress (Fig. 7.6): `Idea` --(Keras)--> `Experiment` --(GPUs/TPUs)--> `Results` --(TensorBoard)--> `Idea`. Attach `keras.callbacks.TensorBoard(log_dir='/full_path_to_your_log_dir')`, launch `tensorboard --logdir /full_path_to_your_log_dir` (or `%load_ext tensorboard` + `%tensorboard --logdir ...` in Colab), and inspect live smoothed/raw curves (Fig. 7.7 shows MNIST `epoch_accuracy` reaching `train 0.9815` vs. `validation 0.9808` at step 9 with `smoothing=0.6`), providing four core capabilities (p. 256): (1) visually monitoring metrics during training, (2) visualizing model architecture, (3) visualizing **histograms of activations and gradients**, and (4) **exploring embeddings in 3D**.

### Principle: Instrument `fit()` Before Replacing It
- **Rule:** Keep `model.fit()` as your default training engine for supervised tasks, extending it with stateful `keras.metrics.Metric` subclasses, `EarlyStopping` + `ModelCheckpoint` callbacks, and `TensorBoard` logging to shorten every iteration of the Loop of Progress.
- **Rationale:** Built-in `fit()` automatically handles shuffling, batching, validation splits, backend graph compilation, metric resets, and distributed execution—writing a custom loop merely to log a metric or save checkpoints duplicates fragile plumbing.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet walks through standard MNIST `compile/fit/evaluate/predict` (Listing 7.17), custom `RootMeanSquaredError` metric with `add_weight`/`update_state`/`result`/`reset_state` (Listing 7.18), built-in callbacks `EarlyStopping` + `ModelCheckpoint` (Listing 7.19, `.keras` file format), custom `LossHistory` callback with 6 hooks (Listing 7.20, Fig. 7.5), the Loop of Progress (Fig. 7.6), and TensorBoard monitoring (Fig. 7.7, pp. 247–258).

**What we infer:**
- MEAP V03 erratum (Listing 7.19, p. 252, verified from PDF p. 257): The code prints `EarlyStopping(monitor='accuracy', patience=1)` while callout comment #3 says 'Monitors the model's validation accuracy'—in real training you almost always want `monitor='val_accuracy'` (or `monitor='val_loss'`) paired with `validation_data=...`! Also note that `patience=1` stops after 2 consecutive epochs without improvement (1 epoch past the best).

*Worked example combines Listings 7.18–7.20 with the MEAP `val_accuracy` fix clearly noted (verified from PDF pp. 254–259).*

### Worked Example (Created): Custom Stateful RMSE Metric + Production Callback Stack (`EarlyStopping`, `ModelCheckpoint`, `TensorBoard`)
- **Scenario:** Tracking exact epoch-level RMSE across multi-class probability predictions while auto-saving only the best validation checkpoint and streaming curves to TensorBoard.
- **Implementation:** Subclass `keras.metrics.Metric` using backend-agnostic `keras.ops`, then pass `[EarlyStopping, ModelCheckpoint, TensorBoard]` to `model.fit()`.

```text
import keras
from keras import ops

# Listing 7.18: Stateful backend-agnostic custom metric
class RootMeanSquaredError(keras.metrics.Metric):
    def __init__(self, name="rmse", **kwargs):
        super().__init__(name=name, **kwargs)
        self.mse_sum = self.add_weight(name="mse_sum", initializer="zeros")
        self.total_samples = self.add_weight(name="total_samples", initializer="zeros")

    def update_state(self, y_true, y_pred, sample_weight=None):
        y_true = ops.one_hot(y_true, num_classes=ops.shape(y_pred)[1])
        mse = ops.sum(ops.square(y_true - y_pred))
        self.mse_sum.assign_add(mse)
        num_samples = ops.shape(y_pred)[0]
        self.total_samples.assign_add(num_samples)

    def result(self):
        return ops.sqrt(self.mse_sum / self.total_samples)

    def reset_state(self):
        self.mse_sum.assign(0.0)
        self.total_samples.assign(0.0)

# Listing 7.19 (with val_accuracy fix noted) + Sec 7.3.4 TensorBoard
callbacks = [
    keras.callbacks.EarlyStopping(monitor="val_accuracy", patience=2),
    keras.callbacks.ModelCheckpoint(
        filepath="best_model.keras", monitor="val_loss", save_best_only=True
    ),
    keras.callbacks.TensorBoard(log_dir="./tb_logs"),
]
```

- **Outcome:** Computes exact epoch RMSE across uneven batch sizes, saves only the best `.keras` checkpoint on disk, halts wasted epochs automatically, and renders live curves in TensorBoard.

### How to Apply
1. For custom metrics, accumulate numerator and denominator separately via `self.add_weight()` instead of averaging batch means.
2. Always implement `reset_state()` on custom metrics so epoch 2 does not contaminate itself with epoch 1 totals.
3. Pair `EarlyStopping` with `ModelCheckpoint(save_best_only=True)` and always pass `validation_data=...` when monitoring `val_*` metrics.
4. Use the modern `.keras` archive extension for checkpoints and reload via `keras.models.load_model()`.
5. Attach `keras.callbacks.TensorBoard(log_dir=...)` with a unique per-run subdirectory so you can overlay experiments side by side.
- **Where to use:** Every supervised training run longer than a quick sanity check—callbacks and TensorBoard turn blind overnight runs into safe, auditable, interruptible experiments.
- **When NOT to use:** Do not put heavy synchronous I/O (like saving PNGs every batch!) inside `on_batch_end()`—accumulate light scalars per batch and plot or write files in `on_epoch_end()`.
- **Verification:** Verify `reset_state()` zeros metric weights between epochs, confirm `best_model.keras` reloads cleanly with `keras.models.load_model()`, and confirm TensorBoard displays both `train` and `validation` scalar series.

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Monitoring `'val_loss'` in `EarlyStopping` or `ModelCheckpoint` without passing `validation_data` to `fit()` (callback silently warns and never fires).
- [Anti-pattern] Forgetting `reset_state()` on a custom `keras.metrics.Metric`, producing a cumulative multi-epoch average instead of per-epoch readings.
- [Anti-pattern] Setting `EarlyStopping(monitor='accuracy')` instead of `'val_accuracy'`—training accuracy keeps rising while the model overfits, so stopping never triggers when needed.
- [Anti-pattern] Writing all runs into the exact same TensorBoard `log_dir` without timestamped subdirectories, tangling curves from different experiments.

### Links
- [related] **deep-learning-python-3e/ch05**: EarlyStopping and ModelCheckpoint automate Chapter 5's validation-guided stopping point right before overfitting degrades generalization.
- [related] **ai-engineering/ch03**: Chollet's Loop of Progress (Idea -> Experiment -> Results via TensorBoard) is the deep-learning counterpart to Chip Huyen's evaluation-driven iteration loop.

- **Search terms:** custom metric, RootMeanSquaredError, add_weight, update_state, reset_state, Callbacks, EarlyStopping, ModelCheckpoint, LossHistory, TensorBoard, Loop of Progress, paper airplane autonomous drone, save_best_only

---

## §7.4.1–7.4.3 · Low-Level Training Loops & Metrics Across TensorFlow, PyTorch, and JAX (pp. 258–269)

> **Plain idea:** When your algorithm is no longer standard supervised learning—such as GANs, diffusion, self-supervised learning, or reinforcement learning—you need to write your own training step. Because automatic differentiation is backend-specific, Keras 3 gives you clean, explicit patterns for TensorFlow (`GradientTape`), PyTorch (`loss.backward()` + `torch.no_grad()` + `zero_grad()`), and JAX (pure stateless `model.stateless_call`, `jax.value_and_grad`, `optimizer.stateless_apply`, and stateless metrics).

Sec. 7.4.1 — Training vs. Inference & Trainable vs. Non-Trainable Weights (pp. 259–260): Two critical subtleties distinguish a forward pass during training from inference. First, pass `training=True` during gradient steps (`model(inputs, training=True)`) so layers like `Dropout` behave stochastically, and `training=False` during evaluation/inference (`model(inputs, training=False)`). Second, distinguish `model.trainable_weights` (updated by backprop—Dense kernels/biases, Conv filters) from `model.non_trainable_weights` (updated during the forward pass, NOT by gradient descent—e.g., `BatchNormalization`'s moving mean and variance, which Chollet notes is the ONLY built-in Keras layer with non-trainable weights!). Always compute gradients with respect to `model.trainable_weights` only.

Sec. 7.4.2 — Backend-Specific `train_step` Mechanics (pp. 260–268):
• TensorFlow (pp. 260–261): Open `with tf.GradientTape() as tape:`, run `predictions = model(inputs, training=True)`, compute `loss = loss_fn(targets, predictions)`, get `gradients = tape.gradient(loss, model.trainable_weights)`, and update via `optimizer.apply(gradients, model.trainable_weights)`.
• PyTorch (pp. 261–263): On the PyTorch backend, **all Keras layers and models inherit from `torch.nn.Module`** and expose the native `Module` API (so the model, trainable weights, and loss tensor interact natively via `loss.backward()`, `weight.value.grad`, and `model.zero_grad()`). Run `predictions = model(inputs, training=True)` and `loss = loss_fn(targets, predictions)`, call `model.zero_grad()`, call `loss.backward()` to populate `.value.grad` on each Keras variable, extract `gradients = [v.value.grad for v in model.trainable_weights]`, and wrap `with torch.no_grad(): optimizer.apply(gradients, model.trainable_weights)` so PyTorch autograd does not record the optimizer update itself!
• JAX (pp. 263–268): Because JAX transforms require pure functions with zero side-effect mutation, initialize `optimizer.build(model.trainable_variables)` up front, then write a pure `compute_loss_and_updates(trainable_variables, non_trainable_variables, inputs, targets)` calling `predictions, non_trainable_variables = model.stateless_call(trainable_variables, non_trainable_variables, inputs, training=True)` and returning `(loss, non_trainable_variables)`. Differentiate via `grad_fn = jax.value_and_grad(compute_loss_and_updates, has_aux=True)` (differentiates w.r.t. arg 0 = `trainable_variables` while passing updated `non_trainable_variables` as auxiliary output), update weights purely with `trainable_variables, optimizer_variables = optimizer.stateless_apply(optimizer_variables, grads, trainable_variables)`—this is needed because unlike plain `keras.optimizers.SGD`, every other Keras optimizer (such as Adam) maintains **auxiliary variables (especially momentum state)** updated at every step to speed up training, which in JAX must be passed into and returned from a stateless function (p. 266), and thread `state = (trainable_variables, non_trainable_variables, optimizer_variables)` across steps before assigning final variables back into `model` (`variable.assign(value)`) if needed.

Sec. 7.4.3 — Low-Level Usage of Metrics (pp. 268–269): In TF and PyTorch, drive any Keras metric manually via `metric.update_state(targets, predictions)`, `metric.result()`, and `metric.reset_state()` between epochs, using `keras.metrics.Mean()` to track running scalar loss averages. In JAX pure functions, mutation is forbidden—use the parallel stateless metrics API: extract `metric_variables = metric.variables`, update via `metric_variables = metric.stateless_update_state(metric_variables, targets, predictions)`, query via `metric.stateless_result(metric_variables)`, and reset via `metric.stateless_reset_state()`.

### Principle: Differentiate Only Trainable State; Match Each Backend's State Model
- **Rule:** Always pass `training=True` in custom training steps, differentiate strictly with respect to `trainable_weights`, and follow each backend's exact autograd contract (TF tape, PyTorch `zero_grad` + `no_grad`, JAX pure stateless state-threading).
- **Rationale:** Omitting `training=True` disables Dropout silently; differentiating `non_trainable_weights` corrupts BatchNorm statistics; forgetting `torch.no_grad()` leaks memory into the autograd graph; mutating variables inside `jax.jit` throws tracer errors.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet explains `training=True/False` and `trainable_weights` vs. `non_trainable_weights` (`BatchNormalization` as the only built-in Keras layer with non-trainable weights, Sec. 7.4.1), implements standalone `train_step` functions for TensorFlow, PyTorch, and JAX (`stateless_call`, `jax.value_and_grad(..., has_aux=True)`, `optimizer.build()`, `optimizer.stateless_apply`, Sec. 7.4.2), and shows both stateful and JAX stateless low-level metrics (`Mean`, `stateless_update_state`, Sec. 7.4.3, pp. 258–269).

**What we infer:**
- MEAP V03 errata (verified directly from PDF pp. 268–270): (1) On p. 264 (PDF p. 269) the introductory snippet prints `model.stateless_call(inputs, trainable_weights, non_trainable_weights)` with reversed argument order, whereas p. 265 (PDF p. 270) shows the true Keras 3 signature `model.stateless_call(trainable_variables, non_trainable_variables, inputs, training=True)`. (2) Code snippets call `keras.config.set_backend(...)` before `import keras`—in real Python scripts, set `os.environ['KERAS_BACKEND'] = 'jax'` (or `'torch'` / `'tensorflow'`) BEFORE importing `keras`. (3) Sec. 7.4 (p. 258) references 'chapter 12' for generative learning (Chapter 17 in the 3rd Edition).

*Worked example synthesizes the exact three-backend low-level `train_step` patterns from Sec. 7.4.2 (using the verified p. 265 JAX signature).*

### Worked Example (Created): Side-by-Side Minimal Low-Level `train_step` in TensorFlow, PyTorch, and JAX (Sec. 7.4.2)
- **Scenario:** Implementing one gradient-descent step manually across Keras 3's three backends while respecting each engine's autograd and state semantics.
- **Implementation:** Show the exact core step for TF (`GradientTape`), PyTorch (`zero_grad` + `backward` + `torch.no_grad`), and JAX (`stateless_call` + `value_and_grad(has_aux=True)` + `stateless_apply`).

```text
# --- 1) TensorFlow backend ---
def tf_train_step(inputs, targets):
    with tf.GradientTape() as tape:
        preds = model(inputs, training=True)
        loss = loss_fn(targets, preds)
    grads = tape.gradient(loss, model.trainable_weights)
    optimizer.apply(grads, model.trainable_weights)
    return loss

# --- 2) PyTorch backend ---
def torch_train_step(inputs, targets):
    preds = model(inputs, training=True)
    loss = loss_fn(targets, preds)
    model.zero_grad()
    loss.backward()
    grads = [v.value.grad for v in model.trainable_weights]
    with torch.no_grad():
        optimizer.apply(grads, model.trainable_weights)
    return loss

# --- 3) JAX backend (pure, stateless — verified p. 265 signature) ---
optimizer.build(model.trainable_variables)
def compute_loss_and_updates(trainable_vars, non_trainable_vars, inputs, targets):
    preds, non_trainable_vars = model.stateless_call(
        trainable_vars, non_trainable_vars, inputs, training=True
    )
    return loss_fn(targets, preds), non_trainable_vars

grad_fn = jax.value_and_grad(compute_loss_and_updates, has_aux=True)

@jax.jit
def jax_train_step(state, inputs, targets):
    trainable_vars, non_trainable_vars, opt_vars = state
    (loss, non_trainable_vars), grads = grad_fn(
        trainable_vars, non_trainable_vars, inputs, targets
    )
    trainable_vars, opt_vars = optimizer.stateless_apply(opt_vars, grads, trainable_vars)
    return loss, (trainable_vars, non_trainable_vars, opt_vars)
```

- **Outcome:** All three loops execute identical gradient updates on the same Keras model architecture, exposing how each backend trades mutability for functional purity.

### How to Apply
1. Confirm your task genuinely cannot use standard `fit()` (e.g., GANs, RL, multi-optimizer or custom loss-graph loops).
2. Always pass `training=True` in training steps and `training=False` in evaluation steps.
3. Target only `model.trainable_weights` (never `model.weights`, which includes non-trainable BatchNorm stats).
4. In PyTorch, clear grads with `model.zero_grad()` and wrap `optimizer.apply()` inside `with torch.no_grad():`.
5. In JAX, call `optimizer.build(model.trainable_variables)` once, use `stateless_call` / `stateless_apply` / `stateless_update_state`, and return updated state tuples.
6. Reset metrics at the end of every epoch (`metric.reset_state()` or `metric.stateless_reset_state()`).
- **Where to use:** Generative models (VAEs, GANs, diffusion), self-supervised contrastive learning, reinforcement learning, gradient accumulation, or custom research optimizers.
- **When NOT to use:** Ordinary supervised classification or regression—stay with `fit()` (or override `Model.train_step()` in Sec. 7.4.4) to keep callbacks, batching, and JIT compilation free.
- **Verification:** Verify loss decreases monotonically over a tiny 1-batch overfit sanity test, `non_trainable_weights` update when `BatchNormalization` is present, and PyTorch GPU memory stays flat across iterations (confirming `torch.no_grad()`).

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Forgetting `with torch.no_grad():` around `optimizer.apply()` in PyTorch, causing autograd to track parameter updates and leak memory.
- [Anti-pattern] Passing `model.weights` instead of `model.trainable_weights` to `tape.gradient()` or `optimizer.apply()`.
- [Anti-pattern] Forgetting `optimizer.build(model.trainable_variables)` before inspecting `optimizer.variables` in JAX (variables are empty until built!).
- [Anti-pattern] Calling stateful `metric.update_state()` inside a `@jax.jit`-compiled function instead of `metric.stateless_update_state()`.

### Links
- [prerequisite] **deep-learning-python-3e/ch03**: Directly extends Chapter 3's introduction to `tf.GradientTape`, PyTorch autograd, and JAX `value_and_grad` into full Keras model training steps.
- [related] **deep-learning-python-3e/ch05**: Passing `training=False` during evaluation preserves the clean train/validation separation essential for honest generalization measurement in Chapter 5.

- **Search terms:** custom training loop, training=True, trainable_weights, non_trainable_weights, BatchNormalization, GradientTape, torch.no_grad, zero_grad, stateless_call, stateless_apply, jax.value_and_grad, has_aux, stateless_update_state, keras.metrics.Mean

---

## §7.4.4–7.5 · Best of Both Worlds: Overriding `Model.train_step()` with `fit()`, `compute_loss()` & `self.metrics` (pp. 269–281)

> **Plain idea:** Even when you need custom gradient math, you almost NEVER need to write the outer epoch/batch/callback loop from scratch. Override `train_step()` on a `keras.Model` subclass so `model.fit()` still gives you batching, callbacks, TensorBoard, validation, automatic JIT compilation (`@tf.function` / `@jax.jit`), `self.compute_loss()`, and `self.metrics` for free.

Sec. 7.4.4 — Overriding `Model.train_step()` (pp. 269–276, Listing 7.21): Writing an entire loop from scratch forfeits `fit()`'s callbacks, TensorBoard, data pipelines, and automatic compilation. Instead, subclass `keras.Model` (note: you can STILL build the architecture with the Functional API and wrap it as `CustomModel(inputs, outputs)`!) and override ONLY `train_step()`:
• TensorFlow & PyTorch signature: `def train_step(self, data):` unpacks `inputs, targets = data`, runs one gradient update, updates trackers, and returns a dict `{m.name: m.result() for m in self.metrics}`. Define `@property def metrics(self): return [self.loss_tracker]` if managing manual trackers so `fit()` calls `.reset_state()` automatically at the start of every epoch. Better yet, `fit()` compiles TF `train_step` automatically—no manual `@tf.function` required!
• JAX signature: `def train_step(self, state, data):` unpacks the 4-tuple `state = (trainable_variables, non_trainable_variables, optimizer_variables, metrics_variables)`, calls `jax.value_and_grad(self.compute_loss_and_updates, has_aux=True)`, updates weights via `self.optimizer.stateless_apply(...)`, and returns `(logs, (trainable_variables, non_trainable_variables, optimizer_variables, metrics_variables))`. Keras automatically `@jax.jit`-compiles `train_step()`!

Sec. 7.4.5 — Wiring `compile()`'s Loss & Metrics into Custom `train_step()` (pp. 276–281): Hardcoding `loss_fn` and `loss_tracker` inside `CustomModel` prevents reusing the class with different `compile(loss=..., metrics=...)` arguments. Once `compile()` has been called, `CustomModel` automatically exposes two built-in helpers: (1) `self.compute_loss(y=targets, y_pred=predictions)`—which combines the loss passed to `compile()` PLUS any layer-level regularization losses (e.g., L2 `kernel_regularizer`) automatically; and (2) `self.metrics`—the full list of metrics passed to `compile()` PLUS a built-in metric named `'loss'` tracking the running mean loss. In TF and PyTorch, loop over `for metric in self.metrics:` calling `metric.update_state(loss)` if `metric.name == 'loss'` else `metric.update_state(targets, predictions)`. In JAX, slice `metrics_variables` by `len(metric.variables)` for each metric, run `metric.stateless_update_state(...)` and `metric.stateless_result(...)`, and pack `new_metrics_vars` back into the returned 4-tuple state.

Sec. 7.5 — Chapter 7 Summary (p. 281): (1) Model-building spectrum: Sequential -> Functional -> Model Subclassing (Functional + custom `Layer`s is the default sweet spot, and all paradigms interoperate); (2) Built-in `fit()` extends cleanly via custom `Metric` subclasses, built-in/custom `Callback`s, and TensorBoard; (3) When custom training logic is needed, overriding `Model.train_step()` combines custom backend autograd with the full power of `fit()`.

### Principle: Customize the Step, Keep the Engine
- **Rule:** Override `Model.train_step()` on a Functional-constructed `CustomModel(inputs, outputs)` subclass and delegate loss/metrics to `self.compute_loss()` and `self.metrics` instead of writing a bare outer epoch loop.
- **Rationale:** Overriding only `train_step()` preserves automatic backend JIT compilation, `EarlyStopping`/`ModelCheckpoint`/`TensorBoard` callbacks, regularization losses via `self.compute_loss()`, and automatic per-epoch metric resets while unlocking full freedom over gradient computation.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet demonstrates overriding `CustomModel.train_step()` for TF (Listing 7.21, pp. 270–272), PyTorch (pp. 272–274), and JAX (pp. 274–276), explains automatic JIT compilation and `@property def metrics`, upgrades all three backends to `self.compute_loss()` and `self.metrics` in Sec. 7.4.5 (pp. 276–281), and closes with the Chapter 7 summary (Sec. 7.5, p. 281).

**What we infer:**
- MEAP V03 errata (verified directly from PDF pp. 276–285): (1) In TF Listing 7.21 (p. 271) and Sec. 7.4.5 TF (p. 277), the snippet references global `model.trainable_weights` inside `CustomModel.train_step(self, data)`—always write `self.trainable_weights` so it works cleanly inside any instance! (2) In PyTorch `CustomModel.train_step` (pp. 273 & 278), the snippet omits `self.zero_grad()` before `loss.backward()`—always call `self.zero_grad()` before `loss.backward()` in PyTorch `train_step()` so gradients do not accumulate across batches! (3) Note that `CustomModel(inputs, outputs)` shows you can combine Functional API topology with a custom `train_step()` without giving up `plot_model()` or `summary()`.

*Worked example reflects Sec. 7.4.5 (TF + JAX patterns) with the `self.trainable_weights` fix applied (verified from PDF pp. 281–285).*

### Worked Example (Created): Functional Topology + Custom `train_step()` with `self.compute_loss()` and `self.metrics` (Sec. 7.4.5)
- **Scenario:** Keeping Functional API graph introspection AND `fit()` callbacks/metrics while taking full control of the gradient step in TensorFlow or JAX.
- **Implementation:** Subclass `keras.Model`, override `train_step()` using `self.compute_loss()` and `self.metrics`, and instantiate `CustomModel(inputs, outputs)` from Functional tensors.

```text
import keras
from keras import layers

# TensorFlow version (Sec. 7.4.5, using self.trainable_weights)
class CustomTFModel(keras.Model):
    def train_step(self, data):
        inputs, targets = data
        with tf.GradientTape() as tape:
            predictions = self(inputs, training=True)
            loss = self.compute_loss(y=targets, y_pred=predictions)  # includes layer reg losses
        gradients = tape.gradient(loss, self.trainable_weights)
        self.optimizer.apply(gradients, self.trainable_weights)
        for metric in self.metrics:
            if metric.name == "loss":
                metric.update_state(loss)
            else:
                metric.update_state(targets, predictions)
        return {m.name: m.result() for m in self.metrics}

# JAX version (Sec. 7.4.5, pure 4-tuple state threading)
class CustomJAXModel(keras.Model):
    def compute_loss_and_updates(self, trainable_vars, non_trainable_vars, inputs, targets, training=False):
        preds, non_trainable_vars = self.stateless_call(
            trainable_vars, non_trainable_vars, inputs, training=training
        )
        loss = self.compute_loss(y=targets, y_pred=preds)
        return loss, (preds, non_trainable_vars)

    def train_step(self, state, data):
        trainable_vars, non_trainable_vars, opt_vars, metrics_vars = state
        inputs, targets = data
        grad_fn = jax.value_and_grad(self.compute_loss_and_updates, has_aux=True)
        (loss, (preds, non_trainable_vars)), grads = grad_fn(
            trainable_vars, non_trainable_vars, inputs, targets, training=True
        )
        trainable_vars, opt_vars = self.optimizer.stateless_apply(opt_vars, grads, trainable_vars)
        new_metrics_vars, logs = [], {}
        for metric in self.metrics:
            start = len(new_metrics_vars)
            m_vars = metrics_vars[start : start + len(metric.variables)]
            if metric.name == "loss":
                m_vars = metric.stateless_update_state(m_vars, loss)
            else:
                m_vars = metric.stateless_update_state(m_vars, targets, preds)
            logs[metric.name] = metric.stateless_result(m_vars)
            new_metrics_vars += m_vars
        return logs, (trainable_vars, non_trainable_vars, opt_vars, new_metrics_vars)
```

- **Outcome:** Instantiating `CustomTFModel(inputs, outputs)` or `CustomJAXModel(inputs, outputs)` preserves full Functional graph inspection, automatic JIT compilation, layer regularization losses, and all `fit()` callbacks.

### How to Apply
1. Build the architecture with the Functional API (`inputs -> ... -> outputs`) and pass `(inputs, outputs)` to your `CustomModel` subclass.
2. Call `self.compute_loss(y=targets, y_pred=predictions)` so `compile()` loss AND layer regularization losses are summed automatically.
3. Update every metric in `self.metrics`—passing `(loss)` when `metric.name == 'loss'` and `(targets, predictions)` otherwise.
4. In PyTorch `train_step()`, always call `self.zero_grad()` before `loss.backward()` and wrap `self.optimizer.apply()` in `with torch.no_grad():`.
5. In JAX `train_step(self, state, data)`, slice `metrics_variables` cleanly by `len(metric.variables)` and return `(logs, updated_4_tuple_state)`.
6. Skip manual `@tf.function` / `@jax.jit`—`fit()` compiles `train_step()` automatically (use `compile(..., run_eagerly=True)` temporarily only while debugging).
- **Where to use:** VAEs, GANs, contrastive/self-supervised losses, gradient clipping/accumulation, or custom multi-term objectives where you still want `fit()`'s callbacks, TensorBoard, validation, and data pipeline.
- **When NOT to use:** Multi-agent RL environments or irregular meta-learning schedules where the outer data-collection loop itself is not an epoch-over-batches `fit()` iteration.
- **Verification:** Confirm `model.fit(..., callbacks=[EarlyStopping(...), TensorBoard(...)], validation_data=...)` runs end to end, prints both `loss` and `compile()` metrics every epoch, and resets metric values cleanly between epochs.

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Forgetting to override `@property def metrics` when using manual `self.loss_tracker` (causes running averages to leak across epochs instead of resetting).
- [Anti-pattern] Calling `self.loss(targets, predictions)` directly instead of `self.compute_loss(y=targets, y_pred=predictions)`, silently dropping layer-level `kernel_regularizer` / `activity_regularizer` losses!
- [Anti-pattern] Copying the MEAP PyTorch `CustomModel.train_step` without `self.zero_grad()` (accumulates gradients across every batch) or copying `model.trainable_weights` instead of `self.trainable_weights`.
- [Anti-pattern] Returning the wrong tuple order in JAX `train_step()` (must be `(trainable_variables, non_trainable_variables, optimizer_variables, metrics_variables)`).

### Links
- [related] **deep-learning-python-3e/ch05**: Using `self.compute_loss()` ensures Chapter 5's L1/L2 weight regularization losses attached to layers are never accidentally dropped inside a custom `train_step()`.
- [related] **legacy-code/ch04**: Overriding a single well-defined seam (`Model.train_step`) while keeping the surrounding `fit()` harness intact mirrors Michael Feathers' seam-based extension principle.

- **Search terms:** CustomModel, train_step, self.compute_loss, self.metrics, property def metrics, regularization losses, JAX 4-tuple state, run_eagerly, custom fit, zero_grad bug

---

## All 7 Inspected Figures (Original Redraws)

### Fig. 7.1 (p. 231, PDF 236) — Progressive Disclosure of Complexity for Model Building
- **What it shows:** A four-stage spectrum from Sequential + built-in layers (novices) through Functional API + built-in layers and Functional + custom components (engineers) to full Model Subclassing (researchers).
- **How to read:** Read left-to-right as increasing flexibility and lower abstraction: move right only when your problem requires capabilities unavailable to the left.
- **Key insight:** Keras does not force you to choose between ease of use and power—every stage shares the same Layer/Model foundation and interoperates seamlessly.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-7-01.svg

```text
[Stage 1: Sequential + built-in] -> [Stage 2: Functional + built-in] -> [Stage 3: Functional + custom] -> [Stage 4: Subclassing]
  <-- Higher abstraction, fewer bugs                                              Total research flexibility -->
```

### Fig. 7.2 (p. 240, PDF 245) — Basic Topology Plot via plot_model(model)
- **What it shows:** Default Graphviz connectivity diagram of the 3-input, 2-output ticket classifier showing layer class names (3x InputLayer -> Concatenate -> Dense -> 2x Dense).
- **How to read:** Follow top-to-bottom arrows from the three input nodes converging into Concatenate, through the shared Dense representation, and branching to two Dense output heads.
- **Key insight:** Functional models are explicit graph structures that can be visually audited before writing a single line of training code.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-7-02.svg

```text
[InputLayer]  [InputLayer]  [InputLayer]
      \            |            /
       -----> [Concatenate] <---
                   |
                [Dense]
               /       \
           [Dense]   [Dense]
```

### Fig. 7.3 (p. 241, PDF 246) — Annotated Functional Graph with Shapes & Layer Names
- **What it shows:** plot_model(model, show_shapes=True, show_layer_names=True) revealing exact layer names and shapes: title (None, 10000), text_body (None, 10000), tags (None, 100) -> concatenate (None, 20100) -> dense_10 (None, 64) -> priority (None, 1) & department (None, 4).
- **How to read:** Inspect the first dimension None (variable batch size) and confirm the feature widths sum cleanly at Concatenate (10000 + 10000 + 100 = 20100) before narrowing to 64 and splitting to 1 and 4.
- **Key insight:** Enabling show_shapes=True and show_layer_names=True turns plot_model() into a static shape debugger for complex multi-modal DAGs.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-7-03.svg

```text
title (None,10000)   text_body (None,10000)   tags (None,100)
         \                     |                    /
          ----------> concatenate (None,20100) <----
                               |
                       dense_10 (None,64)
                         /            \
            priority (None,1)      department (None,4)
```

### Fig. 7.4 (p. 243, PDF 248) — Feature Extraction: Reusing Intermediate Layer dense_10
- **What it shows:** The extended 3-output Functional model reusing model.layers[4].output (dense_10, shape (None, 64)) to attach a brand-new 3-class difficulty head (quick, medium, difficult) alongside priority and department.
- **How to read:** Trace the amber dashed branch emerging from dense_10 to the new difficulty (None, 3) head while all upstream layers and existing heads remain intact.
- **Key insight:** Functional graph accessibility enables zero-boilerplate feature extraction and multi-task model extension—a capability unavailable in opaque Model subclasses.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-7-04.svg

```text
title, text_body, tags -> concatenate (20100) -> dense_10 [model.layers[4].output] (64)
                                                 /          |               \
                                        priority (1)  department (4)  difficulty (3) [NEW]
```

### Fig. 7.5 (p. 255, PDF 260) — Custom LossHistory Callback: Per-Batch Loss (Epoch 0)
- **What it shows:** Line plot generated by LossHistory.on_epoch_end() showing noisy per-batch training loss across all 1,563 batches of MNIST epoch 0, plunging from ~2.3 to ~0.45 in the first 200 batches and fluctuating around ~0.28–0.35.
- **How to read:** X-axis tracks batch index (0..1563 for 50,000 samples / batch_size 32); Y-axis tracks mini-batch cross-entropy loss. The jagged oscillation is normal stochastic mini-batch variance.
- **Key insight:** Sub-epoch batch-level curves reveal early convergence speed and instability that single-number epoch averages completely hide.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-7-05.svg

```text
Loss
2.3 |*
1.5 | *
0.5 |   **~~~~~~~
0.3 |        ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    +---------------------------------------------> Batch (0 .. 1563)
```

### Fig. 7.6 (p. 256, PDF 261) — The Loop of Progress in Deep Learning
- **What it shows:** A three-node cycle connecting IDEA -> EXPERIMENT (accelerated by deep-learning frameworks like Keras) -> RESULTS (accelerated by GPUs/TPUs) -> IDEA (accelerated by visualization frameworks like TensorBoard).
- **How to read:** Follow clockwise around the loop: every tool in the ML stack exists to compress latency along one of the three edges.
- **Key insight:** Progress in deep learning is bottlenecked by iteration speed around the full loop—fast GPUs are wasted if slow code or poor visualization stalls the other two edges.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-7-06.svg

```text
                  [ IDEA ]
          TensorBoard ^  \ Keras
                      |   v
            [ RESULTS ] <- [ EXPERIMENT ]
                     GPUs / TPUs
```

### Fig. 7.7 (p. 258, PDF 263) — TensorBoard Dashboard: Training & Validation Accuracy
- **What it shows:** TensorBoard scalar view of MNIST epoch_accuracy across 10 epochs (steps 0–9) showing smoothed (0.6) and raw translucent curves converging closely: train 0.9815 vs. validation 0.9808.
- **How to read:** Compare the solid smoothed lines for trend and faded background lines for raw per-epoch noise; narrow train–validation separation signals healthy generalization.
- **Key insight:** Live browser-based dashboards let you catch divergence, compare runs, and decide when to stop or tune hyperparameters mid-training.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-7-07.svg

```text
epoch_accuracy (smoothing 0.6)
0.98 |                  === train 0.9815 / val 0.9808
0.96 |    ___---===----
0.90 |*---
     +---------------------------------> Step (0..9)
```
