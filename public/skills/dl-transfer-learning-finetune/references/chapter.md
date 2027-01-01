# Reference Chapter for `dl-transfer-learning-finetune`

# DLWP3 Chapter 8: Image classification

- **Book:** Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)
- **Edition:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Pages:** pp. 282–331 (PDF 287–336)
- **URL:** https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch08-image-classification
- **Verification:** 9.5/10 (2026-12-31) · Ledger 60/71 extracted

> **Plain-language summary:** Convnets achieve dramatic data efficiency on visual tasks because local shared kernels exploit translation invariance and spatial hierarchies; on realistic small datasets (2,000 images), you progress from a scratch baseline (78.6%) through CPU-parallel data augmentation + Dropout (83.9%) to pretrained ImageNet feature extraction (98.1%–98.4%) and low-LR fine-tuning (98.6%) while keeping BatchNormalization layers frozen.

## §8.1 · Convnets, Local Translation-Invariant Convolutions, Padding, Strides & Max-Pooling (pp. 282–295)

> **Plain idea:** Dense layers learn global patterns across every pixel, so a digit shifted a few pixels looks brand new. Convolutional layers slide small shared 3×3 kernels across the image to learn local, translation-invariant patterns that stack—thanks to MaxPooling2D downsampling—into spatial hierarchies from edges to parts to whole objects.

Historical Context & First Convnet Benchmark (pp. 282–285, Listings 8.1–8.4): Computer vision sparked deep learning's rise between 2011 and 2015—starting with Dan Ciresan winning ICDAR 2011 (Chinese characters) and IJCNN 2011 (German traffic signs), followed by Hinton's group winning ImageNet in Fall 2012, before overcoming community skepticism to become dominant by 2016. On MNIST (`(28, 28, 1)`), a tiny Functional convnet (`Conv2D(64, 3) -> MaxPooling2D(2) -> Conv2D(128, 3) -> MaxPooling2D(2) -> Conv2D(256, 3) -> GlobalAveragePooling2D -> Dense(10, softmax)`, `372,234` params = `1.42 MB`, `adam`, `sparse_categorical_crossentropy`, 5 epochs, batch size 64) reaches `99.1%` test accuracy vs. Ch. 2's dense model (`97.8%`)—a `~60%` relative error-rate reduction!

Sec. 8.1.1 — The Convolution Operation, Feature Maps, Padding & Strides (pp. 285–292, Figs. 8.1–8.7): Unlike `Dense` layers (global patterns), `Conv2D` extracts small 2D windows (`3×3` or `5×5`, Fig. 8.1), giving two decisive properties: (1) translation invariance (a pattern learned in one corner is recognized anywhere, making convnets dramatically more data-efficient) and (2) spatial hierarchies (Layer 1 learns edges/textures, Layer 2 learns parts like eyes/ears, deeper layers learn 'cat', Fig. 8.2). Convolutions operate on rank-3 feature maps `(height, width, channels)` where each output slice `output[:, :, n]` is a 2D response map for filter `n` (Fig. 8.3). At every valid spatial location, a `(window_h, window_w, input_depth)` patch is dot-multiplied by a shared learned kernel into a 1D vector `(output_depth,)` and spatially reassembled (Fig. 8.4). Spatial size shrinks for two reasons: (a) border effects (`padding='valid'` default shrinks a `5×5` map to `3×3` or `28×28` to `26×26`, Fig. 8.5; `padding='same'` pads +1 row/col per side for `3×3` or +2 for `5×5` to preserve size, Fig. 8.6), and (b) `strides > 1` (stride 2 downsamples width/height by 2×, Fig. 8.7).

Sec. 8.1.2 — Why Max-Pooling Beats No-Pooling, Strides, and Average-Pooling (pp. 292–295, Listing 8.5): `MaxPooling2D(pool_size=2)` halves spatial dimensions using a hardcoded `max` over `2×2` windows with stride 2. Removing max-pooling (Listing 8.5: `28×28 -> 26×26 -> 24×24 -> 22×22`, same `372,234` params!) fails for TWO reasons: (1) the third `Conv2D`'s `3×3` windows only see a tiny `7×7` receptive field in the original `28×28` digit—unable to form a global spatial hierarchy; and (2) averaging an overly huge `22×22` feature map inside `GlobalAveragePooling2D` destroys spatial information compared to averaging a condensed `3×3` map. Max-pooling outperforms strided convs and average-pooling in classification because feature maps encode pattern presence: computing dense unstrided features first and keeping the maximal activation avoids missing or diluting sparse visual patterns.

### Principle: Induce Spatial Hierarchies via Local Kernels + Aggressive Downsampling
- **Rule:** Alternate unstrided `Conv2D(3×3)` blocks with `MaxPooling2D(2)` so spatial dimensions shrink toward small grids (`3×3`–`7×7`) while channel depth grows (`64 -> 128 -> 256`), then bridge to the classifier with `GlobalAveragePooling2D()`.
- **Rationale:** Progressive downsampling expands each deeper filter's receptive field to cover the whole image while converting spatially distributed pixels into compact semantic channel vectors before global pooling.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet traces convnets' 2011–2016 rise (Ciresan 2011, Hinton ImageNet 2012, mainstream 2016), builds the 99.1%-accurate MNIST convnet (`372,234` params, Listings 8.1–8.4), explains local patterns, translation invariance, spatial hierarchies, feature/response maps, border effects (`valid` vs. `same`), strides, and max-pooling vs. no-pooling (Listing 8.5, `7×7` receptive field & `22×22` pooling loss, pp. 282–295).

