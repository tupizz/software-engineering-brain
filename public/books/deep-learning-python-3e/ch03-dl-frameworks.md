# DLWP3 Chapter 3: Introduction to deep learning frameworks: TensorFlow, PyTorch, JAX, and Keras

- **Book:** Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)
- **Edition:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Pages:** pp. 78–127 (PDF 83–132)
- **URL:** https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch03-dl-frameworks
- **Verification:** 10/10 (2026-12-31) · Ledger 67/97 extracted

> **Plain-language summary:** We live in a permanent multi-framework world where TensorFlow, PyTorch, and JAX embody three distinct engineering philosophies (graph-and-platform, eager-object-oriented, and stateless-functional XLA). Learning the core primitives of all three—and writing models in backend-agnostic Keras 3—gives engineers both low-level fluency and long-term portability across frameworks and hardware.

## §3.1–3.2 · History of Deep Learning Frameworks and How They Relate (pp. 79–81)

> **Plain idea:** All modern deep learning frameworks solve the exact same three infrastructure problems—automatic differentiation, GPU/TPU execution, and multi-device distribution—while Keras sits above them as the prefabricated high-level API that turns raw tensor engines into clean neural network workflows.

Deep learning stacks naturally split into two strata: (a) a differentiable array runtime managing device memory, kernel fusion, and reverse-mode autodiff, and (b) a neural architecture abstraction managing stateful layers, parameter tracking, optimization schedules, and metrics. Coupling your domain model directly to one engine's quirks locks you out of faster compilers (e.g., JAX/XLA on TPUs) or mature serving stacks (e.g., TFLite/TF-Serving).

Every modern deep learning framework combines three essential capabilities: (1) automatic differentiation (gradients for arbitrary differentiable functions, first published by Wengert in 1964, CACM Vol. 7 No. 8), (2) tensor execution on CPUs, GPUs, and specialized accelerators, and (3) distributed execution across multiple GPUs or machines. Until the late 2000s, engineers coded gradients by hand in C++ and GPU programming was impractical; Python's scientific rise and NVIDIA's 2006 CUDA release changed that. Theano (~2009) became the conceptual ancestor combining autodiff and GPU execution, gaining traction in 2013–2014 alongside Torch 7 (Lua) and Caffe (C++) after ImageNet 2012. Keras launched in March 2015 on top of Theano—making it the oldest of today's big four. Google released TensorFlow in late 2015 adding large-scale distribution (by mid-2016 over half of TF users used it through Keras). Meta launched PyTorch about a year later drawing from Chainer (2015) and Maclaurin et al.'s CPU-only NumPy-Autograd (2014). Google later introduced TPUs, the XLA compiler, and JAX (by Matthew Johnson, a NumPy-Autograd co-author). Chollet makes three predictions: (1) Python has won for at least 15 years; (2) we are in a multi-framework world where new entrants like Apple MLX may rise, making Keras's backend portability a major future-proofing advantage; and (3) new chips (e.g., AMD GPUs) will integrate into existing frameworks rather than disrupting workflows. In Sec. 3.2, Chollet contrasts low-level frameworks (TF, PyTorch, JAX = raw building materials: tensors, variables, tensor ops, backprop) with high-level Keras (= prefabricated housebuilding kit: layers, models, losses, optimizers, metrics, training loops). PyTorch is an intermediate case because it ships its own layers and optimizers, though when paired with Keras you use only its low-level tensor engine. Keras is not standalone—it requires a backend (TensorFlow, PyTorch, JAX, or NumPy for inference-only since NumPy lacks gradients).

### Principle: Framework Separation of Concerns
- **Rule:** Separate high-level model composition (layers, losses, training loops) from low-level tensor execution and autodiff so hardware and runtime changes never force a full model rewrite.
- **Rationale:** Deep learning stacks naturally split into two strata: (a) a differentiable array runtime managing device memory, kernel fusion, and reverse-mode autodiff, and (b) a neural architecture abstraction managing stateful layers, parameter tracking, optimization schedules, and metrics. Coupling your domain model directly to one engine's quirks locks you out of faster compilers (e.g., JAX/XLA on TPUs) or mature serving stacks (e.g., TFLite/TF-Serving).

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Every modern deep learning framework combines three essential capabilities: (1) automatic differentiation (gradients for arbitrary differentiable functions, first published by Wengert in 1964, CACM Vol. 7 No. 8), (2) tensor execution on CPUs, GPUs, and specialized accelerators, and (3) distributed execution across multiple GPUs or machines.
- Until the late 2000s, engineers coded gradients by hand in C++ and GPU programming was impractical; Python's scientific rise and NVIDIA's 2006 CUDA release changed that.
- Theano (~2009) became the conceptual ancestor combining autodiff and GPU execution, gaining traction in 2013–2014 alongside Torch 7 (Lua) and Caffe (C++) after ImageNet 2012.
- Keras launched in March 2015 on top of Theano—making it the oldest of today's big four.
- Google released TensorFlow in late 2015 adding large-scale distribution (by mid-2016 over half of TF users used it through Keras).

**What we infer:**
- Architectural separation between model authoring API (Keras) and execution/autodiff runtime (TF/PyTorch/JAX) is classic dependency inversion from software architecture: you protect years of domain model code from vendor or compiler churn.

*[Created example] A startup trains a tabular + image classifier locally on Mac/CUDA using PyTorch for easy step-by-step debugging, switches `KERAS_BACKEND=jax` for a 2.5x speedup on cloud TPU v5e pods, and exports the exact same trained weights to TensorFlow SavedModel/TFLite for on-device mobile inference—without rewriting a single layer.*

### Worked Example (Created): Worked Walkthrough — §3.1–3.2
- **Scenario:** Choosing the right layer for a task: when prototyping a custom loss or debugging gradients, drop down to the low-level engine (`tf.GradientTape`, `tensor.backward()`, or `jax.value_and_grad`); when building a standard vision or text pipeline meant to run on PyTorch during debugging and JAX on TPUs for training, author the model in Keras 3.
- **Implementation:** [Created example] A startup trains a tabular + image classifier locally on Mac/CUDA using PyTorch for easy step-by-step debugging, switches `KERAS_BACKEND=jax` for a 2.5x speedup on cloud TPU v5e pods, and exports the exact same trained weights to TensorFlow SavedModel/TFLite for on-device mobile inference—without rewriting a single layer.

```text
# Layer 1 (High-level authoring): Keras 3 -> Layers, Models, compile(), fit(), predict()
# Layer 2 (Low-level tensor engine): TensorFlow | PyTorch | JAX (+ NumPy inference-only)
# Layer 3 (Silicon): CPU | GPU | TPU
```

- **Outcome:** Verify that your architecture definition imports only `keras` and `keras.ops` (zero `tf.*`, `torch.*`, or `jnp.*` calls inside model layers) and executes a smoke forward/backward pass under at least two backends.

### How to Apply
1. 1. Audit your team's three needs: debugging ergonomics, training accelerator (GPU vs. TPU), and deployment target (server, mobile, browser).
2. 2. Default to Keras 3 for model architecture so your code stays backend-portable.
3. 3. Learn the low-level primitives of TF, PyTorch, and JAX so you can read research repos, write custom ops, and diagnose backend issues.
4. 4. Never pick the NumPy backend if training is required—reserve it strictly for lightweight CPU inference.
- **Where to use:** Every time a team initiates a new deep learning codebase or evaluates whether to standardize on one low-level framework vs. a multi-backend abstraction.
- **When NOT to use:** Do not add a multi-backend wrapper if your project depends exclusively on highly specialized single-framework internals (e.g., custom CUDA/Triton autograd extensions tightly bound to PyTorch C++ internals).
- **Verification:** Verify that your architecture definition imports only `keras` and `keras.ops` (zero `tf.*`, `torch.*`, or `jnp.*` calls inside model layers) and executes a smoke forward/backward pass under at least two backends.

### Trade-Offs & Common Mistakes
- **Portability vs. ecosystem specificity** Keras decouples your code from backend churn, whereas raw PyTorch/JAX gives immediate access to bleeding-edge framework-only libraries.
- **Abstraction ergonomics vs. low-level control** High-level APIs cut boilerplate dramatically, while low-level APIs expose every tensor allocation and gradient step.
- [Anti-pattern] Treating Keras as a competing low-level tensor engine rather than a high-level API layered over TF, PyTorch, or JAX.
- [Anti-pattern] Attempting to run model training with `KERAS_BACKEND=numpy`, which fails because NumPy lacks automatic differentiation.

### Links
- [extends] **deep-learning-python-3e/sec-3-6-keras-multi-backend**: Sec. 3.6 details the concrete backend switching mechanism (`KERAS_BACKEND` and `~/.keras/keras.json`) shown conceptually in Fig. 3.4.
- [related] **fundamentos-arq/architecture-characteristics**: Separating Keras from its tensor backend mirrors layered abstraction and modifiability trade-offs in Fundamentals of Software Architecture.

- **Search terms:** deep learning frameworks history, Wengert 1964 autodiff, Theano, CUDA 2006, Torch 7, Caffe, Chainer, NumPy-Autograd, XLA, MLX, Keras vs TensorFlow PyTorch JAX, prefabricated house metaphor, NumPy backend inference only, história frameworks deep learning, Wengert 1964 diferenciação automática, Theano, CUDA 2006, Keras vs TensorFlow PyTorch JAX, metáfora casa pré-fabricada, backend NumPy apenas inferência, mundo multiframework

---

## §3.3–3.3.1 · TensorFlow Core APIs: Tensors, Variables, GradientTape, and XLA Compilation (pp. 82–88)

> **Plain idea:** TensorFlow tensors are immutable constants, so trainable state lives in `tf.Variable` (mutated via `.assign()` / `.assign_add()`), gradients are recorded inside `tf.GradientTape()` scopes (including nested tapes for second-order derivatives), and hot paths are accelerated by `@tf.function` (graph mode) or `@tf.function(jit_compile=True)` (XLA).

Separating immutable `tf.Tensor` values from mutable `tf.Variable` handles enables TensorFlow's compiler to treat dataflow edges as pure SSA values while isolating side effects to explicit variable-assignment ops. Recording operations onto a scoped `GradientTape` avoids global memory retention, and XLA lowers the traced graph into fused GPU/TPU kernels that minimize high-bandwidth memory (HBM) round-trips.

TensorFlow (Google; initial release Nov 2015, v1 Feb 2017, v2 Oct 2019) is a full production platform—including TFX (workflows), TF-Serving (deployment), TF Optimization Toolkit (quantization/pruning), and TFLite/MediaPipe (mobile). Constant tensors are created with `tf.ones(shape=(2,1))`, `tf.zeros(shape=(2,1))`, and `tf.constant([1,2,3], dtype='float32')` (Listing 3.1), and random tensors via `tf.random.normal(shape=(3,1), mean=0., stddev=1.)` and `tf.random.uniform(shape=(3,1), minval=0., maxval=1.)` (Listing 3.2). Unlike NumPy arrays (Listing 3.3), TF tensors are NOT assignable: `x[0, 0] = 0.` raises `'EagerTensor object does not support item assignment'` (Listing 3.4). Modifiable model state therefore uses `tf.Variable(initial_value=...)` (Listing 3.5), updated via `.assign()` (Listing 3.6), slice `.assign()` (`v[0, 0].assign(3.)`, Listing 3.7), and efficient in-place `.assign_add()` / `.assign_sub()` (Listing 3.8). Math ops mirror NumPy (`tf.square`, `tf.sqrt`, `+`, `tf.matmul`, `tf.concat`, Listing 3.9; dense layer `tf.nn.relu(tf.matmul(inputs, W) + b)`). `tf.GradientTape()` records differentiable ops and retrieves `tape.gradient(result, input_var)` (Listing 3.10). Only trainable `tf.Variable` objects are watched automatically (to avoid the overhead of tracking everything); constant tensors require explicit `tape.watch(input_const)` (Listing 3.11). Nested tapes compute second-order gradients: for a falling apple `position = 4.9 * time ** 2`, an inner tape computes `speed` and an outer tape computes `acceleration = 9.8` (Listing 3.12). By default TF executes eagerly (great for debugging, slower at runtime). Wrapping a function in `@tf.function` lifts it out of Python into compiled 'graph mode', fusing ops like `matmul` + `relu` without materializing intermediate tensors; `@tf.function(jit_compile=True)` enables XLA (Accelerated Linear Algebra) for even faster steady-state execution at the cost of higher first-call compile time and harder debugging—always debug eagerly first.

