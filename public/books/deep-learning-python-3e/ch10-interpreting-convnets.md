# DLWP3 Chapter 10: Interpreting what convnets learn

- **Book:** Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)
- **Edition:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Pages:** pp. 354–386 (PDF 359–391)
- **URL:** https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch10-interpreting-convnets
- **Verification:** 9.5/10 (2026-12-31) · Ledger 42/44 extracted

> **Plain-language summary:** Convnets are visually transparent, not black boxes: intermediate activation grids reveal an information-distillation pipeline with rising sparsity; input-space gradient ascent across TF, PyTorch, and JAX exposes a Fourier-like filter bank from edges to natural motifs; and Grad-CAM weights the final conv feature maps by top-class gradients to answer both why a prediction fired and where the object sits.

## §10.1 · Opening the 'Black Box': Visualizing Intermediate Activations, Rising Sparsity & Information Distillation (pp. 354–363)

> **Plain idea:** Convnets are NOT inscrutable black boxes—because their internal feature maps represent visual concepts, you can plot every channel of every intermediate layer for a test image. Watching those grids across depth reveals that a convnet is an information distillation pipeline: early layers act as edge detectors retaining raw appearance, while deeper layers grow increasingly abstract, class-focused, and sparse—just like human visual memory.

Why Interpretability Matters & Three Core Techniques (pp. 354–355): Knowing *why* a classifier called a truck a 'fridge' is essential in debugging and high-stakes human-in-the-loop domains like medical imaging. Convnets expose three accessible visualization tools: (1) Intermediate activations (how layers decompose a given input), (2) Filter visualization via input-space gradient ascent (what pattern each filter looks for), and (3) Class Activation Heatmaps / Grad-CAM (which spatial regions drove a specific class prediction).

Multi-Output Activation Extractor on an Unseen Cat Image (pp. 355–361, Listings 10.1–10.6, Figs. 10.1–10.3): Load Ch. 8's `convnet_from_scratch_with_augmentation.keras`, load an unseen test cat photo (`load_img(..., target_size=(180, 180))` -> `img_to_array` -> `np.expand_dims(..., axis=0)` giving `(1, 180, 180, 3)`, Listings 10.1–10.2), and build a multi-output Functional model `activation_model = keras.Model(inputs=model.input, outputs=layer_outputs)` returning all 9 `Conv2D` and `MaxPooling2D` tensors at once (Listings 10.3–10.4). Because each intermediate 3D feature map has width, height, and depth (channels) where **each channel encodes relatively independent features**, the proper way to visualize these feature maps is by **independently plotting the contents of every channel as a 2D image** (p. 355). Plotting a single channel (`first_layer_activation[0, :, :, 5]`, 6th channel of `(1, 178, 178, 32)`, Listing 10.5, Fig. 10.2) reveals a diagonal edge detector (note: exact channel indices are non-deterministic across training runs!). Plotting every channel of all 9 layers in a standardized grid (`images_per_row=16`, zero channels kept zero, Listing 10.6, Fig. 10.3) reveals three universal laws:

Three Universal Properties & The Bicycle-from-Memory Analogy (pp. 361–363, Fig. 10.4): (1) Layer 1 acts as a bank of edge detectors retaining almost all original visual detail; (2) Deeper layers become progressively more abstract and less visually recognizable—dropping appearance details while magnifying class-relevant concepts ('cat ear', 'cat eye'); and (3) Sparsity increases sharply with depth—almost all Layer-1 filters fire, while many deep channels stay completely blank (meaning that specific learned pattern is absent from this input). Thus a convnet is an information distillation pipeline analogous to human perception—which is why humans can identify a bicycle instantly yet struggle to draw one accurately from memory (Fig. 10.4).

### Principle: Inspect Multi-Output Feature Maps to Audit Information Distillation
- **Rule:** Wrap any Functional convnet in a multi-output `activation_model` tapping every `Conv2D`/`MaxPooling2D` layer and inspect its channel grids to verify healthy edge-to-part progression and detect dead (all-zero) layers.
- **Rationale:** Intermediate activation grids expose dying ReLUs, broken input scaling, and spatial collapse long before aggregate accuracy tells you *where* inside the stack the representation failed.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet introduces convnet interpretability, builds the 9-output `activation_model` over Ch. 8's augmented convnet (Listings 10.1–10.6, Figs. 10.1–10.3), documents the 3 laws of intermediate activations (early edges, rising abstraction, rising sparsity), defines deep networks as information distillation pipelines, and connects them to human bicycle-memory drawings (Fig. 10.4, pp. 354–363).

**What we infer:**
- MEAP V03 errata verified on PDF pp. 359–368: (1) p. 354 says 'we'll cover four of the most accessible and useful ones' and then lists 3! (2) p. 355 prints a placeholder `TODO` under `model.summary(line_length=80)`. (3) Listing 10.5 is titled 'Visualizing the fifth channel' while indexing `[:, :, :, 5]` (which Fig. 10.2 correctly calls the 'Sixth channel', 0-indexed!). (4) Prose figure numbers (`10.12`, `9.13`, `10.14`, `9.15`) are 2e remnants corresponding to `Figs. 10.1–10.4`. (5) In Listing 10.6, dividing by `channel_image.std()` can divide by zero if a constant non-zero map occurs—add `+ 1e-5` in production!