**What we infer:**
- MEAP V03 errata verified on PDF pp. 293 & 295: (1) p. 288 prose states 'The example started with a depth of 32 and ended with a depth of 64' (leftover from 2nd edition; 3rd edition Listing 8.1 uses `64 -> 128 -> 256` and `GlobalAveragePooling2D` instead of 2e's `Flatten`). (2) Fig. 8.3's printed caption on p. 288 contains a raw HTML artifact `HTML: class="small-image"`. (3) Notice that in Python slice notation on p. 289, `input[i-1:i+1, ...]` is a 2-element slice in Python (exclusive stop)—true 3×3 indexing is `input[i-1:i+2, j-1:j+2, :]`.

*Worked example follows Listings 8.1–8.4 directly (verified from PDF pp. 288–290).*

### Worked Example (Created): Small Functional Convnet Achieving 99.1% on MNIST (Listings 8.1–8.4)
- **Scenario:** Replacing Chapter 2's flat dense MNIST classifier (97.8%) with a 3-stage convolutional hierarchy that respects 2D image geometry.
- **Implementation:** Keep inputs as 3D `(28, 28, 1)` tensors, alternate `Conv2D(3×3)` with `MaxPooling2D(2)`, collapse `(3, 3, 256)` via `GlobalAveragePooling2D()`, and train 5 epochs with `adam`.

```text
import keras
from keras import layers
from keras.datasets import mnist

inputs = keras.Input(shape=(28, 28, 1))
x = layers.Conv2D(filters=64, kernel_size=3, activation="relu")(inputs)   # (26, 26, 64) · 640 params
x = layers.MaxPooling2D(pool_size=2)(x)                                   # (13, 13, 64)
x = layers.Conv2D(filters=128, kernel_size=3, activation="relu")(x)       # (11, 11, 128) · 73,856 params
x = layers.MaxPooling2D(pool_size=2)(x)                                   # (5, 5, 128)
x = layers.Conv2D(filters=256, kernel_size=3, activation="relu")(x)       # (3, 3, 256) · 295,168 params
x = layers.GlobalAveragePooling2D()(x)                                    # (256,)
outputs = layers.Dense(10, activation="softmax")(x)                       # (10,) · 2,570 params
model = keras.Model(inputs=inputs, outputs=outputs)                       # Total: 372,234 params (1.42 MB)

(train_images, train_labels), (test_images, test_labels) = mnist.load_data()
train_images = train_images.reshape((60000, 28, 28, 1)).astype("float32") / 255
test_images = test_images.reshape((10000, 28, 28, 1)).astype("float32") / 255

model.compile(optimizer="adam", loss="sparse_categorical_crossentropy", metrics=["accuracy"])
model.fit(train_images, train_labels, epochs=5, batch_size=64)
test_loss, test_acc = model.evaluate(test_images, test_labels)            # ~0.991
```

- **Outcome:** Test accuracy climbs from `97.8%` (Ch. 2 Dense) to `99.1%`—cutting classification errors by roughly `60%` relative.

### How to Apply
1. Preserve spatial axes `(H, W, C)` instead of flattening images into 1D vectors.
2. Stack `Conv2D(filters, kernel_size=3, activation='relu')` followed by `MaxPooling2D(pool_size=2)`.
3. Double channel depth as spatial size halves (`64 -> 128 -> 256`) until the final feature map reaches `~3×3` to `~7×7`.
4. Use `padding='same'` when preserving spatial dimensions across layers matters (especially with residual connections in Ch. 9).
5. Finish with `GlobalAveragePooling2D()` + task-appropriate `Dense` head.
- **Where to use:** Any 2D grid-structured perceptual signal where local patterns repeat across space: natural images, medical scans, spectrograms, satellite imagery, and OCR.
- **When NOT to use:** Tabular data with unordered columns (adjacent columns have no spatial meaning—use Gradient Boosted Trees or MLPs instead).
- **Verification:** Inspect `model.summary()` to verify spatial dimensions shrink smoothly (`28 -> 13 -> 5 -> 3`) and final feature maps are compact (`<= 7×7`) before `GlobalAveragePooling2D()`.

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Omitting downsampling layers (Listing 8.5), leaving a tiny `7×7` receptive field and destroying spatial signal inside `GlobalAveragePooling2D` over a `22×22` map.
- [Anti-pattern] Feeding flattened `(784,)` vectors to `Conv2D` or forgetting the trailing channel axis (`(28, 28, 1)` for grayscale).
- [Anti-pattern] Stacking too many `MaxPooling2D(2)` layers on small inputs until spatial size hits `0` and crashes at build time.

### Links
- [extends] **deep-learning-python-3e/ch02**: Replaces Chapter 2's flat dense MNIST classifier (97.8%) with a spatial convnet (99.1%), illustrating how inductive bias cuts error by 60%.
- [prerequisite] **deep-learning-python-3e/ch09**: Establishes Conv2D, padding, strides, and MaxPooling fundamentals that Chapter 9 upgrades with residual connections, BatchNorm, and SeparableConv2D.

- **Search terms:** convnet, Conv2D, MaxPooling2D, GlobalAveragePooling2D, translation invariance, spatial hierarchy, feature map, response map, border effects, padding valid same, strides, receptive field, MNIST 99.1%

---

## §8.2–8.3 · Small-Data Computer Vision Toolbox, Dogs vs. Cats Setup & 5-Stage Scratch Convnet (pp. 295–302)

> **Plain idea:** In industry, most vision teams have a few thousand images—not millions. Chollet maps out a three-rung ladder for small image datasets (scratch convnet + augmentation -> pretrained feature extraction -> fine-tuning) and builds a balanced 5,000-image Dogs vs. Cats benchmark with a 5-stage convnet starting with `layers.Rescaling(1./255)`.

Sec. 8.2–8.2.1 — Small-Data Relevance & The Three-Rung Toolbox (pp. 295–296): 'Enough samples' is relative to model size and task complexity—thanks to local translation-invariant filters, a small well-regularized convnet can train from scratch on a few hundred to a few thousand images without hand-engineered features. Even more importantly, deep visual features are highly repurposable (transfer learning). Chollet lays out the chapter's progression on `2,000` training images (`1,000` val, `2,000` test): (1) naive scratch convnet (`~78.6%` test), (2) scratch + data augmentation + dropout (`~83.9%` test), (3) pretrained Xception feature extraction (`98.1%`–`98.4%` test), and (4) fine-tuning (`98.6%` test).

Sec. 8.2.2 — Downloading & Subsampling Dogs vs. Cats (pp. 296–299, Fig. 8.8, Listing 8.6): From Kaggle's 2013 Dogs vs. Cats competition (`25,000` variable-size color JPEGs, `12,500` per class, `543 MB` compressed; original 2013 winners hit `~95%` using all data), download programmatically in Colab via `kagglehub.login()` + `kagglehub.competition_download('dogs-vs-cats')` and `zipfile`. Copy deterministic disjoint subsets via `shutil.copyfile` (Listing 8.6) into `dogs_vs_cats_small/{train,validation,test}/{cat,dog}`: `0..999` for train (`2,000` total), `1000..1499` for validation (`1,000` total), and `1500..2499` for test (`2,000` total). Because all splits are 50/50 balanced, accuracy is an appropriate metric.

Sec. 8.3 — Scaling the Convnet to 180×180 RGB Images (pp. 299–302, Listings 8.7–8.8): Larger inputs `(180, 180, 3)` require two extra `Conv2D + MaxPooling2D` stages so feature maps shrink cleanly down to `(7, 7, 512)` before `GlobalAveragePooling2D()`—avoiding an oversized spatial map while progressively deepening channels (`32 -> 64 -> 128 -> 256 -> 512`). The model starts with `layers.Rescaling(1./255)` inside the graph (normalizing `[0, 255]` JPEGs to `[0, 1]`) and ends with `Dense(1, activation='sigmoid')`, totaling `1,569,089` trainable params (`5.99 MB`), compiled with `loss='binary_crossentropy'`, `optimizer='adam'`, `metrics=['accuracy']`.

### Principle: Shrink Space, Grow Channels, Embed Rescaling
- **Rule:** Match convnet depth to input resolution so final feature maps reach `~7×7` before global pooling, progressively doubling filter depth (`32 -> 512`), and put `layers.Rescaling(1./255)` inside the model so inference never forgets pixel scaling.
- **Rationale:** Embedding `Rescaling(1./255)` eliminates training/serving preprocessing skew; matching downsampling stages to image resolution ensures the top convolutional layer has a full-image receptive field.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet outlines the 3 small-data strategies (scratch, feature extraction, fine-tuning), walks through `kagglehub` + `shutil.copyfile` directory splitting (Listing 8.6, Fig. 8.8), and defines the 5-stage `180×180×3` binary convnet (`1,569,089` params, `5.99 MB`, Listings 8.7–8.8, pp. 295–302).

**What we infer:**
- MEAP V03 errata verified on PDF pp. 305–307: (1) The NOTE on p. 300 says feature map depth increases 'from 32 to 256' (leftover from 2e), whereas 3e Listing 8.7 and its `model.summary()` on p. 301 go `32 -> 64 -> 128 -> 256 -> 512` (`1,569,089` params). (2) Prose on p. 301 says 'you'll go with the RMSprop optimizer', while Listing 8.8 on p. 302 compiles with `optimizer='adam'`! (3) Prose on p. 299 says 'before we reach the Flatten layer' even though Listing 8.7 uses `GlobalAveragePooling2D()`.

*Worked example follows Listings 8.7–8.8 directly (verified from PDF pp. 305–307).*

### Worked Example (Created): 5-Stage Dogs vs. Cats Scratch Convnet with In-Model `Rescaling` (Listings 8.7–8.8)
- **Scenario:** Building a clean binary image classifier for `180×180` RGB JPEGs trained from scratch on only 2,000 samples.
- **Implementation:** Start with `Rescaling(1./255)`, stack 5 `Conv2D(3×3)` layers (`32..512`) separated by 4 `MaxPooling2D(2)` layers, pool spatially with `GlobalAveragePooling2D()`, and finish with 1 sigmoid unit.

```text
import keras
from keras import layers

inputs = keras.Input(shape=(180, 180, 3))
x = layers.Rescaling(1.0 / 255)(inputs)
for filters in (32, 64, 128, 256):
    x = layers.Conv2D(filters=filters, kernel_size=3, activation="relu")(x)
    x = layers.MaxPooling2D(pool_size=2)(x)
x = layers.Conv2D(filters=512, kernel_size=3, activation="relu")(x)   # (None, 7, 7, 512)
x = layers.GlobalAveragePooling2D()(x)                               # (None, 512)
outputs = layers.Dense(1, activation="sigmoid")(x)                   # 1,569,089 params (5.99 MB)
model = keras.Model(inputs=inputs, outputs=outputs)

model.compile(loss="binary_crossentropy", optimizer="adam", metrics=["accuracy"])
```

- **Outcome:** Produces the exact `1,569,089`-parameter (`5.99 MB`) architecture whose spatial maps descend `180 -> 89 -> 43 -> 20 -> 9 -> 7` before global pooling.

### How to Apply
1. Split raw images on disk into strictly disjoint `train/`, `validation/`, and `test/` class subdirectories before building any pipeline.
2. Pick a uniform input resolution (e.g., `180×180`) balancing detail against GPU memory.
3. Place `layers.Rescaling(1./255)` right after `keras.Input` when training from scratch on `[0, 255]` images.
4. Add enough `Conv2D + MaxPooling2D(2)` stages that the final conv output is around `5×5`–`9×9` before `GlobalAveragePooling2D()`.
- **Where to use:** Establishing a fast scratch baseline on small/medium image datasets (or domain-specific imagery like X-rays/microscopy where ImageNet pretraining may not align directly).
- **When NOT to use:** Whenever a strong pretrained vision backbone matches your domain and you need maximum accuracy immediately—jump to transfer learning (Sec. 8.6–8.8) after logging the scratch baseline.
- **Verification:** Confirm disjoint filenames across `train/`, `validation/`, and `test/` (zero overlap!) and confirm `model.summary()` reaches `(None, 7, 7, 512)` with `1,569,089` params.

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Forgetting `Rescaling(1./255)` and feeding raw `[0, 255]` floats into ReLU convnets (causes unstable large activations and slow/broken convergence).
- [Anti-pattern] Using `Flatten()` on `(7, 7, 512)` with only 2,000 training images, creating an unnecessarily huge parameter bottleneck right before the classifier.
- [Anti-pattern] Allowing duplicate or near-duplicate images to leak across `train/`, `validation/`, and `test/` folders.

### Links
- [related] **deep-learning-python-3e/ch06**: Applies Chapter 6's p. 220 loss/activation table (`sigmoid` + `binary_crossentropy`) and balanced-split accuracy rule directly to Dogs vs. Cats.
- [related] **ai-engineering/ch08**: Echoes Chip Huyen's dataset hygiene principle: deterministic, leak-free split construction comes before any model architecture tuning.

- **Search terms:** small dataset convnet, Dogs vs Cats, kagglehub, dogs_vs_cats_small, Rescaling 1/255, 180x180, GlobalAveragePooling2D vs Flatten, 1569089 params

---

## §8.4 · Image Pipelines with `image_dataset_from_directory`, `tf.data.Dataset` & Baseline Overfitting (pp. 302–308)

> **Plain idea:** Raw JPEGs on disk must be read, decoded to RGB, cast to float32, resized to a uniform grid, and batched asynchronously so the GPU never starves. `image_dataset_from_directory` returns a backend-agnostic `tf.data.Dataset` (usable with TF, PyTorch, or JAX!) with parallel `.map()` and `.prefetch()`—and pairing `fit()` with `ModelCheckpoint(save_best_only=True)` lets you reload the pre-overfitting peak (`78.6%` test accuracy) without retraining.

Sec. 8.4 — Automated Disk-to-Tensor Pipeline (pp. 302–303, Listing 8.9): Getting JPEGs into a convnet requires 5 steps: read files -> decode JPEG to RGB grids -> convert to floating-point tensors -> resize to shared size (`180×180`) -> pack into batches. `keras.utils.image_dataset_from_directory(dir, image_size=(180, 180), batch_size=batch_size)` automates all five by inferring class labels alphabetically from subdirectory names (`cat/`, `dog/`) and returning a ready-to-fit `tf.data.Dataset`.

Sec. 8.4.1 — Backend-Agnostic `tf.data.Dataset` Pipelines (pp. 303–305, Listings 8.10–8.14): Crucially, `tf.data.Dataset` works identically as a data loader across ALL Keras 3 backends—TensorFlow, PyTorch, and JAX! It provides multi-core CPU parallelization and asynchronous GPU prefetching via a functional API: `tf.data.Dataset.from_tensor_slices(array)` (Listing 8.10), iteration (Listing 8.11), `.batch(32)` (Listing 8.12), `.shuffle(buffer_size)` (shuffles elements within a fixed-size memory buffer of `buffer_size` elements rather than loading and shuffling the entire dataset in RAM at once, p. 304), `.prefetch(buffer_size)` (prefetches a buffer of elements into GPU memory for higher device utilization), and `.map(fn, num_parallel_calls=8)` (applies a transformation callable to each element) (Listing 8.13).

Fitting the Baseline & Diagnosing Overfitting (pp. 305–308, Listings 8.15–8.17, Fig. 8.9): Training the 5-stage scratch convnet for 50 epochs with `ModelCheckpoint(filepath='convnet_from_scratch.keras', save_best_only=True, monitor='val_loss')` shows textbook small-data overfitting (Fig. 8.9): training accuracy climbs linearly to `~100%` (loss `-> 0.003`), while validation accuracy plateaus around `80%–82%` and validation loss bottoms out (`~0.50` around epochs 10–22) before spiking up to `1.28`. Reloading the saved best checkpoint (`keras.models.load_model('convnet_from_scratch.keras')`, Listing 8.17) achieves `78.6%` test accuracy (±1 pt across random seeds) without having to manually retrain for fewer epochs.

### Principle: Stream & Prefetch Asynchronously; Checkpoint the Validation Minimum
- **Rule:** Build disk-to-tensor pipelines with `image_dataset_from_directory` + `tf.data` `.map(num_parallel_calls=...)` / `.prefetch()`, and always pair long runs with `ModelCheckpoint(save_best_only=True, monitor='val_loss')` so you evaluate the pre-overfitting peak.
- **Rationale:** Streaming decodes images on CPU cores while the GPU computes gradients, preventing I/O bottlenecks, and `save_best_only=True` captures the optimal stopping epoch automatically even when you deliberately train past overfitting to inspect the curves.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet details the 5 JPEG-to-tensor preprocessing steps, `image_dataset_from_directory` (Listing 8.9), backend-agnostic `tf.data.Dataset` methods (`from_tensor_slices`, `.batch`, `.shuffle`, `.prefetch`, `.map(..., num_parallel_calls=8)`, Listings 8.10–8.14), 50-epoch training with `ModelCheckpoint(save_best_only=True)` (Listings 8.15–8.16, Fig. 8.9), and best-checkpoint test evaluation (`78.6%`, Listing 8.17, pp. 302–308).

**What we infer:**
- MEAP V03 errata verified on PDF pp. 307–313: (1) Listing 8.9 (p. 303) sets `batch_size = 64`, whereas prose on p. 302 & p. 305 and Listing 8.14's printed output `(32, 180, 180, 3)` still show `32` (leftover from 2e). (2) On p. 308 prose says validation loss reaches its minimum 'after only ten epochs', while the actual Fig. 8.9 loss plot on p. 308 (PDF p. 313) hits its lowest value (`~0.50`) around epochs `20–22` before spiking to `1.28` at epoch 37.

*Worked example follows Listings 8.9 and 8.15–8.17 directly (verified from PDF pp. 308–313).*

### Worked Example (Created): Directory Image Pipeline + Best-Checkpoint Baseline Training (Listings 8.9, 8.15, 8.17)
- **Scenario:** Loading 5,000 Dogs vs. Cats JPEGs from disk into `tf.data.Dataset` batches, training 50 epochs, and evaluating the best `val_loss` checkpoint.
- **Implementation:** Call `image_dataset_from_directory` for each split, fit with `ModelCheckpoint(save_best_only=True, monitor='val_loss')`, and reload before calling `.evaluate(test_dataset)`.

```text
import keras
from keras.utils import image_dataset_from_directory

batch_size, image_size = 64, (180, 180)
train_ds = image_dataset_from_directory(new_base_dir / "train", image_size=image_size, batch_size=batch_size)
val_ds   = image_dataset_from_directory(new_base_dir / "validation", image_size=image_size, batch_size=batch_size)
test_ds  = image_dataset_from_directory(new_base_dir / "test", image_size=image_size, batch_size=batch_size)

callbacks = [
    keras.callbacks.ModelCheckpoint(
        filepath="convnet_from_scratch.keras", save_best_only=True, monitor="val_loss"
    )
]
history = model.fit(train_ds, epochs=50, validation_data=val_ds, callbacks=callbacks)

# Reload the pre-overfitting peak checkpoint for test evaluation
best_model = keras.models.load_model("convnet_from_scratch.keras")
test_loss, test_acc = best_model.evaluate(test_ds)  # ~0.786
```

- **Outcome:** Establishes a clean `78.6%` scratch baseline while proving via Fig. 8.9 that overfitting—not underfitting—is the primary bottleneck.

### How to Apply
1. Organize images into `split/class_name/*.jpg` folders so `image_dataset_from_directory` infers labels cleanly.
2. Inspect one yielded batch (`for x, y in train_ds.take(1): print(x.shape, y.shape)`) before calling `fit()`.
3. Attach `ModelCheckpoint(save_best_only=True, monitor='val_loss')` to every run so overfitting in later epochs never ruins your saved model.
4. Plot both accuracy and loss curves (`train` vs. `val`) to see exactly when generalization peaks.
- **Where to use:** Any image classification dataset stored on disk—from 500 local JPEGs up to multi-million-image cloud datasets—across TensorFlow, PyTorch, and JAX backends.
- **When NOT to use:** Tiny datasets that already fit comfortably in RAM as a single NumPy array (like MNIST 60k `28×28`) where in-memory arrays are simpler.
- **Verification:** Verify `train_ds.class_names` matches expected classes, confirm batch shape is `(batch_size, 180, 180, 3)`, and confirm `best_model.evaluate(test_ds)` beats the 50% random baseline cleanly.

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Evaluating `model` at epoch 50 (heavily overfit!) instead of reloading `convnet_from_scratch.keras` saved by `ModelCheckpoint(save_best_only=True)`.
- [Anti-pattern] Passing `shuffle=True` on `test_dataset` when you later want to align predictions one-to-one with filenames or confusion-matrix labels (note: `image_dataset_from_directory` defaults to `shuffle=True`!).
- [Anti-pattern] Forgetting `num_parallel_calls` in `.map()` and starving the GPU waiting on single-threaded JPEG decoding.

### Links
- [related] **deep-learning-python-3e/ch07**: Applies Chapter 7's `ModelCheckpoint(save_best_only=True)` callback in practice to rescue the pre-overfitting peak automatically.
- [related] **deep-learning-python-3e/ch05**: Fig. 8.9 is a live computer-vision demonstration of Chapter 5's optimization-vs-generalization divergence on small data.

- **Search terms:** image_dataset_from_directory, tf.data.Dataset, from_tensor_slices, num_parallel_calls, prefetch, ModelCheckpoint save_best_only, convnet_from_scratch.keras, 78.6%, Fig 8.9 overfitting

---

## §8.5 · Image Data Augmentation in `tf.data.map()` + `Dropout(0.25)` to Delay Overfitting (pp. 309–314)

> **Plain idea:** Data augmentation fights small-dataset overfitting by applying random label-preserving transformations (`RandomFlip`, `RandomRotation`, `RandomZoom`) so the model never sees the exact same image twice. Putting augmentation inside `tf.data.map()` runs it asynchronously on multi-core CPU while the GPU trains—and because augmented copies remain intercorrelated, pairing it with `Dropout(0.25)` and training 2× longer (`100` epochs) lifts test accuracy from `78.6%` to `83.9%`.

Where to Place Augmentation Layers — Inside Model (GPU) vs. Inside `tf.data` Pipeline (CPU) (p. 309, Listing 8.18): Keras augmentation layers (`RandomFlip('horizontal')` = 50% horizontal mirror, `RandomRotation(0.1)` = random rotation in `[-10%, +10%]` of a full circle i.e. `[-36°, +36°]`, `RandomZoom(0.2)` = `[-20%, +20%]` zoom) can live either inside the model (running synchronously on GPU before `Rescaling`) or inside `train_dataset.map(data_augmentation, num_parallel_calls=8).prefetch(tf.data.AUTOTUNE)`. Chollet recommends the `tf.data` pipeline option in most cases because it parallelizes across CPU cores asynchronously while the GPU computes gradients! (Note: remember to apply augmentation ONLY to `train_dataset`, never to `validation_dataset` or `test_dataset`.)

Visual Sanity Check (p. 310–311, Listing 8.19, Fig. 8.10): Always render a 3×3 grid of augmented versions of a single training image (`train_dataset.take(1)`) before training so you verify the transformations produce believable images that preserve class semantics (e.g., never apply vertical flip to upright cats/dogs or 180° rotation to digits `6`/`9`!).

Intercorrelation Ceiling + `Dropout(0.25)` + Longer Training (pp. 311–314, Listings 8.20–8.22, Fig. 8.11): Data augmentation cannot invent brand-new information—it only remixes existing samples, leaving training inputs heavily intercorrelated. Chollet therefore adds `layers.Dropout(0.25)` right before the final `Dense(1, activation='sigmoid')` and doubles training duration from `50` to `100` epochs (`convnet_from_scratch_with_augmentation.keras`, which is also reused in Ch. 9/10!). Result: overfitting is delayed from epoch `~10–20` out to epochs `60–70`, validation accuracy peaks `>85%`, and reloaded test accuracy improves by `+5.3` points from `78.6%` to `83.9%`. Further scratch tuning might approach `~90%`, but breaking past that ceiling with only 2,000 images requires a pretrained model.

### Principle: Augment on CPU Pipeline, Verify Visually, Pair with Dropout, Train Longer
- **Rule:** Apply domain-valid random augmentations asynchronously in `train_dataset.map(..., num_parallel_calls=...)` + `.prefetch(AUTOTUNE)`, inspect a 3×3 visual sample first, pair with `Dropout`, and increase epoch budget because regularized models converge more slowly.
- **Rationale:** CPU-side parallel augmentation keeps the GPU saturated; visual inspection catches label-destroying distortions before wasting compute; combining input-space remixing (augmentation) with representation-space noise (Dropout) delays memorization by 3×–6×.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet compares GPU-inside-model vs. CPU-`tf.data.map()` augmentation (Listing 8.18), explains `RandomFlip('horizontal')`, `RandomRotation(0.1)` (`±36°`), and `RandomZoom(0.2)` (`±20%`), visualizes 9 variations (Listing 8.19, Fig. 8.10), explains the intercorrelation limit, adds `Dropout(0.25)` and trains 100 epochs (Listings 8.20–8.22, Fig. 8.11) lifting test accuracy from `78.6%` to `83.9%` (pp. 309–314).

**What we infer:**
- Inferred trade-off vs. 2nd Edition: Notice Chollet changed his recommendation from DLWP 2e (where augmentation lived inside a `Sequential` block inside the model) to 3e (where pipeline-side `tf.data.map(..., num_parallel_calls=8).prefetch(tf.data.AUTOTUNE)` is preferred for CPU/GPU overlap, and `Dropout` was tuned from `0.5` down to `0.25` alongside `GlobalAveragePooling2D`). Note also that `val_loss` in Fig. 8.11 exhibits periodic high spikes (up to `~0.89`) even as the underlying envelope trends down to `~0.36`—making `ModelCheckpoint(save_best_only=True)` essential!

*Worked example follows Listings 8.18–8.21 directly (verified from PDF pp. 314–317).*

### Worked Example (Created): CPU-Parallel Data Augmentation Pipeline + `Dropout(0.25)` Regularized Convnet (Listings 8.18, 8.20–8.21)
- **Scenario:** Mitigating overfitting on 2,000 Dogs vs. Cats training images without starving the GPU.
- **Implementation:** Map `RandomFlip`, `RandomRotation(0.1)`, and `RandomZoom(0.2)` onto `train_dataset` with `num_parallel_calls=8` + `.prefetch(AUTOTUNE)`, add `Dropout(0.25)` before `Dense(1)`, and train 100 epochs.

```text
import tensorflow as tf
from keras import layers

data_augmentation_layers = [
    layers.RandomFlip("horizontal"),   # 50% horizontal mirror
    layers.RandomRotation(0.1),        # [-36 deg, +36 deg]
    layers.RandomZoom(0.2),            # [-20%, +20%]
]

def data_augmentation(images, targets):
    for layer in data_augmentation_layers:
        images = layer(images)
    return images, targets

augmented_train_ds = (
    train_ds
    .map(data_augmentation, num_parallel_calls=8)
    .prefetch(tf.data.AUTOTUNE)
)

# Same 5-stage convnet + Dropout(0.25) before Dense(1, activation="sigmoid")
# Train for 100 epochs on augmented_train_ds, validating on CLEAN validation_dataset
# -> Overfitting delayed to epochs 60-70; best checkpoint test acc: 83.9%
```

- **Outcome:** Delays overfitting from epoch `~10–20` to epochs `60–70` and improves test accuracy from `78.6%` to `83.9%` (`+5.3` percentage points).

### How to Apply
1. Choose ONLY label-preserving augmentations for your domain (e.g., horizontal flip is safe for cats/dogs, NOT for asymmetric text/OCR or road-sign arrows!).
2. Map augmentation onto `train_dataset` ONLY with `num_parallel_calls` and `.prefetch(tf.data.AUTOTUNE)`.
3. Display a 3×3 sample grid of augmented images (Listing 8.19) to inspect crop/border/rotation realism.
4. Add `Dropout(0.25)` before the dense head and double the epoch budget (`50 -> 100`).
5. Keep `validation_dataset` and `test_dataset` strictly unaugmented.
- **Where to use:** Almost every computer vision training pipeline on small or medium datasets—and even large datasets to improve robustness to camera angle, framing, and lighting.
- **When NOT to use:** Never apply augmentations that change the true label (flipping `'b'` into `'d'`, flipping left/right medical anatomy when laterality is the label, or extreme zoom that crops out small target objects).
- **Verification:** Visual 3×3 grid shows realistic believable photos; training loss declines steadily while validation accuracy peaks noticeably higher (`>85%` vs. `~80%`) and later (`ep 60–70` vs. `ep 10–20`).

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Accidentally applying data augmentation to `validation_dataset` or `test_dataset`, adding artificial noise to your evaluation metric.
- [Anti-pattern] Stopping after only 30–50 epochs with strong augmentation and mistakenly concluding augmentation hurt accuracy (it simply needs more epochs to converge!).
- [Anti-pattern] Assuming augmentation creates truly independent data and skipping Dropout or transfer learning.

### Links
- [extends] **deep-learning-python-3e/ch05**: Data augmentation expands Chapter 5's regularization toolkit with domain-specific geometric priors tailored to visual manifolds.
- [related] **deep-learning-python-3e/ch09**: The saved `convnet_from_scratch_with_augmentation.keras` checkpoint becomes the direct baseline and visualization target in Chapters 9 and 10.

- **Search terms:** data augmentation, RandomFlip, RandomRotation 0.1 36 degrees, RandomZoom 0.2, tf.data.map, prefetch AUTOTUNE, Dropout 0.25, intercorrelated inputs, 83.9%, Fig 8.10, Fig 8.11

---

## §8.6–8.7 · Transfer Learning via Pretrained Xception: Fast Feature Extraction vs. Frozen End-to-End Augmentation (pp. 315–326)

> **Plain idea:** Instead of learning edges and shapes from 2,000 photos, reuse the convolutional base of a model pretrained on ImageNet's 1.4 million images (`keras.applications.Xception(weights='imagenet', include_top=False)`). Freeze the base (`conv_base.trainable = False`) and swap in a new binary head—choosing either fast one-pass NumPy feature extraction (CPU-friendly, `98.1%`, no augmentation) or slower end-to-end frozen training with data augmentation (GPU-required, `98.4%`).

Sec. 8.6–8.6.1 — Why Reuse ONLY the Convolutional Base? (pp. 315–318, Fig. 8.12, Listing 8.23): Pretrained models in `keras.applications` (`Xception`, `ResNet`, `ConvNeXt`, `MobileNet`, `EfficientNet`) trained on ImageNet (`1.4M` images, `1,000` classes) learn a generic spatial hierarchy of the visual world. Always set `include_top=False` to discard the original dense classifier for two reasons: (1) dense classifier representations are locked to the original 1,000 classes, whereas conv feature maps encode generic reusable visual concepts; and (2) dense layers discard spatial object-location information that conv feature maps preserve. Furthermore, earlier conv layers are more generic (edges/colors/textures) while higher conv layers are more specialized ('cat ear'/'dog eye')—so if your target domain diverges sharply from ImageNet, extract features from earlier layers rather than the full base!

Method 1 — Fast Feature Extraction Without Augmentation (pp. 318–322, Listings 8.24–8.26, Fig. 8.13): Always run the model's exact matching preprocessor (`keras.applications.xception.preprocess_input`, which scales pixel ranges as Xception expects—not `Rescaling(1./255)`!). Pass `train/val/test` through `conv_base.predict()` ONCE to save `(2000, 6, 6, 2048)` NumPy arrays (Listing 8.24), then train a lightweight head (`GlobalAveragePooling2D -> Dense(256, relu) -> Dropout(0.25) -> Dense(1, sigmoid)`) for 10 epochs (`<1 second/epoch` even on CPU!, Listing 8.25). Result: test accuracy leaps to `98.1%` (caveat: ImageNet already contains many dog/cat breeds). However, Fig. 8.13 shows immediate overfitting from epoch 1 because precomputed features cannot be augmented.

Method 2 — End-to-End Frozen Feature Extraction WITH Data Augmentation (pp. 323–326, Listings 8.27–8.29, Fig. 8.14): To combine pretrained features with data augmentation, chain `Input -> preprocess_input -> conv_base -> GlobalAveragePooling2D -> Dense(256) -> Dropout(0.25) -> Dense(1, sigmoid)` after setting `conv_base.trainable = False` (Listing 8.27–8.28). Freezing is MANDATORY before training a randomly initialized head: otherwise huge initial error gradients backpropagate into `conv_base` and destroy its pretrained representations! Critical Keras rule: ALWAYS call `model.compile()` AFTER modifying `.trainable`, or the freeze/unfreeze change is ignored. Because every augmented image traverses `conv_base` each epoch, this requires a GPU (intractable on CPU). Over 30 epochs, Fig. 8.14 shows overfitting tightly controlled, reaching `98.4%` test accuracy (Listing 8.29)—only a slight gain over `98.1%`, suggesting our augmentation config slightly mismatches test distribution.

### Principle: Freeze Before Attaching Random Heads; Match Preprocessor Exactly
- **Rule:** Always instantiate pretrained backbones with `include_top=False`, apply that exact model's `preprocess_input`, set `conv_base.trainable = False` BEFORE `compile()`, and choose one-pass extraction on CPU or end-to-end augmented extraction on GPU.
- **Rationale:** Training an unfrozen pretrained base underneath randomly initialized Dense weights injects huge destructive gradient updates; mismatched input scaling (e.g., `[0,1]` instead of Xception's `[-1,1]`) silently degrades pretrained filters.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet explains ImageNet transfer learning, why to keep only the convolutional base (`include_top=False`, Fig. 8.12), `keras.applications` model zoo (`Xception`, `ResNet`, `ConvNeXt`, `MobileNet`, `EfficientNet`), mandatory `preprocess_input`, fast one-pass feature extraction (`98.1%`, Listings 8.23–8.26, Fig. 8.13), and GPU end-to-end frozen feature extraction with augmentation (`conv_base.trainable = False`, recompile rule, `98.4%`, Listings 8.27–8.29, Fig. 8.14, pp. 315–326).

**What we infer:**
- MEAP V03 errata verified on PDF pp. 322–331: (1) Prose on p. 317 and p. 319 says the final feature map has shape `(5, 5, 512)` (leftover from 2nd-edition VGG16!), while the real printed code output on p. 319 is `(2000, 6, 6, 2048)` (true Xception output for `180×180×3`) and Listing 8.25 correctly uses `keras.Input(shape=(6, 6, 2048))`. (2) Listing 8.28 (p. 323) prints `len(conv_base.trainable_weights) -> 26` (2e VGG16's 13 conv layers × 2; Xception actually has `154` trainable weights!). (3) The unnumbered end-to-end snippet on p. 324 writes `layers.Dense(256)(x)` omitting `activation='relu'` (likely unintentional vs. Listing 8.25). (4) Prose on p. 324 says `98.2%` while p. 326 says `98.4%`.

*Worked example follows Listings 8.23, 8.27, and p. 324 end-to-end frozen architecture (with `activation='relu'` noted).*

### Worked Example (Created): Frozen Xception Feature Extraction with Data Augmentation (Listings 8.27–8.29)
- **Scenario:** Attaching a new binary Dogs vs. Cats classifier onto frozen ImageNet Xception so augmented images flow end-to-end without corrupting pretrained weights.
- **Implementation:** Load `Xception(weights='imagenet', include_top=False)`, freeze `conv_base.trainable = False`, wrap `preprocess_input` inside the Functional graph, compile AFTER freezing, and fit on `augmented_train_ds`.

```text
import keras
from keras import layers
from keras.applications.xception import preprocess_input

conv_base = keras.applications.Xception(weights="imagenet", include_top=False)
conv_base.trainable = False  # Must happen BEFORE compile()!

inputs = keras.Input(shape=(180, 180, 3))
x = preprocess_input(inputs)          # Scales [0, 255] -> [-1, 1] for Xception
x = conv_base(x, training=False)      # Keeps BatchNorm in inference mode too!
x = layers.GlobalAveragePooling2D()(x)
x = layers.Dense(256, activation="relu")(x)
x = layers.Dropout(0.25)(x)
outputs = layers.Dense(1, activation="sigmoid")(x)
model = keras.Model(inputs, outputs)

model.compile(loss="binary_crossentropy", optimizer="adam", metrics=["accuracy"])
# Fit 30 epochs on GPU with augmented_train_ds + ModelCheckpoint -> ~98.4% test accuracy
```

- **Outcome:** Jumps test accuracy from `83.9%` (scratch + augmentation) to `98.1%` (fast CPU one-pass) and `98.4%` (GPU frozen end-to-end with augmentation) using only 2,000 training images.

### How to Apply
1. Pick a pretrained backbone from `keras.applications` (`Xception`, `ConvNeXt`, `EfficientNet`, `MobileNet`, `ResNet`) with `weights='imagenet', include_top=False`.
2. Always pair the backbone with its matching `preprocess_input` function.
3. On CPU or tight compute budget: precompute features once with `conv_base.predict()` (Method 1).
4. On GPU when augmentation matters: freeze `conv_base.trainable = False`, attach the classifier head, compile AFTER freezing, and train on augmented images (Method 2).
5. If your target images differ heavily from ImageNet (e.g. microscopy/radar), extract from an earlier intermediate layer instead of the final block.
- **Where to use:** Almost any real-world small- or medium-data image classification task—transfer learning is the single highest-ROI technique in practical computer vision.
- **When NOT to use:** Do not run Method 2 (end-to-end frozen augmentation) on a CPU—it is orders of magnitude slower than Method 1 without GPU acceleration.
- **Verification:** Verify `len(conv_base.trainable_weights) == 0` before compiling, confirm only the 4 head weight tensors (`2 Dense kernels + 2 biases`) appear as trainable in `model.summary()`, and confirm validation accuracy clears `>97%` by epoch 1–2.

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Modifying `conv_base.trainable = False` AFTER calling `model.compile()` without recompiling (the freeze is silently ignored!).
- [Anti-pattern] Using `Rescaling(1./255)` instead of `keras.applications.xception.preprocess_input` (Xception expects `[-1, 1]`, not `[0, 1]`).
- [Anti-pattern] Forgetting `conv_base.trainable = False` on the first phase and destroying ImageNet weights with random-head gradients.
- [Anti-pattern] Unfairly claiming '98% accuracy on 2,000 samples' without disclosing that ImageNet pretraining already exposed the backbone to cats and dogs.

### Links
- [related] **deep-learning-python-3e/ch07**: Builds on Chapter 7's Functional API model composition by nesting a frozen `keras.applications` Model directly inside a new Functional graph.
- [related] **ai-engineering/ch07**: Mirrors Chip Huyen's transfer-learning principle in foundation models: exhaust cheap frozen-backbone adaptation before paying to update base weights.

- **Search terms:** transfer learning, pretrained model, ImageNet, Xception, include_top=False, preprocess_input, conv_base.trainable=False, fast feature extraction, 6x6x2048, 98.1%, 98.4%, Fig 8.12, Fig 8.13, Fig 8.14

---

## §8.8–8.9 · 5-Step Fine-Tuning Protocol, Partial Unfreezing, Low LR (`1e-5`) & BatchNorm Guardrail (pp. 326–331)

> **Plain idea:** Once your custom classifier head is already trained on top of a frozen convolutional base, fine-tuning unfreezes the top layers (or whole base, keeping `BatchNormalization` frozen!) and trains jointly at a tiny learning rate (`1e-5`) so abstract representations gently adapt to your specific task—pushing Dogs vs. Cats to `98.6%` test accuracy using only 10% of the original Kaggle data.

Sec. 8.8 — The Strict 5-Step Fine-Tuning Sequence (pp. 326–327): Fine-tuning is ONLY safe AFTER the top classifier has already converged; unfreezing while the head is still random sends massive error gradients that erase pretrained knowledge. Follow the 5 exact steps: (1) Add custom network on top of pretrained base; (2) Freeze the base network; (3) Train the newly added head; (4) Unfreeze the base (or its top layers)—CRITICAL GUARDRAIL: NEVER unfreeze `BatchNormalization` layers (explained in Ch. 9, as updating their moving mean/variance destroys fine-tuning stability!); and (5) Recompile with a very low learning rate (`keras.optimizers.Adam(learning_rate=1e-5)`) and jointly train.

Partial Fine-Tuning — Why Unfreeze Only the Top 3–4 Layers on Small Datasets? (p. 327): When fine-tuning large backbones on small datasets, unfreezing only the top layers (`conv_base.trainable = True; for layer in conv_base.layers[:-4]: layer.trainable = False`) is often safer for two reasons: (1) earlier layers encode generic, universally reusable features (edges/textures) with fast-diminishing returns from fine-tuning, whereas top layers encode specialized concepts that actually need repurposing; and (2) unfreezing millions of parameters on only 2,000 samples raises overfitting risk steeply.

Fine-Tuning Result & Ch. 8 Summary (pp. 328–331, Listing 8.30, Fig. 8.15, Sec. 8.9): Recompiling with `Adam(learning_rate=1e-5)` and training 30 epochs on `augmented_train_dataset` produces smooth validation loss decline (`0.052 -> 0.043`) and validation accuracy climbing to `0.987` (Fig. 8.15), yielding a final test accuracy of `98.6%`—matching top entries of the 2013 Kaggle competition with only 10% of the training data (`2,000` vs. `20,000`, aided by ImageNet priors). Chapter 8 Summary (Sec. 8.9): convnets learn modular spatial hierarchies; small-data overfitting is fought first with data augmentation + dropout, then with pretrained feature extraction, and finally refined via low-LR fine-tuning.

### Principle: Train Head First, Keep BatchNorm Frozen, Fine-Tune Gently (`1e-5`)
- **Rule:** Never fine-tune before converging the new head; when unfreezing the top layers of `conv_base`, explicitly keep every `BatchNormalization` layer frozen (`trainable = False`), recompile with `lr=1e-5`, and monitor `val_loss` with `ModelCheckpoint`.
- **Rationale:** A trained head produces small, well-directed gradients; keeping `lr=1e-5` and freezing `BatchNormalization` ensures pretrained abstract filters adapt gently to the target domain instead of catastrophically forgetting ImageNet features.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet specifies the 5-step fine-tuning sequence, warns explicitly not to unfreeze `BatchNormalization` layers, explains partial fine-tuning of top 3–4 layers (`conv_base.layers[:-4]`), trains 30 epochs with `Adam(learning_rate=1e-5)` reaching `98.6%` test accuracy (Listing 8.30, Fig. 8.15), and summarizes Chapter 8 in Sec. 8.9 (pp. 326–331).

**What we infer:**
- MEAP V03 errata verified on PDF pp. 332–333: (1) On p. 327 Chollet says 'The convolutional base has 15 million parameters' (leftover from 2e VGG16's ~14.7M; Xception's conv base has ~20.8M parameters) and says 'we chose to unfreeze and fine-tune all of the Xception convolutional base' while on p. 328 saying 'the three layers you're fine-tuning'—and Listing 8.30 omits the explicit unfreezing loop that keeps `BatchNormalization` layers frozen! In production code, always write `if not isinstance(layer, layers.BatchNormalization): layer.trainable = True` before recompiling.

*Worked example combines Sec. 8.8's partial-unfreeze pattern, BatchNorm guardrail, and Listing 8.30's `Adam(1e-5)` training.*

### Worked Example (Created): Safe Partial Fine-Tuning Keeping `BatchNormalization` Frozen (Sec. 8.8 & Listing 8.30)
- **Scenario:** Unfreezing the top layers of a pretrained Xception backbone after Phase 1 feature extraction without breaking BatchNorm statistics.
- **Implementation:** Enable `conv_base.trainable = True`, re-freeze lower layers and EVERY `BatchNormalization` layer, recompile with `Adam(learning_rate=1e-5)`, and fine-tune with `ModelCheckpoint`.

```text
import keras
from keras import layers

# Step 4: Unfreeze ONLY top layers, keeping ALL BatchNormalization layers frozen!
conv_base.trainable = True
for layer in conv_base.layers[:-10]:
    layer.trainable = False
for layer in conv_base.layers:
    if isinstance(layer, layers.BatchNormalization):
        layer.trainable = False

# Step 5: Recompile with VERY LOW learning rate (1e-5) so pretrained features adapt gently
model.compile(
    loss="binary_crossentropy",
    optimizer=keras.optimizers.Adam(learning_rate=1e-5),
    metrics=["accuracy"],
)
callbacks = [
    keras.callbacks.ModelCheckpoint(
        filepath="fine_tuning.keras", save_best_only=True, monitor="val_loss"
    )
]
history = model.fit(
    augmented_train_ds, epochs=30, validation_data=val_ds, callbacks=callbacks
)
best_ft = keras.models.load_model("fine_tuning.keras")
test_loss, test_acc = best_ft.evaluate(test_ds)  # ~0.986
```

- **Outcome:** Validation loss descends smoothly (`0.052 -> 0.043`) and test accuracy reaches `98.6%`—a `+20` point total jump over the `78.6%` scratch baseline.

### How to Apply
1. Complete frozen feature extraction first and confirm validation accuracy has stabilized.
2. Unfreeze the top block(s) of `conv_base` while keeping lower generic layers frozen on small datasets.
3. Explicitly freeze every `layers.BatchNormalization` layer (`layer.trainable = False`).
4. Recompile with a learning rate `10×–100×` smaller than Phase 1 (e.g., `1e-5`).
5. Train with data augmentation and `ModelCheckpoint(save_best_only=True, monitor='val_loss')`, then evaluate the saved checkpoint.
- **Where to use:** Pushing pretrained vision accuracy past frozen feature extraction—especially when your target classes differ noticeably from ImageNet's 1,000 categories.
- **When NOT to use:** Tiny datasets (<200 images) where even unfreezing a few top blocks causes immediate overfitting—stay with frozen feature extraction.
- **Verification:** Confirm `val_loss` drops smoothly below Phase 1's best `val_loss` without violent spikes (which indicate either LR too high or unfrozen BatchNorm!).

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Fine-tuning with the default Adam learning rate (`1e-3`) instead of `1e-5`, immediately erasing pretrained weights.
- [Anti-pattern] Unfreezing `BatchNormalization` layers during fine-tuning (corrupts moving statistics and causes validation loss to explode!).
- [Anti-pattern] Forgetting to call `model.compile()` after flipping `.trainable = True` (nothing actually unfreezes!).
- [Anti-pattern] Skipping Phase 1 (frozen head warmup) and fine-tuning jointly from random head weights.

### Links
- [prerequisite] **deep-learning-python-3e/ch09**: Directly sets up Chapter 9's deep dive into why `BatchNormalization` must remain frozen during fine-tuning and how Xception's internal blocks work.
- [related] **ai-engineering/ch07**: Parallels Chip Huyen's LLM fine-tuning guidance: small learning rates and selective layer/adapter updates prevent catastrophic forgetting of pretrained capabilities.

- **Search terms:** fine-tuning, 5-step fine-tuning, partial fine-tuning, BatchNormalization frozen, learning_rate 1e-5, conv_base.layers[:-4], 98.6%, Fig 8.15, catastrophic forgetting

---

## All 15 Inspected Figures (Original Redraws)

### Fig. 8.1 (p. 286, PDF 291) — Convnets Break Images into Local Patterns
- **What it shows:** A handwritten digit decomposed into local 3×3 patches (diagonal stroke, horizontal junction, vertical stem) rather than global pixel correlations.
- **How to read:** Trace each colored 3×3 window on the input pixel grid to its zoomed local patch card on the right.
- **Key insight:** Learning local 2D patches makes convnets translation-invariant and far more data-efficient than Dense layers.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-01.svg

```text
[Input 28x28x1] --(3x3 windows)--> [Diagonal stroke] / [Horizontal junction] / [Vertical stem]
```

### Fig. 8.2 (p. 287, PDF 292) — Spatial Hierarchy of Visual Modules ('cat')
- **What it shows:** Bottom-up visual hierarchy: raw image pixels -> Layer 1 elementary edges/curves -> mid-level parts (eye, nose, ear) -> high-level concept 'cat'.
- **How to read:** Read bottom-to-top from raw pixels through successive layers of increasingly abstract visual composition.
- **Key insight:** Convnets succeed because the visual world itself is fundamentally translation-invariant and spatially hierarchical.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-02.svg

```text
Raw Pixels -> [Edges / Curves] -> [Eye | Nose | Ear] -> ['cat']
```

### Fig. 8.3 (p. 288, PDF 293) — Concept of a Filter Response Map
- **What it shows:** Sliding a single 3×3 diagonal filter across an input digit '0' produces a 2D response map whose bright cells mark where that pattern matches strongly.
- **How to read:** Read left-to-right: Original Input * Single 3×3 Filter -> 2D Response Map (one channel slice output[:, :, n]).
- **Key insight:** Every channel in a convnet feature map is a 2D spatial detector map for one learned filter pattern.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-03.svg

```text
[Input '0'] * [3x3 Diagonal Filter] -> [2D Response Map (bright where diagonal matches)]
```

### Fig. 8.4 (p. 290, PDF 295) — How 2D Convolution Works End-to-End
- **What it shows:** Four-stage tensor flow: rank-3 input feature map (H, W, C_in) -> extracted 3×3×C_in patches -> dot product with shared kernel into 1D vectors (C_out,) -> reassembled output feature map (H', W', C_out).
- **How to read:** Follow steps 1 to 4 left-to-right; note that the exact same kernel weights transform every spatial patch.
- **Key insight:** Weight sharing across every spatial patch keeps parameter counts compact while preserving spatial correspondence.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-04.svg

```text
(H, W, C_in) -> [3x3xC_in patches] -> (* shared kernel) -> [(C_out,) vectors] -> (H', W', C_out)
```

### Fig. 8.5 (p. 291, PDF 296) — Border Effects: Valid 3×3 Locations in a 5×5 Input
- **What it shows:** Without padding (padding='valid'), only the 9 inner tiles of a 5×5 input can center a 3×3 window, shrinking output to 3×3 (28×28 -> 26×26).
- **How to read:** Blue dotted tiles on the left mark the 9 valid window centers corresponding to the 9 extracted 3×3 patches on the right.
- **Key insight:** Default 'valid' convolutions shrink spatial dimensions by (kernel_size - 1) on every layer.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-05.svg

```text
[5x5 input: 9 inner centers] --(valid 3x3)--> [3x3 output]
```

### Fig. 8.6 (p. 291, PDF 296) — Zero-Padding (padding='same') Preserves Spatial Size
- **What it shows:** Adding a 1-tile border of zero-pad cells around a 5×5 input creates a 7×7 grid so all 25 original tiles serve as valid 3×3 centers -> 5×5 output.
- **How to read:** Yellow X tiles represent added padding (+1 each side for 3×3; +2 each side for 5×5), enabling the 5×5 green output on the right.
- **Key insight:** Use padding='same' whenever you want convolution layers to preserve exact width and height (essential for skip connections).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-06.svg

```text
[7x7 padded (5x5 + 1-tile X border)] --(same 3x3)--> [5x5 output (25 centers)]
```

### Fig. 8.7 (p. 292, PDF 297) — Strided Convolutions: 3×3 Patches with 2×2 Strides
- **What it shows:** With strides=2 over a 5×5 valid input, only 4 numbered centers (1, 2, 3, 4) spaced 2 tiles apart are sampled, downsampling directly to 2×2.
- **How to read:** Compare the 4 amber centers on the left 5×5 map (skipping row/col 2) to the 4 extracted patches forming a 2×2 output.
- **Key insight:** Strided convolutions downsample by 2×, though classification convnets usually prefer unstrided Conv2D + MaxPooling2D(2) to avoid skipping locations.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-07.svg

```text
[5x5 input: centers 1,2,3,4 at stride 2] --> [2x2 output]
```

### Fig. 8.8 (p. 297, PDF 302) — Dogs vs. Cats Small-Data Benchmark Setup
- **What it shows:** Variable-resolution Kaggle JPEGs (25,000 total) preprocessed via image_dataset_from_directory (180×180 RGB, Rescaling 1./255) into balanced train (2,000), validation (1,000), and test (2,000) splits.
- **How to read:** Read left-to-right from heterogeneous raw JPEGs through the preprocessing pipeline to the three disjoint balanced splits.
- **Key insight:** Training on only 2,000 balanced samples mirrors realistic industry vision datasets where overfitting is the central challenge.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-08.svg

```text
[25k raw JPEGs] -> [Decode/Resize 180x180/Rescale] -> [Train 2k | Val 1k | Test 2k]
```

### Fig. 8.9 (p. 307, PDF 312) — Scratch Convnet Without Augmentation: Classic Overfitting
- **What it shows:** 50-epoch training vs. validation accuracy (left) and loss (right) for the unregularized scratch convnet: train hits 100% while val peaks ~82% and val loss bottoms ~0.50 around ep 20 before spiking to 1.28.
- **How to read:** Red dashed = training, blue solid = validation. Note the widening gap after epoch ~15–20 and best-checkpoint test accuracy of 78.6%.
- **Key insight:** With only 2,000 unaugmented images, a 1.57M-parameter convnet quickly memorizes training samples instead of generalizing.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-09.svg

```text
Acc: train -> 1.00, val -> ~0.82 (test 78.6%) | Loss: train -> 0.00, val min ~0.50 then spikes to 1.28
```

### Fig. 8.10 (p. 311, PDF 316) — Random Data Augmentation: 9 Variations of One Image
- **What it shows:** 3×3 grid of random geometric transforms (RandomFlip horizontal 50%, RandomRotation 0.1 / ±36°, RandomZoom 0.2 / ±20%) applied asynchronously in tf.data.map().
- **How to read:** Inspect the 9 tiles on the left showing distinct orientation/zoom/mirror variations alongside the CPU pipeline rules on the right.
- **Key insight:** Augmentation guarantees the model never sees the exact same image twice, though inputs remain intercorrelated—requiring Dropout too.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-10.svg

```text
[1 original image] --(Flip 50% + Rot ±36° + Zoom ±20%)--> [9 distinct training views]
```

### Fig. 8.11 (p. 313, PDF 318) — Scratch Convnet + Data Augmentation + Dropout(0.25)
- **What it shows:** 100-epoch accuracy and loss curves with CPU-pipeline augmentation and Dropout(0.25): overfitting delayed to epochs 60–70, val accuracy >85%, test accuracy 83.9%.
- **How to read:** Compare against Fig. 8.9: the train-val curves stay tightly coupled through epoch ~50 and reach a lower val loss floor (~0.36).
- **Key insight:** Augmentation + Dropout delays overfitting 3×–6× and adds +5.3 points of test accuracy, though breaking past ~90% on 2,000 photos requires transfer learning.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-11.svg

```text
Acc: train -> 0.95, val -> 0.86 (test 83.9%) | Loss: best val ~0.36 around ep 72
```

### Fig. 8.12 (p. 316, PDF 321) — Transfer Learning: Swapping Classifiers on a Pretrained Base
- **What it shows:** Three-step visual flow: take ImageNet-pretrained Xception -> remove its 1,000-class Dense classifier (include_top=False) -> attach a new randomly initialized 2-class head atop the frozen conv base.
- **How to read:** Read left-to-right across the three stacks from bottom Input up through the convolutional base and top classifier.
- **Key insight:** Convolutional bases encode generic, spatially grounded visual features worth reusing; top Dense classifiers are locked to the original task's classes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-12.svg

```text
[Conv Base + 1k Head] -> [Drop 1k Head] -> [Frozen Conv Base + New 2-Class Head]
```

### Fig. 8.13 (p. 321, PDF 326) — Fast Xception Feature Extraction (No Augmentation)
- **What it shows:** 10-epoch accuracy and loss curves training a lightweight head on precomputed (6, 6, 2048) Xception features: test accuracy leaps to 98.1%, but val loss diverges from epoch 1.
- **How to read:** Notice the narrow Y-axis scale (accuracy 0.96–1.00, loss 0.00–0.14): train hits 1.00 while val stays near 0.985 / 0.08–0.13.
- **Key insight:** One-pass feature extraction delivers huge transfer-learning gains in seconds on CPU, at the price of zero data augmentation.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-13.svg

```text
Acc: train -> 1.00, val -> 0.985 (test 98.1%) | Loss: train -> 0.00, val ~0.08-0.13
```

### Fig. 8.14 (p. 325, PDF 330) — End-to-End Frozen Xception + Data Augmentation
- **What it shows:** 30-epoch GPU run chaining data augmentation with frozen Xception: train and validation accuracy track tightly (~0.98–0.989) and val loss stays steady (~0.047–0.058), yielding 98.4% test accuracy.
- **How to read:** Compare against Fig. 8.13: overfitting is suppressed across all 30 epochs because every epoch sees fresh augmented images.
- **Key insight:** End-to-end frozen extraction trades GPU compute for regularized, augmentation-backed training that smoothly sets up Phase 2 fine-tuning.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-14.svg

```text
Acc: train & val tightly coupled ~0.98-0.989 (test 98.4%) | Loss: val steady ~0.047-0.058
```

### Fig. 8.15 (p. 329, PDF 334) — Fine-Tuning Xception with Low Learning Rate (1e-5)
- **What it shows:** 30-epoch fine-tuning curves with Adam(1e-5): val accuracy climbs smoothly from 0.982 to 0.987 and val loss decreases steadily from 0.052 to 0.043, reaching 98.6% test accuracy.
- **How to read:** Notice the ultra-fine Y-axis (loss 0.014–0.054): the smooth downward validation loss confirms the 1e-5 learning rate gently adapted features without destructive updates.
- **Key insight:** Gentle low-LR fine-tuning extracts the final accuracy margin, reaching 98.6% on only 10% of Kaggle's original dataset.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-8-15.svg

```text
Acc: val 0.982 -> 0.987 (test 98.6%) | Loss: smooth val decline 0.052 -> 0.043
```

---

# DLWP3 Chapter 15: Language models and the Transformer

- **Book:** Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)
- **Edition:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Pages:** pp. 518–572 (PDF 523–577)
- **URL:** https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch15-language-models-transformer
- **Verification:** 10/10 (2026-12-31) · Ledger 49/53 extracted

> **Plain-language summary:** Direct classification over all possible output sentences is combinatorially impossible (`20,000^4 = 160 quadrillion` 4-word sequences), so language models factor generation into next-token prediction `p(token|past tokens)` executed autoregressively at inference. Encoder-decoder RNNs break down on long sequences because they force the entire source sentence through one fixed state vector and loop sequentially across timesteps. Vaswani et al.'s Transformer replaces recurrence entirely with Multi-Head Scaled Dot-Product Attention (`sum(softmax(Q·K^T / sqrt(d)) * V)`), two-layer ReLU feed-forward networks, `LayerNormalization`, residual connections, causal masking, and learned `PositionalEmbedding`—training 3× faster in parallel with half the parameters while beating the GRU on translation (67% vs. 65%) and scaling to pretrained 124M-parameter RoBERTa (`93.66%` on IMDb in a single epoch). Conceptually, a Transformer is a deep, continuous, interpolative database of nonlinear vector programs—explaining both its remarkable generalization and its tendency to hallucinate.

## §15.1 · Autoregressive Language Modeling `p(token|past)`: Training & Inference Surgery on Shakespeare Character GRU (pp. 518–527)

> **Plain idea:** You cannot classify over all possible output sentences (`20,000^4 = 160 quadrillion` 4-word combinations; fewer atoms in the universe than 20-word sentences!). Instead, a **language model** predicts a probability distribution over just the next single token given all past tokens, `p(token | past tokens)`. Trained on 100-character offset chunks of Shakespeare (`67` characters, `4.02M`-param GRU, ~70% next-char accuracy), it generates new plays via an **autoregressive feedback loop** that explicitly threads the GRU's internal state across steps.

Sec. 15.1 — Why Language Models Predict One Token at a Time (pp. 518–519): Classification outputs 1 or N numbers, but translation, QA, and text generation must emit variable-length text strings. Because detokenizing reverses integer IDs back into strings, generation reduces to predicting an integer sequence. Predicting the whole sequence as a single class is impossible (`20,000^4 = 160 quadrillion` 4-word combinations; fewer atoms in the observable universe than 20-word sequences). Factoring the problem into `p(token | past tokens)` shrinks output size to `|V|` (e.g. `20,000` or `67`) while enabling arbitrary-length generation by looping.

Sec. 15.1.1 — Training a Character-Level Shakespeare GRU (pp. 519–523, Listings 15.1–15.5): Download `shakespeare.txt`, slice into fixed `sequence_length = 100` chunks where `features = shakespeare[:-1]` and `labels = shakespeare[1:]` (exact 1-character future shift! Listing 15.2). Configure `TextVectorization(standardize=None, split='character', output_sequence_length=100)` to preserve case, newlines, and punctuation (`vocabulary_size = 67` characters, Listing 15.3). Pipeline: `dataset.shuffle(10_000).batch(64).cache()`. Model (Listing 15.4): `Input((100,), dtype='int') -> Embedding(67, 256) -> GRU(1024, return_sequences=True) -> Dropout(0.1) -> Dense(67, activation='softmax')`, totaling **`4,024,131` parameters (`15.35 MB`)** (`Embedding`: `17,152`; `GRU`: `3,938,304`; `Dense`: `68,675`). Each batch of `64 × 100` makes **`6,400` individual token classification predictions**; Keras averages `sparse_categorical_crossentropy` and `sparse_categorical_accuracy` first across the sequence, then across the batch. Compiled with `optimizer='adam'`, trained **20 epochs** -> reaches **~70%** next-character prediction accuracy!

Sec. 15.1.2 — Autoregressive Inference Surgery & Why Bidirectionality Cheats (pp. 524–527, Listings 15.6–15.8): During training, `model` consumes 100 tokens at once and hides GRU state internally; during generation, we must feed **1 token at a time** while explicitly passing `state` from step `t` to `t+1`. Solution (**model surgery**, Listing 15.6): build `generation_model` with inputs `(token_ids: shape=(1,), state: shape=(1024,))` and `GRU(1024, return_state=True)(x, initial_state=input_state)`, outputting `(predictions, output_state)`, then copy weights directly via **`generation_model.set_weights(model.get_weights())`**! Generation protocol (Listings 15.7–15.8): (1) **Prime state** starting from `zeros((1, 1024))` by looping over every character of `prompt = '\nKING RICHARD III:\n'` character-by-character so the final state matches what training saw; (2) **Autoregressive decode loop** (`max_length = 250`): take `argmax(predictions)` (greedy), append to `generated_ids`, feed it back with updated `state`, then detokenize. **Critical causality law (p. 527):** replacing `GRU` with `Bidirectional(GRU)` makes training accuracy zoom **above 99% immediately** while **completely breaking generation**—because the model sees the future token it is trying to predict as an input feature! Also note the unique architectural property of language models: inference requires a **non-trivial external generation loop** that does NOT exist during `model.fit()`, where teacher forcing feeds ground-truth tokens rather than the model's own predictions.

### Principle: Enforce Strict Left-to-Right Causality in Training & Thread State Explicitly at Inference
- **Rule:** Train autoregressive language models strictly causally (never bidirectional!) on +1 shifted token sequences, then wire an explicit state-passing (or KV-cached) inference graph with `set_weights()` to decode token by token.
- **Rationale:** Any backward information flow leaks the exact label `x[t+1]` into step `t`, yielding fake >99% training accuracy and total collapse during open-ended generation.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet shows sequence classification intractability (`20,000^4 = 160 quadrillion` 4-word sequences; fewer atoms in the universe than 20-word sequences); defines `p(token|past tokens)`; trains a 67-char `Embedding(67,256) -> GRU(1024) -> Dropout(0.1) -> Dense(67, softmax)` (`4,024,131` params, 6,400 labels/batch, ~70% acc in 20 epochs); performs inference surgery (`return_state=True`, `set_weights()`); primes on `'KING RICHARD III:'` and decodes 250 chars autoregressively; and explains why `Bidirectional(GRU)` cheats (>99% train acc, broken generation) (pp. 518–527, Listings 15.1–15.8).

**What we infer:**
- Notice Listing 15.6 drops the `Dropout(0.1)` layer when building `generation_model`, which still lets `set_weights()` succeed cleanly because `Dropout` holds 0 weights! Also note that greedy `argmax` decoding here works for a short 250-char demo, whereas Chapter 16 introduces temperature, Top-K, and Top-P sampling to eliminate repetitive loops in larger LLMs.

*Worked example reproduces Listings 15.4, 15.6, and 15.7–15.8 directly from PDF pp. 527–531.*

### Worked Example (Created): Shakespeare Character GRU: Training Graph vs. Stateful Autoregressive Decoding Surgery (Listings 15.4, 15.6–15.8)
- **Scenario:** Train a 4.02M-parameter character language model on `shakespeare.txt` (100-char windows) and convert it into a single-step stateful generator primed with `'KING RICHARD III:'`.
- **Implementation:** Train on 100-char offset pairs (`x=s[:-1], y=s[1:]`), create a matching 1-step `generation_model` exposing `initial_state` and `output_state`, copy weights with `set_weights()`, prime on prompt chars, then loop `argmax` for 250 steps.

```text
# Inference surgery: 1-token input + explicit GRU state (Listing 15.6)
inputs = keras.Input(shape=(1,), dtype="int", name="token_ids")
input_state = keras.Input(shape=(hidden_dim,), name="state")
x = layers.Embedding(vocabulary_size, embedding_dim)(inputs)
x, output_state = layers.GRU(hidden_dim, return_state=True)(x, initial_state=input_state)
outputs = layers.Dense(vocabulary_size, activation="softmax")(x)
generation_model = keras.Model(inputs=(inputs, input_state), outputs=(outputs, output_state))
generation_model.set_weights(model.get_weights())  # Dropout has 0 weights!

# Prime state on prompt, then decode 250 chars autoregressively (Listings 15.7-15.8)
state = keras.ops.zeros(shape=(1, hidden_dim))
for token_id in [char_to_id[c] for c in "\nKING RICHARD III:\n"]:
    predictions, state = generation_model((keras.ops.expand_dims([token_id], axis=0), state))

generated_ids = []
for _ in range(250):
    next_char = int(np.array(keras.ops.argmax(predictions, axis=-1)[0]))
    generated_ids.append(next_char)
    predictions, state = generation_model((keras.ops.expand_dims([next_char], axis=0), state))
```

- **Outcome:** After 20 epochs (~2 min), reaches ~70% next-char accuracy and generates fluent pseudo-Shakespeare dialogue (`Stay, men! hear me speak. FRIAR LAURENCE: ...`).

### How to Apply
1. Format training data as `(tokens[:-1], tokens[1:])` so every sequence position predicts the immediately following token.
2. Verify zero lookahead leakage: use strictly unidirectional RNNs or causal attention masks (`use_causal_mask=True`).
3. Compile with `sparse_categorical_crossentropy` and `sparse_categorical_accuracy` over the full vocabulary.
4. At inference, separate prompt priming from token-by-token generation and cache recurrent state (or KV cache for Transformers) to avoid recomputing the entire prefix every step.
- **Where to use:** Any autoregressive text, code, music, or event-stream generator.
- **When NOT to use:** Pure classification or retrieval tasks where bidirectional encoders (like RoBERTa) read the entire input at once without generating output tokens.
- **Verification:** Sanity-check that training accuracy does NOT leap instantaneously to >99% on epoch 1 (a red flag for future-token leakage!), and inspect generated text from multiple prompts.

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Wrapping a language-model RNN in `Bidirectional(...)`—leaking the target token `t+1` into step `t` for fake >99% accuracy and useless generation.
- [Anti-pattern] Stripping case or newlines (`standardize='lower_and_strip_punctuation'`) in a generative character LM, destroying dialogue structure and formatting.
- [Anti-pattern] Re-running the whole prefix from scratch every decoding step without passing RNN state (or KV cache), turning O(N) decoding into O(N²).

### Links
- [undefined] **undefined/undefined**: Chapter 16 scales this exact `p(token|past)` autoregressive paradigm from a 4M-param Shakespeare GRU to C4 mini-GPT, KV caching, sampling strategies, and Gemma LLMs.
- [undefined] **undefined/undefined**: Connects directly to Chip Huyen's foundational explanation of autoregressive next-token language modeling and why inference is sequential/memory-bound compared to parallel training.

- **Search terms:** language model, p(token|past tokens), 160 quadrillion 20000^4, Shakespeare GRU, sequence_length 100, vocabulary_size 67, 4024131 params, autoregressive inference surgery, return_state True, set_weights, prompt priming, Bidirectional GRU cheating 99 percent, modelo de linguagem autoregressivo, cirurgia inferência

---

## §15.2 · Sequence-to-Sequence Translation (English -> Spanish) & Why Encoder-Decoder RNNs Hit a Bottleneck (pp. 527–537)

> **Plain idea:** Translation cannot map word `N` to word `N` in lockstep (`'I will bring the bag to you'` -> `'Te traeré la bolsa'`, where the FIRST Spanish word `'Te'` comes from the LAST English word `'you'`!). Standard **seq2seq** uses an **Encoder** to read the entire source sentence first and a causal **Decoder** to generate the target sentence from `[start]` to `[end]`. A `34.87M`-param Bidirectional GRU Encoder + GRU Decoder reaches **65%** validation next-token accuracy—yet hits two fatal walls: cramming the entire source sentence into ONE 1024-D bottleneck vector and forgetting long sequences past ~100 tokens.

Sec. 15.2 & 15.2.1 — Seq2Seq Paradigm & Preparing `spa-eng.zip` (pp. 527–531, Fig. 15.1, Listings 15.9–15.10): Wrap every Spanish target with sentinel tokens `'[start] ' + spanish + ' [end]'`, shuffle, and split **`70%` train / `15%` val / `15%` test**. Two separate `TextVectorization` layers (`vocab_size=15_000`, English `sequence_length=20`, Spanish `sequence_length + 1 = 21` so slicing `spa[:, :-1]` for decoder input and `spa[:, 1:]` for labels yields length `20`!). Crucial customization (Listing 15.9): preserve `[` and `]` in `custom_standardization` so `'[start]'` stays distinct from the word `'start'`, and strip Spanish `'¿'` along with ASCII punctuation (noting production translators keep punctuation as tokens!). **Masked loss via `sample_weights` (Listing 15.10):** return `(features={'english': eng, 'spanish': spa[:, :-1]}, labels=spa[:, 1:], sample_weights=(labels != 0))` with `weighted_metrics=['accuracy']` so padded zero positions do NOT count toward loss or accuracy!

Sec. 15.2.2 — Why Naive 1-to-1 RNNs Fail & Building the Seq2Seq GRU (pp. 531–537, Fig. 15.2, Listings 15.11–15.13): A single `LSTM(return_sequences=True)` fails whenever languages reorder words (`'I will bring the bag to you'` -> `'Te traeré la bolsa'`). Proper Seq2Seq RNN (Listings 15.11–15.12): **Encoder** = `Embedding(15_000, 256, mask_zero=True) -> Bidirectional(GRU(1024), merge_mode='sum')` (bidirectional is GREAT in the encoder because we never predict source tokens and want full sentence context; `merge_mode='sum'` keeps output dim `1024` matching the decoder!). **Decoder** = `Embedding(15_000, 256, mask_zero=True) -> GRU(1024, return_sequences=True)(x, initial_state=encoder_output) -> Dropout(0.5) -> Dense(15_000, activation='softmax')` (unidirectional to prevent future leakage!). Total: **`34,869,912` parameters (`133.02 MB`)** (`Dense(15_000)` alone is `15.375M`!). Trained 15 epochs with Adam -> **`65%` validation next-token accuracy**.

Evaluation Caveat & Fundamental RNN Limits (pp. 535–537): Why is teacher-forced next-token accuracy (`65%`) a crude metric for translation? Because it assumes tokens `0..N` are 100% ground-truth correct when predicting `N+1`, whereas real inference feeds its own predictions back in (Listing 15.13)! Real MT uses corpus metrics like **BLEU** that tolerate minor alignment differences against human references. Also note Listing 15.13 is deliberately simple but inefficient (re-encoding the full source & target prefix on every word). Historically, **Google Translate circa 2017** used a 7-layer stacked LSTM similar to this—yet RNN seq2seq has **two fundamental limitations**: (1) **Encoder bottleneck**: the ENTIRE source sentence must be compressed into one fixed-size state vector; (2) **Progressive forgetting**: by ~100 tokens, little information remains from the beginning of the sequence.

### Principle: Read the Full Source Bidirectionally, Decode Causally, and Mask Padding in Both Loss and Attention
- **Rule:** Use a bidirectional encoder to read the entire source sequence before generating token 1, keep the decoder strictly causal, pass `sample_weights = (labels != 0)` with `weighted_metrics`, and never rely on teacher-forced accuracy alone for generation quality.
- **Rationale:** Word-order divergences require full-source visibility, while unmasked padding inflates accuracy artificially by rewarding easy zero predictions.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet presents the encoder-decoder seq2seq template (Fig. 15.1); builds the `spa-eng` `70/15/15` split (`vocab_size=15_000`, `sequence_length=20`, custom standardization preserving `[`/`]` and stripping `¿`, `sample_weights = labels != 0`); uses `'I will bring the bag to you'` -> `'Te traeré la bolsa'` to explain why 1-to-1 RNNs fail; implements Bidirectional GRU(1024, `merge_mode='sum'`) + causal GRU(1024) decoder (`34,869,912` params, 65% val acc, Fig. 15.2); warns that next-token accuracy assumes teacher forcing vs. BLEU; notes Google Translate circa 2017 used 7 stacked LSTMs; and diagnoses the single-vector bottleneck and ~100-token forgetting wall (pp. 527–537, Listings 15.9–15.13).

**What we infer:**
- Notice a subtle difference between Listing 15.13 (RNN decoding) and Listing 15.19 (Transformer decoding): in Listing 15.13, `spanish_tokenizer` outputs length `sequence_length + 1 = 21` and feeds all 21 tokens directly (which works because `target` has `shape=(None,)`), whereas Listing 15.19 slices `tokenized_target_sentence[:, :-1]` to length `20` because `PositionalEmbedding` has a fixed `sequence_length=20` position table!

*Worked example reproduces Listings 15.10–15.12 directly from PDF pp. 536–538.*

### Worked Example (Created): Masked Seq2Seq Dataset & Bidirectional-Encoder / Causal-Decoder GRU (Listings 15.10–15.12)
- **Scenario:** Translate English sentences into Spanish while properly handling reordered syntax (`'you'` -> `'Te'`) and excluding padded zero targets from loss and metrics.
- **Implementation:** Return `(features, labels, sample_weights = labels != 0)` from `tf.data`, encode source with `Bidirectional(GRU(1024), merge_mode='sum')`, and pass `encoder_output` as `initial_state` to the causal decoder GRU.

```text
# Dataset with pad-excluding sample_weights (Listing 15.10)
def format_dataset(eng, spa):
    eng = english_tokenizer(eng)
    spa = spanish_tokenizer(spa)  # length = sequence_length + 1 = 21
    features = {"english": eng, "spanish": spa[:, :-1]}
    labels = spa[:, 1:]
    sample_weights = labels != 0  # ignore [PAD] zeros in loss & weighted_metrics!
    return features, labels, sample_weights

# Seq2Seq RNN (Listings 15.11-15.12): 34,869,912 params -> 65% val accuracy
source = keras.Input(shape=(None,), dtype="int32", name="english")
x = layers.Embedding(15_000, 256, mask_zero=True)(source)
encoder_output = layers.Bidirectional(layers.GRU(1024), merge_mode="sum")(x)

target = keras.Input(shape=(None,), dtype="int32", name="spanish")
x = layers.Embedding(15_000, 256, mask_zero=True)(target)
x = layers.GRU(1024, return_sequences=True)(x, initial_state=encoder_output)
x = layers.Dropout(0.5)(x)
target_predictions = layers.Dense(15_000, activation="softmax")(x)
seq2seq_rnn = keras.Model([source, target], target_predictions)
seq2seq_rnn.compile(optimizer="adam", loss="sparse_categorical_crossentropy", weighted_metrics=["accuracy"])
```

- **Outcome:** Reaches `65%` next-token validation accuracy in 15 epochs, producing decent short translations (`'I think they're happy.' -> 'yo creo que son felices'`) while breaking down on longer/complex sentences due to the 1-vector bottleneck.

### How to Apply
1. Wrap target sequences in explicit `[start]` and `[end]` tokens and protect brackets in custom standardization.
2. Set target tokenizer length to `sequence_length + 1` so `spa[:, :-1]` and `spa[:, 1:]` align cleanly.
3. Pass `sample_weights = labels != 0` and compile with `weighted_metrics=['accuracy']`.
4. Evaluate end-to-end generated translations with BLEU/human inspection, and upgrade from RNN seq2seq to Attention/Transformers for any sentence beyond toy length.
- **Where to use:** Understanding the historical motivation for attention and benchmarking small encoder-decoder baselines.
- **When NOT to use:** Production machine translation, summarization, or long-document seq2seq—always use Attention/Transformers instead of fixed-vector RNN bottlenecks.
- **Verification:** Confirm `sample_weights.dtype == bool` and `weighted_metrics` is used (otherwise unweighted accuracy inflates wildly on short padded sentences!), and test translations that require word-order flips.

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Forgetting to protect `[` and `]` in `TextVectorization` punctuation stripping—turning `'[start]'` into the ordinary English/Spanish word `'start'`.
- [Anti-pattern] Computing unweighted `metrics=['accuracy']` on padded target sequences—making a broken model look 80% accurate just by predicting `0`.
- [Anti-pattern] Making the decoder `Bidirectional`—allowing the decoder to peek at target token `t+1`.

### Links
- [undefined] **undefined/undefined**: Combines Chapter 13's Bidirectional GRU (for source encoding) and causal GRU (for target decoding) into an encoder-decoder translation model.
- [undefined] **undefined/undefined**: Connects directly to Chip Huyen's discussion of why reference-based metrics like BLEU and teacher-forced perplexity diverge from real user-perceived generation quality.

- **Search terms:** sequence-to-sequence, seq2seq, English Spanish translation spa-eng, start end tokens, custom_standardization, sample_weights weighted_metrics, Bidirectional GRU merge_mode sum, 34869912 params, BLEU score, teacher forcing vs inference, Google Translate 2017 7 LSTM, single vector bottleneck, tradução encoder decoder

---

## §15.3–15.8 · Attention, Einsum, Multi-Head Q/K/V, Transformer Encoder/Decoder & Learned `PositionalEmbedding` (pp. 538–559)

> **Plain idea:** Instead of forcing an RNN to memorize an entire 100,000-word book closed-book from memory, **Attention** lets every token look directly back at any other token, score relevance via scaled dot-products (`softmax(Q·K^T / sqrt(head_dim))`), and retrieve a weighted sum of Value vectors across multiple parallel **heads**. Wrapping Multi-Head Attention + a 2-layer ReLU Feed-Forward network with **residual connections** and **`LayerNormalization`** yields `TransformerEncoder` (bidirectional + padding mask) and `TransformerDecoder` (+ causal mask + cross-attention). One crucial catch: pure attention treats tokens as an unordered **set** (only **58%** translation accuracy!)—adding learned **`PositionalEmbedding`** jumps accuracy to **67%** with **half the parameters (`14.43M` vs. `34.87M`)** and **3× faster epochs**!

Sec. 15.3 & Sidebar — Attention Intuition & Einsum Notation (pp. 538–540, Fig. 15.3): Vaswani et al.'s *Attention Is All You Need* (2017) proved attention alone—without ANY RNNs—builds superior sequence models. Human analogy: building a weather model with this 100,000+ word book open on your desk (selectively consulting Ch. 13!) vs. an RNN closing the book and coding from memory. **Einsum (`np.einsum` / `keras.ops.einsum` / `layers.EinsumDense`, pp. 539–540):** label every axis with a letter (`input1,input2->output`); repeated letters multiply along matching axes; input letters omitted from output are summed over (`ij->ji` transpose, `ij,jk->ik` matmul, `hij,jk->hik` batched matmul, `i,i->` dot product, `ijk,ijk->ijk` element-wise multiply, `ijk,ijk->` multiply & sum all).

Sec. 15.4 — Scaled Dot-Product & Multi-Head Query/Key/Value Attention (pp. 540–546, Figs. 15.4–15.7): Given target and source sequences, compute all pairwise relevance scores at once via `scores = einsum('btd,bsd->bts', target, source)` -> `softmax(scores, axis=-1)` -> weighted sum `einsum('bts,bsd->btd', scores, source)` (Figs. 15.4–15.5). Adding learnable `Dense` projections (`W_Q, W_K, W_V, W_O`) adopts search-engine terminology (Fig. 15.6): **Query** (search term `'dogs on the beach'`), **Keys** (indexed photo tags `Beach/Dog/Tree`), **Values** (photos ranked by match score). Two Vaswani et al. breakthroughs: (1) **Scaling by `1 / sqrt(head_dim)`** before softmax prevents large dot-products on long vectors from saturating softmax gradients; (2) **Multi-Head Attention** (Fig. 15.7) runs `num_heads` independent projections in parallel (so one head attends to verb/subject while another attends to object/punctuation without washing features out in a single average), concatenating head outputs and projecting through `output_dense`. In Keras: `layers.MultiHeadAttention(num_heads=num_heads, key_dim=key_dim)`.

Sec. 15.5 & 15.6 — `TransformerEncoder`, `TransformerDecoder`, `LayerNormalization` & Causal Masking (pp. 546–552, Fig. 15.8, Listings 15.14–15.15): **Self-attention** (`query=key=value=x`) contextualizes every word using its neighbors (disambiguating `'station'` via `'train'`). Why can't we stack pure attention layers? Because attention is just a weighted linear recombination—for length 1, 100 stacked attention layers collapse into ONE matrix multiply! Adding a **2-layer Feed-Forward network** (`Dense(intermediate_dim=2048, activation='relu') -> Dense(hidden_dim=256)`) restores per-token nonlinearity: **attention passes information across the sequence; FFN updates individual token representations**. Wrap EVERY sub-block in **Residual (`x + residual`) + `LayerNormalization()`** (Ch. 9 lessons!). Why `LayerNormalization` instead of `BatchNormalization` (p. 549)? `BatchNormalization` pools across `(0, 1, 2)` mixing samples in a batch, which fails on variable-length/statistical sequence data; `LayerNormalization` normalizes strictly over `axis=-1` independently per token/sequence! **Padding mask** (`source_mask = source != 0`, upranked to `source_mask[:, None, :]` -> `(batch, 1, src_len)` broadcast to `(batch, tgt_len, src_len)`) zeros out attention to `[PAD]` tokens. **`TransformerDecoder` (Listing 15.15)** adds a **3rd sub-block**: (1) **Masked Self-Attention** with **`use_causal_mask=True`** (a lower-triangular boolean matrix `[[1,0,0],[1,1,0],[1,1,1]]` so token `i` can ONLY attend to `<= i`, preventing future cheating!); (2) **Cross-Attention** (`query=x, key=source, value=source, attention_mask=source_mask[:, None, :]`); (3) **Feed-Forward**.

Sec. 15.7 & 15.8 — The 58% -> 67% Set-vs-Sequence Reveal & Learned `PositionalEmbedding` (pp. 552–559, Listings 15.16–15.19): Assembling the Transformer (`hidden_dim=256`, `intermediate_dim=2048`, `num_heads=8`) yields **`14,428,824` params (`55.04 MB`)**—less than HALF the GRU's `34.87M`! Yet training without positions hits only **`58%`** validation accuracy (7 points WORSE than GRU's 65%!). Why? **Attention is order-invariant (a set operation)**—shuffling every word in the English sentence produces identical pairwise dot-products! Concatenating raw integers `[0, 1, 2...]` disrupts float ranges; Vaswani et al. used cyclic cosine/sine encodings in `[-1, 1]`, while Chollet implements the simpler, often stronger **learned `PositionalEmbedding`** (Listing 15.17): compute `positions = ops.cumsum(ops.ones_like(inputs), axis=-1) - 1` (`[0, 1, 2, ...]`), look up `position_embeddings(positions)`, and **add** (`embedded_tokens + embedded_positions`). Retraining for 30 epochs (Listing 15.18): jumps from `58%` to **`67%`** val accuracy (beating the GRU with HALF the parameters!) AND **each epoch runs ~3× faster** because attention has ZERO sequential time-loops on GPUs/TPUs! Plus notice scaling hunger: RNN plateaued around epoch 5, while Transformer kept improving all the way through epoch 30.

### Principle: Pair Parallel Multi-Head Attention with Feed-Forward Nonlinearity, LayerNorm, Residuals & Positional Embeddings
- **Rule:** Always inject positional information into Transformer inputs, pair every attention sub-block with a 2-layer FFN + Residual + `LayerNormalization`, pass padding masks to encoder/cross-attention, and enforce `use_causal_mask=True` in decoder self-attention.
- **Rationale:** Without positional embeddings, attention is blind to order (58% vs. 67%); without FFN, stacked attention is linear; without `use_causal_mask`, decoding cheats; and without removing RNN loops, GPUs cannot parallelize across sequence length.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet explains Vaswani et al. (2017) attention via the open-book vs. closed-book analogy (Fig. 15.3) and Einsum notation (`keras.ops.einsum`, `EinsumDense`); derives dot-product attention (`btd,bsd->bts`, Figs. 15.4–15.5), Query/Key/Value retrieval analogy (Fig. 15.6), `1/sqrt(head_dim)` scaling, and Multi-Head Attention (Fig. 15.7); builds `TransformerEncoder` & `TransformerDecoder` (Listings 15.14–15.15, Fig. 15.8) contrasting `LayerNormalization` (`axis=-1`) vs. `BatchNormalization` (`axis=(0,1,2)`) and explaining lower-triangular causal masking (`use_causal_mask=True`); demonstrates the order-blind 58% drop (`14,428,824` params, Listing 15.16); implements learned `PositionalEmbedding` (`ops.cumsum(ops.ones_like(inputs), axis=-1) - 1`, Listing 15.17); and reaches 67% in 30 epochs at 1/3 the epoch time of the GRU (Listings 15.18–15.19, pp. 538–559).

**What we infer:**
- Five minor MEAP V03 pseudocode/text quirks caught during visual inspection (all safe to know when coding!): (1) pp. 544–545 pseudocode projects `query/key/value` but still passes `target, source` into `np.einsum` (and `for i in range(num_heads)` omits `:`); (2) p. 546 snippet writes `MultiHeadAttention(num_heads=..., head_dim=...)` whereas the real Keras 3 kwarg is `key_dim` (used correctly in Listings 15.14–15.15!); (3) p. 549 `layer_normalization` / `batch_normalization` pseudocode divides by `variance` rather than `np.sqrt(variance + eps)`; (4) p. 551 prose misspells `use_casual_mask` (code Listing 15.15 correctly writes `use_causal_mask=True`); (5) Listing 15.18 p. 557 sets `intermediate_dim = 2056` instead of `2048` (still runs fine). Also note modern frontier LLMs (Llama, Gemma—Ch. 16) evolved from Post-Norm + learned absolute positions to Pre-Norm (`RMSNorm`) + Rotary Positional Embeddings (`RoPE`) + `SwiGLU`.

*Worked example reproduces Listings 15.14, 15.15, and 15.17 directly from PDF pp. 553, 555, 561.*

### Worked Example (Created): Complete Keras 3 `TransformerDecoder` & Learned `PositionalEmbedding` (Listings 15.15 & 15.17)
- **Scenario:** Replace the 34.87M-param GRU decoder with a parallel, causally masked Transformer decoder + learned position embeddings (`14.43M` total params, 3× faster epochs, 67% val accuracy).
- **Implementation:** Sum learned token and position embeddings, run causal self-attention (`use_causal_mask=True`), run cross-attention over `encoder_output` with padding mask `source_mask[:, None, :]`, and finish with a 2-layer ReLU FFN.

```text
from keras import layers, ops

class PositionalEmbedding(keras.Layer):
    def __init__(self, sequence_length, input_dim, output_dim):
        super().__init__()
        self.token_embeddings = layers.Embedding(input_dim, output_dim)
        self.position_embeddings = layers.Embedding(sequence_length, output_dim)
    def call(self, inputs):
        positions = ops.cumsum(ops.ones_like(inputs), axis=-1) - 1
        return self.token_embeddings(inputs) + self.position_embeddings(positions)

class TransformerDecoder(keras.Layer):
    def __init__(self, hidden_dim, intermediate_dim, num_heads):
        super().__init__()
        key_dim = hidden_dim // num_heads
        self.self_attention = layers.MultiHeadAttention(num_heads, key_dim)
        self.self_attention_layernorm = layers.LayerNormalization()
        self.cross_attention = layers.MultiHeadAttention(num_heads, key_dim)
        self.cross_attention_layernorm = layers.LayerNormalization()
        self.feed_forward_1 = layers.Dense(intermediate_dim, activation="relu")
        self.feed_forward_2 = layers.Dense(hidden_dim)
        self.feed_forward_layernorm = layers.LayerNormalization()
    def call(self, target, source, source_mask):
        residual = x = target
        x = self.self_attention(query=x, key=x, value=x, use_causal_mask=True)
        x = self.self_attention_layernorm(x + residual)
        residual = x
        x = self.cross_attention(query=x, key=source, value=source, attention_mask=source_mask[:, None, :])
        x = self.cross_attention_layernorm(x + residual)
        residual = x
        x = self.feed_forward_2(self.feed_forward_1(x))
        return self.feed_forward_layernorm(x + residual)
```

- **Outcome:** Without `PositionalEmbedding`: `58%` val acc; with `PositionalEmbedding`: **`67%`** val acc in 30 epochs at **1/3 the time per epoch** and **<50% the parameters** of the GRU.

### How to Apply
1. Set `key_dim = hidden_dim // num_heads` so concatenating heads matches `hidden_dim`, and scale FFN `intermediate_dim` to `4×–8× hidden_dim` (`2048` for `256`).
2. Always add `PositionalEmbedding` (or RoPE) before the first attention block.
3. Pass boolean padding mask `source_mask[:, None, :]` (shape `(batch, 1, src_len)`) into `MultiHeadAttention(attention_mask=...)`.
4. Enable `use_causal_mask=True` on EVERY autoregressive decoder self-attention layer, and train longer than RNNs—Transformers keep scaling well past epoch 5!
- **Where to use:** Sequence-to-sequence translation, language modeling, classification, multimodal fusion, and any long-range sequence problem with GPU/TPU hardware.
- **When NOT to use:** Ultra-long sequences (`>100k` tokens) where naive O(N²) full self-attention exhausts memory without FlashAttention, sliding windows, or linear-complexity alternatives (Ch. 15 p. 559 notes active research replacing O(N²) attention!).
- **Verification:** Verify permutation sensitivity (shuffling input words MUST change Transformer output once `PositionalEmbedding` is added!), verify `use_causal_mask=True` by perturbing future target token `t+1` and asserting output at step `t` is bitwise identical.

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Omitting positional embeddings—turning a Transformer into a fancy bag-of-words set model (`58%` vs. `67%`).
- [Anti-pattern] Using `BatchNormalization` instead of `LayerNormalization` inside Transformer blocks—corrupting statistics across variable-length padded sequences.
- [Anti-pattern] Forgetting `use_causal_mask=True` on decoder self-attention—letting token `t` attend to `t+1` during training.

### Links
- [undefined] **undefined/undefined**: Directly transfers Chapter 9's core deep-architecture building blocks—residual connections and normalization—into every Transformer sub-block.
- [undefined] **undefined/undefined**: Connects to Chip Huyen's explanation of why O(N²) self-attention drives context-length limits and KV-cache memory costs in production LLM serving.

- **Search terms:** Vaswani Attention Is All You Need 2017, einsum notation, keras.ops.einsum, EinsumDense, dot-product attention, Query Key Value QKV, scaled dot product sqrt(head_dim), MultiHeadAttention key_dim, self-attention, cross-attention, TransformerEncoder, TransformerDecoder, LayerNormalization vs BatchNormalization, use_causal_mask, PositionalEmbedding ops.cumsum, 58 percent to 67 percent, 14428824 params, 3x faster epochs, Transformer arquitetura, atenção multi-cabeças

---

## §15.9–15.12 · Pretrained RoBERTa via KerasHub (`93.66%` IMDb in 1 Epoch!) & Why Transformers Work: Interpolative Vector-Program Databases (pp. 559–572)

> **Plain idea:** Because Transformers parallelize and love massive scale, pretraining a bidirectional encoder via **Masked Language Modeling** (`p(token | surrounding tokens)`, masking ~15% of tokens as `[MASK]`) revolutionized NLP. Loading Meta's 124M-parameter **RoBERTa Base** (`12` encoder layers, pretrained on `160 GB` of web text for ~1 day on `1,024 GPUs`) via `keras_hub`, packing IMDb reviews with `StartEndPacker` (`<s> ... </s> <pad>`), pooling the first token `x[:, 0, :]`, and fine-tuning for **just ONE epoch** with `Adam(5e-5)` smashes Chapter 14's 90.12% ceiling—hitting **`93.66%`** test accuracy! Conceptually (Sec. 15.11), Transformers extend Word2Vec's Hebbian proximity principle into a **continuous, interpolative database of nonlinear vector programs**—explaining both surprising generalization and hallucinations.

Sec. 15.9.1 & 15.9.2 — BERT, Masked Language Modeling, RoBERTa & KerasHub Backbones (pp. 560–563, Listing 15.20): **BERT** (*Bidirectional Encoder Representations from Transformers*, 100M–300M params, 16 GB Wikipedia + 7,000 self-published books) stacks bidirectional `TransformerEncoder` blocks pretrained via **Masked Language Modeling (MLM)**: replace ~**15%** of tokens with `[MASK]` and predict **`p(token | surrounding tokens)`** (unsupervised!). **RoBERTa** (*Robustly Optimized BERT*) kept the same core architecture but trained on **10× more data (`160 GB` web text**, ~1 day on **1,024 GPUs**, hundreds of thousands of dollars). Three requirements to reuse ANY pretrained model: (1) **exact matching tokenizer** (50,000-token Unicode subword BPE—word-level would blow up the embedding matrix; char-level would make sequences too long), (2) **exact matching architecture**, (3) **pretrained weights**. `keras_hub` provides all three in two lines: `Tokenizer.from_preset('roberta_base_en')` and `Backbone.from_preset('roberta_base_en')`! A **Backbone** (like a screwdriver handle accepting task-specific heads) maps token IDs to contextual `(batch, seq_len, 768)` vectors: **`124,052,736` params (`473.22 MB`)**, `TokenAndPositionEmbedding` (`38.997M`) + **12 stacked `TransformerEncoder` layers** (`7,087,872` params each).

Sec. 15.9.3 & Sidebar (*Where Does Pretraining Data Come From?*) (pp. 563–567, Listing 15.21): Reload raw IMDb (`batch_size=16` because RoBERTa is large!). Match RoBERTa's exact pretraining packing (`<s> tokens... </s> <pad>`) using **`keras_hub.layers.StartEndPacker(sequence_length=512, start_value=tokenizer.start_token_id, end_value=tokenizer.end_token_id, pad_value=tokenizer.pad_token_id, return_padding_mask=True)`**, returning `({'token_ids': token_ids, 'padding_mask': padding_mask}, label)`. **Pretraining Data Evolution (pp. 566–567):** Original Transformer (`4M` En-De pairs) -> BERT (Wikipedia + `7,000` self-published books) -> GPT-2 (scraped outgoing Reddit links) -> Meta's Llama (**15 trillion tokens** from vague 'publicly available sources'—data mixtures have become closely guarded commercial secrets that directly shape model bias and capability!).

Sec. 15.10 — Fine-Tuning RoBERTa on IMDb: `93.66%` in ONE Epoch! (pp. 567–568, Listings 15.22–15.23): To collapse RoBERTa's `(batch, 512, 768)` output sequence to one vector per review, instead of coarse mean/max pooling, slice the **first token `x = x[:, 0, :]`** (`<s>`)! Why does that work better? Because bidirectional self-attention in the final layer lets position 0 **contextually pool** relevant information from every other token in the review! Attach `Dropout(0.1) -> Dense(768, activation='relu') -> Dropout(0.1) -> Dense(1, activation='sigmoid')` (Listing 15.22), compile with tiny fine-tuning LR **`Adam(5e-5)`** (`binary_crossentropy`), and train for **just 1 epoch** (Listing 15.23)! Result: **`93.66%` (`0.93664`, loss `0.1681`) test accuracy**—shattering Chapter 14's 90.12% bigram ceiling (and Chollet notes 300M RoBERTa Large surpasses **95%**!).

Sec. 15.11 — *What Makes the Transformer Effective?* (pp. 568–571, Chollet's Core Theoretical Synthesis): Connects Mikolov et al.'s 2013 Word2Vec (`V(king) - V(man) + V(woman) = V(queen)`) directly to modern multi-billion-parameter Transformers! Both embed tokens into ~1,000–10,000-D vector spaces using cosine proximity so co-occurring tokens land close together—mirroring **Hebbian learning** in biological brains (*'neurons that fire together, wire together'*). Attention repeatedly builds refined embedding spaces by linearly recombining vectors that already have high dot-product similarity, conferring **two crucial properties**: (1) **Semantically continuous** (small vector moves -> small meaning changes); (2) **Semantically interpolative** (points between two embeddings express intermediate meaning). Unlike shallow 1-layer Word2Vec (which only stores linear offsets like `plural(cat) -> cats`), deep stacked Transformers store **millions of highly nonlinear 'vector programs'** (e.g. `write_this_in_style_of_shakespeare(...)`). **Two ways a Transformer differs from an ordinary database (p. 570):** (1) it is a **continuous, interpolative curve**—you can retrieve far more than you stored, which drives **both generalization AND hallucinations**; (2) it stores not just facts/data, but **primarily vector programs**. **Chollet's concluding limit (p. 571):** wandering an interpolative embedding space produces dazzling, unexpected generalizations, **not** genuine human-level synthesis of fundamentally new ideas.

### Principle: Fine-Tune Pretrained Backbones with Exact Token Packing & Small Learning Rates—and Treat Outputs as Interpolative
- **Rule:** Load matching tokenizer + backbone via `keras_hub.models.*.from_preset()`, replicate pretraining `StartEndPacker` framing, pool via `x[:, 0, :]`, fine-tune with small LR (`5e-5`) for 1–3 epochs, and design guardrails assuming interpolative hallucinations are intrinsic to continuous embedding spaces.
- **Rationale:** Matching pretraining tokenization and small LRs preserves 124M+ pretrained parameters (unlocking 93.66% in 1 epoch!), while recognizing Transformers as continuous interpolative vector-program databases clarifies why hallucination cannot be wished away.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet explains BERT MLM (`~15%` `[MASK]`, `p(token|surrounding tokens)`, 16 GB Wikipedia + 7k books) vs. RoBERTa (`160 GB` web text, ~1 day on 1,024 GPUs); loads `roberta_base_en` via `keras_hub` (`124,052,736` params, 12 encoder layers, 50k subword vocab); uses `StartEndPacker(sequence_length=512, return_padding_mask=True)` (`batch_size=16`); traces pretraining corpora from 4M pairs to Llama's 15 trillion tokens; pools via `x[:, 0, :]` and fine-tunes with `Adam(5e-5)` for 1 epoch -> **`93.66%`** (`0.93664`, >95% with 300M Large); and presents his Section 15.11 theory linking Word2Vec, Hebbian learning, semantic continuity/interpolation, nonlinear vector programs, hallucinations, and the limits of interpolative generalization (pp. 559–572, Listings 15.20–15.23).

**What we infer:**
- In Listing 15.21 (p. 565), `StartEndPacker` is instantiated inside `preprocess(text, label)` (which `tf.data.map` traces once as a graph function), though instantiating `packer` outside `preprocess` is cleaner style. Also note why Chollet's `Adam(5e-5)` fine-tuning succeeds in just 1 epoch without freezing the backbone first: the learning rate is 20× lower than Adam's default `1e-3`, preventing catastrophic forgetting of the 12 pretrained encoder layers while adapting all 124M weights smoothly!

*Worked example reproduces Listings 15.20–15.23 directly from PDF pp. 566, 570–573.*

### Worked Example (Created): Fine-Tuning Pretrained `roberta_base_en` with KerasHub on IMDb (`93.66%` in 1 Epoch, Listings 15.20–15.23)
- **Scenario:** Break Chapter 14's 90.12% IMDb ceiling by fine-tuning a 124M-parameter pretrained RoBERTa encoder with exact `<s>...</s>` token packing.
- **Implementation:** Load `Tokenizer` and `Backbone` via `from_preset('roberta_base_en')`, pack tokens to length 512 with `StartEndPacker(return_padding_mask=True)`, slice `x[:, 0, :]`, add a 768-unit ReLU + 1-unit sigmoid head, and train 1 epoch with `Adam(5e-5)`.

```text
import keras, keras_hub
from keras import layers

tokenizer = keras_hub.models.Tokenizer.from_preset("roberta_base_en")
backbone  = keras_hub.models.Backbone.from_preset("roberta_base_en")  # 124,052,736 params

packer = keras_hub.layers.StartEndPacker(
    sequence_length=512,
    start_value=tokenizer.start_token_id,
    end_value=tokenizer.end_token_id,
    pad_value=tokenizer.pad_token_id,
    return_padding_mask=True,
)
def preprocess(text, label):
    token_ids, padding_mask = packer(tokenizer(text))
    return {"token_ids": token_ids, "padding_mask": padding_mask}, label

inputs = backbone.input
x = backbone(inputs)[:, 0, :]  # contextual pooling via first <s> token!
x = layers.Dropout(0.1)(x)
x = layers.Dense(768, activation="relu")(x)
x = layers.Dropout(0.1)(x)
outputs = layers.Dense(1, activation="sigmoid")(x)
classifier = keras.Model(inputs, outputs)

classifier.compile(optimizer=keras.optimizers.Adam(5e-5), loss="binary_crossentropy", metrics=["accuracy"])
classifier.fit(train_ds.map(preprocess), validation_data=val_ds.map(preprocess), epochs=1)
# Test accuracy: 93.66% (0.93664, loss 0.1681) in ONE epoch!
```

- **Outcome:** Smashes Ch. 14's 90.12% bigram ceiling with **`93.66%`** test accuracy in **1 epoch** (and >95% with 300M RoBERTa Large), trading 4,000× more parameters (`124M` vs. `30k`) for deep contextual understanding.

### How to Apply
1. Use `keras_hub.models.Tokenizer.from_preset()` and `Backbone.from_preset()` from the exact same preset string.
2. Match pretraining framing (`StartEndPacker` with `start_token_id`, `end_token_id`, `pad_token_id`, `return_padding_mask=True`) and reduce `batch_size` (`16`) to fit GPU VRAM.
3. Pool sequence outputs using `x[:, 0, :]` (the `<s>`/`[CLS]` contextual summary token) and compile with a small learning rate (`2e-5` to `5e-5`).
4. Weigh latency/cost vs. accuracy: if a 30k-param bigram gives 90.1% at 0.1 ms on CPU and RoBERTa gives 93.7% on GPU, verify the extra 3.5% justifies inference cost!
- **Where to use:** High-accuracy text classification, NER, sentiment, reranking, and semantic extraction where contextual nuance matters and moderate GPU inference latency is acceptable.
- **When NOT to use:** Open-ended text generation (RoBERTa is a bidirectional encoder, NOT a causal decoder—use Chapter 16's GPT/Gemma instead!) or ultra-low-latency CPU endpoints where a linear bigram/distilled model suffices.
- **Verification:** Check `next(iter(preprocessed_train_ds))` to confirm `token_ids` starts with `start_token_id` (`0` for RoBERTa `<s>`), ends with `2` (`</s>`), pads with `1` (`<pad>`), and `padding_mask` is `False` on all pad positions.

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Fine-tuning a 124M pretrained Transformer with Adam's default `1e-3` learning rate—destroying pretrained weights on batch 1.
- [Anti-pattern] Skipping `StartEndPacker` or omitting `padding_mask`, leaving RoBERTa attending over `<pad>` tokens without its expected `<s>` boundary.
- [Anti-pattern] Treating a Transformer as an infallible symbolic reasoning engine rather than a continuous interpolative database of vector programs prone to hallucinations.

### Links
- [undefined] **undefined/undefined**: Directly connects Section 15.11's 'continuous interpolative database' theory back to Chapter 5's manifold hypothesis and local interpolation limits of deep learning.
- [undefined] **undefined/undefined**: Aligns closely with Chip Huyen's *AI Engineering* on foundation-model pretraining data opacity, fine-tuning vs. lightweight baselines, and why hallucinations stem from probabilistic interpolation.

- **Search terms:** BERT, RoBERTa, Masked Language Modeling MLM 15 percent MASK, 160GB web text 1024 GPUs, keras_hub from_preset roberta_base_en, 124052736 params 12 encoder layers, Backbone vs head, StartEndPacker 512 padding_mask, x[:, 0, :] pooling, Adam 5e-5, 93.66 percent IMDb 1 epoch, Llama 15 trillion tokens, why Transformers work, Hebbian learning, semantic continuity interpolation, vector programs, hallucinations, fine-tuning RoBERTa

---

## All 8 Inspected Figures (Original Redraws)

### Figure 15.1 (p. 528, PDF 533) — Sequence-to-Sequence Learning: Training vs. Autoregressive Inference
- **What it shows:** Side-by-side comparison of the Seq2Seq training phase (teacher forcing predicting the +1 offset Spanish sequence in parallel) and inference phase (seeding `[start]` and feeding each predicted token back until `[end]`).
- **How to read:** Compare the top blue training panel (entire target shifted +1) with the bottom green inference panel (dashed amber feedback loop feeding predicted `'qué'` back into the Decoder).
- **Key insight:** Training runs teacher-forced with ground-truth target inputs, whereas inference must decode autoregressively one token at a time from its own predictions.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-15-01.svg

```text
TRAINING:  Source -> [Encoder] -> [Decoder + [start],qué,tiempo...] -> qué,tiempo,...,[end]
INFERENCE: Source -> [Encoder] -> [Decoder + [start]] -> 'qué' --(loop back)--> Decoder until [end]
```

### Figure 15.2 (p. 532, PDF 537) — Sequence-to-Sequence RNN Bottleneck Architecture
- **What it shows:** A `Bidirectional(GRU(1024))` encoder compressing the entire source sentence into ONE 1024-D bottleneck vector handed as `initial_state` to the causal `GRU(1024)` decoder.
- **How to read:** Follow the red path from the Encoder's final state into the Decoder's `initial_state`—all source information must squeeze through this single fixed-size vector.
- **Key insight:** Forcing an entire source sentence through one fixed state vector creates an information bottleneck that degrades rapidly on long or complex sentences.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-15-02.svg

```text
[Source] -> [Encoder Bi-GRU(1024)] ==(SINGLE 1024-D VECTOR)==> [Decoder Causal GRU(1024)] -> [Target]
```

### Figure 15.3 (p. 539, PDF 544) — The General Concept of Attention in Deep Learning
- **What it shows:** An input representation flowing through an Attention Mechanism to compute contextual attention scores (`0..1` spotlight), which modulate the input into a focused New Representation.
- **How to read:** Trace the left vertical column (Original -> Attention Mechanism -> Attention Scores) and see both streams merge into the focused right-hand panel.
- **Key insight:** Attention lets a network amplify contextually relevant parts of an input and mute irrelevant parts directly, instead of cramming everything through sequential memory.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-15-03.svg

```text
[Original Features] ----(blue)----> [New Focused Representation]
        |                                       ^
        v                                       |
[Attention Mech] -> [Scores 0..1] ---(amber)----+
```

### Figure 15.4 (p. 541, PDF 546) — Dot-Product Relevance Scores from Target Word to Source Tokens
- **What it shows:** Target Spanish verb `'traeré'` casting softmax-normalized attention weights across `'I will bring the bag to you'`, with heavy arrows on `'I'`, `'will'`, and `'bring'` and faint arrows elsewhere.
- **How to read:** Arrow thickness and opacity represent softmax attention weights summing to 1.0 across all 7 source tokens.
- **Key insight:** Taking a softmax-weighted sum of all source vectors establishes a direct O(1) shortcut to any relevant source word regardless of distance.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-15-04.svg

```text
Target: "traeré"  ===> strong weights on ["I", "will", "bring"] | faint on ["the", "bag", "to", "you"]
```

### Figure 15.5 (p. 542, PDF 547) — Full Sequence-to-Sequence 2D Attention Score Matrix
- **What it shows:** A `(target_len, source_len)` heatmap matrix for `'Te traeré la bolsa [end]'` vs. `'I will bring the bag to you'`, highlighting `'Te' -> 'you'` (`0.98`), `'traeré' -> 'I/will/bring'`, `'la' -> 'the'`, and `'bolsa' -> 'bag'`.
- **How to read:** Read each horizontal row for one Spanish target token; brighter blue cells show which English source columns receive the largest weight in that row's softmax.
- **Key insight:** Computing `einsum('btd,bsd->bts', target, source)` aligns non-monotonic word-order flips (`'Te' <-> 'you'`) simultaneously across the entire sequence on GPU.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-15-05.svg

```text
Rows(target) x Cols(source): 'Te'->'you'(0.98), 'traeré'->'I/will/bring', 'la'->'the', 'bolsa'->'bag'
```

### Figure 15.6 (p. 543, PDF 548) — Attention as Differentiable Database Retrieval (Query, Key, Value)
- **What it shows:** Search Query `'dogs on the beach'` matched against three photo tag Key sets (`[Beach, Tree, Boat] -> 0.5`, `[Beach, Dog, Tree] -> 1.0`, `[Dog] -> 0.5`) to weight retrieved photo Values.
- **How to read:** Read left-to-right: Query matches Keys to produce weights, which then combine the corresponding Values (`sum(score(Q, K) * V)`).
- **Key insight:** Separate learned projections `W_Q`, `W_K`, and `W_V` let the network learn an optimal matching space (Q/K) independently from the retrieved representation space (V).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-15-06.svg

```text
Query('dogs on the beach') -> score vs Keys([Beach,Dog,Tree]=1.0) -> weighted sum of Values(Photos)
```

### Figure 15.7 (p. 545, PDF 550) — Multi-Head Attention: Parallel Subspace Specialization
- **What it shows:** Two distinct attention heads from `'traeré'`: Head 1 (gold) focusing on the verbal action (`'I'`, `'will'`, `'bring'`) while Head 2 (crimson) simultaneously attends to the object phrase (`'the'`, `'bag'`, `'to'`).
- **How to read:** Trace the gold and crimson dots under `'traeré'` to see how separate heads extract complementary syntactic/semantic signals into separate output partitions.
- **Key insight:** Multi-head attention avoids washing out distinct features inside a single softmax sum by letting independent heads specialize in parallel.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-15-07.svg

```text
'traeré' -> Head 1 (gold): ['I','will','bring'] | Head 2 (red): ['the','bag','to'] -> concat -> output_dense
```

### Figure 15.8 (p. 552, PDF 557) — `TransformerEncoder` & `TransformerDecoder` Architecture Blocks
- **What it shows:** Complete wiring of `TransformerEncoder` (Bidirectional Self-Attention + Add & LayerNorm -> 2-layer FFN + Add & LayerNorm) passing K/V to `TransformerDecoder` (Masked Causal Self-Attention -> Cross-Attention -> 2-layer FFN, each with Residual + Add & LayerNorm).
- **How to read:** Read each tower bottom-to-top, follow green bypass arrows for residual connections, and follow the amber bridge feeding Encoder outputs as Keys & Values into Decoder Cross-Attention.
- **Key insight:** Alternating Attention (sequence-wide mixing) with Feed-Forward layers (per-token nonlinearity), stabilized by Residuals + `LayerNormalization`, forms the universal Transformer block.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-15-08.svg

```text
ENCODER (Nx): Input -> [Self-Attn -> Add&LN] -> [FFN -> Add&LN] --(K,V)--+
DECODER (Nx): Target -> [Causal Self-Attn -> Add&LN] -> [Cross-Attn <-+] -> [FFN -> Add&LN] -> Softmax
```

---

# DLWP3 Chapter 16: Generative large language models

- **Book:** Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)
- **Edition:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Pages:** pp. 573–620 (PDF 578–625)
- **URL:** https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch16-generative-llms
- **Verification:** 9/10 (2026-12-31) · Ledger 44/50 extracted

> **Plain-language summary:** Every frontier LLM follows the exact same core recipe: stack causal decoder-only Transformer blocks with tied embeddings and warmup scheduling, pretrain on massive unlabeled text (trillions of tokens) using next-token cross-entropy, decode fast via compilation + Key/Value (KV) caching, and control repetition vs. coherence with temperature and Top-K sampling. Because pretraining costs millions of dollars and megawatt-hours (1.3M kWh for Llama 2), practitioners adapt pretrained models like Gemma 2B (`2.5B` params) via instruction fine-tuning (Dolly-15k) made feasible on a single 40 GB GPU by Low-Rank Adaptation (**LoRA**—shrinking trainable parameters from `2.5B` to `542,720` and Adam state from `~30 GB` to tens of megabytes), aligned further with 3-step RLHF (SFT -> Reward Model -> PPO), extended to vision via unified sequence tokenization (**PaliGemma**), and grounded on fresh/private data via **RAG**—while fundamental limits remain: hallucinations, extreme prompt sensitivity, poor sample efficiency, and the approaching wall of public human-written text.

## §16.1–16.3 · Generative AI History (1997 LSTM -> GPT-1/2/3) & Pretraining a 41M-Param Decoder-Only Mini-GPT on ~1B C4 Tokens (pp. 573–586)

> **Plain idea:** Generative AI is best understood as **augmented intelligence**—a brush that samples from learned statistical latent spaces while humans supply intent and meaning (Iannis Xenakis, 1963). From 1997 LSTMs and Alex Graves' 2013 dreaming remark to OpenAI's relentless scaling of **GPT-1 (117M / 1B tokens) -> GPT-2 (1.5B / 10B+, few-shot) -> GPT-3 (175B / 300B, zero-shot -> ChatGPT)**, the core architecture actually got **simpler**: drop the Transformer Encoder entirely and stack causal **decoder-only** blocks! Chollet pretrains a `41M`-param 8-layer mini-GPT from scratch on ~1B tokens of C4 using SentencePiece, **tied input/output embeddings** (`reverse=True`), linear **LR warmup** (`0 -> 1e-4` over `1,000` steps), and **`from_logits=True`**.

Sec. 16.1 & 16.2 — Augmented Creativity & Sequence Generation Lineage (pp. 574–578, Fig. 16.1): Cultural inflection points (Jason Allen's 2022 Midjourney digital-art win; Rie Kudan's 2024 Japanese literary award; Fig. 16.1 red letter `'K'` sci-fi landscape) show AI factoring art apart from craft—echoing electronic composer **Iannis Xenakis (1963)** describing the artist as a pilot navigating sonic constellations. **Lineage (pp. 576–578):** 1997 **LSTM** -> 2002 **Douglas Eck** LSTM music (later founder of Google Brain's **Magenta**, 2016) -> 2013 **Alex Graves** handwriting generation (*'Generating sequential data is the closest computers get to dreaming'*, which inspired Chollet to create Keras!) -> 2018 OpenAI **GPT-1** (`117M` params, `1B` tokens, BooksCorpus — note p. 576 bullet prints 2017, paper published 2018) -> 2019 **GPT-2** (`1.5B` params, `>10B` tokens; **few-shot prompting** emerged!) -> 2020 **GPT-3** (`175B` params, `300B` tokens; **zero-shot prompting** emerged -> basis for **ChatGPT** in 2022!). Persistent unsolved flaws of GPT-3/LLMs (p. 577): frequent confident **hallucinations**, extreme **prompt-wording sensitivity**, and inability to adapt to genuinely novel out-of-distribution problems.

Sec. 16.3 — C4 Data & C++ SentencePiece Pipeline (pp. 578–580, Listings 16.1–16.3): BooksCorpus was taken down over copyright/permission issues; we use <1% of Google's 2020 **750 GB Colossal Clean Crawled Corpus (`C4`)** (`mini-c4`, 5 shards, ~4 GB). Use `keras_hub.tokenizers.SentencePieceTokenizer` (C++ BPE, `32,000`-token vocab, fast bidirectional `tokenize`/`detokenize`). Document boundaries are marked with `<|endoftext|>` and streams are packed continuously with `ds.rebatch(256 + 1, drop_remainder=True)` -> `(x[:-1], x[1:])`, `batch_size=128`, `.cache()`. Total: **`29,373` batches** (`× 128 × 256 ≈ 962M`, just under **1 billion tokens**); split `500` batches for `val_ds` and `.skip(500).repeat()` for `train_ds`.

Sec. 16.3.1 — Decoder-Only Bet & Weight-Tied Reversible Embeddings (pp. 581–584, Listings 16.4–16.6): GPT drops the Encoder completely—everything (questions, answers, documents) is one left-to-right causal sequence. Trade-off: sacrifices bidirectional prompt encoding (`'Where'` cannot attend to `'France'`) for **massive pretraining simplicity** (no paired datasets needed—train on ANY internet text!). `TransformerDecoder` (Listing 16.4) removes cross-attention and adds `dropout=0.1` inside attention and after both sub-blocks (critical when stacking 8 layers). **Weight-Tying Trick (`PositionalEmbedding(reverse=True)`, Listing 16.5):** input `token_embeddings` `(vocab_size, hidden_dim)` and output projection `(hidden_dim, vocab_size)` are the biggest matrices in a Transformer—multiplying hidden states by `ops.transpose(token_embeddings)` reuses the EXACT same matrix as a 'reverse embedding', saving huge GPU VRAM and improving quality! Architecture (Listing 16.6): `hidden_dim=512`, `intermediate_dim=2056`, `num_heads=8`, `num_layers=8`, `LayerNormalization()` after embedding -> **`41 million` parameters**.

Sec. 16.3.2 & Sidebar (*What Is a Logit?*) (pp. 584–586, Fig. 16.2, Listings 16.7–16.8): Deep stacked Transformers suffer early **exploding gradients**. Custom **`WarmupSchedule`** linearly ramps LR from `0` to peak `1e-4` over **`1,000` warmup steps** (`scale = ops.minimum(step / 1000., 1.0)`, Fig. 16.2). Because `embedding(x, reverse=True)` outputs raw **logits** (unnormalized log probabilities, without a trailing softmax—easier to scale by temperature during decoding!), compile with **`SparseCategoricalCrossentropy(from_logits=True)`**. Training for **2 passes** over ~1B tokens across **16 epochs** takes **~2 hours on an NVIDIA A100** (most expensive run in the book, yet still `3×` fewer params and `50×` fewer steps than GPT-1!) -> reaches **~35%** validation next-token accuracy (clearly undertrained, loss still ticking down).

GPT-1 Supervised Evaluation Mode (p. 577): Unlike GPT-2 (few-shot prompting) and GPT-3 (zero-shot prompting), **GPT-1's generative capabilities were mostly a byproduct of pretraining—OpenAI evaluated GPT-1 by fine-tuning it with an extra dense layer for downstream supervised classification**, just like the RoBERTa IMDb workflow in Chapter 15.

### Principle: Simplify Pretraining to Causal Decoder-Only Sequences, Tie Embeddings & Always Warm Up Learning Rate
- **Rule:** Pack unlabeled documents continuously with `<|endoftext|>` separators, tie input/output token embeddings via transposed matmul (`from_logits=True`), and linearly warm up the learning rate over the first ~1,000 steps to stabilize deep Transformer gradients.
- **Rationale:** Decoder-only pretraining scales seamlessly to arbitrary web text, weight tying cuts vocabulary VRAM in half, and warmup prevents early gradient explosions from derailing stacked residual attention blocks.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet frames generative AI as augmented intelligence (Midjourney/Jason Allen 2022, Rie Kudan 2024, Xenakis 1963, Fig. 16.1); traces sequence generation from 1997 LSTM -> Douglas Eck 2002/Magenta -> Alex Graves 2013 -> GPT-1 (117M/1B) -> GPT-2 (1.5B/10B+, few-shot) -> GPT-3 (175B/300B, zero-shot -> ChatGPT 2022); pretrains a 41M-param 8-layer decoder-only mini-GPT on `mini-c4` (`29,373` batches ≈ 1B tokens, `32k` SentencePiece, `<|endoftext|>`) with weight-tied `PositionalEmbedding(reverse=True)`, `WarmupSchedule` (`0 -> 1e-4` over `1,000` steps, Fig. 16.2), and `SparseCategoricalCrossentropy(from_logits=True)` (~2 hours on A100, ~35% val next-token acc, pp. 573–586, Listings 16.1–16.8).

**What we infer:**
- Two tiny MEAP V03 inconsistencies caught visually: (1) p. 576 bullet says GPT-1 was 'Released in 2017' whereas the paragraph right above and citation [2] correctly state 2018 (Radford & Narasimhan, June 2018); (2) Listing 16.3 comment numbers `#1..#4` are shifted by one line relative to the `#1..#6` annotations below the box (`ds.rebatch` has no inline `#4` tag, while `#1` sits on `TextLineDataset`). Also note: in full LLM pretraining, linear warmup is typically followed by cosine decay down to ~10% of peak LR rather than staying flat.

*Worked example reproduces Listings 16.5–16.7 directly from PDF pp. 588–590.*

### Worked Example (Created): Weight-Tied `PositionalEmbedding`, 8-Layer Mini-GPT & Linear `WarmupSchedule` (Listings 16.5–16.7)
- **Scenario:** Assemble a 41M-parameter causal decoder-only GPT model that avoids duplicating the massive `(32000, 512)` embedding matrix and warms up smoothly without exploding gradients.
- **Implementation:** Add `reverse=True` transposed matmul to `PositionalEmbedding`, stack 8 cross-attention-free `TransformerDecoder` layers, define `WarmupSchedule(1e-4, 1_000)`, and compile with `SparseCategoricalCrossentropy(from_logits=True)`.

```text
class PositionalEmbedding(keras.Layer):
    def __init__(self, sequence_length, input_dim, output_dim):
        super().__init__()
        self.token_embeddings = layers.Embedding(input_dim, output_dim)
        self.position_embeddings = layers.Embedding(sequence_length, output_dim)
    def call(self, inputs, reverse=False):
        if reverse:
            return ops.matmul(inputs, ops.transpose(self.token_embeddings.embeddings))
        positions = ops.cumsum(ops.ones_like(inputs), axis=-1) - 1
        return self.token_embeddings(inputs) + self.position_embeddings(positions)

class WarmupSchedule(keras.optimizers.schedules.LearningRateSchedule):
    def __init__(self, rate=1e-4, warmup_steps=1_000.0):
        self.rate, self.warmup_steps = rate, warmup_steps
    def __call__(self, step):
        return self.rate * ops.minimum(ops.cast(step, "float32") / self.warmup_steps, 1.0)

inputs = keras.Input(shape=(None,), dtype="int32", name="inputs")
embedding = PositionalEmbedding(256, tokenizer.vocabulary_size(), 512)
x = layers.LayerNormalization()(embedding(inputs))
for _ in range(8):
    x = TransformerDecoder(512, 2056, num_heads=8)(x)
outputs = embedding(x, reverse=True)  # raw logits!
mini_gpt = keras.Model(inputs, outputs)
mini_gpt.compile(optimizer=keras.optimizers.Adam(WarmupSchedule()), loss=keras.losses.SparseCategoricalCrossentropy(from_logits=True), metrics=["accuracy"])
```

- **Outcome:** Trains stably for 2 passes (~1B C4 tokens, 16 epochs, ~2h on A100) to ~35% validation next-token accuracy, using the exact same blueprint as trillion-token frontier LLMs.

### How to Apply
1. Use C++ subword tokenization (`SentencePieceTokenizer`) and append `<|endoftext|>` between packed documents before `rebatch(seq_len + 1)`.
2. Tie input and output token embeddings (`reverse=True`) to cut vocabulary parameter memory in half.
3. Always output raw logits and train with `SparseCategoricalCrossentropy(from_logits=True)`.
4. Start every multi-layer Transformer pretraining run with linear LR warmup (`500–2,000` steps) before peak LR.
- **Where to use:** Pretraining domain-specific small causal LMs from scratch or understanding the exact internals of GPT/Gemma/Llama.
- **When NOT to use:** Never pretrain a general-purpose English LLM from scratch for a product—reaching modern GPT scale needs 100× more parameters and 1,000× more steps; start from a pretrained model (Sec. 16.6) instead!
- **Verification:** Plot `WarmupSchedule(step)` across steps 0..5,000 before launching training, verify logits are NOT passed through softmax twice, and verify `val_loss` decreases monotonically across epochs.

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Passing softmax probabilities into `SparseCategoricalCrossentropy(from_logits=True)`—double-applying softmax and ruining gradients.
- [Anti-pattern] Skipping LR warmup on deep stacked Transformers—causing NaN losses or divergence in the first 100 steps.
- [Anti-pattern] Duplicating a separate 32k–256k output `Dense` matrix instead of weight-tying with the input embedding matrix when VRAM is tight.

### Links
- [undefined] **undefined/undefined**: Strips cross-attention out of Chapter 15's `TransformerDecoder` and adds weight-tying + warmup to turn translation into open-ended GPT pretraining.
- [undefined] **undefined/undefined**: Matches Chip Huyen's *AI Engineering* narrative on why decoder-only pretraining won out over encoder-decoder models via universal unlabeled web-scale data.

- **Search terms:** generative modeling, augmented intelligence, Iannis Xenakis 1963, Jason Allen Midjourney, Rie Kudan, Douglas Eck Magenta 2002, Alex Graves dreaming 2013, GPT-1 GPT-2 GPT-3 few-shot zero-shot, C4 Colossal Clean Crawled Corpus, SentencePieceTokenizer 32000, endoftext, decoder-only Transformer, weight tying reverse embedding, 41 million params, WarmupSchedule 1000 steps 1e-4, from_logits True, mini-GPT pré-treino

---

## §16.4–16.5 · Fast Generative Decoding (Fixed-Shape Compilation + 1,000× KV Caching) & Sampling Strategies (Greedy, Temperature, Top-K, Beam) (pp. 587–593)

> **Plain idea:** Calling `mini_gpt(...)` directly in a Python loop takes **minutes** for 64 tokens because JAX/TensorFlow run uncompiled eager ops—and even `predict()` recompiles every step if the sequence length grows! Padding inputs to fixed `max_length` slashes latency from **minutes to `0.487 s`**, and **KV Caching** (caching every layer's immutable past Key and Value tensors so each step processes ONE token instead of the full sequence) unlocks **~1,000× speedups** on multi-thousand-token generations. Meanwhile, **greedy search** loops endlessly (`'get a sense of what you are doing'`), raw **random sampling** drifts into gibberish—combining **Temperature scaling (`preds / T`)** with **Top-K truncation** zeroes out the noisy tail while breaking repetitive loops!

Sec. 16.4 — Eager Slowness, Fixed-Shape Compilation & The KV Cache (pp. 587–589, Listings 16.9–16.10, Sidebar *Cached Generation*): Direct eager `mini_gpt(np.array([tokens]))` runs unoptimized per-step ops in Python (minutes for 64 tokens vs. `200,000 tok/s` during compiled training!). Calling `mini_gpt.predict()` triggers XLA/TF graph compilation, **BUT** compilers optimize for a **static input shape**—passing growing sequences (`len 5, 6, 7...`) triggers costly recompilation on EVERY step! Fix (Listing 16.10): right-pad `tokens` once to `max_length = 64` and read `prediction[0, i - 1]` -> drops generation time from **minutes to `0.487 seconds`**! **Why KV Caching Is Essential (pp. 588–589):** Even compiled fixed-shape generation wastes work recomputing the entire sequence just to keep 1 token. In a causal Transformer, **attention is the ONLY layer that passes information across positions** (FFN acts independently per token), and because of the causal mask, **past Key and Value vectors NEVER change** once computed! Caching all layers' past `(K, V)` vectors is the **exact Transformer equivalent of an RNN's hidden state**, shrinking each decode step from `max_length` tokens to **1 token**—a **~1,000× speedup** on thousands-of-tokens sequences!

Sec. 16.5 — Decoding / Sampling Strategies & Temperature Math (pp. 589–593, Fig. 16.3): Why does **Greedy Search (`ops.argmax(preds)`)** repeat phrases like `'get a sense of what you are doing'`? Because next-token cross-entropy rewards common, high-probability clichés whenever continuation is uncertain (very early in training it just repeats `'the'`!). Three core sampling controls (Fig. 16.3): (1) **Random sampling (`keras.random.categorical(preds / T)`):** explores all 32,000 tokens -> breaks loops, but at `T=1.0` wanders incoherently; (2) **Temperature (`T`):** dividing logits by `T` before softmax reshapes sharpness: **low `T` (`0.2`)** magnifies logit gaps -> sharp, greedy-like, repetitive; **high `T` (`2.0`)** shrinks logit gaps -> flat, random non-English garbage; **moderate `T` (`0.8`)** balances coherence & variety; (3) **Top-K sampling (`ops.top_k(preds / T, k=k, sorted=False)`):** crucial distinction from temperature! Low temperature shrinks tail probabilities **without ruling any token out**, whereas **Top-K strictly zeroes out all tokens outside the top `K`** (e.g. `k=3` in Fig. 16.3; `k=5, T=0.5` combines both cleanly!). Also notes **Beam Search** (heuristically tracking a fixed number of parallel token-sequence 'beams' across steps).

### Principle: Eliminate Recompilation with Fixed Shapes + KV Caching, and Pair Temperature with Top-K Cutoff
- **Rule:** Never run uncompiled dynamic-shape LLM decoding loops in production: pad/compile or use a KV-cached `generate()` engine, and sample with `Top-K` (or nucleus Top-P) + moderate temperature rather than pure greedy or unconstrained random sampling.
- **Rationale:** Causal masking makes past K/V tensors immutable across steps (giving 1,000× speedups via caching), while hard tail truncation (Top-K) removes low-probability hallucinations that temperature alone never zeroes out.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet diagnoses uncompiled eager generation (`minutes` vs. `200,000 tok/s` training); shows static-shape padded `compiled_generate()` via `predict()` (`0.487 s` for 64 tokens, Listings 16.9–16.10); explains KV caching as the Transformer equivalent of RNN state (up to `1,000×` speedup on long sequences, pp. 588–589); compares Greedy (`argmax`), Random (`categorical`), Temperature (`0.2 / 0.8 / 2.0`), Top-K (`ops.top_k`, `k=5 / 20`, combined `k=5, T=0.5`, Fig. 16.3), and Beam Search; and clarifies that scale—not recipe—separates mini-GPT from ChatGPT (`100×` params, `1,000×` steps, pp. 587–593).

**What we infer:**
- Two tiny notes: (1) p. 590 prose misspells `keras.random.catagorical()` (code immediately below correctly writes `keras.random.categorical(...)`); (2) Chapter 16 covers Greedy, Random, Temperature, Top-K, and Beam Search explicitly (KerasHub also includes Top-P / nucleus sampling, which truncates by cumulative probability mass `p` instead of fixed count `K` so confident steps sample fewer tokens and uncertain steps sample more).

*Worked example combines Listing 16.10 with the `top_k` sampling function on PDF pp. 593–597.*

### Worked Example (Created): Compiled Fixed-Shape Generation with Combined Top-K & Temperature Sampling (Listing 16.10 + Sec. 16.5)
- **Scenario:** Generate coherent, non-repetitive completions in <0.5 seconds without triggering JAX/TF graph recompilations.
- **Implementation:** Pad prompt tokens once to fixed `max_length=64`, invoke `mini_gpt.predict()`, divide logits by `temperature`, keep only the top `k` logits via `ops.top_k`, and sample via `keras.random.categorical`.

```text
def top_k(preds, k=5, temperature=0.5):
    preds = preds / temperature
    top_preds, top_indices = ops.top_k(preds, k=k, sorted=False)
    choice = keras.random.categorical(top_preds[None, :], num_samples=1)[0]
    return ops.take_along_axis(top_indices, choice, axis=-1)

def compiled_generate(prompt, sample_fn, max_length=64):
    tokens = list(tokenizer(prompt))
    prompt_length = len(tokens)
    tokens = tokens + [0] * (max_length - prompt_length)  # static shape -> no recompile!
    for i in range(prompt_length, max_length):
        prediction = mini_gpt.predict(np.array([tokens]), verbose=0)[0, i - 1]
        tokens[i] = np.array(sample_fn(prediction)).item()
    return tokenizer.detokenize(tokens)
```

- **Outcome:** Drops latency from minutes to `0.487 s` (10-run average) and eliminates greedy repetition without drifting into `T=2.0` gibberish.

### How to Apply
1. Always use KerasHub's built-in `model.compile(sampler=...)` + `model.generate(...)` for pretrained LLMs—it includes both XLA compilation and KV caching automatically.
2. If writing a custom decoding loop, pad to a static shape and cache K/V tensors across steps.
3. Use greedy (`T=0`) for deterministic code/extraction/math verification; use Top-K + moderate temperature (`T=0.5–0.8`) for creative/conversational generation.
4. Inspect logits before/after temperature scaling if outputs look weirdly repetitive or garbled.
- **Where to use:** Every autoregressive LLM serving, benchmarking, or text-generation pipeline.
- **When NOT to use:** Never hand-roll uncompiled `for` loops over raw `model(x)` calls in production inference.
- **Verification:** Benchmark 10 runs via `timeit` (ignoring warmup run 1) to confirm compilation did NOT re-trigger inside the decode loop, and verify diversity vs. coherence across `T in {0.2, 0.8, 2.0}`.

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Calling `model.predict()` with a variable-length token list inside a generation loop—triggering full XLA recompilation on every generated word!
- [Anti-pattern] Assuming low temperature (`T=0.2`) forbids rare junk tokens—it only shrinks their probability; pair with Top-K/Top-P for hard truncation.
- [Anti-pattern] Decoding thousands of tokens without KV caching—paying quadratic O(N²) forward-pass cost instead of linear cached updates.

### Links
- [undefined] **undefined/undefined**: Directly connects to Chip Huyen's chapters on sampling parameters (temperature, top-k, top-p) and KV-cache inference optimization in production LLM serving.

- **Search terms:** generative decoding, compiled_generate, 0.487s static shape compilation, XLA recompilation, KV caching cached generation 1000x speedup, greedy search repetition, random_sample keras.random.categorical, temperature 0.2 0.8 2.0, Top-K sampling ops.top_k, beam search, decodificação generativa, amostragem temperatura

---

## §16.6–16.9 · Pretrained Gemma 2B, Modern Transformer Updates (Pre-Norm/MQA/Gated FFN/RoPE), Instruction Tuning with LoRA & Three-Step RLHF (pp. 594–609)

> **Plain idea:** Because training an LLM consumes huge energy (**Llama 2** took `~1.3 million kWh`, the daily power of `~45,000` US homes!), practitioners start from pretrained checkpoints like Google's **Gemma 2B** (`2.5B` params, `3 trillion` tokens, `256,000` vocab) via `keras_hub.models.CausalLM.from_preset('gemma_2b_en')`. A base LLM is just a powerful autocomplete (`'How can I make brownies?'` replies with MORE forum questions, and `'61st president'` hallucinates Barack Obama!). **Instruction fine-tuning** on Databricks' **Dolly-15k** turns it into a helpful responder—but full fine-tuning OOMs a **40 GB A100** (`10 GB` weights + `30 GB` Adam grads/momentum/velocity!). **LoRA (`enable_lora(rank=8)`)** freezes all `2.5B` weights and trains only **`542,720` low-rank adapter weights (`2.07 MB`)**, shrinking Adam memory **~1,000×**! To surpass human-written SFT ceilings, **RLHF** adds a human-ranked **Reward Model** and **PPO** policy optimization.

Sec. 16.6 & Sidebars (*Accessing Gemma Weights* & *How Is Gemma Different Than the Original Transformer?*) (pp. 594–599, Listing 16.11): Environmental/cost reality: Meta's Llama 2 required **1.3M kWh** (~45,000 US homes/day). Load Google's 2024 **Gemma 2B** via `kagglehub.login()` (after accepting Kaggle Gemma Terms of Use prohibiting spam/hate speech) and `keras_hub.models.CausalLM.from_preset('gemma_2b_en')` (**`2,506,172,416` params / `9.34 GB`**, `256,000` vocab, `524.29M` ReversibleEmbedding params, trained on `~3T` tokens). Base Gemma is a raw autocomplete: prompting `'How can I make brownies?'` generates forum questions, while priming with `'The following brownie recipe... You can start by'` elicits a recipe, and `'61st president'` confidently hallucinates `<strong>Barack Obama</strong>` (44th president!). Prompting tricks (system role, `'think step by step'` chain-of-thought) help but remain brittle. **Four Modern Transformer Updates in Gemma vs. 2017 Vaswani (pp. 598–599):** (1) **Pre-Norm** (normalize BEFORE attention & FFN instead of after); (2) **Single-Head Keys & Values (Multi-Query Attention)** (1 K/V head duplicated across query heads -> saves memory/params without hurting quality); (3) **Gated FFN Activation** (multiply activated Dense projection × unactivated Dense projection as a trainable feature gate); (4) **Rotary Position Encoding (`RoPE`)** (injects relative position into Q & K inside every attention layer so dot-products depend ONLY on relative token distance, not arbitrary absolute window index!). Yet the single biggest leap over mini-GPT is still **sheer training data volume**.

Sec. 16.7 & 16.8 — Instruction Fine-Tuning on Dolly-15k & LoRA Memory Math (pp. 599–608, Figs. 16.4–16.5, Listings 16.12–16.14): **Instruction fine-tuning** trains with the exact same next-token loss on formatted prompt/response pairs (`databricks-dolly-15k`, discarding examples with extra `'context'`, wrapped in `[instruction] ... [end] [response] ... [end]`; `sequence_length=512`, `batch=8`, `100` val batches). **Why Full Fine-Tuning OOMs a 40 GB A100 (pp. 601–602, Fig. 16.5):** `2.5B × 4 bytes (fp32) = 10 GB` weights + **3 extra floats/param** in Adam (gradients + momentum + velocity = `30 GB`) = **`40 GB`** BEFORE even counting forward-pass activations -> instant crash! **LoRA (*Low-Rank Adaptation*, Hu et al., Microsoft 2021, Fig. 16.4):** freeze the `2048×2048` (`4,194,304`-param) kernel and add a low-rank bottleneck `Alpha (2048, 8) @ Beta (8, 2048)` (**`32,768` params**—**128× smaller** per matrix!). In KerasHub: ONE line **`gemma_lm.backbone.enable_lora(rank=8)`** (Listing 16.13, applying LoRA to attention `query_dense` & `key_dense`; customizable per-layer via `layer.attention.query_dense.enable_lora(rank=8)`, pp. 604–605). Result: Total params `2,508,900,352 (9.35 GB)`, **Trainable params plummet to `542,720 (2.07 MB)`**, slashing optimizer/gradient RAM from **~30 GB to tens of MB (~1,000× reduction!)**. Fine-tuning 1 epoch (`Adam(5e-5)`, `from_logits=True`, Listing 16.14) hits **~60%** next-token accuracy (vs. 35% mini-GPT): now `'How can I make brownies?'` outputs a clean 8-step recipe and `'44th president'` answers `'Barack Obama'`—yet `'61st president'` STILL hallucinates (`'Donald Trump'`)! Abstention pairs (`'I don't know'`) mitigate but never fully eliminate hallucinations.

Sec. 16.9 — Three-Stage Reinforcement Learning with Human Feedback (RLHF) (pp. 608–609, Fig. 16.6): Supervised Fine-Tuning (SFT) is slow/expensive to write by hand and **capped by the human-writer ceiling**. **RLHF (Ouyang et al., OpenAI 2022, Fig. 16.6)** optimizes directly for human preference in 3 iterative stages: (1) **SFT** on human demonstrations to get a baseline policy; (2) **Reward Model (RM)**: sample multiple candidate outputs (`A, B, C, D`) per prompt, have humans **rank** them (`D > C > A = B`—much faster than writing from scratch!), and train a smaller Transformer taking `(prompt, response)` -> scalar reward float `r`; (3) **PPO (Proximal Policy Optimization)**: generate replies with the policy, score with the RM, and update policy weights while **constraining drift** from the SFT starting point. Running this loop iteratively turned base **GPT-3** into the original **ChatGPT**. *(Note on Sec. 16.9.1: printed p. 609 / PDF p. 614 contains the bare subsection heading '16.9.1 Reinforcement Learning with Chain of Thought Reasoning' with no body text written yet in MEAP V03.)*

Gemma Preprocessor `padding_mask` & `sample_weight` (p. 601) + Outer Multi-Round RLHF Loop (p. 609): Calling `x, y, sample_weight = gemma_lm.preprocessor(batch)` with `sequence_length = 512` returns `x = {'token_ids': (8, 512), 'padding_mask': (8, 512)}`, next-token shifted `y` `(8, 512)`, and **`sample_weight` `(8, 512)` which zeroes out the loss at padded zero locations** so padding never distorts gradients. In RLHF (p. 609), the pipeline also iterates across outer rounds: after PPO updates the LLM, engineers generate fresh responses from the updated policy, have humans rank the new generations, retrain the reward model, and run another PPO round.

### Principle: Adapt Pretrained LLMs with LoRA to Break the Optimizer-State Memory Wall, Then Align Preferences via RLHF
- **Rule:** When fine-tuning billion-parameter LLMs on limited VRAM, freeze the backbone and apply `enable_lora(rank=8)` to attention projections so Adam state drops ~1,000×; use SFT to teach format/tone, abstention examples to reduce unsafe guesses, and RLHF/preference optimization when human ranking beats writing demonstrations.
- **Rationale:** Adam stores 3 extra float32 tensors per trainable weight (3× weight VRAM), making full fine-tuning impossible on single GPUs, whereas downstream behavioral adaptation lives in a low-rank subspace.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet cites Llama 2's 1.3M kWh energy footprint (~45k US homes/day); loads `gemma_2b_en` (`2,506,172,416` params, `9.34 GB`, `256k` vocab, `3T` tokens); details Gemma's 4 updates over Vaswani 2017 (Pre-Norm, single-head K/V MQA, gated FFN, RoPE); demonstrates base autocomplete vs. hallucinating Barack Obama as 61st president; loads `databricks-dolly-15k`; calculates full-fine-tuning OOM (`10 GB` weights + `30 GB` Adam grads/momentum/velocity = `40 GB` on A100); derives LoRA (`2048×2048 = 4,194,304` vs. `rank=8 = 32,768` params, Figs. 16.4–16.5) and enables `gemma_lm.backbone.enable_lora(rank=8)` (`542,720` trainable params / `2.07 MB`, ~60% next-token acc in 1 epoch, still hallucinating Donald Trump as 61st president); and explains OpenAI's 3-step RLHF (SFT -> Reward Model -> PPO, Fig. 16.6, pp. 594–609, Listings 16.11–16.14).

**What we infer:**
- Three MEAP V03 findings verified visually: (1) Listing 16.12 (printed p. 600, PDF p. 605) contains two literal typos: `TEMPLATE = """"[instruction]` (4 opening double quotes -> invalid/extra quote!) AND `[reponse]` (missing `'s'`), while the inference test on p. 607 prompts with `[response]`! Always keep the exact same marker string across training and inference! (2) Printed p. 609 (PDF p. 614) has the empty heading `16.9.1 Reinforcement Learning with Chain of Thought Reasoning` with zero paragraphs yet written in MEAP V03 (marked honestly as `skipped` in `ledger.json`). (3) LoRA matrices `Alpha @ Beta` can be mathematically merged back into the frozen kernel (`W_merged = W + Alpha @ Beta`) after training for ZERO extra inference latency!

*Worked example reproduces Listings 16.11–16.14 with the `TEMPLATE` quote and `[response]` spelling fixed.*

### Worked Example (Created): LoRA Instruction Fine-Tuning of Gemma 2B on Dolly-15k on a Single GPU (Listings 16.11–16.14)
- **Scenario:** Turn raw-autocomplete `gemma_2b_en` (2.5B params) into an instruction-following assistant without hitting the 40 GB A100 OOM wall.
- **Implementation:** Load `CausalLM.from_preset('gemma_2b_en')`, set `preprocessor.sequence_length = 512`, call `backbone.enable_lora(rank=8)` (shrinking trainable params from 2.5B -> 542,720), and train 1 epoch on formatted Dolly-15k pairs with `Adam(5e-5)`.

```text
import keras, keras_hub

gemma_lm = keras_hub.models.CausalLM.from_preset("gemma_2b_en")  # 2.5B params (9.34 GB)
gemma_lm.preprocessor.sequence_length = 512

# Enable rank-8 LoRA on attention Query & Key projections (Listing 16.13)
gemma_lm.backbone.enable_lora(rank=8)
# Trainable params drop from 2,506,172,416 -> 542,720 (2.07 MB)!

gemma_lm.compile(
    loss=keras.losses.SparseCategoricalCrossentropy(from_logits=True),
    optimizer=keras.optimizers.Adam(5e-5),
    weighted_metrics=[keras.metrics.SparseCategoricalAccuracy()],
)
gemma_lm.fit(train_ds, validation_data=val_ds, epochs=1)

# Prompt with exact training template (note: keep [response] spelling consistent!)
gemma_lm.generate("[instruction]\nHow can I make brownies?[end]\n[response]\n", max_length=512)
```

- **Outcome:** Fits easily on a 40 GB A100 (saving ~30 GB of Adam state), reaches ~60% next-token accuracy in 1 epoch, and answers instructions cleanly—though factual hallucinations (`61st president`) still require grounding (RAG).

### How to Apply
1. Calculate VRAM budget BEFORE running `fit()`: `4 bytes × params` for fp32 weights + `12 bytes × trainable_params` for Adam (grads + m + v) + activations.
2. Call `model.backbone.enable_lora(rank=8)` (or target specific layers via `layer.attention.query_dense.enable_lora(rank=8)`) and verify trainable params drop ~1,000× in `model.summary()`.
3. Verify exact template marker consistency (`[instruction]`, `[response]`, `[end]`) between training data and inference prompts.
4. Include abstention (`'I don't know'`) examples in SFT and add RLHF/DPO or RAG when factual reliability or preference alignment matters.
- **Where to use:** Domain/style adaptation, structured instruction following, and single-GPU fine-tuning of 2B–70B open-weight LLMs.
- **When NOT to use:** Do not use LoRA fine-tuning to inject rapidly changing facts or private real-time documents—use RAG (Sec. 16.10.2) instead!
- **Verification:** Confirm `Trainable params` in `summary()` is <0.1% of total (`542,720` on Gemma 2B), and test BOTH in-knowledge questions (`44th president`) and unanswerable traps (`61st president`) to measure hallucination rate.

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Attempting full fp32 Adam fine-tuning of a 2.5B+ model on a 40 GB GPU without LoRA or mixed precision—guaranteed immediate OOM.
- [Anti-pattern] Mismatched prompt markers between SFT training (`[reponse]`) and inference (`[response]`)—degrading instruction adherence.
- [Anti-pattern] Assuming instruction tuning or RLHF eliminates factual hallucinations without external grounding (RAG).

### Links
- [undefined] **undefined/undefined**: Directly mirrors Chip Huyen's *AI Engineering* chapters on PEFT/LoRA memory math, SFT vs. RLHF post-training, and why prompting + fine-tuning serve complementary roles.
- [undefined] **undefined/undefined**: LoRA is a direct structural regularization constraint (low-rank subspace bottleneck) preventing small instruction datasets like Dolly-15k from overfitting 2.5B pretrained weights.

- **Search terms:** Gemma 2B gemma_2b_en, 2.5 billion params 3 trillion tokens, Llama 2 1.3 million kWh 45000 homes, Pre-Norm, single-head KV MQA, gated FFN, RoPE Rotary Position Encoding, Databricks Dolly-15k, 40GB A100 OOM, LoRA Low-Rank Adaptation Hu 2021, enable_lora rank=8, 542720 trainable params 2.07MB, 30GB optimizer state, RLHF Ouyang 2022, Reward Model PPO, hallucination 61st president, LoRA memória GPU

---

## §16.10–16.12 · Multimodal PaliGemma (Images & Boxes as Tokens), Retrieval Augmented Generation (RAG), Foundation Models & The Scaling Data Wall (pp. 609–620)

> **Plain idea:** A Transformer is not a text-only model—it is a universal **sequence model**. **PaliGemma 3B** (`2.92B` params) adds a `400M`-param image encoder that turns any image into **256 vectors (`(256, 2048)`)** prepended directly ahead of text tokens, enabling image captioning, VQA, AND object detection as pure next-token text (`<loc0280><loc0371><loc0380><loc0685> glasses`)! To fix LLMs' two fatal search flaws—**hallucinations** and **knowledge cutoffs**—**Retrieval Augmented Generation (RAG)** queries a vector database (`Query -> Keys -> Values`, mirroring attention!) and injects fresh or private context straight into the prompt. Looking ahead (Fig. 16.9, 2018–2025), compute-optimal scaling shifted from ever-larger models (GPT-3 was undertrained!) to **compact models trained on surging trillions of tokens**—approaching a hard **wall of public human-written text** where models risk 'eating their own tail' on synthetic AI output.

Sec. 16.10.1 — Multimodal PaliGemma: Images & Bounding Boxes as Token Sequences (pp. 610–615, Figs. 16.7–16.8, Listing 16.15): **PaliGemma** (`keras_hub.models.CausalLM.from_preset('pali_gemma_3b_mix_448')`, **`2,923,335,408` params / `10.89 GB`**, vocab `257,152`) attaches a **400M-parameter vision encoder** to Gemma 2B that slices an image into **256 patches** embedded to `(256, 2048)`—matching Gemma's `hidden_dim=2048` so image vectors prepend directly onto text embeddings as 256 special prefix tokens! Fine-tuned on `(image, prompt, response)` triplets with next-token loss computed **ONLY on response tokens** (`response_mask`): (1) `'cap en\n'` -> `'a painting of a snake wearing glasses sitting on a chair with books in a library.'` (Fig. 16.7); (2) `'answer en where is the snake doing?\n'` -> `'reading'`; (3) **`'detect glasses\n'`** -> **`'<loc0280><loc0371><loc0380><loc0685> glasses'`**! Those 4 special `<locXXXX>` tokens quantize bounding-box `(y1, x1, y2, x2)` on a `0..1024` grid; multiplying by `scale = image.shape[0] / 1024.` draws the exact red box over the snake's glasses (Fig. 16.8)—illustrating the universal multimodal trick of **reframing continuous numeric inputs/outputs as discrete vocabulary tokens**!

Sec. 16.10.2 & 16.10.3 — Retrieval Augmented Generation (RAG) & Foundation Models (pp. 616–617): Naive LLMs fail as search engines for **two fatal reasons**: (1) **hallucinated interpolated 'facts'**; (2) **frozen pretraining cutoff date** (continuous retraining is prohibitively expensive). **RAG** treats the LLM as a **conversational interface over external search**: embed documents into a **vector database** (text = value, embedding = key), embed the user query, retrieve nearest context chunks (explicitly paralleling Attention's Query/Key/Value lookup!), and inject them directly into the prompt (`Use the following pieces of context...`). **Three wins of RAG:** (1) bypasses the knowledge cutoff; (2) unlocks **private/proprietary enterprise data** safely without retraining; (3) **grounds generation**, sharply reducing hallucinations (though still no silver bullet!). **Foundation Models (Stanford HAI, Bommasani et al. 2021, p. 617):** *'any model trained on broad data (generally using self-supervision at scale) that can be adapted to a wide range of downstream tasks'*—unifying LLMs, vision-language models, and Chapter 17's **diffusion models** under two hallmarks: **self-supervised reconstruction objective** + **multi-task adaptability**.

Sec. 16.11 & 16.12 — Compute-Optimal Scaling, Deployment Economics & The Data Wall (pp. 617–620, Fig. 16.9): Given a fixed FLOP budget (e.g. $1M), you trade off **model size (parameters)** vs. **training data (tokens)**. Research revealed **GPT-3 (`175B` params / `300B` tokens) was severely undertrained**—a smaller model trained on far more tokens outperforms it AND costs vastly less to deploy! Thus **Fig. 16.9 (2018–2025)** shows **parameter counts flattening/varying widely** (`Gemma 7B`, `Gemma 2 27B`, `Llama 2 70B`, `Llama 3 405B`) while **pretraining tokens climb relentlessly exponentially** (from `1B–30B` -> `300B` -> `1.4T–15T+`, with no next-token-prediction asymptote yet observed). **The Core Future Bottleneck (p. 618):** LLMs are **orders of magnitude less sample-efficient than humans**—ingesting vastly more words than a person reads in a lifetime yet struggling at novel reasoning/planning. Throwing more compute hits a hard physical wall: **tech companies are running out of high-quality public human-written text**, and models training on LLM-generated output risk **'eating their own tail'** (model collapse!). Future progress therefore demands fundamental breakthroughs in **learning quickly from limited data**—not scaling alone.

### Principle: Tokenize Any Modality Into Sequences, Ground Factual Queries with RAG & Optimize for Data/Deployment Efficiency
- **Rule:** Extend Transformers to images/boxes/audio by projecting patches or quantized numbers into the shared `hidden_dim` token stream; use RAG over a vector database whenever answers need fresh or private facts; and prefer smaller, well-trained models over oversized undertrained ones for real-world deployment.
- **Rationale:** Unified sequence interfaces unlock multimodal generality without bespoke heads, RAG eliminates the cutoff/private-data barrier at a fraction of retraining cost, and inference cost often dominates real-world ROI.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet presents PaliGemma (`pali_gemma_3b_mix_448`, `2,923,335,408` params, `400M` vision encoder -> `256` `(2048-D)` image tokens, response-only loss, caption/VQA/detection `<loc0280><loc0371><loc0380><loc0685> glasses`, `scale = image.shape[0] / 1024.`, Figs. 16.7–16.8, Listing 16.15); defines RAG via vector databases (connecting Q/K/V to attention) solving cutoff date, private data, and hallucination grounding; cites Stanford HAI's (Bommasani et al. 2021) Foundation Model definition; and analyzes 2018–2025 scaling (GPT-3 undertrained, flat/varied params vs. surging tokens in Fig. 16.9, deployment cost trade-off, sample-efficiency gap, exhaustion of human text, and models 'eating their own tail', pp. 609–620).

**What we infer:**
- Two MEAP V03 details caught during visual inspection of pp. 611–614 (PDF pp. 616–619): (1) Listing 16.15 prints preset `'pali_gemma_3b_mix_448'` while `pali_gemma_lm.summary()` on p. 612 shows `images (None, 224, 224, 3)` and p. 613 states `256` image patches (matching `224/14 = 16 -> 16×16 = 256` patches from `pali_gemma_3b_mix_224`; a `448` preset produces `32×32 = 1,024` patches!); (2) p. 614 scales both `y` and `x` by `image.shape[0] / 1024.`—which works cleanly only because the test image is square (`H == W`); for rectangular images, scale `y1, y2` by `H / 1024.` and `x1, x2` by `W / 1024.`! Also note Chollet's undertrained-GPT-3 discussion directly echoes DeepMind's Chinchilla scaling laws (Hoffmann et al., 2022) and the 'eating their own tail' warning echoes Shumailov et al.'s model-collapse research.

*Worked example reproduces Listing 16.15 and PaliGemma's `<loc>` box parser (pp. 611–614), generalized cleanly for arbitrary `(H, W)` aspect ratios.*

### Worked Example (Created): Multimodal Captioning, VQA & `<loc>` Object Detection with PaliGemma 3B (Listing 16.15 & pp. 613–614)
- **Scenario:** Run one unified 2.92B-parameter KerasHub multimodal LLM to caption an image, answer a question about it, and parse quantized bounding-box coordinates for `'glasses'`.
- **Implementation:** Load `pali_gemma_3b_mix_448`, pass `{'images': image, 'prompts': ...}` to `.generate()`, extract the 4 integers from `<loc0280><loc0371><loc0380><loc0685>`, and rescale `(y1, x1, y2, x2)` from `[0, 1024]` to image pixel coordinates.

```text
import re, keras_hub

pali_gemma_lm = keras_hub.models.CausalLM.from_preset("pali_gemma_3b_mix_448")

# 1. Captioning, VQA, and Zero-Head Object Detection via one unified sequence model!
print(pali_gemma_lm.generate({"images": image, "prompts": "cap en\n"}))
print(pali_gemma_lm.generate({"images": image, "prompts": "answer en what is the snake doing?\n"}))
resp = pali_gemma_lm.generate({"images": image, "prompts": "detect glasses\n"})
# Output: "<loc0280><loc0371><loc0380><loc0685> glasses"

# 2. Decode normalized 0..1024 (y1, x1, y2, x2) tokens to pixel box (handles non-square too!)
y1, x1, y2, x2 = [int(d) for d in re.findall(r"\d+", resp)[:4]]
H, W = image.shape[:2]
y1, y2 = y1 * H / 1024.0, y2 * H / 1024.0
x1, x2 = x1 * W / 1024.0, x2 * W / 1024.0
```

- **Outcome:** One multimodal model captions the snake-in-library image, answers `'reading'`, and pinpoints `'glasses'` cleanly without any specialized detection head.

### How to Apply
1. Use RAG (vector database retrieval -> prompt context injection) as the FIRST choice whenever an app needs up-to-date, verifiable, or private knowledge.
2. Use multimodal foundation models (like PaliGemma) when you want flexible captioning/VQA/open-vocabulary detection without maintaining separate vision models.
3. Match model size to deployment latency & budget: a well-trained 7B–27B model often beats an oversized model on total production value.
4. Audit training mixtures for synthetic AI-generated data loops ('eating their own tail') when building domain corpora.
- **Where to use:** Enterprise knowledge assistants (RAG), multimodal document/image analysis (PaliGemma), and architecture sizing for LLM products.
- **When NOT to use:** Do not replace deterministic real-time object detectors (Ch. 12 RetinaNet/YOLO at 60 FPS on edge devices) with a 3B-parameter VLM when strict latency/cost budgets apply, and do not assume RAG makes hallucinations 0%.
- **Verification:** For PaliGemma detection, overlay the decoded box on non-square images to verify `(H, W)` scaling; for RAG, evaluate both retrieval recall@K AND grounded faithfulness separately!

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Fine-tuning an LLM repeatedly to teach it daily news or private customer records instead of building a RAG retrieval pipeline.
- [Anti-pattern] Scaling rectangular PaliGemma bounding boxes with `image.shape[0] / 1024.` on BOTH x and y axes—shifting boxes horizontally.
- [Anti-pattern] Assuming infinite web-scale pretraining will magically yield human-level reasoning once models get big enough, ignoring the approaching human-text data wall.

### Links
- [undefined] **undefined/undefined**: Directly bridges into Chip Huyen's deep production coverage of RAG architectures, vector-database retrieval, fine-tuning vs. RAG trade-offs, and multimodal foundation models.
- [undefined] **undefined/undefined**: Contrasts Chapter 12's dedicated RetinaNet anchor-box / Focal Loss object detector with PaliGemma's unified next-token `<loc>` multimodal formulation.

- **Search terms:** PaliGemma 3B pali_gemma_3b_mix_448, 2.92B params, 400M image encoder 256 patches 2048, cap en answer en detect glasses, loc0280 bounding box tokens 1024, Retrieval Augmented Generation RAG, vector database QKV, knowledge cutoff private data grounding, Stanford HAI foundation model Bommasani 2021, GPT-3 undertrained, scaling shift parameters vs tokens 2018-2025, data wall eating their own tail, modelo multimodal, banco vetorial

---

## All 9 Inspected Figures (Original Redraws)

### Figure 16.1 (p. 574, PDF 579) — Generative Latent-Space Sampling as Augmented Intelligence
- **What it shows:** Conceptual schematic of Chollet's Midjourney example (`'red letter K sci-fi landscape'`): human prompt intent steers mathematical sampling from a learned statistical latent space, while human interpretation supplies meaning (Xenakis's artist-as-pilot).
- **How to read:** Read left-to-right across the three stages to distinguish mechanical latent-space sampling (center) from human creative direction and interpretation (ends).
- **Key insight:** Generative AI separates artistic intent from technical craft—operating as augmented intelligence rather than a replacement for human creators.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-16-01.svg

```text
[1. Human Prompt/Intent] -> [2. Sample Learned Latent Space] -> [3. Human Interpretation / Meaning]
```

### Figure 16.2 (p. 585, PDF 590) — Linear Learning-Rate Warmup Schedule (`0 -> 1e-4` over 1,000 Steps)
- **What it shows:** Plot of `WarmupSchedule` ramping linearly from `0.00000` at step 0 to peak `0.00010` (`1e-4`) at step `1,000`, then staying flat through step `5,000`, paired with the 41M mini-GPT training specs (`~1B` C4 tokens, 2 passes, ~2h on A100, ~35% val acc).
- **How to read:** Observe the dashed amber vertical marker at step `1,000` separating the gentle startup ramp from peak learning rate.
- **Key insight:** Small initial parameter updates prevent exploding gradients across 8+ stacked Transformer layers during fragile early training.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-16-02.svg

```text
LR | 1e-4       +======================== (flat)
   |           /
   | 0.0   ---/---> 1000 steps (warmup)   5000 steps
```

### Figure 16.3 (p. 592, PDF 597) — Greedy, Top-K & Random Sampling Across Temperature Scales (`0.5 / 1.0 / 2.0`)
- **What it shows:** Grouped bar chart of next-token probabilities for `['that', 'to', 'is', 'and', 'on', 'for']` at `Temp=0.5` (sharp), `Temp=1.0` (base), and `Temp=2.0` (flat), annotated below with `Greedy` (`that`), `Top-K (k=3)` (`that, to, is`), and `Random` (all 32,000 tokens).
- **How to read:** Compare the three shades of blue per token to see temperature reshaping, then compare the red/amber/green brackets underneath to see how Top-K zeroes out the tail.
- **Key insight:** Temperature rescales probabilities smoothly without forbidding any token, whereas Top-K hard-truncates the noisy long tail.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-16-03.svg

```text
P | [that: 0.83/0.56/0.35] [to: 0.11/0.21/0.22] [is] [and] [on] [for]
  | |--Greedy--|----------Top-K (k=3)----------|-------Random (32k)----->
```

### Figure 16.4 (p. 604, PDF 609) — Low-Rank Adaptation (LoRA) Kernel Decomposition
- **What it shows:** Parallel frozen `Pretrained Weights (2048×2048 = 4,194,304 params)` beside trainable low-rank bottleneck `Alpha (2048×8) -> Beta (8×2048)` (`32,768` params, **128× fewer**), summing to `Outputs = frozen + update`, shrinking Gemma 2B trainable weights from `2.5B` to `542,720 (2.07 MB)`.
- **How to read:** Trace Inputs splitting left into the massive frozen blue block and right through the narrow rank-8 hourglass (`Alpha -> Beta`) before recombining.
- **Key insight:** Downstream LLM adaptation does not require full-rank expressivity; freezing the base matrix and learning a tiny rank-8 update preserves pretraining while slashing parameter count >100×.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-16-04.svg

```text
Inputs -> [Frozen W (2048x2048, 4.19M)]  +  [Alpha(2048x8) -> Beta(8x2048), 32.8k] -> Outputs
```

### Figure 16.5 (p. 606, PDF 611) — Accelerator Memory Breakdown: Full Fine-Tuning vs. LoRA
- **What it shows:** Block-by-block VRAM breakdown (`Total = parameters + gradients + Adam state (2× params) + forward activations`): Normal training saturates and OOMs a 40 GB A100 (`~10 GB + 30 GB + activations`), whereas LoRA collapses gradients + Adam state from `~30 GB` to tens of MB.
- **How to read:** Compare the amber (gradients) and red (Adam momentum/velocity) blocks between the Normal top bar and LoRA bottom bar—notice the blue parameters stay 10 GB while amber/red shrink ~1,000×.
- **Key insight:** Accelerator VRAM—not compute throughput—is the primary LLM fine-tuning bottleneck, and frozen weights consume zero gradient or optimizer memory.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-16-05.svg

```text
Normal: [Params 10G][Grads 10G][Adam m+v 20G][Act] -> >40GB OOM!
LoRA:   [Params 10G][g][a][Act]  (massive free VRAM headroom!)
```

### Figure 16.6 (p. 609, PDF 614) — Three-Stage Reinforcement Learning with Human Feedback (RLHF)
- **What it shows:** OpenAI's 3-column RLHF workflow (Ouyang et al., 2022): Step 1 SFT on human demonstrations -> Step 2 human ranking of candidate replies (`D > C > A = B`) to train a scalar Reward Model -> Step 3 iterative constrained PPO policy updates.
- **How to read:** Read left-to-right across the three cards (blue SFT -> amber RM -> green PPO loop) to see how non-differentiable human preferences become gradient updates.
- **Key insight:** Ranking candidate outputs is much cheaper than writing them from scratch and trains a proxy Reward Model that lets PPO push performance iteratively beyond the SFT human ceiling.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-16-06.svg

```text
Step 1: Human demos -> SFT | Step 2: Rank D>C>A=B -> Reward Model(r) | Step 3: Policy -> RM(r) -> Constrained PPO loop
```

### Figure 16.7 (p. 611, PDF 616) — PaliGemma Multimodal Architecture: Casting Images as 256 Token Vectors
- **What it shows:** A `400M`-parameter vision encoder projecting the test image (snake wearing glasses in a library) into `(256, 2048)` vectors concatenated ahead of tokenized text prompts inside the `2.92B`-parameter PaliGemma Transformer for captioning, VQA, and detection.
- **How to read:** Follow both top (image -> 400M encoder -> 256 vectors) and bottom (text -> 257k tokenizer -> L vectors) paths merging into one unified `[256 img | L text]` sequence.
- **Key insight:** Because Transformers process arbitrary sequences, projecting image patches into `hidden_dim` turns a text LLM into a general vision-language model.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-16-07.svg

```text
Image -> [400M Vision Enc -> (256,2048)] --+
                                           +-> [PaliGemma 3B Transformer] -> Caption / VQA / <loc> Box
Text  -> [Tokenizer 257k  -> (L,  2048)] --+
```

### Figure 16.8 (p. 615, PDF 620) — Reframing Numeric Bounding Boxes as Special `<loc>` Text Tokens
- **What it shows:** How PaliGemma answers `'detect glasses\n'` with `<loc0280><loc0371><loc0380><loc0685> glasses`—four quantized `0..1024` coordinates `(y1, x1, y2, x2)` rescaled via `image.shape[0] / 1024.` to draw the red box around the glasses.
- **How to read:** Map each `<locXXXX>` token on the right to the corresponding edge `(top y1, left x1, bottom y2, right x2)` of the red box inside the 1024×1024 grid on the left.
- **Key insight:** Discretizing continuous coordinates into vocabulary tokens allows a pure next-token LLM to perform spatial localization without any bespoke regression head.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-16-08.svg

```text
"detect glasses\n" -> "<loc0280><loc0371><loc0380><loc0685> glasses" -> (y1,x1,y2,x2) * (H,W)/1024 -> Red Box!
```

### Figure 16.9 (p. 618, PDF 623) — LLM Scaling Shift (2018–2025): Flat/Varied Parameters vs. Surging Pretraining Tokens
- **What it shows:** Dual log-scale scatter plots (`2018–2025`) of major open-spec LLMs (`GPT-1`, `BERT`, `RoBERTa`, `GPT-2`, `Turing-NLG`, `GPT-3`, `Gopher`, `BLOOM`, `Llama`, `Llama 2`, `Gemma`, `Gemma 2`, `Llama 3`): parameter counts spread widely since GPT-3 (left) while pretraining token counts climb exponentially toward `15T+` (right).
- **How to read:** Contrast the scattered post-2020 cloud on the left (deployment-sized models like Gemma 7B/27B) with the tight upward diagonal trend on the right (token counts exploding 1,000×+).
- **Key insight:** GPT-3 was undertrained for its 175B size; modern scaling prioritizes training smaller, deployable models on trillions more tokens—pushing the industry toward the human-text data wall.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-16-09.svg

```text
Left (Params 2018-2025): 0.1B -> 175B (GPT-3) -> varied 7B..405B (Gemma/Llama)
Right (Tokens 2018-2025): 1B -> 300B (GPT-3) -> 1.4T -> 6T -> 15T+ (exponential climb!)
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [CONTRADICTS] Thinking Machines Lab 'LoRA Without Regret' (Sept 2025): Attention-Only LoRA Underperforms; Apply LoRA to MLP/MoE Layers at ~10× Higher LR (2025-09-29)
- **Primary source:** https://thinkingmachines.ai/blog/lora/ (John Schulman & Thinking Machines Lab · Thinking Machines Lab — Connectionism Technical Blog)
- **What changed:** In Chapter 16.8 (pp. 603–605), Chollet & Watson follow the early LoRA convention of adapting only attention projections (`query_dense` and `key_dense` via `enable_lora(rank=8)`). Controlled scaling experiments by John Schulman & Thinking Machines Lab (Sept 2025) demonstrated that attention-only LoRA consistently underperforms Full Fine-Tuning (FullFT)—matching FullFT without regret requires (1) applying LoRA to **all linear layers including MLP/FFN and MoE projections**, (2) using roughly a **10× higher learning rate** than FullFT, and (3) avoiding very large batch sizes where LoRA pays a larger loss penalty. Remarkably, for RL with Verifiable Rewards (RLVR/GRPO), even rank-1 LoRA matches FullFT because policy-gradient updates carry low information density.
- **Relation to Ch. 5:** Directly updates and partially contradicts Chapter 16.8's attention-only LoRA recipe: keeping LoRA restricted to `query`/`key` projections leaves substantial supervised fine-tuning accuracy on the table compared to all-linear-layer LoRA.
- **Engineering takeaway:** When fine-tuning LLMs with LoRA in 2025–2026, target ALL linear projections (attention + MLP/MoE), raise learning rate ~10× relative to full fine-tuning, and consider low-rank LoRA first for RLVR/GRPO post-training.