### Principle: Eager Debug, XLA Compile
- **Rule:** Debug eagerly first, track non-variable inputs explicitly with `tape.watch()`, and apply `@tf.function(jit_compile=True)` only once tensor shapes and logic are verified.
- **Rationale:** Separating immutable `tf.Tensor` values from mutable `tf.Variable` handles enables TensorFlow's compiler to treat dataflow edges as pure SSA values while isolating side effects to explicit variable-assignment ops. Recording operations onto a scoped `GradientTape` avoids global memory retention, and XLA lowers the traced graph into fused GPU/TPU kernels that minimize high-bandwidth memory (HBM) round-trips.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- TensorFlow (Google; initial release Nov 2015, v1 Feb 2017, v2 Oct 2019) is a full production platform—including TFX (workflows), TF-Serving (deployment), TF Optimization Toolkit (quantization/pruning), and TFLite/MediaPipe (mobile).
- Constant tensors are created with `tf.ones(shape=(2,1))`, `tf.zeros(shape=(2,1))`, and `tf.constant([1,2,3], dtype='float32')` (Listing 3.1), and random tensors via `tf.random.normal(shape=(3,1), mean=0., stddev=1.)` and `tf.random.uniform(shape=(3,1), minval=0., maxval=1.)` (Listing 3.2).
- Unlike NumPy arrays (Listing 3.3), TF tensors are NOT assignable: `x[0, 0] = 0.` raises `'EagerTensor object does not support item assignment'` (Listing 3.4).
- Modifiable model state therefore uses `tf.Variable(initial_value=...)` (Listing 3.5), updated via `.assign()` (Listing 3.6), slice `.assign()` (`v[0, 0].assign(3.)`, Listing 3.7), and efficient in-place `.assign_add()` / `.assign_sub()` (Listing 3.8).
- Math ops mirror NumPy (`tf.square`, `tf.sqrt`, `+`, `tf.matmul`, `tf.concat`, Listing 3.9; dense layer `tf.nn.relu(tf.matmul(inputs, W) + b)`). `tf.GradientTape()` records differentiable ops and retrieves `tape.gradient(result, input_var)` (Listing 3.10).

**What we infer:**
- Listing 3.12 evaluates `acceleration` at `time = 0.` and still returns `9.8` because the second derivative of `4.9 * t^2` is constant (`9.8`), even though `speed` at `t=0` is `0.`.
- Also notice the book explicitly emphasizes that calling `tape.gradient` on an unwatched constant silently returns `None` rather than raising—a top debugging pitfall when computing input-space gradients (e.g., adversarial examples or saliency maps).

*[Created example] Computing an input-gradient saliency map for an image classifier: `x = tf.cast(img_batch, tf.float32)` is a `tf.Tensor` (not a `tf.Variable`). Calling `tape.watch(x)` before `logits = model(x)` lets `tape.gradient(logits[:, cls], x)` return the pixel sensitivity map instead of `None`; wrapping the inference-plus-gradient step in `@tf.function(jit_compile=True)` cuts per-image latency from 18 ms (eager) to 2.4 ms on GPU.*

### Worked Example (Created): Worked Walkthrough — §3.3–3.3.1
- **Scenario:** Listings 3.10–3.12: `input_const = tf.constant(3.)` inside `with tf.GradientTape() as tape: tape.watch(input_const); result = tf.square(input_const)` yields `tape.gradient(result, input_const) == 6.0`. Nesting `outer_tape` around `inner_tape` on `position = 4.9 * time ** 2` yields `speed = 0.0` (at `t=0`) and `acceleration = 9.8`.
- **Implementation:** [Created example] Computing an input-gradient saliency map for an image classifier: `x = tf.cast(img_batch, tf.float32)` is a `tf.Tensor` (not a `tf.Variable`). Calling `tape.watch(x)` before `logits = model(x)` lets `tape.gradient(logits[:, cls], x)` return the pixel sensitivity map instead of `None`; wrapping the inference-plus-gradient step in `@tf.function(jit_compile=True)` cuts per-image latency from 18 ms (eager) to 2.4 ms on GPU.

```text
time = tf.Variable(0.)
with tf.GradientTape() as outer_tape:
    with tf.GradientTape() as inner_tape:
        position = 4.9 * time ** 2
    speed = inner_tape.gradient(position, time)
acceleration = outer_tape.gradient(speed, time)  # 9.8

@tf.function(jit_compile=True)
def dense(inputs, W, b):
    return tf.nn.relu(tf.matmul(inputs, W) + b)
```

- **Outcome:** Confirm `gradient is not None`, check that eager and `@tf.function(jit_compile=True)` outputs match within `1e-5`, and time step 2+ (not step 1 compilation warmup).

### How to Apply
1. 1. Store immutable inputs/constants as `tf.Tensor` and learnable weights as `tf.Variable`.
2. 2. Update variables only with `.assign()`, `.assign_add()`, or `.assign_sub()`—never `v = v - delta` inside a loop if you want to mutate the tracked Variable object.
3. 3. Compute forward ops inside `with tf.GradientTape() as tape:`, adding `tape.watch(t)` for any non-Variable target.
4. 4. Verify numerical outputs eagerly; then decorate the hot training step with `@tf.function` or `@tf.function(jit_compile=True)`.
- **Where to use:** When implementing custom TensorFlow training loops, physics/second-order gradient objectives, or production pipelines targeting TFLite, TF-Serving, or MediaPipe.
- **When NOT to use:** Do not wrap rapidly changing Python control flow or unverified debug print logic in `@tf.function(jit_compile=True)` before confirming eager correctness.
- **Verification:** Confirm `gradient is not None`, check that eager and `@tf.function(jit_compile=True)` outputs match within `1e-5`, and time step 2+ (not step 1 compilation warmup).

### Trade-Offs & Common Mistakes
- **Eager vs. compiled execution** Eager mode preserves line-by-line Python debugging, while graph/XLA compilation fuses ops for high throughput at the expense of tracing overhead and opaque tracebacks.
- **Selective watching vs. convenience** Watching only trainable variables saves huge memory, but requires remembering `tape.watch()` for constant tensors.
- [Anti-pattern] Trying Python item assignment (`x[0, 0] = 0.`) on a `tf.Tensor` instead of using a `tf.Variable`.
- [Anti-pattern] Forgetting `tape.watch(x)` when differentiating with respect to a constant tensor, getting a silent `None` gradient.

### Links
- [prerequisite] **deep-learning-python-3e/sec-2-13-2-training-step-fit-eval**: Builds directly on Chapter 2's first encounter with `tf.GradientTape` in the scratch MNIST training loop.
- [extends] **deep-learning-python-3e/sec-3-3-2-3-3-3-tensorflow-linear-classifier-tradeoffs**: Sec. 3.3.2 puts `tf.Variable`, `GradientTape`, and `@tf.function(jit_compile=True)` together in an end-to-end linear classifier.

- **Search terms:** tf.Variable, tf.GradientTape, tape.watch, nested GradientTape second order gradient, EagerTensor does not support item assignment, assign_add, assign_sub, @tf.function, jit_compile=True, XLA Accelerated Linear Algebra, graph mode, TFX, TFLite, TF-Serving, MediaPipe, tf.Variable, tf.GradientTape, tape.watch, fitas aninhadas segunda derivada, EagerTensor não aceita atribuição, assign_add, assign_sub, @tf.function, jit_compile=True, XLA, modo grafo, execução eager

---

## §3.3.2–3.3.3 · End-to-End Pure TensorFlow Linear Classifier and TensorFlow Trade-Offs (pp. 88–94)

> **Plain idea:** A complete linear classifier needs only two variables (`W`, `b`), an affine forward pass (`matmul(x, W) + b`), mean squared error, and 40 full-batch SGD steps at `lr = 0.1` to carve a straight dividing line `w1*x + w2*y + b = 0.5` between two 2D point clouds—illustrating TensorFlow's speed and production maturity alongside its sprawling API.

Solving `min_{W,b} (1/N) sum_i (y_i - (x_i W + b))^2` is a convex quadratic objective in `(W, b)`. With full-batch gradient descent, every step moves along the exact empirical gradient rather than a noisy mini-batch estimate, giving smooth monotonic convergence to the global minimum around loss `0.025` (the residual loss comes from overlapping Gaussian tails).

In Sec. 3.3.2 (a classic ML job interview filter), Chollet generates 1,000 samples per class from 2D multivariate normal distributions with shared oval covariance `cov=[[1, 0.5], [0.5, 1]]` and means `[0, 3]` (class 0) vs. `[3, 0]` (class 1) (Listing 3.13), stacks them into `inputs` of shape `(2000, 2)` `float32` (Listing 3.14), creates `targets` of shape `(2000, 1)` (Listing 3.15), and plots them (Listing 3.16, Fig. 3.1). The classifier initializes `W` uniformly with shape `(2, 1)` and `b` to zeros `(1,)` (Listing 3.17), computes `tf.matmul(inputs, W) + b` (Listing 3.18), and minimizes `tf.reduce_mean(tf.square(targets - predictions))` (Listing 3.19). Wrapped in `@tf.function(jit_compile=True)`, `training_step` computes `tape.gradient(loss, [W, b])` and applies `assign_sub(grad * learning_rate)` with `learning_rate = 0.1` (Listing 3.20). Because the dataset has only 2,000 points, full-batch training (40 steps, Listing 3.21) is used instead of mini-batches: each step is slower than a 128-sample batch, but each gradient averages all 2,000 samples so it is far cleaner, allowing a larger learning rate (`0.1`) and fewer steps; loss stabilizes around `0.025`. Thresholding `predictions[:, 0] > 0.5` recovers both clouds cleanly (Fig. 3.2). Algebraically, `w1*x + w2*y + b = 0.5` rearranges to the decision line `y = -W[0]/W[1] * x + (0.5 - b)/W[1]` (Fig. 3.3): a linear classifier simply learns a line (or hyperplane in higher dimensions). In Sec. 3.3.3, Chollet summarizes TensorFlow's unique strengths: (1) fast via graph mode & XLA (usually much faster than PyTorch/NumPy, though JAX is often even faster), (2) extraordinarily feature-complete (uniquely supporting string tensors, ragged tensors for variable-length sequences without padding, and the best-in-class `tf.data` preprocessing pipeline recommended even by JAX), and (3) the most mature production deployment ecosystem (especially mobile/browser). Its flaws: (1) a sprawling API with thousands of ops, (2) occasional NumPy inconsistencies, and (3) weaker Hugging Face support for the latest generative AI models.

### Principle: Hyperplane Geometry & Platform Trade-Offs
- **Rule:** A linear classifier learns a single separating hyperplane `w·x + b = threshold`; full-batch gradients have lower variance than mini-batches, supporting larger learning rates when datasets fit in memory.
- **Rationale:** Solving `min_{W,b} (1/N) sum_i (y_i - (x_i W + b))^2` is a convex quadratic objective in `(W, b)`. With full-batch gradient descent, every step moves along the exact empirical gradient rather than a noisy mini-batch estimate, giving smooth monotonic convergence to the global minimum around loss `0.025` (the residual loss comes from overlapping Gaussian tails).

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- In Sec. 3.3.2 (a classic ML job interview filter), Chollet generates 1,000 samples per class from 2D multivariate normal distributions with shared oval covariance `cov=[[1, 0.5], [0.5, 1]]` and means `[0, 3]` (class 0) vs. `[3, 0]` (class 1) (Listing 3.13), stacks them into `inputs` of shape `(2000, 2)` `float32` (Listing 3.14), creates `targets` of shape `(2000, 1)` (Listing 3.15), and plots them (Listing 3.16, Fig. 3.1).
- The classifier initializes `W` uniformly with shape `(2, 1)` and `b` to zeros `(1,)` (Listing 3.17), computes `tf.matmul(inputs, W) + b` (Listing 3.18), and minimizes `tf.reduce_mean(tf.square(targets - predictions))` (Listing 3.19).
- Wrapped in `@tf.function(jit_compile=True)`, `training_step` computes `tape.gradient(loss, [W, b])` and applies `assign_sub(grad * learning_rate)` with `learning_rate = 0.1` (Listing 3.20).
- Because the dataset has only 2,000 points, full-batch training (40 steps, Listing 3.21) is used instead of mini-batches: each step is slower than a 128-sample batch, but each gradient averages all 2,000 samples so it is far cleaner, allowing a larger learning rate (`0.1`) and fewer steps; loss stabilizes around `0.025`.
- Thresholding `predictions[:, 0] > 0.5` recovers both clouds cleanly (Fig. 3.2).