*Worked example follows Listings 10.1, 10.3–10.5 directly (verified from PDF pp. 361–363).*

### Worked Example (Created): 9-Output Functional Activation Extractor & Channel Visualization (Listings 10.1, 10.3–10.5)
- **Scenario:** Inspecting how every `Conv2D` and `MaxPooling2D` layer inside a trained Dogs vs. Cats convnet decomposes an unseen cat image.
- **Implementation:** Preprocess the image into `(1, 180, 180, 3)`, wrap `model.input -> [layer.output ...]` in `activation_model`, call `.predict(img_tensor)`, and inspect channel 5 of layer 0.

```text
import keras, numpy as np, matplotlib.pyplot as plt
from keras import layers

# Listing 10.1: Single-image batch tensor (1, 180, 180, 3)
def get_img_array(img_path, target_size=(180, 180)):
    img = keras.utils.load_img(img_path, target_size=target_size)
    return np.expand_dims(keras.utils.img_to_array(img), axis=0)

# Listing 10.3-10.4: 1-input -> 9-output activation extractor
layer_outputs = [l.output for l in model.layers if isinstance(l, (layers.Conv2D, layers.MaxPooling2D))]
layer_names   = [l.name   for l in model.layers if isinstance(l, (layers.Conv2D, layers.MaxPooling2D))]
activation_model = keras.Model(inputs=model.input, outputs=layer_outputs)

activations = activation_model.predict(get_img_array(img_path))  # list of 9 NumPy arrays
first_layer_activation = activations[0]                          # (1, 178, 178, 32)
plt.matshow(first_layer_activation[0, :, :, 5], cmap="viridis")  # 6th channel edge detector
```

- **Outcome:** Returns all 9 intermediate feature maps in one forward pass, visualizing exact edge detectors in Layer 1 and rising sparsity up through `conv2d_4 (7×7×512)`.

### How to Apply
1. Build your model with the Functional API so `layer.output` nodes are directly accessible (Ch. 7 Sec. 7.2.2).
2. Preprocess a single unseen test image into a rank-4 batch `(1, H, W, C)` matching training preprocessing.
3. Construct `activation_model = keras.Model(inputs=model.input, outputs=layer_outputs)` and call `.predict()`.
4. Normalize non-zero channels (`(x - mean) / (std + 1e-5) * 64 + 128`, clipped `[0, 255]`) and display layer grids with `cmap='viridis'`.
- **Where to use:** Debugging newly trained scratch convnets, diagnosing dead ReLU layers (all channels blank), and teaching/auditing how visual hierarchy develops across depth.
- **When NOT to use:** Explaining *why* a specific class probability won (use Grad-CAM in Sec. 10.7 for class-attributable spatial localization!).
- **Verification:** Layer 1 shows crisp edge/color maps across nearly all channels; middle/deep layers show increasingly sparse, localized hotspots rather than 100% blank dead layers.

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Forgetting `np.expand_dims(array, axis=0)` and crashing on missing batch axis `(180, 180, 3)` vs. `(1, 180, 180, 3)`.
- [Anti-pattern] Expecting channel index `5` to be the exact same diagonal edge detector after retraining from a new random seed.
- [Anti-pattern] Dividing by zero (`std == 0`) when normalizing constant or all-zero channels without guarding `channel_image.sum() != 0` and `+ 1e-5`.

### Links
- [prerequisite] **deep-learning-python-3e/ch07**: Depends directly on Chapter 7's Functional API multi-output graph introspection (`layer.output`) to tap all 9 intermediate tensors.
- [related] **deep-learning-python-3e/ch08**: Visually inspects the exact `convnet_from_scratch_with_augmentation.keras` model trained in Chapter 8 Sec. 8.5.

- **Search terms:** intermediate activations, activation_model, multi-output model, viridis, diagonal edge detector, sparsity increases with depth, information distillation pipeline, bicycle from memory, Fig 10.1, Fig 10.2, Fig 10.3, Fig 10.4

---

## §10.2–10.5 · Input-Space Gradient Ascent Across TF, PyTorch & JAX + `model.predict(x)` vs. `model(x)` (pp. 363–369)

> **Plain idea:** To see the exact visual pattern a convnet filter responds to maximally, freeze the weights and run stochastic gradient ASCENT on the input image pixels themselves! Because differentiating w.r.t. the input requires backend autograd, you MUST call `feature_extractor(image)` (differentiable!) rather than `.predict(image)`, crop 2 border pixels to avoid edge artifacts, and L2-normalize gradients (`ops.normalize(grads)`) in TensorFlow, PyTorch, or JAX.

Sec. 10.2 — Feature Extractor & Border-Safe Loss Function (pp. 363–366, Listings 10.7–10.10): Load pretrained `Xception(weights='imagenet', include_top=False)` (Listing 10.7), inspect its `Conv2D`/`SeparableConv2D` layer names (`block3_sepconv1`, `block6_sepconv1`, etc., Listing 10.8), and tap any target layer via `feature_extractor = keras.Model(inputs=model.input, outputs=model.get_layer(layer_name).output)` (Listing 10.9). Define `compute_loss(image, filter_index)` taking `ops.mean(activation[:, 2:-2, 2:-2, filter_index])`—explicitly excluding the outer 2 border pixels to prevent border artifacts. Normalize gradients via `grads = ops.normalize(grads)` (dividing by L2 norm) so step magnitudes stay smooth and consistent across layers!

