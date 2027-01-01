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