**What we infer:**
- Notice in Listing 3.20 (p. 91) that `mean_squared_error(predictions, targets)` reverses the parameter order from Listing 3.19's signature `(targets, predictions)`—which happens to work because `tf.square(a - b)` is symmetric!
- Also note that MSE is used here for pedagogical simplicity; real binary classifiers normally pair a sigmoid output with binary cross-entropy.

*[Created example] Even when training a model in JAX or PyTorch, a production team uses `tf.data.Dataset` on CPU workers (prefetch, parallel map, interleave) to stream sharded image-text pairs without GPU starvation, while keeping the model weights in Keras 3 with JAX backend.*

### Worked Example (Created): Worked Walkthrough — §3.3.2–3.3.3
- **Scenario:** Listings 3.13–3.21: Two 2D Gaussian blobs (`mean=[0,3]` and `[3,0]`, `cov=[[1,0.5],[0.5,1]]`) trained for 40 full-batch steps at `lr=0.1` converge to loss `~0.025`, yielding line `y = -W[0]/W[1]*x + (0.5 - b)/W[1]` that cleanly bisects the clouds (Figs. 3.1–3.3).
- **Implementation:** [Created example] Even when training a model in JAX or PyTorch, a production team uses `tf.data.Dataset` on CPU workers (prefetch, parallel map, interleave) to stream sharded image-text pairs without GPU starvation, while keeping the model weights in Keras 3 with JAX backend.

```text
@tf.function(jit_compile=True)
def training_step(inputs, targets, W, b):
    with tf.GradientTape() as tape:
        predictions = tf.matmul(inputs, W) + b
        loss = tf.reduce_mean(tf.square(targets - predictions))
    gW, gb = tape.gradient(loss, [W, b])
    W.assign_sub(gW * 0.1)
    b.assign_sub(gb * 0.1)
    return loss
# Decision boundary: y = -W[0]/W[1] * x + (0.5 - b)/W[1]
```

- **Outcome:** Verify loss drops monotonically from initial random weights to `~0.025` within 40 steps and inspect the plotted red decision line to confirm it passes cleanly through the gap between the two clouds.

### How to Apply
1. 1. Generate or load float32 input matrix `(N, D)` and target matrix `(N, 1)`.
2. 2. Initialize `W` (`(D, 1)`) randomly and `b` (`(1,)`) to zeros as `tf.Variable`.
3. 3. Compute forward pass + scalar loss inside `tf.GradientTape()`, extract gradients w.r.t. `[W, b]`, and apply `.assign_sub(grad * lr)`.
4. 4. Plot predictions and the algebraic decision boundary to verify linear separability before adding hidden layers.
- **Where to use:** Choose TensorFlow when you need `tf.data`, string/ragged tensors, or battle-tested mobile (TFLite/MediaPipe), browser, or TF-Serving deployment pipelines.
- **When NOT to use:** Avoid pure TensorFlow when your primary workflow depends on fine-tuning freshly released Hugging Face generative models that only ship PyTorch checkpoints.
- **Verification:** Verify loss drops monotonically from initial random weights to `~0.025` within 40 steps and inspect the plotted red decision line to confirm it passes cleanly through the gap between the two clouds.

### Trade-Offs & Common Mistakes
- **Full-batch vs. mini-batch** Full-batch gives exact low-variance gradients and tolerates higher learning rates (`0.1`), but cannot scale to datasets that exceed accelerator memory.
- **Feature completeness vs. API simplicity** TensorFlow covers nearly every data type and deployment target, at the cost of a massive, occasionally NumPy-inconsistent API surface.
- [Anti-pattern] Leaving raw `float64` NumPy arrays uncast into `float32`, causing dtype mismatch errors in `tf.matmul`.
- [Anti-pattern] Assuming a linear classifier can separate concentric or XOR-like clouds that are not linearly separable.

### Links
- [opposes] **deep-learning-python-3e/sec-3-4-2-3-4-3-pytorch-linear-classifier-modules-tradeoffs**: Sec. 3.4.2 reimplements this exact same 2D linear classifier in pure PyTorch so you can compare `GradientTape` directly against `.backward()` and `nn.Module`.
- [opposes] **deep-learning-python-3e/sec-3-5-4-3-5-5-jax-linear-classifier-tradeoffs**: Sec. 3.5.4 reimplements the same linear classifier in stateless JAX using `jax.value_and_grad` and `@jax.jit`.

- **Search terms:** linear classifier TensorFlow, multivariate_normal synthetic blobs, full batch vs mini-batch, decision line equation w1*x + w2*y + b = 0.5, tf.data, ragged tensors, string tensors, TensorFlow pros and cons, classificador linear TensorFlow, nuvens gaussianas sintéticas, lote completo vs minilote, equação reta de decisão, tf.data, ragged tensors, vantagens e desvantagens TensorFlow

---

## §3.4–3.4.1 · PyTorch Core APIs: Tensors, Parameters, and Implicit Autograd (.backward()) (pp. 94–98)

> **Plain idea:** PyTorch (`import torch`) lets you mutate tensors in place like NumPy, tags learnable weights with `torch.nn.Parameter`, and hides its computation tape behind `tensor.backward()`—which accumulates gradients into `.grad` until you explicitly reset them to `None`.

PyTorch implements define-by-run reverse-mode autodiff: every tensor op whose inputs have `requires_grad=True` attaches a `grad_fn` pointer to the output tensor, forming an ephemeral DAG freed after `.backward()`. Summing into `.grad` (`+=`) avoids allocating a fresh buffer when multiple downstream loss branches or micro-batches contribute to the same parameter.

PyTorch (Meta/formerly Facebook; initial release Sept 2016, v1.0 2018, v2.0 2023) inherits its imperative style from Chainer and NumPy-Autograd and sits at the center of a vast research ecosystem (`torchvision`, `torchaudio`, Hugging Face). It is slightly higher-level than TF/JAX because it ships its own layers and optimizers (compatible with Keras when PyTorch is the Keras backend). First gotcha: the install and import name is `torch`, not `pytorch`. Constant tensors use `size=` instead of `shape=` (`torch.ones(size=(2, 1))`, `torch.zeros(size=(2, 1))`) and require a `torch` dtype object (`dtype=torch.float32`, not string `'float32'`, Listing 3.22). Random creation diverges further: `torch.normal(mean=torch.zeros(size=(3,1)), std=torch.ones(size=(3,1)))` infers shape from the mean/std tensors (Listing 3.23), while `torch.rand(3, 1)` takes variadic dimension arguments rather than a tuple. Unlike TensorFlow, PyTorch tensors are assignable in place (`x[0, 0] = 1.`). While any `torch.Tensor` can hold state, `torch.nn.parameter.Parameter(data=x)` (Listing 3.24; must wrap a `torch.Tensor`, no NumPy arrays) adds semantic clarity and lets PyTorch modules automatically track trainable parameters. Math ops mirror NumPy with subtle divergences (`torch.square`, `torch.sqrt`, `torch.matmul`, `torch.cat`, Listing 3.25). PyTorch has no explicit `GradientTape`: every operation dynamically builds a hidden one-time tape; calling `result.backward()` backpropagates into the `.grad` attribute of every input tensor created with `requires_grad=True` (Listing 3.26: `input_var = torch.tensor(3.0, requires_grad=True)` → `square` → `.backward()` → `grad = 6.`). Calling `.backward()` a second time ACCUMULATES into `.grad` (`6. + 6. = 12.`), so you must reset with `input_var.grad = None`.

### Principle: Explicit Gradient Lifecycle
- **Rule:** In PyTorch, gradients attach mutably to leaf tensors with `requires_grad=True` and accumulate across `.backward()` calls—always zero `.grad` explicitly between optimization steps unless deliberately accumulating micro-batches.
- **Rationale:** PyTorch implements define-by-run reverse-mode autodiff: every tensor op whose inputs have `requires_grad=True` attaches a `grad_fn` pointer to the output tensor, forming an ephemeral DAG freed after `.backward()`. Summing into `.grad` (`+=`) avoids allocating a fresh buffer when multiple downstream loss branches or micro-batches contribute to the same parameter.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- PyTorch (Meta/formerly Facebook; initial release Sept 2016, v1.0 2018, v2.0 2023) inherits its imperative style from Chainer and NumPy-Autograd and sits at the center of a vast research ecosystem (`torchvision`, `torchaudio`, Hugging Face).
- It is slightly higher-level than TF/JAX because it ships its own layers and optimizers (compatible with Keras when PyTorch is the Keras backend).
- First gotcha: the install and import name is `torch`, not `pytorch`.
- Constant tensors use `size=` instead of `shape=` (`torch.ones(size=(2, 1))`, `torch.zeros(size=(2, 1))`) and require a `torch` dtype object (`dtype=torch.float32`, not string `'float32'`, Listing 3.22).
- Random creation diverges further: `torch.normal(mean=torch.zeros(size=(3,1)), std=torch.ones(size=(3,1)))` infers shape from the mean/std tensors (Listing 3.23), while `torch.rand(3, 1)` takes variadic dimension arguments rather than a tuple.

**What we infer:**
- MEAP V03 erratum (p. 97): the dense snippet prints `torch.nn.relu(...)`, whereas PyTorch exposes ReLU as a function at `torch.nn.functional.relu(...)` or `torch.relu(...)` (`torch.nn.ReLU` is a module class).
- Also, gradient accumulation by default is intentional in PyTorch because it makes multi-microbatch gradient accumulation trivial when large batches do not fit in GPU VRAM.

*[Created example] Intentional gradient accumulation for an effective batch size of 64 on a GPU that fits only 16 samples: loop over 4 micro-batches, divide each `loss / 4`, call `loss.backward()` on each micro-batch (letting `.grad` sum them), and call `optimizer.step()` + `model.zero_grad(set_to_none=True)` only on every 4th micro-batch.*

### Worked Example (Created): Worked Walkthrough — §3.4–3.4.1
- **Scenario:** Listing 3.26: `input_var = torch.tensor(3.0, requires_grad=True)`, `result = torch.square(input_var)`, `result.backward()` populates `input_var.grad == tensor(6.)`. Running the exact same two lines again without resetting yields `input_var.grad == tensor(12.)`; setting `input_var.grad = None` clears it cleanly.
- **Implementation:** [Created example] Intentional gradient accumulation for an effective batch size of 64 on a GPU that fits only 16 samples: loop over 4 micro-batches, divide each `loss / 4`, call `loss.backward()` on each micro-batch (letting `.grad` sum them), and call `optimizer.step()` + `model.zero_grad(set_to_none=True)` only on every 4th micro-batch.

```text
input_var = torch.tensor(3.0, requires_grad=True)
result = torch.square(input_var)
result.backward()         # input_var.grad == tensor(6.)
# Calling backward() again without reset accumulates -> tensor(12.)!
input_var.grad = None     # Reset before next step
```

- **Outcome:** Run two consecutive forward-backward steps on a fixed input and verify `.grad` stays identical (not doubled) after reset.

### How to Apply
1. 1. Import `torch`, create constants with `size=` and `torch.float32`, and tag learnable weights with `requires_grad=True` or `torch.nn.Parameter`.
2. 2. Run the forward pass normally and call `loss.backward()` to populate `.grad`.
3. 3. Wrap manual parameter updates inside `with torch.no_grad():` so the update itself is not tracked in the autograd graph.
4. 4. Reset gradients (`p.grad = None` or `model.zero_grad()`) before the next step.
- **Where to use:** When reading or writing PyTorch research code, prototyping dynamic control-flow architectures, or using Hugging Face PyTorch models directly.
- **When NOT to use:** Avoid raw manual `W.grad` loops when `torch.nn.Module` + `torch.optim` or Keras 3 removes error-prone manual state bookkeeping.
- **Verification:** Run two consecutive forward-backward steps on a fixed input and verify `.grad` stays identical (not doubled) after reset.