Critical Distinction — `model.predict(x)` vs. `model(x)` (p. 365): Both evaluate a model on `x`, but they serve opposite jobs: `model.predict(x)` loops over batches and converts outputs to NumPy (scales to massive arrays, **NOT differentiable**!); `model(x)` runs in-memory on backend tensors (does not auto-batch large arrays, **IS differentiable**!). Rule: always use `predict()` for inference, EXCEPT inside gradient loops (TensorFlow, PyTorch, JAX) where you MUST call `model(x)`.

Sec. 10.3–10.5 — Input-Space Gradient Ascent Across All 3 Backends (pp. 366–369, Listing 10.11):
• TensorFlow (Sec. 10.3, Listing 10.11): Decorate with `@tf.function`, open `with tf.GradientTape() as tape:`, call `tape.watch(image)` (MANDATORY because `image` is a plain Tensor, not a `tf.Variable`!), compute `grads = ops.normalize(tape.gradient(loss, image))`, and update `image += learning_rate * grads`.
• PyTorch (Sec. 10.4): Recreate a differentiable leaf tensor `image = image.clone().detach().requires_grad_(True)`, run `loss = compute_loss(...)`, `loss.backward()`, `grads = ops.normalize(image.grad)`, and `image = image + learning_rate * grads` (no `zero_grad()` needed because `image` is freshly detached each step!).
• JAX (Sec. 10.5): Build `grad_fn = jax.grad(compute_loss)` (differentiates arg 0 = `image`), decorate with `@jax.jit`, compute `grads = ops.normalize(grad_fn(image, filter_index))`, and return `image + learning_rate * grads`.

### Principle: Call `model(x)` for Gradients; Normalize Input Gradients by L2 Norm
- **Rule:** Whenever differentiating with respect to an input image (filter visualization, DeepDream, style transfer, adversarial checks), invoke `model(image)` directly, exclude border pixels from the loss, watch/detach the input tensor per backend, and normalize gradients with `ops.normalize(grads)`.
- **Rationale:** `predict()` breaks autodiff tapes by detaching to NumPy, border pixels suffer padding artifacts, and unnormalized input gradients vary wildly across layers—causing either frozen noise or blown-out saturation.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet builds the Xception `feature_extractor` (Listings 10.7–10.10), defines border-cropped `compute_loss`, explains `model.predict(x)` vs. `model(x)` (p. 365) and L2 gradient normalization (`ops.normalize`), and implements input-space gradient ascent across TensorFlow (Listing 10.11), PyTorch (Sec. 10.4), and JAX (Sec. 10.5, pp. 363–369).

**What we infer:**
- MEAP V03 erratum verified on PDF p. 372 (printed p. 367): Section 10.4 ('Gradient ascent in PyTorch') accidentally prints `keras.config.set_backend("tensorflow")` instead of `"torch"` (and calls `set_backend` before `import keras`; in real Python scripts set `os.environ['KERAS_BACKEND'] = 'torch'` before importing `keras`).

*Worked example aligns TF, PyTorch, and JAX input-space gradient ascent side by side (verified from PDF pp. 372–374).*

### Worked Example (Created): Multi-Backend Input-Space Gradient Ascent Step (TF, PyTorch, JAX — Secs. 10.3–10.5)
- **Scenario:** Maximizing the mean interior activation of a target Xception filter with respect to the input image tensor across all three Keras 3 backends.
- **Implementation:** Share one backend-agnostic `compute_loss` via `keras.ops`, and write the thin backend-specific gradient step (`tape.watch` / `requires_grad_(True)` / `jax.grad`).

```text
from keras import ops

def compute_loss(image, filter_index):
    activation = feature_extractor(image)                           # model(x), NOT .predict(x)!
    filter_activation = activation[:, 2:-2, 2:-2, filter_index]     # avoid border artifacts
    return ops.mean(filter_activation)

# --- TensorFlow (Listing 10.11) ---
@tf.function
def tf_ascent_step(image, filter_index, lr):
    with tf.GradientTape() as tape:
        tape.watch(image)                                           # required for non-Variable tensor!
        loss = compute_loss(image, filter_index)
    grads = ops.normalize(tape.gradient(loss, image))
    return image + lr * grads

# --- PyTorch (Sec. 10.4) ---
def torch_ascent_step(image, filter_index, lr):
    image = image.clone().detach().requires_grad_(True)
    loss = compute_loss(image, filter_index)
    loss.backward()
    grads = ops.normalize(image.grad)
    return image + lr * grads

# --- JAX (Sec. 10.5) ---
grad_fn = jax.grad(compute_loss)
@jax.jit
def jax_ascent_step(image, filter_index, lr):
    grads = ops.normalize(grad_fn(image, filter_index))
    return image + lr * grads
```

- **Outcome:** All three backends compute identical L2-normalized input gradients to synthesize maximal-response filter patterns.