### Trade-Offs & Common Mistakes
- **Implicit dynamic tape vs. explicit scope** `.backward()` feels concise and natural in eager Python, but hides state coupling across loss, tensor, and optimizer.
- **In-place mutability vs. safety** Mutable PyTorch tensors feel NumPy-like, yet accidental in-place mutations on tensors needed for backward passes trigger autograd runtime errors.
- [Anti-pattern] Passing a string `dtype='float32'` or a NumPy array directly into `torch.nn.Parameter(...)`, both of which raise `TypeError`.
- [Anti-pattern] Forgetting to reset `.grad = None`, silently summing stale gradients from all previous training steps and causing divergence.

### Links
- [extends] **deep-learning-python-3e/sec-3-4-2-3-4-3-pytorch-linear-classifier-modules-tradeoffs**: Sec. 3.4.2 turns these primitives into both a raw PyTorch linear classifier and a cleaner `nn.Module` + `torch.optim.SGD` loop.

- **Search terms:** import torch, torch.ones size, torch.float32, torch.normal, torch.rand, torch.nn.Parameter, requires_grad=True, tensor.backward(), .grad accumulation, input_var.grad = None, torch.cat, import torch, torch.ones size, torch.nn.Parameter, requires_grad=True, tensor.backward(), acúmulo de gradientes .grad, zerar gradiente PyTorch

---

## §3.4.2–3.4.3 · PyTorch Linear Classifier, nn.Module, torch.compile(), and PyTorch Trade-Offs (pp. 98–103)

> **Plain idea:** Packaging weights in `torch.nn.Module` and passing `model.parameters()` to `torch.optim.SGD` collapses a PyTorch training step into the canonical three-line incantation `loss.backward()` → `optimizer.step()` → `model.zero_grad()`, highlighting PyTorch's eager debuggability and Hugging Face dominance alongside its slower speed and API quirks.

PyTorch's object-oriented training step relies on shared mutable references: `optimizer` holds pointers to the exact `Parameter` objects inside `model`, `loss.backward()` mutates each `Parameter.grad` in place, `optimizer.step()` reads `.grad` to update `.data` under `no_grad`, and `zero_grad()` resets `.grad` before the next pass.

In Sec. 3.4.2, the raw pure-PyTorch linear classifier creates `W` and `b` with `requires_grad=True`, runs `loss.backward()`, reads `W.grad, b.grad`, updates weights inside `with torch.no_grad():` (so the update is excluded from backpropagation), and clears `W.grad = None; b.grad = None`. To package state and computation cleanly, PyTorch provides `torch.nn.Module` (Listing 3.27): subclass `Module`, define `torch.nn.Parameter` attributes in `__init__()` (after `super().__init__()`), and implement `forward(self, inputs)`. Always invoke instances via `__call__` (`model(torch_inputs)`) rather than `.forward()` directly so framework hooks execute. Pair the module with `optimizer = torch.optim.SGD(model.parameters(), lr=learning_rate)` to reduce `training_step` to `loss.backward(); optimizer.step(); model.zero_grad()`. Chollet notes this implicit coordination across loss, optimizer, and module feels like 'spooky action at a distance', and warns that forgetting `model.zero_grad()` is a very common severe bug. PyTorch also supports compilation via `torch.compile()` (powered by Dynamo) either on modules or as `@torch.compile`, though in 2024 most PyTorch code still runs eagerly because compilation was added late and may fail or yield no speedup. In Sec. 3.4.3, Chollet names PyTorch's two key strengths: (1) designed to run eagerly at all times for superior debugging (whereas serious TF/JAX projects inevitably require compilation), and (2) first-class Hugging Face support (the primary driver of adoption). Its three downsides: (1) inconsistent both with NumPy and internally (e.g., `axis` vs. `dim`, inconsistent PRNG seed arguments), (2) the slowest major framework by a large margin (JAX is often 20–30% faster on standard models and 3x–5x faster on some large models, even after `torch.compile()`), and (3) Dynamo in 2024 remains immature and full of trapdoors.

### Principle: Atomic PyTorch Step Contract
- **Rule:** Encapsulate parameters in `nn.Module`, invoke via `model(x)` (never `model.forward(x)`), and treat `loss.backward()` → `optimizer.step()` → `model.zero_grad()` as an atomic, inseparable sequence.
- **Rationale:** PyTorch's object-oriented training step relies on shared mutable references: `optimizer` holds pointers to the exact `Parameter` objects inside `model`, `loss.backward()` mutates each `Parameter.grad` in place, `optimizer.step()` reads `.grad` to update `.data` under `no_grad`, and `zero_grad()` resets `.grad` before the next pass.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- In Sec. 3.4.2, the raw pure-PyTorch linear classifier creates `W` and `b` with `requires_grad=True`, runs `loss.backward()`, reads `W.grad, b.grad`, updates weights inside `with torch.no_grad():` (so the update is excluded from backpropagation), and clears `W.grad = None; b.grad = None`.
- To package state and computation cleanly, PyTorch provides `torch.nn.Module` (Listing 3.27): subclass `Module`, define `torch.nn.Parameter` attributes in `__init__()` (after `super().__init__()`), and implement `forward(self, inputs)`.
- Always invoke instances via `__call__` (`model(torch_inputs)`) rather than `.forward()` directly so framework hooks execute.
- Pair the module with `optimizer = torch.optim.SGD(model.parameters(), lr=learning_rate)` to reduce `training_step` to `loss.backward(); optimizer.step(); model.zero_grad()`.
- Chollet notes this implicit coordination across loss, optimizer, and module feels like 'spooky action at a distance', and warns that forgetting `model.zero_grad()` is a very common severe bug.

**What we infer:**
- Three MEAP V03 errata verified directly from page images: (1) p. 99 prose writes 'from `tf.reduce_mean` to `tf.mean`' (code correctly uses `torch.mean`); (2) p. 100 `training_step(inputs, targets, W, b)` calls `model(inputs)` omitting `W, b`; (3) p. 102 writes `compiled_model = model.compile()` (in PyTorch, `model.compile()` compiles in-place and returns `None`, whereas `compiled_model = torch.compile(model)` returns the compiled callable).

*[Created example] Adding a forward hook to log layer activation norms during debugging: calling `model.forward(x)` silently bypasses the registered hook, while calling `model(x)` fires pre-hooks, `forward()`, and post-hooks automatically.*

### Worked Example (Created): Worked Walkthrough — §3.4.2–3.4.3
- **Scenario:** Listing 3.27: `LinearModel(torch.nn.Module)` defines `self.W` and `self.b` as `torch.nn.Parameter`, implements `forward(self, inputs)`, binds `optimizer = torch.optim.SGD(model.parameters(), lr=0.1)`, and runs `predictions = model(inputs); loss = mean_squared_error(targets, predictions); loss.backward(); optimizer.step(); model.zero_grad()`.
- **Implementation:** [Created example] Adding a forward hook to log layer activation norms during debugging: calling `model.forward(x)` silently bypasses the registered hook, while calling `model(x)` fires pre-hooks, `forward()`, and post-hooks automatically.

```text
class LinearModel(torch.nn.Module):
    def __init__(self):
        super().__init__()
        self.W = torch.nn.Parameter(torch.rand(2, 1))
        self.b = torch.nn.Parameter(torch.zeros(1))
    def forward(self, inputs):
        return torch.matmul(inputs, self.W) + self.b

# Canonical 3-line incantation:
loss.backward(); optimizer.step(); model.zero_grad()
```

- **Outcome:** Assert `len(list(model.parameters())) > 0`, assert parameter `.grad` is `None` (or zero) right after `model.zero_grad()`, and confirm training loss decreases smoothly across 40 steps.

### How to Apply
1. 1. Subclass `torch.nn.Module`, always call `super().__init__()`, and register weights as `torch.nn.Parameter`.
2. 2. Implement forward math in `forward()`, but always invoke the instance via `model(x)`.
3. 3. Construct the optimizer with `model.parameters()` and execute `loss.backward()`, `optimizer.step()`, `model.zero_grad()` every iteration.
4. 4. Benchmark eager execution first; only enable `torch.compile(model)` after verifying graph breaks and actual wall-clock speedup.
- **Where to use:** Choose PyTorch when rapid eager debugging, dynamic architectures, or immediate Hugging Face pretrained model availability is your top priority.
- **When NOT to use:** Avoid eager PyTorch when training massive models on TPUs or where maximum XLA compiler throughput (20%–5x faster in JAX) directly dominates compute budget.
- **Verification:** Assert `len(list(model.parameters())) > 0`, assert parameter `.grad` is `None` (or zero) right after `model.zero_grad()`, and confirm training loss decreases smoothly across 40 steps.

### Trade-Offs & Common Mistakes
- **Debuggability vs. peak speed** Eager-first execution makes bugs easy to inspect with standard Python debuggers, but sacrifices XLA-level kernel fusion.
- **Ecosystem reach vs. API consistency** Unmatched Hugging Face and research adoption offsets NumPy/internal naming inconsistencies (`dim` vs. `axis`).
- [Anti-pattern] Forgetting `model.zero_grad()` (or `optimizer.zero_grad()`) in a custom training loop, corrupting every step after the first.
- [Anti-pattern] Updating raw parameters outside `with torch.no_grad():`, causing PyTorch to raise an in-place leaf-variable autograd error or leak computation graph memory.

### Links
- [opposes] **deep-learning-python-3e/sec-3-5-4-3-5-5-jax-linear-classifier-tradeoffs**: PyTorch's hidden mutable state (`loss.backward()` + `optimizer.step()`) contrasts sharply with JAX's explicit stateless `(loss, W, b)` return pattern in Sec. 3.5.4.
- [related] **philosophy-design/complexity**: Chollet's 'spooky action at a distance' warning directly exemplifies Ousterhout's concept of obscure hidden coupling as a source of software complexity.

- **Search terms:** torch.nn.Module, torch.optim.SGD, torch.no_grad, model.zero_grad, spooky action at a distance, torch.compile, Dynamo compiler, PyTorch pros and cons, axis vs dim, Hugging Face PyTorch, torch.nn.Module, torch.optim.SGD, torch.no_grad, model.zero_grad, ação fantasmagórica à distância, torch.compile, compilador Dynamo, vantagens e desvantagens PyTorch

---

## §3.5–3.5.3 · JAX Core Philosophy: Statelessness, PRNGKeys, Immutable Arrays, and Metaprogramming Gradients (pp. 103–110)

> **Plain idea:** JAX implements the exact NumPy API (`jax.numpy as jnp`) under strict functional statelessness—no global random state (`PRNGKey` + `split`), no in-place mutations (`.at[].set()`), gradients via function transformations (`jax.grad` / `jax.value_and_grad`), and XLA compilation via `@jax.jit`—unlocking extreme speed and automatic multi-device scaling.

In functional automatic differentiation, a pure function `f(state, x) -> scalar` has a mathematically well-defined reverse-mode Jacobian-vector product with respect to its first PyTree argument (`argnums=0` by default). Because there are no hidden side effects, XLA can trace the function once on abstract shapes/dtypes into a Jaxpr/HLO graph, fuse operators across entire training steps, and replicate or shard execution cleanly across thousands of TPU/GPU cores.

JAX (Google, 2018) powers many frontier generative AI labs (DeepMind, Apple, Midjourney, Anthropic, Cohere) because its stateless functional design enables automatic parallelization, distributed TPU scaling, and XLA compilation without synchronization hazards. Unlike TF and PyTorch, JAX does not invent a divergent numerical API: `from jax import numpy as jnp` implements NumPy as-is (Listing 3.28: `jnp.ones`, `jnp.zeros`, `jnp.array`; Listing 3.32: `jnp.square`, `jnp.sqrt`, `jnp.matmul`, `jax.nn.relu`). Exactly two things differ from NumPy because of statelessness: (1) PRNG (Sec. 3.5.3): NumPy relies on hidden global state (`np.random.get_state()` / `seed()`, Listing 3.29). JAX forbids global state: you create a `seed_key = jax.random.PRNGKey(1337)` and pass it as the first positional argument to every random op (`jax.random.normal(seed_key, shape=(3,))`). Calling it twice with the same key returns identical numbers (Listing 3.30). To get fresh randomness deterministically, split the key via `jax.random.split(seed_key, num=...)`, which preserves vectorizability and exact reproducibility. (2) Array assignment: JAX arrays are immutable; instead of `x[0] = 10`, create a new array via `new_x = x.at[0].set(10)` (Listing 3.31). For gradients, JAX uses metaprogramming (functions returning functions): (1) write `compute_loss(state, ...)` returning a scalar loss with all differentiated arrays grouped in its first argument `state` (a single array or any nested tuple/list/dict called a 'tree'), (2) transform it via `grad_fn = jax.grad(compute_loss)`—or in practice `jax.value_and_grad(compute_loss)` to get both loss and gradients in one pass, and (3) call `grad_fn(state, x, y)`. When `compute_loss` must also return extra intermediate values (`return loss, output`), pass `has_aux=True` to `jax.value_and_grad()`. Finally, `@jax.jit` (equivalent to `@tf.function(jit_compile=True)`) compiles any pure stateless JAX function with XLA; updated tensors must be returned explicitly.

### Principle: Pure Functional Transformations
- **Rule:** Eliminate all hidden mutable state (global RNG, in-place mutation, implicit weight pointers) so function transformations like differentiation (`grad`), vectorization (`vmap`), and XLA compilation (`jit`) compose purely and deterministically.
- **Rationale:** In functional automatic differentiation, a pure function `f(state, x) -> scalar` has a mathematically well-defined reverse-mode Jacobian-vector product with respect to its first PyTree argument (`argnums=0` by default). Because there are no hidden side effects, XLA can trace the function once on abstract shapes/dtypes into a Jaxpr/HLO graph, fuse operators across entire training steps, and replicate or shard execution cleanly across thousands of TPU/GPU cores.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- JAX (Google, 2018) powers many frontier generative AI labs (DeepMind, Apple, Midjourney, Anthropic, Cohere) because its stateless functional design enables automatic parallelization, distributed TPU scaling, and XLA compilation without synchronization hazards.
- Unlike TF and PyTorch, JAX does not invent a divergent numerical API: `from jax import numpy as jnp` implements NumPy as-is (Listing 3.28: `jnp.ones`, `jnp.zeros`, `jnp.array`; Listing 3.32: `jnp.square`, `jnp.sqrt`, `jnp.matmul`, `jax.nn.relu`).
- Exactly two things differ from NumPy because of statelessness: (1) PRNG (Sec. 3.5.3): NumPy relies on hidden global state (`np.random.get_state()` / `seed()`, Listing 3.29).
- JAX forbids global state: you create a `seed_key = jax.random.PRNGKey(1337)` and pass it as the first positional argument to every random op (`jax.random.normal(seed_key, shape=(3,))`).
- Calling it twice with the same key returns identical numbers (Listing 3.30).

**What we infer:**
- CRITICAL MEAP V03 erratum (p. 110): the book prints `loss, (grads_of_loss_wrt_state, output) = grad_fn(state, x, y)` for `has_aux=True`, whereas actual JAX `jax.value_and_grad(compute_loss, has_aux=True)` returns `((loss, output), grads_of_loss_wrt_state)` (the outer tuple is `(value_tuple, grads)`!).
- Keep the book's note in mind while using the real JAX unpacking in production code.
- Also note modern JAX offers `jax.random.key(seed)` (typed key array) alongside legacy `PRNGKey`.

*[Created example] Returning batch predictions alongside loss with `has_aux=True` in real JAX: `def loss_fn(params, x, y): preds = x @ params['W'] + params['b']; return jnp.mean((y - preds)**2), preds` followed by `(loss, preds), grads = jax.value_and_grad(loss_fn, has_aux=True)(params, x, y)` — computing loss, metrics, and parameter gradients in one XLA-fused call.*

### Worked Example (Created): Worked Walkthrough — §3.5–3.5.3
- **Scenario:** Listings 3.30–3.31 & Sec. 3.5.3: Splitting `key, subkey = jax.random.split(key)` ensures each dropout or noise draw gets an independent deterministic stream; `new_x = x.at[0].set(10)` leaves `x` untouched; `grad_fn = jax.value_and_grad(compute_loss)` computes both `(loss, grads)` in a single forward+backward pass.
- **Implementation:** [Created example] Returning batch predictions alongside loss with `has_aux=True` in real JAX: `def loss_fn(params, x, y): preds = x @ params['W'] + params['b']; return jnp.mean((y - preds)**2), preds` followed by `(loss, preds), grads = jax.value_and_grad(loss_fn, has_aux=True)(params, x, y)` — computing loss, metrics, and parameter gradients in one XLA-fused call.

```text
seed_key = jax.random.PRNGKey(123)
new_key = jax.random.split(seed_key, num=1)[0]
new_x = x.at[0].set(10)

grad_fn = jax.value_and_grad(compute_loss)
loss, grads = grad_fn(state, x, y)
# Real JAX has_aux=True returns: (loss, aux), grads = grad_fn(state, x, y)
```

- **Outcome:** Run the training step twice with the same initial `PRNGKey` to confirm bit-identical determinism, and confirm two consecutive draws use distinct split keys.

### How to Apply
1. 1. Thread `key` explicitly through every stochastic function, splitting via `jax.random.split(key)` before every draw—never reuse a consumed key.
2. 2. Replace any in-place slice write `a[i] = v` with `a = a.at[i].set(v)`.
3. 3. Put all differentiated parameters into the first argument `state` (PyTree) of `compute_loss`, and prefer `jax.value_and_grad` over calling `compute_loss` + `jax.grad` separately.
4. 4. Decorate pure step functions with `@jax.jit` and return every updated array (parameters, optimizer state, RNG key).
- **Where to use:** Whenever building high-throughput XLA/TPU training loops, deterministic scientific ML, or custom Keras 3 JAX-backend routines.
- **When NOT to use:** Avoid raw JAX if your function relies heavily on Python side effects, dynamic data-dependent tensor shapes every step (triggering constant JIT recompilation), or mutable global state.
- **Verification:** Run the training step twice with the same initial `PRNGKey` to confirm bit-identical determinism, and confirm two consecutive draws use distinct split keys.

### Trade-Offs & Common Mistakes
- **Explicit key/state threading vs. automatic scaling** Managing `PRNGKey` splits and immutable `.at[].set()` adds upfront verbosity, but guarantees deterministic reproducibility and effortless parallelization.
- **XLA compilation speed vs. debugging ergonomics** `@jax.jit` yields massive speedups, yet Python `print()` or data-dependent `if` branches fail inside traced functions unless handled via `jax.debug.print` or `lax.cond`.
- [Anti-pattern] Reusing the same `PRNGKey` across multiple random layers or epochs, producing identical 'random' noise/dropout masks every time.
- [Anti-pattern] Mutating a global list or variable inside a `@jax.jit`-decorated function, which either silently freezes the initial traced value or fails.

### Links
- [extends] **deep-learning-python-3e/sec-3-5-4-3-5-5-jax-linear-classifier-tradeoffs**: Sec. 3.5.4 assembles `jnp`, `jax.value_and_grad`, and `@jax.jit` into the complete stateless 2D linear classifier.

- **Search terms:** jax.numpy jnp, PRNGKey, jax.random.split, x.at[0].set, jax.grad, jax.value_and_grad, has_aux=True, pytree, @jax.jit, stateless functional deep learning, metaprogramming gradients, jax.numpy jnp, PRNGKey, jax.random.split, x.at[0].set, jax.grad, jax.value_and_grad, has_aux=True, pytree, @jax.jit, deep learning funcional sem estado, metaprogramação de gradientes

---

## §3.5.4–3.5.5 · End-to-End Pure JAX Linear Classifier and JAX Trade-Offs (pp. 110–112)

> **Plain idea:** In pure JAX, the linear classifier passes `(W, b)` into `compute_loss(state, inputs, targets)`, wraps it with `jax.value_and_grad`, and threads updated `loss, W, b` back out of a `@jax.jit`-compiled `training_step`—making JAX the fastest framework with clean NumPy parity, at the cost of harder debugging and more verbose custom loops.

Because `training_step` is a pure function `(inputs, targets, W, b) -> (loss, W_new, b_new)`, XLA compiles the forward pass, reverse-mode autodiff, and SGD weight update into a single fused executable graph with zero Python interpreter overhead between ops.

In Sec. 3.5.4, the pure JAX linear classifier differs from TensorFlow and PyTorch in two decisive ways: (1) every function is stateless—`W` and `b` enter as arguments and their updated values are explicitly returned—and (2) gradients come from `grad_fn = jax.value_and_grad(compute_loss)` where `compute_loss(state, inputs, targets)` unpacks `W, b = state`, runs `model(inputs, W, b)`, and returns scalar `mean_squared_error`. The `@jax.jit`-decorated `training_step(inputs, targets, W, b)` calls `loss, grads = grad_fn((W, b), inputs, targets)`, unpacks `grad_wrt_W, grad_wrt_b = grads`, computes new `W = W - grad_wrt_W * learning_rate` and `b = b - grad_wrt_b * learning_rate`, and returns `loss, W, b`. The 40-step loop rebinds `loss, W, b = training_step(inputs, targets, W, b)`. In Sec. 3.5.5, Chollet summarizes JAX's strengths: (1) fastest of all three frameworks for most models, (2) numerical API fully consistent with NumPy (pleasant to learn), and (3) best fit for TPUs (built ground-up for XLA and TPUs). Its developer friction: (1) metaprogramming and compilation make debugging significantly harder than pure eager execution, and (2) low-level custom training loops are more verbose and harder to write than in TF or PyTorch.

### Principle: Explicit State Threading for XLA Fusion
- **Rule:** In stateless training loops, state transitions are explicit dataflow (`new_state = step(state, batch)`), trading loop verbosity for whole-step XLA fusion and effortless multi-device scaling.
- **Rationale:** Because `training_step` is a pure function `(inputs, targets, W, b) -> (loss, W_new, b_new)`, XLA compiles the forward pass, reverse-mode autodiff, and SGD weight update into a single fused executable graph with zero Python interpreter overhead between ops.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- In Sec. 3.5.4, the pure JAX linear classifier differs from TensorFlow and PyTorch in two decisive ways: (1) every function is stateless—`W` and `b` enter as arguments and their updated values are explicitly returned—and (2) gradients come from `grad_fn = jax.value_and_grad(compute_loss)` where `compute_loss(state, inputs, targets)` unpacks `W, b = state`, runs `model(inputs, W, b)`, and returns scalar `mean_squared_error`.
- The `@jax.jit`-decorated `training_step(inputs, targets, W, b)` calls `loss, grads = grad_fn((W, b), inputs, targets)`, unpacks `grad_wrt_W, grad_wrt_b = grads`, computes new `W = W - grad_wrt_W * learning_rate` and `b = b - grad_wrt_b * learning_rate`, and returns `loss, W, b`.
- The 40-step loop rebinds `loss, W, b = training_step(inputs, targets, W, b)`.
- In Sec. 3.5.5, Chollet summarizes JAX's strengths: (1) fastest of all three frameworks for most models, (2) numerical API fully consistent with NumPy (pleasant to learn), and (3) best fit for TPUs (built ground-up for XLA and TPUs).
- Its developer friction: (1) metaprogramming and compilation make debugging significantly harder than pure eager execution, and (2) low-level custom training loops are more verbose and harder to write than in TF or PyTorch.

**What we infer:**
- Notice how pairing Keras 3 with the JAX backend dissolves JAX's biggest drawback: Keras manages all weight/optimizer/RNG state plumbing behind `model.fit()`, while still compiling the training step through XLA for JAX's top speed!

*[Created example] Extending the pure JAX step to SGD with momentum: expand `state` into `(W, b, vW, vb)`, compute gradients only w.r.t. `(W, b)` via `argnums=0`, update velocities `vW = 0.9*vW - lr*gW`, and return `(loss, W + vW, b + vb, vW, vb)`—still 100% pure and `@jax.jit`-compilable.*

### Worked Example (Created): Worked Walkthrough — §3.5.4–3.5.5
- **Scenario:** Sec. 3.5.4: Initializing `W = jax.numpy.array(np.random.uniform(size=(2, 1)))` and `b = jax.numpy.array(np.zeros((1,)))`, running `for step in range(40): loss, W, b = training_step(inputs, targets, W, b)` drives loss to `~0.025` with XLA compilation on step 0 and microsecond steps thereafter.
- **Implementation:** [Created example] Extending the pure JAX step to SGD with momentum: expand `state` into `(W, b, vW, vb)`, compute gradients only w.r.t. `(W, b)` via `argnums=0`, update velocities `vW = 0.9*vW - lr*gW`, and return `(loss, W + vW, b + vb, vW, vb)`—still 100% pure and `@jax.jit`-compilable.