### How to Apply
1. Tap the target layer via `keras.Model(inputs=model.input, outputs=model.get_layer(name).output)`.
2. Call `feature_extractor(image)` directly—never `.predict(image)`—inside the loss function.
3. Crop 2 border pixels (`activation[:, 2:-2, 2:-2, filter_index]`) before averaging.
4. In TF remember `tape.watch(image)`; in PyTorch remember `.clone().detach().requires_grad_(True)`; in JAX pass `image` as arg 0 to `jax.grad`.
5. Normalize gradients with `ops.normalize(grads)` before adding `learning_rate * grads`.
- **Where to use:** Filter visualization, DeepDream, neural style transfer, saliency maps, and adversarial input probing—any workflow differentiating w.r.t. inputs instead of weights.
- **When NOT to use:** Never use `model(x)` on an unbatched 50,000-image inference array—that causes OOM; use `model.predict(x, batch_size=...)` whenever gradients aren't needed.
- **Verification:** Confirm `grads` is non-None and non-zero (`float(ops.max(ops.abs(grads))) > 0`) on step 1, and that `compute_loss` increases monotonically over 30 ascent steps.

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Forgetting `tape.watch(image)` in TensorFlow (`tape.gradient` silently returns `None` because plain Tensors aren't auto-watched!).
- [Anti-pattern] Calling `feature_extractor.predict(image)` inside `compute_loss` and breaking backpropagation.
- [Anti-pattern] Subtracting gradients (`image -= lr * grads`, gradient DESCENT) instead of adding (`image += lr * grads`, gradient ASCENT) when maximizing filter activation.

### Links
- [prerequisite] **deep-learning-python-3e/ch03**: Reuses Chapter 3's three-backend autodiff primitives (`GradientTape`, PyTorch `.backward()`, `jax.grad`)—now differentiating inputs instead of layer weights.
- [related] **deep-learning-python-3e/ch07**: Complements Chapter 7 Sec. 7.4's multi-backend custom loops by applying the same TF/PyTorch/JAX idioms to model interpretability.

- **Search terms:** gradient ascent in input space, model.predict vs model(x), differentiable, tape.watch, requires_grad_, jax.grad, ops.normalize, L2 norm, border artifacts, block3_sepconv1

---

## §10.6 · Synthesizing Filter Grids, Deprocessing & The Fourier Filter-Bank Hierarchy (`block2` → `block8`) (pp. 369–373)

> **Plain idea:** Running 30 normalized gradient ascent steps (`lr=10.0`) from uniform gray noise (`[0.4, 0.6]`), then standardizing and center-cropping away 25 border pixels (`200×200 -> 150×150`), turns raw filter weights into vivid visual patterns. Stitching 64 filters across `block2_sepconv1`, `block4_sepconv1`, and `block8_sepconv1` shows convnets work like a hierarchical Fourier transform: directional edges/colors -> compound textures -> feathers, eyes, and leaves.

Filter Synthesis & Deprocessing Pipeline (pp. 369–371, Listings 10.12–10.13, Fig. 10.5): `generate_filter_pattern(filter_index)` initializes a `(1, 200, 200, 3)` image with `keras.random.uniform(minval=0.4, maxval=0.6)` and runs `iterations = 30` ascent steps with `learning_rate = 10.`. Because the resulting float array falls outside `[0, 255]`, `deprocess_image(image)` normalizes it to mean `0` / std `1`, scales `* 64 + 128`, clips to `[0, 255]`, center-crops `image[25:-25, 25:-25, :]` (`150×150`) to eliminate edge artifacts, and casts to `uint8`. Visualizing `block3_sepconv1` reveals crisp horizontal water/fur-like lines (Fig. 10.5).

Stitching 64-Filter Layer Grids & The Fourier Filter-Bank Analogy (pp. 371–373, Listing 10.14, Fig. 10.6): Running `generate_filter_pattern` over the first `64` filters and tiling them into an `8×8` canvas (`margin=5`, saved via `keras.utils.save_img(...)`) across `block2_sepconv1`, `block4_sepconv1`, and `block8_sepconv1` reveals how a convnet 'sees'. Just as a Fourier transform decomposes a 1D signal onto a bank of cosine waves, each convnet layer decomposes its visual input onto a learned bank of spatial filters whose complexity grows with depth: (1) early layers (`block2`) encode directional edges, stripes, and colors; (2) middle layers (`block4`) encode compound textures, grids, and scales; (3) deep layers (`block8`) resemble natural object textures—feathers, eyes, leaves.

### Principle: Inspect Filter Banks Across Depth to Verify Learned Visual Vocabulary
- **Rule:** Synthesize filter patterns from mid-gray noise with L2-normalized ascent and 25-pixel center cropping across early, middle, and deep layers to audit whether your convnet learned rich multi-scale features instead of noisy dead filters.
- **Rationale:** Healthy convnets always exhibit a clean Fourier-like progression from oriented edges -> textures -> natural motifs; muddy or blank filter grids diagnose poor initialization, collapsed training, or domain mismatch.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet implements `generate_filter_pattern` (30 iterations, `lr=10.`, `[0.4, 0.6]` uniform init, Listing 10.12), `deprocess_image` (standardize + 25px center crop, Listing 10.13, Fig. 10.5), the 8×8 64-filter grid generator (Listing 10.14), and explains the Fourier filter-bank hierarchy across `block2_sepconv1`, `block4_sepconv1`, and `block8_sepconv1` (Fig. 10.6, pp. 369–373).

**What we infer:**
- MEAP V03 errata verified on PDF pp. 374–376: (1) Listing 10.12 comment #3 says Xception expects `[0, 1]` so it picks `[0.4, 0.6]`—note that `xception.preprocess_input` actually scales to `[-1, 1]` (`0.4..0.6` still works smoothly as a mid-positive noise init, though `[-0.1, 0.1]` is true mid-gray in Xception space). (2) On p. 370 code calls `filter_index=2`, Fig. 10.5 caption says '2nd channel', and prose on p. 371 says 'filter 0' (inconsistent index copy-editing!). (3) Prose on p. 370 says 'figure 10.16' instead of `Figure 10.5`.

*Worked example follows Listings 10.12–10.13 directly (verified from PDF pp. 374–375).*

### Worked Example (Created): Filter Pattern Synthesis & Border-Free Deprocessing (Listings 10.12–10.13)
- **Scenario:** Generating a crisp `150×150` visual pattern showing what Xception's `block3_sepconv1` filter maximally responds to.
- **Implementation:** Initialize `(1, 200, 200, 3)` uniform noise, run 30 ascent steps at `lr=10.0`, standardize to `[0, 255]`, and crop 25 pixels off every side.

```text
import keras
from keras import ops

def generate_filter_pattern(filter_index, img_size=200, iterations=30, learning_rate=10.0):
    image = keras.random.uniform(minval=0.4, maxval=0.6, shape=(1, img_size, img_size, 3))
    for _ in range(iterations):
        image = gradient_ascent_step(image, filter_index, learning_rate)
    return image[0]

def deprocess_image(image):
    image -= ops.mean(image)
    image /= (ops.std(image) + 1e-5)           # guard against dead filter std == 0
    image *= 64
    image += 128
    image = ops.clip(image, 0, 255)
    image = image[25:-25, 25:-25, :]           # center crop 200x200 -> 150x150 (no border artifacts)
    return ops.convert_to_numpy(ops.cast(image, dtype="uint8"))
```

- **Outcome:** Produces crisp, artifact-free `150×150` filter-pattern tiles suitable for stitching into an `8×8` diagnostic layer grid.

### How to Apply
1. Initialize a `200×200×3` random noise image centered near mid-range (`[0.4, 0.6]`).
2. Run `30` normalized gradient ascent steps (`lr=10.0`).
3. Standardize, scale `*64 + 128`, clip `[0, 255]`, and crop 25 pixels from each border (`150×150`).
4. Compare grids from early (`block2`), middle (`block4`), and deep (`block8`) layers side by side.
- **Where to use:** Auditing pretrained or custom convnet filter banks across depth to confirm multi-scale feature diversity and inspect what textures deep layers encode.
- **When NOT to use:** Debugging why one specific photo was misclassified—filter visualization is input-independent (use Grad-CAM in Sec. 10.7 for per-image diagnosis!).
- **Verification:** Early layers show oriented edges/stripes, middle layers show grids/scales, and deep layers show intricate natural textures rather than flat gray noise.

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Skipping the 25-pixel center crop (`image[25:-25, 25:-25, :]`), leaving ugly padding-edge stripes around every tile.
- [Anti-pattern] Dividing by `ops.std(image)` without `+ 1e-5` when visualizing a dead filter (produces `NaN` black tiles!).
- [Anti-pattern] Running on a layer whose filters are never activated by `[0.4, 0.6]` noise (staying completely gray) without checking gradient magnitude.

### Links
- [related] **deep-learning-python-3e/ch08**: Provides direct visual proof of Chapter 8's spatial-hierarchy claim (edges -> textures -> natural motifs) inside pretrained Xception.

- **Search terms:** generate_filter_pattern, deprocess_image, center crop 25px, Fourier transform analogy, block2_sepconv1, block4_sepconv1, block8_sepconv1, filter bank, feathers eyes leaves, Fig 10.5, Fig 10.6

---

## §10.7–10.8 · Grad-CAM Class Activation Heatmaps Across TF, PyTorch & JAX: Answering 'Why' and 'Where' (pp. 373–386)

> **Plain idea:** Grad-CAM (Selvaraju et al., 2017) is the single most practical debugging tool for image classifiers: it weights every channel of the last convolutional feature map by the spatially averaged gradient of the top predicted class with respect to that channel, then overlays the ReLU-clamped heatmap onto the original photo—answering BOTH *why* the model chose that class and *where* the object sits.

Grad-CAM Intuition & Model Splitting (Sec. 10.7, pp. 373–376, Listings 10.15–10.17, Fig. 10.7): Load full pretrained `Xception(weights='imagenet')` (INCLUDING the top 1,000-class classifier this time!). Preprocess the savanna photo of two African elephants (mother + calf) to `(1, 299, 299, 3)` via `xception.preprocess_input` (Listing 10.15); `decode_predictions(preds, top=3)` yields `African_elephant` (`87.0%`, class index `386`), `tusker` (`7.7%`), and `Indian_elephant` (`2.4%`). Split Xception into two Functional sub-models at `block14_sepconv2_act`: (1) `last_conv_layer_model` (`model.inputs -> block14_sepconv2_act`, shape `(1, 10, 10, 2048)`, Listing 10.16) and (2) `classifier_model` (`avg_pool -> predictions`, Listing 10.17).

Multi-Backend Top-Class Gradient Retrieval (Secs. 10.7.1–10.7.3, pp. 377–382, Listing 10.18):
• TensorFlow (Sec. 10.7.1, Listing 10.18): Compute `last_conv_layer_output = last_conv_layer_model(img_array)`, open `with tf.GradientTape() as tape: tape.watch(last_conv_layer_output)`, get `top_class_channel = preds[:, ops.argmax(preds[0])]`, and call `grads = tape.gradient(top_class_channel, last_conv_layer_output)`.
• PyTorch (Sec. 10.7.2): Detach & watch via `last_conv_layer_output = last_conv_layer_output.clone().detach().requires_grad_(True)`, run `top_class_channel.backward()`, and read `grads = last_conv_layer_output.grad`.
• JAX (Sec. 10.7.3): Wrap `classifier_model` inside `loss_fn(last_conv_layer_output)` returning scalar `top_class_channel[0]`, build `grad_fn = jax.grad(loss_fn)`, and call `grads = grad_fn(last_conv_layer_output)`.
In all three backends, convert `grads` and `last_conv_layer_output` to NumPy via `ops.convert_to_numpy(...)`.

Channel Importance Weighting, ReLU Clamping & Superimposition (Sec. 10.7.4 & 10.8, pp. 382–386, Listings 10.19–10.21, Figs. 10.8–10.9): Compute `pooled_grads = np.mean(grads, axis=(0, 1, 2))` (importance scalar per channel of shape `(2048,)`), multiply each channel `last_conv_layer_output[:, :, i] *= pooled_grads[i]`, average across channels `heatmap = np.mean(last_conv_layer_output, axis=-1)` (Listing 10.19), clamp negatives via `np.maximum(heatmap, 0)` and divide by `np.max(heatmap)` to get the normalized `10×10` heatmap (Listing 10.20, Fig. 10.8). Finally, colorize with the `jet` colormap, resize to original photo dimensions, and blend at 40% opacity (`jet_heatmap * 0.4 + img`, Listing 10.21, Fig. 10.9). Strikingly, the calf's large ears fire most intensely—revealing the exact visual cue separating African from Indian elephants! Chapter 10 Summary (Sec. 10.8): intermediate activations, filter visualizations, and Grad-CAM together make convnets remarkably transparent and debuggable.

### Principle: Audit Every High-Stakes Vision Classifier with Grad-CAM Before Deployment
- **Rule:** Split any trained Functional convnet at its last convolutional layer, run Grad-CAM across true positives and misclassifications, and verify that peak heatmaps fall on the actual target object—never on spurious background cues, watermarks, or hospital tags.
- **Rationale:** High test accuracy can hide fatal shortcut learning (e.g., classifying snow background as 'wolf' or X-ray ruler markings as 'tumor'); Grad-CAM exposes spatial shortcut bias in seconds with zero bounding-box labels.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet cites Selvaraju et al. (2017) Grad-CAM, runs full pretrained Xception on the African elephants photo (`87%` idx `386`, Listing 10.15, Fig. 10.7), splits at `block14_sepconv2_act` (Listings 10.16–10.17), implements top-class gradients in TF (Listing 10.18), PyTorch (Sec. 10.7.2), and JAX (Sec. 10.7.3), computes pooled-gradient channel weighting + ReLU heatmap + 40%-opacity `jet` overlay (Listings 10.19–10.21, Figs. 10.8–10.9), and closes with Sec. 10.8 summary (pp. 373–386).

**What we infer:**
- MEAP V03 errata & compatibility notes verified on PDF pp. 384–389: (1) p. 379 has typo `.backard()` instead of `.backward()`. (2) Prose figure numbers (`10.18`, `10.19`, `10.20`) are 2e remnants corresponding to `Figs. 10.7–10.9`. (3) In Listing 10.21 (p. 384), `matplotlib.cm.get_cmap('jet')` is deprecated in Matplotlib >= 3.7 (use `matplotlib.colormaps['jet']`), and guard `np.max(heatmap)` with `+ 1e-8` in case all positive weighted activations are zero. (4) For better colorblind accessibility in production dashboards, consider `turbo` or `inferno` colormaps alongside `jet`.

*Worked example follows Listings 10.16–10.20 directly (verified from PDF pp. 381–388).*

### Worked Example (Created): End-to-End Grad-CAM Pipeline on Pretrained Xception (Listings 10.16–10.20)
- **Scenario:** Explaining why Xception predicted `African_elephant` (87%, idx 386) and localizing the exact driving region on the photo.
- **Implementation:** Split Xception at `block14_sepconv2_act`, differentiate `preds[:, top_idx]` w.r.t. the last conv output, weight channels by `pooled_grads`, ReLU-clamp, and normalize.

```text
import keras, numpy as np, tensorflow as tf
from keras import ops

model = keras.applications.Xception(weights="imagenet")  # include_top=True!
last_conv = model.get_layer("block14_sepconv2_act")
last_conv_model = keras.Model(model.inputs, last_conv.output)

clf_in = keras.Input(shape=last_conv.output.shape[1:])
x = clf_in
for name in ("avg_pool", "predictions"):
    x = model.get_layer(name)(x)
classifier_model = keras.Model(clf_in, x)

# TF version (Listing 10.18; swap for PyTorch .backward() or jax.grad in Sec. 10.7.2-10.7.3)
conv_out = last_conv_model(img_array)                    # (1, 10, 10, 2048)
with tf.GradientTape() as tape:
    tape.watch(conv_out)
    preds = classifier_model(conv_out)
    top_channel = preds[:, ops.argmax(preds[0])]
grads = ops.convert_to_numpy(tape.gradient(top_channel, conv_out))
conv_out = ops.convert_to_numpy(conv_out)[0].copy()

# Listings 10.19-10.20: Gradient pooling -> channel weighting -> ReLU + normalize
pooled_grads = np.mean(grads, axis=(0, 1, 2))            # (2048,)
for i in range(pooled_grads.shape[-1]):
    conv_out[:, :, i] *= pooled_grads[i]
heatmap = np.mean(conv_out, axis=-1)                     # (10, 10)
heatmap = np.maximum(heatmap, 0) / (np.max(heatmap) + 1e-8)
```

- **Outcome:** Produces the `10×10` class activation heatmap (Fig. 10.8) that—when upsampled and blended at 40% opacity (Fig. 10.9)—spotlights the elephant calf's ears and face.

### How to Apply
1. Load the full classification model (`include_top=True`) and confirm its top prediction on the target image.
2. Split the model into `last_conv_layer_model` (inputs -> final conv activation) and `classifier_model` (final conv -> predictions).
3. Compute gradients of the target class channel w.r.t. `last_conv_layer_output` using your backend's autograd (`GradientTape`, `.backward()`, or `jax.grad`).
4. Pool gradients spatially (`np.mean(grads, axis=(0, 1, 2))`), weight each conv channel, average across channels, apply `np.maximum(heatmap, 0)`, and divide by `np.max(heatmap)`.
5. Colorize with a colormap (`jet`/`turbo`), resize to original image resolution, and superimpose at ~40% opacity.
- **Where to use:** Debugging misclassifications, auditing medical/industrial/autonomous vision models for spurious shortcut bias, and weak zero-bbox object localization.
- **When NOT to use:** Fine-grained pixel-exact segmentation boundaries—the last conv grid is coarse (e.g., `10×10`), so Grad-CAM gives approximate region heatmaps rather than crisp pixel masks (use segmentation networks for pixel masks!).
- **Verification:** Run Grad-CAM on 20 random validation errors AND 20 confident correct predictions; confirm hotspots center consistently on foreground target anatomy/objects rather than background corners or artifacts.

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Forgetting `np.maximum(heatmap, 0)` (ReLU clamp)—mixing negative evidence from competing classes into the positive class heatmap.
- [Anti-pattern] Passing `include_top=False` when setting up Grad-CAM (you need the classifier layers to compute the class probability gradient!).
- [Anti-pattern] Treating a plausible-looking Grad-CAM blob as formal proof of model safety—Grad-CAM is a debugging microscope, not a statistical fairness guarantee.

### Links
- [related] **deep-learning-python-3e/ch06**: Operationalizes Chapter 6's target-leakage and data-bias auditing for computer vision by visually exposing when classifiers cheat using background cues.
- [related] **ai-engineering/ch03**: Pairs with Chip Huyen's error-analysis workflow: inspecting Grad-CAM overlays on top failure cases tells engineers whether to fix data, augmentation, or architecture.

- **Search terms:** Grad-CAM, class activation map, CAM, Selvaraju 2017, block14_sepconv2_act, African elephant, idx 386, pooled_grads, jet colormap, superimposed_img, interpretability, shortcut learning, Fig 10.7, Fig 10.8, Fig 10.9

---

## All 9 Inspected Figures (Original Redraws)

### Fig. 10.1 (p. 357, PDF 362) — Test Image Preprocessing & Multi-Output Activation Extractor
- **What it shows:** Single unseen cat image resized to (1, 180, 180, 3) and fed into a 9-output Functional activation_model capturing all 5 Conv2D and 4 MaxPooling2D outputs.
- **How to read:** Read left-to-right from image preprocessing through activation_model to the 9 output feature map shapes descending from (178,178,32) to (7,7,512).
- **Key insight:** Functional API graph accessibility lets you tap every intermediate conv/pool tensor in three lines of code without modifying or retraining the network.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-10-01.svg

```text
cat.jpg -> (1,180,180,3) -> activation_model -> [conv2d (178x178x32) ... conv2d_4 (7x7x512)]
```

### Fig. 10.2 (p. 359, PDF 364) — Single Channel Activation: Layer 1 Channel 5 (6th Channel)
- **What it shows:** Viridis heatmap of first_layer_activation[0, :, :, 5] firing brightly along diagonal contours of the cat image while remaining dark purple elsewhere.
- **How to read:** Bright yellow/green pixels mark strong positive filter matches; dark purple indicates absence of that edge orientation.
- **Key insight:** Individual Layer-1 channels specialize in simple oriented edge/color detectors, though exact channel numbers vary across random training seeds.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-10-02.svg

```text
first_layer_activation[0, :, :, 5] (178x178, viridis) -> Diagonal edge detector
```

### Fig. 10.3 (p. 361, PDF 366) — Activations Across Depth: Information Distillation & Rising Sparsity
- **What it shows:** Side-by-side comparison of conv2d -> conv2d_2 -> conv2d_3 -> conv2d_4 channel grids showing increasing blank (sparse) channels and rising semantic abstraction.
- **How to read:** Scan left-to-right across the four depth cards: dark blank tiles climb from ~6% in Layer 1 to >70% in the final conv layer.
- **Key insight:** A convnet acts as an information distillation pipeline: discarding raw appearance details while magnifying sparse, class-specific concepts.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-10-03.svg

```text
Layer 1 (dense edges) -> Mid (textures) -> Deep (~half blank) -> Top (sparse class signal)
```

### Fig. 10.4 (p. 363, PDF 368) — Why Humans Can't Draw a Bicycle from Memory (Visual Distillation)
- **What it shows:** Schematic contrast between a flawed memory drawing (miswired frame triangles) and a real diamond-frame bicycle—illustrating human visual abstraction.
- **How to read:** Compare the red memory sketch on the left with the accurate green double-triangle diamond frame + rear chain drive on the right.
- **Key insight:** Like deep convnets, human visual perception discards low-level pixel geometry once it has distilled high-level semantic identity ('bicycle').
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-10-04.svg

```text
[Flawed Memory Sketch] vs. [True Diamond-Frame Bicycle] -> Perceptual Information Distillation
```

### Fig. 10.5 (p. 370, PDF 375) — Visualizing a Filter via Input-Space Gradient Ascent
- **What it shows:** Three-step filter synthesis loop: uniform noise [0.4, 0.6] -> 30 L2-normalized ascent steps (lr=10.0) -> standardize + 25px crop -> horizontal fur/water pattern for block3_sepconv1.
- **How to read:** Follow the blue arrows from initialization through differentiable ascent and deprocessing to the synthesized texture on the right.
- **Key insight:** Input-space gradient ascent requires calling model(image) (not .predict) and L2-normalizing gradients so patterns emerge cleanly.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-10-05.svg

```text
Noise [0.4,0.6] -> 30x (image += 10 * normalize(dLoss/dImage)) -> Crop 150x150 -> Filter Pattern
```

### Fig. 10.6 (p. 372, PDF 377) — Filter Bank Complexity Across Xception Depth (Fourier Analogy)
- **What it shows:** Three-tier filter bank progression in Xception: block2_sepconv1 (directional edges/stripes) -> block4_sepconv1 (compound textures/grids) -> block8_sepconv1 (natural motifs: feathers, eyes, leaves).
- **How to read:** Compare rows top-to-bottom as filter patterns grow from simple oriented lines to intricate organic textures.
- **Key insight:** Each convnet layer acts like a learned Fourier filter bank decomposing inputs onto increasingly complex visual basis patterns.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-10-06.svg

```text
block2 (edges/colors) -> block4 (grids/textures) -> block8 (feathers, eyes, leaves)
```

### Fig. 10.7 (p. 374, PDF 379) — Grad-CAM Setup: Test Picture & Split Xception Sub-Models
- **What it shows:** Mother and calf African elephants photo (299×299×3) passed through split Xception (last_conv_layer_model -> classifier_model) yielding top-3 predictions: African_elephant 87.0% (idx 386), tusker 7.7%, Indian_elephant 2.4%.
- **How to read:** Follow input -> last_conv_layer_model (10×10×2048) -> classifier_model (1000 probs) -> top-3 bar chart on the right.
- **Key insight:** Splitting a Functional classifier at its final conv layer isolates the exact intermediate tensor needed to backpropagate class-importance gradients.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-10-07.svg

```text
elephant.jpg (299x299) -> block14_sepconv2_act (10x10x2048) -> avg_pool/predictions -> African_elephant 87% (idx 386)
```

### Fig. 10.8 (p. 383, PDF 388) — Standalone Grad-CAM Class Activation Heatmap (10×10)
- **What it shows:** Normalized 10×10 viridis class activation grid alongside the exact 4-step NumPy pipeline: pool gradients -> weight channels -> channel mean -> ReLU clamp + normalize [0, 1].
- **How to read:** Bright yellow/green cells in rows 2–4 / cols 3–6 mark the coarse spatial region that contributed most positively to African_elephant.
- **Key insight:** ReLU clamping (np.maximum(heatmap, 0)) isolates positive class evidence, discarding pixels that favor rival classes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-10-08.svg

```text
pooled_grads = mean(grads) -> conv_out *= pooled_grads -> heatmap = max(mean(conv_out), 0) / max
```

### Fig. 10.9 (p. 385, PDF 390) — Grad-CAM Overlay: Explaining 'Why' and 'Where' (African Elephant)
- **What it shows:** Upsampled jet-colored heatmap blended at 40% opacity over the African elephants photo, spotlighting the calf's large ears and face as peak evidence.
- **How to read:** Warm red/yellow zones mark peak African_elephant attribution (especially the calf's ears); green/blue zones contribute weakly or not at all.
- **Key insight:** Grad-CAM answers both 'why' (large ears distinguish African vs. Indian elephants) and 'where' (weak object localization without bounding-box labels).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-10-09.svg

```text
jet_heatmap * 0.4 + original_img -> Peak hotspot on calf's ears & head
```