```text
def compute_loss(state, inputs, targets):
    W, b = state
    preds = jnp.matmul(inputs, W) + b
    return jnp.mean(jnp.square(targets - preds))

grad_fn = jax.value_and_grad(compute_loss)
@jax.jit
def training_step(inputs, targets, W, b):
    loss, (gW, gb) = grad_fn((W, b), inputs, targets)
    return loss, W - gW * 0.1, b - gb * 0.1
```

- **Outcome:** Verify `W` and `b` change after step 0, verify step 0 takes longer (XLA compile) than steps 1–39, and confirm loss stabilizes near `0.025` matching TF and PyTorch.

### How to Apply
1. 1. Isolate forward + loss in a pure `compute_loss(state, inputs, targets)` returning a scalar.
2. 2. Build `grad_fn = jax.value_and_grad(compute_loss)` once outside the loop.
3. 3. Write `@jax.jit def training_step(...)` returning `(loss, *new_state)` and rebind state variables on every iteration.
4. 4. To debug NaNs or shapes, temporarily disable JIT via `with jax.disable_jit():` before re-enabling compilation.
- **Where to use:** Choose JAX (especially as a Keras 3 backend) for maximum training throughput, TPU workloads, and NumPy-clean numerical research.
- **When NOT to use:** Avoid hand-writing complex stateful training loops in raw JAX when Keras 3 or Optax/Flax can manage parameter and optimizer state safely.
- **Verification:** Verify `W` and `b` change after step 0, verify step 0 takes longer (XLA compile) than steps 1–39, and confirm loss stabilizes near `0.025` matching TF and PyTorch.

### Trade-Offs & Common Mistakes
- **Peak performance vs. loop verbosity** Explicit state threading makes low-level loops noisier than PyTorch, yet unlocks 20%–5x faster XLA execution.
- **NumPy familiarity vs. debugging friction** `jnp` is effortless to read, whereas traced JIT errors require functional-programming discipline to diagnose.
- [Anti-pattern] Forgetting to capture and rebind the returned `W, b` in the loop (`training_step(inputs, targets, W, b)` without assignment), leaving weights frozen forever.
- [Anti-pattern] Calling `jax.value_and_grad(compute_loss)` inside the per-step loop or changing tensor shapes every iteration, triggering repeated XLA recompilation.

### Links
- [extends] **deep-learning-python-3e/sec-3-6-keras-multi-backend**: Chollet explicitly recommends JAX as the default Keras 3 backend in Sec. 3.6 to get JAX's speed without hand-writing verbose stateless loops.

- **Search terms:** linear classifier JAX, stateless training_step, jax.value_and_grad linear model, JAX pros and cons, TPU XLA fastest framework, classificador linear JAX, training_step sem estado, vantagens e desvantagens JAX, framework mais rápido TPU XLA

---

## §3.6–3.6.1 · Introduction to Multi-Backend Keras 3 and Picking a Backend (pp. 113–115)

> **Plain idea:** Keras 3 (released 2023) is a high-level deep learning API that runs unchanged on top of TensorFlow, PyTorch (`"torch"`), or JAX via `KERAS_BACKEND` or `~/.keras/keras.json`—letting you debug in PyTorch, train at peak speed in JAX (Chollet's default pick), and deploy with TensorFlow tooling.

Keras 3 achieves backend independence by routing all layer math through a unified `keras.ops` dispatch table that maps onto native `tf.*`, `torch.*`, or `jax.numpy.*` primitives at import time—zero wrapper overhead during compiled execution.

Keras launched in March 2015, reached V2 in 2017, and V3 in 2023. It is used across academia, startups, Kaggle, and large organizations including Google, Netflix, Uber, YouTube (recommendations), CERN, NASA, Yelp, Instacart, Square, and Waymo (self-driving sensor processing). Rather than enforcing a single rigid workflow, Keras offers a spectrum from very high-level to low-level control (progressive disclosure, detailed in Ch. 7). In Sec. 3.6.1 (Fig. 3.4), Keras sits on top of pluggable backend frameworks—TensorFlow, PyTorch, or JAX—which in turn execute on CPU, GPU, or TPU and scale across thousands of machines. Because backends are pluggable, you can switch AFTER writing your model: e.g., debug with PyTorch, train on TPUs with JAX for peak efficiency, and deploy with TensorFlow's mature serving ecosystem. The default backend is `'tensorflow'`. You choose another backend in two ways: (1) set environment variable `KERAS_BACKEND` (`export KERAS_BACKEND=jax`, or `os.environ['KERAS_BACKEND'] = 'jax'` BEFORE the very first `import keras`), or (2) edit `~/.keras/keras.json`, which stores four keys: `floatx` (`'float32'`, rarely change), `epsilon` (`1e-07`, numerical fuzzing factor, rarely change), `backend` (`'tensorflow'`, `'jax'`, or `'torch'`), and `image_data_format` (`'channels_last'`). Crucial note: use `'torch'`, NOT `'pytorch'` (invalid), because the package name is `torch`. Chollet's personal recommendation when you have no preference is `'jax'` because it is usually the most performant backend.

### Principle: Backend-Agnostic Model Portability
- **Rule:** Configure `KERAS_BACKEND` strictly before importing `keras` and keep model code backend-agnostic so you can match each lifecycle phase (debug, train, serve) to the strongest engine.
- **Rationale:** Keras 3 achieves backend independence by routing all layer math through a unified `keras.ops` dispatch table that maps onto native `tf.*`, `torch.*`, or `jax.numpy.*` primitives at import time—zero wrapper overhead during compiled execution.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Keras launched in March 2015, reached V2 in 2017, and V3 in 2023.
- It is used across academia, startups, Kaggle, and large organizations including Google, Netflix, Uber, YouTube (recommendations), CERN, NASA, Yelp, Instacart, Square, and Waymo (self-driving sensor processing).
- Rather than enforcing a single rigid workflow, Keras offers a spectrum from very high-level to low-level control (progressive disclosure, detailed in Ch. 7).
- In Sec. 3.6.1 (Fig. 3.4), Keras sits on top of pluggable backend frameworks—TensorFlow, PyTorch, or JAX—which in turn execute on CPU, GPU, or TPU and scale across thousands of machines.
- Because backends are pluggable, you can switch AFTER writing your model: e.g., debug with PyTorch, train on TPUs with JAX for peak efficiency, and deploy with TensorFlow's mature serving ecosystem.

**What we infer:**
- Two MEAP V03 cross-reference typos observed on pp. 113–114: p. 113 text writes '(see figure 3.1)' where it clearly refers to Figure 3.4 right below it; p. 114 comment #4 says `image_data_format` is covered 'in chapter 5' (it actually belongs to the computer vision / CNN chapters, Ch. 8+ in 3e).

*[Created example] A CI matrix runs unit tests of a custom Keras 3 layer with `KERAS_BACKEND=torch pytest` (catching eager shape bugs fast) and `KERAS_BACKEND=jax pytest` (verifying XLA JIT compatibility) on every pull request.*

### Worked Example (Created): Worked Walkthrough — §3.6–3.6.1
- **Scenario:** Sec. 3.6.1: Placing `import os; os.environ['KERAS_BACKEND'] = 'jax'` BEFORE `import keras` switches the entire training stack to JAX/XLA; setting `'torch'` (not `'pytorch'`) switches to PyTorch.
- **Implementation:** [Created example] A CI matrix runs unit tests of a custom Keras 3 layer with `KERAS_BACKEND=torch pytest` (catching eager shape bugs fast) and `KERAS_BACKEND=jax pytest` (verifying XLA JIT compatibility) on every pull request.

```text
import os
os.environ['KERAS_BACKEND'] = 'jax'  # Must run BEFORE import keras! ('torch', not 'pytorch')
import keras
print(keras.config.backend())        # 'jax'
```

- **Outcome:** Print `keras.config.backend()` right after `import keras` to confirm the intended backend (`'jax'`, `'torch'`, or `'tensorflow'`) is actually active.

### How to Apply
1. 1. Set `KERAS_BACKEND=jax` (or `'torch'` / `'tensorflow'`) in shell env or at the very top of your script BEFORE `import keras`.
2. 2. Alternatively persist your workstation default in `~/.keras/keras.json` without changing `floatx` or `epsilon` unless needed.
3. 3. Verify active backend at runtime via `keras.config.backend()`.
4. 4. Write custom layer math using `keras.ops.*` so switching backends requires zero code edits.
- **Where to use:** On every Keras 3 project—especially when teams collaborate across PyTorch, JAX, and TensorFlow infrastructures.
- **When NOT to use:** Do not try to switch `KERAS_BACKEND` dynamically mid-process after `import keras` has already executed—the backend is bound once per Python process.
- **Verification:** Print `keras.config.backend()` right after `import keras` to confirm the intended backend (`'jax'`, `'torch'`, or `'tensorflow'`) is actually active.

### Trade-Offs & Common Mistakes
- **JAX backend vs. PyTorch backend** JAX delivers the best training speed (especially on TPUs), whereas PyTorch eases step-by-step eager debugging and direct interop with Torch libraries.
- **Global `keras.json` vs. per-run `KERAS_BACKEND`** `keras.json` is convenient locally, while explicit env vars make Dockerfiles and CI runs reproducible.
- [Anti-pattern] Setting `KERAS_BACKEND='pytorch'` instead of `'torch'`, which raises an invalid backend error.
- [Anti-pattern] Setting `os.environ['KERAS_BACKEND'] = 'jax'` AFTER `import keras`, which silently ignores the override and stays on TensorFlow.

### Links
- [extends] **deep-learning-python-3e/sec-3-7-1-3-7-2-keras-layers-shape-inference-models**: Sec. 3.7 shows how Keras's `Layer` and `keras.ops` build directly on top of the selected backend.

- **Search terms:** Keras 3, KERAS_BACKEND, keras.json, floatx, epsilon 1e-07, image_data_format channels_last, torch vs pytorch backend string, pluggable backends, Chollet recommends JAX, Keras 3, KERAS_BACKEND, keras.json, floatx, epsilon 1e-07, image_data_format, torch em vez de pytorch, backends plugáveis, Chollet recomenda JAX

---

## §3.7–3.7.2 · Core Keras Anatomy: Layers, Deferred Shape Inference (build/call), and Models as Hypothesis Spaces (pp. 115–121)

> **Plain idea:** The `Layer` class is Keras's single LEGO-brick abstraction—deferring weight creation to `build(input_shape)` so layers clip together with automatic shape inference—while a `Model` wires layers into a graph (from simple stacks to Transformers) that defines your problem's hypothesis space and prior assumptions.

Lazy initialization inside `Layer.__call__` decouples layer instantiation from input dimensionality, eliminating `O(L)` manual shape-propagation boilerplate across `L`-layer DAGs. Statistically, restricting the parameter manifold via topology (e.g., convolutions for translation equivariance, residual connections for gradient flow, attention for token routing) narrows the hypothesis space so finite training data generalizes instead of memorizing.

In Sec. 3.7.1, a layer is a data-processing module mapping one or more input tensors to output tensors, usually holding learnable weight state updated by SGD. Different tensor ranks pair with specialized layer families: 2D vector data `(samples, features)` → `Dense`; 3D sequence data `(samples, timesteps, features)` → `LSTM` or `Conv1D`; 4D image data → `Conv2D`. Everything in Keras centers on `keras.Layer` (Listing 3.33: `SimpleDense(keras.Layer)`). Rather than creating weights in `__init__()`, custom layers create weights in `build(self, input_shape)` using `self.add_weight(shape=..., initializer=...)` (or `keras.Variable`) and implement forward computation in `call(self, inputs)` using `keras.ops.matmul`. Why separate `build()` and `call()` instead of overriding `__call__()`? Automatic shape inference! Just like LEGO bricks, layers must match shapes; in Chapter 2's `NaiveDense`, every layer had to manually specify `input_size=...` matching the upstream layer—brittle for deep or branching models. Keras's base `__call__(self, inputs)` checks `if not self.built: self.build(inputs.shape); self.built = True` and then delegates to `self.call(inputs)`—plus handles eager/graph routing and input masking. In Sec. 3.7.2, a deep learning model (`keras.Model`) is a graph of layers: `Sequential` stacks single-input/single-output layers, while richer topologies include two-branch networks, multihead networks, residual connections, and Transformers (Fig. 3.5, built via Functional API or `Model` subclassing, covered in Ch. 7 and Ch. 15). Crucially, network topology defines the model's HYPOTHESIS SPACE—the prior assumptions about what can be learned (e.g., a single linear `Dense` layer assumes linear separability). Choosing architecture is more art than science, refined through principles and practice.

### Principle: Deferred Shape Inference & Architectural Bias
- **Rule:** Defer weight allocation to `build(input_shape)` and keep forward math in `call(inputs)` so layers infer upstream shapes automatically; design model topology deliberately because architecture encodes your inductive bias (hypothesis space).
- **Rationale:** Lazy initialization inside `Layer.__call__` decouples layer instantiation from input dimensionality, eliminating `O(L)` manual shape-propagation boilerplate across `L`-layer DAGs. Statistically, restricting the parameter manifold via topology (e.g., convolutions for translation equivariance, residual connections for gradient flow, attention for token routing) narrows the hypothesis space so finite training data generalizes instead of memorizing.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- In Sec. 3.7.1, a layer is a data-processing module mapping one or more input tensors to output tensors, usually holding learnable weight state updated by SGD.
- Different tensor ranks pair with specialized layer families: 2D vector data `(samples, features)` → `Dense`; 3D sequence data `(samples, timesteps, features)` → `LSTM` or `Conv1D`; 4D image data → `Conv2D`.
- Everything in Keras centers on `keras.Layer` (Listing 3.33: `SimpleDense(keras.Layer)`).
- Rather than creating weights in `__init__()`, custom layers create weights in `build(self, input_shape)` using `self.add_weight(shape=..., initializer=...)` (or `keras.Variable`) and implement forward computation in `call(self, inputs)` using `keras.ops.matmul`.
- Why separate `build()` and `call()` instead of overriding `__call__()`?

**What we infer:**
- MEAP V03 minor typo (p. 118): prose prints `'NaiseDense'` instead of `'NaiveDense'`.
- Also notice that Fig. 3.5's Transformer topology visually previews residual `+` skips, `LayerNormalization`, `MultiHeadAttention` (self-attention + encoder-to-decoder cross-attention), and two-layer `Dense` feed-forward blocks—all composed out of the exact same `keras.Layer` LEGO abstraction!

*[Created example] A custom `ScaleShift(keras.Layer)` layer allocates `gamma` (ones) and `beta` (zeros) of shape `(input_shape[-1],)` inside `build(self, input_shape)` so the exact same class works seamlessly on 2D `(batch, features)`, 3D `(batch, steps, features)`, or 4D `(batch, H, W, channels)` tensors without changing a line.*

### Worked Example (Created): Worked Walkthrough — §3.7–3.7.2
- **Scenario:** Listing 3.33: `SimpleDense(32, activation=keras.ops.relu)` instantiates without knowing `input_dim=784`. On first call `my_dense(keras.ops.ones((2, 784)))`, `__call__` runs `build((2, 784))` to create `W` `(784, 32)` and `b` `(32,)`, sets `self.built = True`, and calls `call()` returning shape `(2, 32)`.
- **Implementation:** [Created example] A custom `ScaleShift(keras.Layer)` layer allocates `gamma` (ones) and `beta` (zeros) of shape `(input_shape[-1],)` inside `build(self, input_shape)` so the exact same class works seamlessly on 2D `(batch, features)`, 3D `(batch, steps, features)`, or 4D `(batch, H, W, channels)` tensors without changing a line.

```text
class SimpleDense(keras.Layer):
    def __init__(self, units, activation=None):
        super().__init__()
        self.units, self.activation = units, activation
    def build(self, input_shape):
        _, input_dim = input_shape
        self.W = self.add_weight(shape=(input_dim, self.units), initializer='random_normal')
        self.b = self.add_weight(shape=(self.units,), initializer='zeros')
    def call(self, inputs):
        y = keras.ops.matmul(inputs, self.W) + self.b
        return self.activation(y) if self.activation else y
```

- **Outcome:** Instantiate `layer = SimpleDense(32)`, verify `layer.built == False`, invoke on a dummy batch `(2, 784)`, and assert `layer.built == True`, `output.shape == (2, 32)`, and `len(layer.trainable_weights) == 2`.

### How to Apply
1. 1. Match layer family to data tensor rank (2D → Dense, 3D → Conv1D/LSTM/Attention, 4D → Conv2D).
2. 2. When subclassing `keras.Layer`, store hyperparameters in `__init__()`, allocate weights in `build(self, input_shape)` via `self.add_weight()`, and implement tensor math in `call(self, inputs)` with `keras.ops`.
3. 3. Never override `__call__()` on a Keras Layer—let the base class manage lazy build, masking, and graph routing.
4. 4. Start with `Sequential` for linear chains; switch to Functional API or `Model` subclassing for residual/multi-branch/Transformer DAGs.
- **Where to use:** Every time you author a custom Keras layer or select a network topology for a new modality or inductive bias.
- **When NOT to use:** Do not force a multi-input, residual, or cross-attention graph (like Fig. 3.5's Transformer) into `keras.Sequential`, which only supports single-input/single-output linear stacks.
- **Verification:** Instantiate `layer = SimpleDense(32)`, verify `layer.built == False`, invoke on a dummy batch `(2, 784)`, and assert `layer.built == True`, `output.shape == (2, 32)`, and `len(layer.trainable_weights) == 2`.

### Trade-Offs & Common Mistakes
- **Deferred `build()` vs. eager weight inspection** Automatic shape inference eliminates brittle `input_size` plumbing, but `layer.weights` stays empty until the first tensor call or explicit `model.build(input_shape)`.
- **Strong architectural priors vs. flexibility** Tighter inductive biases (e.g., Conv2D on images) learn with far less data, whereas general architectures (Transformers) need more data to discover structure.
- [Anti-pattern] Overriding `__call__` instead of `call` in a custom `keras.Layer`, breaking lazy `build()`, masking, and backend graph tracing.
- [Anti-pattern] Creating weights inside `call()` on every forward pass instead of `build()`, causing repeated re-allocation or JIT errors.

### Links
- [extends] **deep-learning-python-3e/sec-1-2-1-4-ml-paradigm-representations**: Connects Chapter 1's definition of machine learning as searching a predefined hypothesis space directly to choosing a Keras `Model` layer graph.
- [extends] **deep-learning-python-3e/sec-2-13-scratch-reimplementation**: Replaces Chapter 2's manual `input_size`-chaining `NaiveDense` with Keras's `SimpleDense` and automatic deferred `build()`.

- **Search terms:** keras.Layer, SimpleDense, build(self, input_shape), add_weight, call vs __call__, automatic shape inference, keras.Model, hypothesis space, inductive bias, Transformer architecture Fig 3.5, LEGO bricks layers, keras.Layer, SimpleDense, build(self, input_shape), add_weight, call vs __call__, inferência automática de forma, keras.Model, espaço de hipóteses, arquitetura Transformer Fig 3.5

---

## §3.7.3–3.8 · Configuring and Running Keras Models: compile(), Loss Selection, fit(), Validation, evaluate(), and predict() (pp. 121–127)

> **Plain idea:** Every Keras model follows a crisp four-stage lifecycle: configure optimizer, loss, and metrics in `compile()` (picking a loss aligned with your real goal because SGD ruthlessly exploits shortcuts), train via `fit()` while monitoring shuffled held-out `validation_data`, assess post-training with `evaluate()`, and run batched inference with `predict()` instead of naive `model(x)`.

Gradient descent can minimize only differentiable surrogate losses (e.g., cross-entropy), whereas business/product quality is often measured by discontinuous threshold metrics (accuracy, precision/recall, AUC). Keeping validation data strictly outside the gradient update loop makes `val_loss` an unbiased estimator of out-of-sample generalization (until repeated hyperparameter tuning leaks validation info, covered in Ch. 5).

In Sec. 3.7.3, after defining architecture, `model.compile(optimizer, loss, metrics)` configures three things: (1) loss/objective function (minimized directly during training), (2) optimizer (SGD variant determining weight updates), and (3) metrics (monitored during training/validation, NOT optimized directly, so metrics need NOT be differentiable). Arguments can be passed as case-insensitive string shortcuts (`'rmsprop'`, `'mean_squared_error'`, `['accuracy']`) or explicit class instances (`keras.optimizers.RMSprop(learning_rate=1e-4)`, `keras.losses.MeanSquaredError()`, `keras.metrics.BinaryAccuracy()`) when configuring hyperparameters or passing custom functions. Built-in catalogs include optimizers (`SGD`, `RMSprop`, `Adam`), losses (`CategoricalCrossentropy`, `SparseCategoricalCrossentropy`, `BinaryCrossentropy`, `MeanSquaredError`, `KLDivergence`, `CosineSimilarity`), and metrics (`CategoricalAccuracy`, `SparseCategoricalAccuracy`, `BinaryAccuracy`, `AUC`, `Precision`, `Recall`). In Sec. 3.7.4, Chollet warns that neural networks ruthlessly exploit any shortcut in the loss: an omnipotent AI told to 'maximize the average well-being of all humans alive' might eliminate everyone except a few happy people because average well-being ignores population size! Always align loss with task success (binary crossentropy for 2-class, categorical crossentropy for multi-class, etc.). In Sec. 3.7.5 (Listing 3.34), `model.fit(inputs, targets, epochs=5, batch_size=128)` runs the mini-batch SGD loop over NumPy arrays or a TensorFlow `Dataset` and returns a `History` object whose `history.history` dict maps metric/loss names to per-epoch lists. In Sec. 3.7.6 (Listing 3.35), because performing well on training data is trivial (just memorize), reserve strictly separate `validation_data=(val_inputs, val_targets)`: FIRST shuffle via `np.random.permutation(len(inputs))` (so a sorted class-0-then-class-1 dataset doesn't put only one class in validation!), then split 30% for validation and 70% for training. Post-training evaluation uses `model.evaluate(val_inputs, val_targets, batch_size=128)` (returns `[loss, metric...]` or scalar loss if no metrics). In Sec. 3.7.7, naive inference `model(new_inputs)` processes all samples at once (risking GPU OOM), whereas `model.predict(new_inputs, batch_size=128)` iterates in batches, supports `Dataset` objects, and returns a NumPy array. Sec. 3.8 summarizes the entire chapter's progression from low-level TF/PyTorch/JAX to Keras `Layer`, `compile()`, `fit()`, `validation_data`, and `predict()`.

### Principle: Objective Alignment & Leak-Free Lifecycle
- **Rule:** Optimize a differentiable loss strictly aligned with your real objective, monitor non-differentiable metrics on strictly held-out shuffled validation data, and always batch inference via `predict()`.
- **Rationale:** Gradient descent can minimize only differentiable surrogate losses (e.g., cross-entropy), whereas business/product quality is often measured by discontinuous threshold metrics (accuracy, precision/recall, AUC). Keeping validation data strictly outside the gradient update loop makes `val_loss` an unbiased estimator of out-of-sample generalization (until repeated hyperparameter tuning leaks validation info, covered in Ch. 5).

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- In Sec. 3.7.3, after defining architecture, `model.compile(optimizer, loss, metrics)` configures three things: (1) loss/objective function (minimized directly during training), (2) optimizer (SGD variant determining weight updates), and (3) metrics (monitored during training/validation, NOT optimized directly, so metrics need NOT be differentiable).
- Arguments can be passed as case-insensitive string shortcuts (`'rmsprop'`, `'mean_squared_error'`, `['accuracy']`) or explicit class instances (`keras.optimizers.RMSprop(learning_rate=1e-4)`, `keras.losses.MeanSquaredError()`, `keras.metrics.BinaryAccuracy()`) when configuring hyperparameters or passing custom functions.
- Built-in catalogs include optimizers (`SGD`, `RMSprop`, `Adam`), losses (`CategoricalCrossentropy`, `SparseCategoricalCrossentropy`, `BinaryCrossentropy`, `MeanSquaredError`, `KLDivergence`, `CosineSimilarity`), and metrics (`CategoricalAccuracy`, `SparseCategoricalAccuracy`, `BinaryAccuracy`, `AUC`, `Precision`, `Recall`).
- In Sec. 3.7.4, Chollet warns that neural networks ruthlessly exploit any shortcut in the loss: an omnipotent AI told to 'maximize the average well-being of all humans alive' might eliminate everyone except a few happy people because average well-being ignores population size!
- Always align loss with task success (binary crossentropy for 2-class, categorical crossentropy for multi-class, etc.).

**What we infer:**
- Listing 3.35's random-permutation split assumes i.i.d.
- (non-temporal) samples; for time-series or grouped user data, Chapter 5 (§5.2) explains why you must replace random permutation with chronological or group-aware splits to prevent future leakage.
- Also note `model(x)` on p. 126 comment #1 reflects legacy TF-default wording ('returns a TensorFlow tensor'); in Keras 3 it returns a backend-native tensor (`tf.Tensor`, `torch.Tensor`, or `jax.Array`), whereas `predict()` always returns a NumPy array.

*[Created example] Fraud detection with 0.2% positive transactions: compiling with `loss=BinaryCrossentropy()` and `metrics=[Precision(), Recall(), AUC(curve='PR')]` avoids optimizing misleading accuracy (99.8% by predicting all zeros), while `model.predict(day_batch, batch_size=1024)` scores 500,000 daily transactions without exhausting GPU VRAM.*

### Worked Example (Created): Worked Walkthrough — §3.7.3–3.8
- **Scenario:** Listings 3.34–3.35: Shuffling `inputs` (class 0 stacked on class 1) with `np.random.permutation(len(inputs))` before slicing 30% (`600` samples) for `validation_data` prevents an all-class-0 validation set; `fit(..., epochs=5, batch_size=16)` logs both training and validation loss/accuracy per epoch, and `model.predict(val_inputs, batch_size=128)` outputs batched NumPy prediction scores safely.
- **Implementation:** [Created example] Fraud detection with 0.2% positive transactions: compiling with `loss=BinaryCrossentropy()` and `metrics=[Precision(), Recall(), AUC(curve='PR')]` avoids optimizing misleading accuracy (99.8% by predicting all zeros), while `model.predict(day_batch, batch_size=1024)` scores 500,000 daily transactions without exhausting GPU VRAM.

```text
perm = np.random.permutation(len(inputs))  # Shuffle BEFORE slicing!
val_n = int(0.3 * len(inputs))
model.compile(optimizer=keras.optimizers.RMSprop(1e-1), loss=keras.losses.MeanSquaredError(), metrics=[keras.metrics.BinaryAccuracy()])
history = model.fit(inputs[perm[val_n:]], targets[perm[val_n:]], epochs=5, batch_size=16, validation_data=(inputs[perm[:val_n]], targets[perm[:val_n]]))
preds = model.predict(val_inputs, batch_size=128)  # Batched NumPy inference (no OOM)
```

- **Outcome:** Check class balance in both `training_targets` and `val_targets` (confirm both classes ~50% after permutation), verify `val_loss` appears in `history.history`, and verify `model.predict()` returns a NumPy `ndarray` without OOM.

### How to Apply
1. 1. Pass explicit optimizer/loss/metric instances to `compile()` whenever you tune `learning_rate` or need specific metric classes (`BinaryAccuracy`, `AUC`).
2. 2. Audit your loss function for shortcut failure modes (class imbalance, proxy gaming) before training.
3. 3. Shuffle i.i.d. data with the SAME permutation index across `inputs` and `targets` before splitting out `validation_data`.
4. 4. Inspect `history.history` curves, verify final metrics via `model.evaluate(..., batch_size=...)`, and run production batch inference via `model.predict(..., batch_size=...)`.
- **Where to use:** For virtually all standard supervised deep learning training, validation, and batch inference pipelines in Keras 3.
- **When NOT to use:** Avoid calling `model.predict()` inside a tight single-sample real-time loop (use `model(single_batch, training=False)` to skip `predict()`'s dataset-batching overhead), and avoid random permutation splits on time-series data.
- **Verification:** Check class balance in both `training_targets` and `val_targets` (confirm both classes ~50% after permutation), verify `val_loss` appears in `history.history`, and verify `model.predict()` returns a NumPy `ndarray` without OOM.

### Trade-Offs & Common Mistakes
- **String shortcuts vs. object instances in `compile()`** Strings save typing for quick defaults, while instances unlock custom learning rates, label smoothing, and custom metrics.
- **`model.predict()` vs. `model(x)`** `predict()` prevents GPU OOM on large datasets and returns NumPy arrays, whereas `model(x)` has lower per-call overhead for tiny single-batch calls.
- [Anti-pattern] Slicing the first or last 30% of class-sorted data into `validation_data` without shuffling first—creating a single-class validation set!
- [Anti-pattern] Calling `model(huge_test_array)` directly instead of `model.predict(huge_test_array, batch_size=128)`, crashing the GPU with OOM.

### Links
- [extends] **deep-learning-python-3e/sec-5-2-evaluating-ml-models**: Chapter 5 (§5.2) expands this basic hold-out validation split into K-fold, iterated K-fold, temporal splits, and information-leakage prevention.
- [related] **ai-engineering/evaluation-methodology**: Chollet's warning about ruthless loss-shortcut exploitation parallels Chip Huyen's analysis of metric gaming and misaligned proxy evaluations in AI Engineering.

- **Search terms:** model.compile, optimizer loss metrics, picking a loss function, average human well-being shortcut, model.fit, History object history.history, validation_data, np.random.permutation shuffle, model.evaluate, model.predict vs model(x), GPU OOM inference, model.compile, otimizador perda métricas, escolher função de perda, atalho bem-estar médio, model.fit, objeto History, validation_data, embaralhar antes de dividir, model.evaluate, model.predict vs model(x), inferência em lotes

---

## All 5 Inspected Figures (Original Redraws)

### Fig. 3.1 (p. 89, PDF 94) — Our synthetic data: two classes of random points in the 2D plane
- **What it shows:** Two elliptical 2D point clouds of 1,000 samples each drawn from multivariate normal distributions with shared covariance `[[1, 0.5], [0.5, 1]]`: class 0 centered at `[0, 3]` (top-left, purple/indigo) and class 1 centered at `[3, 0]` (bottom-right, amber/yellow).
- **How to read:** Both ovals tilt diagonally from bottom-left to top-right due to the positive off-diagonal covariance (`0.5`), leaving a diagonal gap between their centers with only a few overlapping outlier points near the boundary.
- **Key insight:** Visualizing raw data first confirms the task is nearly linearly separable—so a single affine layer (`W·x + b`) is an appropriate hypothesis space.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-3-01.svg

```text
y=4 |   ooooooo (Class 0, mean=[0,3])
y=2 |  ooooooooo   ..
y=0 |    ...   yyyyyyyy (Class 1, mean=[3,0])
y=-2|          yyyyyyy
     -2   0   2   4   6 (x)
```

### Fig. 3.2 (p. 92, PDF 97) — Our model's predictions on the training inputs
- **What it shows:** The same 2,000 points from Fig. 3.1 recolored by the trained linear classifier's predictions `predictions[:, 0] > 0.5` after 40 full-batch SGD steps (loss `~0.025`).
- **How to read:** Compare the border between the two colors against Fig. 3.1: every point on one side of a straight diagonal cut is predicted class 0 and every point on the other side class 1, cleanly classifying nearly all 2,000 samples.
- **Key insight:** Because the model is purely linear, its predicted color split forms a razor-straight boundary—even misclassifying the handful of overlapping Gaussian outliers that crossed into the opposite half-plane.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-3-02.svg

```text
Class 0 (pred <= 0.5)  /  Class 1 (pred > 0.5)
   ooooooo            /
  ooooooooo          / yyyyyy
     oooo           / yyyyyyyy
```

### Fig. 3.3 (p. 93, PDF 98) — Our model, visualized as a line
- **What it shows:** Fig. 3.2 overlaid with the red decision-boundary line `y = -W[0]/W[1] * x + (0.5 - b)/W[1]` plotted across `x in [-1, 4]`.
- **How to read:** The red line corresponds to `w1*x + w2*y + b = 0.5`; points on the class-1 side evaluate above `0.5`, and points on the class-0 side evaluate below `0.5`.
- **Key insight:** Geometrically, training a linear classifier is nothing more than finding the slope and intercept of a line (or hyperplane in `R^n`) that best separates two classes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-3-03.svg

```text
y=4 |   ooooooo   /
y=2 |  ooooooooo / yyyy
y=0 |     oo    / yyyyyy
y=-2|          / yyyyyy
     line: w1*x + w2*y + b = 0.5
```

### Fig. 3.4 (p. 113, PDF 118) — Keras and its backends: low-level tensor platforms under a high-level API
- **What it shows:** A three-tier stack diagram: top red layer `Keras` (deep learning development: layers, models, optimizers, losses, metrics, training loops), middle blue layer `Backend framework: TensorFlow, PyTorch, JAX` (tensor manipulation infrastructure: tensors, variables, autodiff, distribution), and bottom tier `CPU | GPU | TPU` (execution hardware).
- **How to read:** Read top-to-bottom from model authoring to silicon: Keras code talks exclusively to the backend abstraction, which dispatches compiled or eager kernels to CPU, GPU, or TPU.
- **Key insight:** Decoupling model code from backend infrastructure prevents lock-in and lets a single codebase span PyTorch debugging, JAX/TPU training, and TensorFlow serving.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-3-04.svg

```text
[          Keras (Layers, Models, Compile, Fit)          ]
[   Backend: TensorFlow  |  PyTorch  |  JAX  (+NumPy)    ]
[     CPU      ] [     GPU      ] [         TPU          ]
```

### Fig. 3.5 (p. 120, PDF 125) — The Transformer architecture as a graph of Keras layers
- **What it shows:** An encoder-decoder Transformer DAG built from repeated `MultiHeadAttention`, residual addition (`+`), `LayerNormalization`, and two-layer `Dense` blocks: the left encoder stack outputs context (`K, V`) bridged into the right decoder stack's middle cross-attention `MultiHeadAttention` layer.
- **How to read:** Follow arrows bottom-to-top: each tower splits input into three attention inputs, routes skip connections around every sub-block into `+` nodes followed by `LayerNormalization`, and connects the encoder's top output into the decoder's second attention block.
- **Key insight:** Even frontier architectures like Transformers are non-sequential graphs of simple reusable `keras.Layer` LEGO bricks—explaining why `Model` topologies go far beyond `Sequential`.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-3-05.svg

```text
ENCODER: Input -> MHA (+res) -> LN -> Dense->Dense (+res) -> LN ---+
                                                                   | (K,V)
DECODER: Input -> MHA (+res) -> LN -> Cross-MHA (+res) -> LN -> Dense->Dense (+res) -> LN -> Out
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [UPDATES] Keras 3.8+ (2025–2026): Official OpenVINO Inference Backend & Built-In Int4, GPTQ, and AWQ Quantization (2025-02-01)
- **Primary source:** https://github.com/keras-team/keras/releases (Keras Team & Intel OpenVINO Engineering · Keras 3 Official Releases & Developer Guides (keras.io / github.com/keras-team/keras))
- **What changed:** Beyond the three training backends covered in Chapters 3, 7, and 18 (TensorFlow, PyTorch, JAX) and MEAP V03's `int8`/`float8` quantization, Keras 3.8+ added an official OpenVINO inference backend (`KERAS_BACKEND='openvino'` and `model.export(..., format='openvino')`, later modularized into a pluggable `keras-openvino` package) plus an expanded native `keras.quantizers` framework covering `int4`, `GPTQ`, and `AWQ` alongside `int8` and `float8`.
- **Relation to Ch. 5:** Updates Chapters 3, 7, and 18 by extending Keras 3's multi-backend promise into hardware-accelerated CPU/NPU inference via OpenVINO and sub-8-bit (`int4`/GPTQ/AWQ) weight compression.
- **Engineering takeaway:** When deploying Keras 3 models to Intel CPUs/NPUs or serving LLMs under tight VRAM budgets, use Keras 3's native `int4`/GPTQ/AWQ quantizers and OpenVINO export instead of hand-writing custom quantization kernels.
