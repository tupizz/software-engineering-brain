# DLWP3 Chapter 11: Image segmentation

- **Book:** Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)
- **Edition:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Pages:** pp. 387–414 (PDF 392–419)
- **URL:** https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch11-image-segmentation
- **Verification:** 9.5/10 (2026-12-31) · Ledger 21/24 extracted

> **Plain-language summary:** Image segmentation assigns a class to every single pixel (producing a segmentation mask), coming in semantic, instance, and panoptic flavors. You can either train a compact encoder-decoder from scratch—using strided Conv2D instead of MaxPooling2D to preserve spatial coordinates, Conv2DTranspose to upsample back to full resolution, and IoU to evaluate overlap—or prompt a pretrained foundation model like Meta's Segment Anything (SAM) via KerasHub with foreground/background points or approximate boxes to segment arbitrary objects zero-shot and bootstrap training datasets.

## §11.1–11.2 · The Three Pillars of Computer Vision & Semantic vs. Instance vs. Panoptic Segmentation (pp. 387–390)

> **Plain idea:** Almost every real-world computer vision product reduces to one of three core tasks: image classification (whole-image labels), image segmentation (per-pixel masks), or object detection (bounding boxes + classes). Within segmentation, choose semantic segmentation when only class-per-pixel matters, instance segmentation when separate objects of the same class must be distinguished ('cat 1' vs. 'cat 2'), or panoptic segmentation when every pixel needs both its semantic category and its object instance ID.

Sec. 11.1 — Three Essential Computer Vision Tasks (pp. 387–389, Fig. 11.1): Beyond niche vision tasks (image similarity scoring, keypoint detection for facial landmarks, pose estimation, 3D mesh estimation, depth estimation), almost all applied CV boils down to three foundations: (1) **Image classification** — assign one label (single-label multi-class, mutually exclusive, e.g., Biking vs. Running vs. Swimming) or multiple tags (multi-label, e.g., Bike + Person + Tree; Google Photos keyword search queries a massive multi-label classifier with >20,000 classes trained on millions of images); (2) **Image segmentation** — partition an image into pixel-precise regions by assigning a class to every pixel (e.g., Zoom / Google Meet virtual backgrounds separating face/person from background; also video editing, autonomous driving road/car/sidewalk parsing, robotics, medical imaging); (3) **Object detection** — draw rectangles ('bounding boxes') around objects of interest and classify each box (e.g., self-driving cars monitoring cars, pedestrians, and signs; Fig. 11.1 shows street lamp, person, and bike boxes).

Sec. 11.2 — Three Flavors of Image Segmentation (pp. 389–390, Fig. 11.2): (1) **Semantic segmentation**: classifies every pixel independently into a semantic category (e.g., `background` vs. `cat`). If four cats sleep in a basket (Fig. 11.2 left), all four collapse into one single `cat` pixel class. (2) **Instance segmentation**: separates individual object instances so `cat 1`, `cat 2`, `cat 3`, and `cat 4` become distinct pixel masks. (3) **Panoptic segmentation**: combines semantic and instance segmentation by assigning every pixel BOTH a semantic label (like `cat` or `background`) and an instance label (like `cat 2`)—the most informative of all three segmentation types (Fig. 11.2 right).

### Principle: Match Vision Task Granularity to the Product's Output Contract
- **Rule:** Never pay for pixel-level segmentation when whole-image tags (classification) or bounding boxes (detection) suffice—and within segmentation, pick semantic unless counting or separating touching same-class objects requires instance/panoptic labels.
- **Rationale:** Labeling cost and inference compute scale steeply from image tags -> boxes -> semantic masks -> instance/panoptic masks; choosing the lightest representation that answers the business question maximizes data ROI and deployment speed.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet defines the 3 main CV tasks (classification single-label/multi-label with Google Photos >20,000 classes, segmentation with Zoom/Meet virtual backgrounds, object detection with self-driving cars; Fig. 11.1, pp. 387–389) and distinguishes semantic, instance, and panoptic segmentation (Fig. 11.2, pp. 389–390).

**What we infer:**
- MEAP V03 editorial quirks verified visually on PDF pp. 393–395: (1) p. 388–390 prose still cites 'figure 9.1' and 'figure 9.2' (2nd-edition chapter numbering) for Figs. 11.1 and 11.2; (2) p. 389 contains typos 'Alsmot' and 'objection detection'; (3) p. 390 introduces the list with 'There are two different flavors' and then enumerates THREE items (1. Semantic, 2. Instance, 3. Panoptic) because panoptic was added in 3rd Edition!

*Created task-selection decision example illustrating when semantic vs. instance vs. panoptic is required in a clinical/industrial pipeline.*

### Worked Example (Created): Choosing Between Classification, Detection, and the 3 Segmentation Flavors
- **Scenario:** A robotics warehouse camera views a bin containing overlapping cardboard boxes on a conveyor belt. Four product teams request different capabilities from the same camera feed.
- **Implementation:** Map each team's requirement to the minimum sufficient CV output representation: (1) 'Is the bin empty or jammed?' -> binary/multi-class classification; (2) 'How many boxes are in the bin?' -> object detection (bounding boxes); (3) 'Which pixels are belt vs. cardboard vs. spill?' -> semantic segmentation; (4) 'Pick up the top-most single box with a suction gripper while avoiding the belt' -> instance or panoptic segmentation (individual box masks + background stuff).

```text
# Output tensor shapes for a single (200, 200, 3) RGB frame:
# 1. Single-label classification (K=3 states): (3,)            -> softmax
# 2. Multi-label classification (K=6 tags):    (6,)            -> sigmoid
# 3. Object detection (up to N=100 boxes):     boxes (N,4) + classes (N,)
# 4. Semantic segmentation (C=3 classes):      (200, 200, 3)   -> per-pixel softmax
# 5. Panoptic segmentation:                    semantic (200,200) + instance_id (200,200)
```

- **Outcome:** Only the robotic suction-picking team pays for instance/panoptic mask labels; the counting and jam-alert teams ship faster and cheaper with detection and classification.

### How to Apply
1. Write down the exact downstream consumer action (tag search, object count, pixel cutout, or robotic grasp).
2. Check if whole-image classification or bounding-box detection (Ch. 12) satisfies the action before adopting segmentation.
3. If pixel boundaries are required, decide whether overlapping same-class objects must be separated (semantic = no, instance = yes, panoptic = yes + background stuff).
4. Budget labeling effort upfront: pixel masks cost an order of magnitude more than class tags unless bootstrapped with SAM (Sec. 11.2.2).
- **Where to use:** Video call virtual backgrounds, medical organ/tumor delineation, road/lane/sidewalk parsing in autonomous vehicles, satellite land-cover mapping, and image/video editing.
- **When NOT to use:** When you only need to count objects, track coarse movement, or crop an ROI for OCR—use object detection (Ch. 12) instead for much faster inference and cheaper box annotations.
- **Verification:** Confirm that two overlapping objects of the same class in a test image produce the exact granularity your downstream code expects (merged single class vs. distinct instance IDs).

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Training a semantic segmentation model when the business requirement is counting individual overlapping objects—semantic masks merge adjacent same-class pixels into one blob.
- [Anti-pattern] Defaulting to segmentation for every vision task when bounding-box detection (Ch. 12) delivers 5–10x cheaper labeling and faster real-time FPS.

### Links
- [undefined] **undefined/undefined**: Builds directly on Chapter 8's image classification convnets, extending whole-image class predictions to dense per-pixel predictions.
- [undefined] **undefined/undefined**: Chapter 12 explicitly proves why segmentation is a strict superset of object detection and when to downgrade to bounding boxes for speed and labeling cost.
- [undefined] **undefined/undefined**: Connects to Chapter 6's Stage 1 problem-framing discipline: translating a business goal into the lightest valid ML task formulation before collecting labels.

- **Search terms:** image segmentation, semantic segmentation, instance segmentation, panoptic segmentation, segmentation mask, computer vision tasks, classification vs segmentation vs detection, virtual background zoom, pixel-level classification, segmentação semântica, segmentação de instâncias, segmentação panóptica

---

## §11.2.1 · Training a Scratch Encoder-Decoder on Oxford-IIIT Pets: Strided Conv2D, Conv2DTranspose & IoU (pp. 390–400)

> **Plain idea:** To predict a per-pixel segmentation mask from scratch, build a symmetric encoder-decoder convnet: first compress the image spatially using strided `Conv2D` layers (NOT `MaxPooling2D`, because pooling throws away exact pixel locations), then expand it back to the input resolution with `Conv2DTranspose` layers and a final per-pixel `softmax`, evaluated with Intersection over Union (`keras.metrics.IoU`).

Dataset & Trimap Mask Encoding — Oxford-IIIT Pets (pp. 390–394, Figs. 11.3–11.4): Contains `7,390` cat and dog photos (`images/*.jpg`) paired 1-to-1 with single-channel grayscale PNG trimaps (`annotations/trimaps/*.png`, ignoring hidden dot-files via `not fname.startswith('.')`). Each raw mask pixel holds one of three integer classes: `1` (foreground), `2` (background), `3` (contour). Because Keras `sparse_categorical_crossentropy` expects 0-indexed integer labels `{0, 1, 2}`, we subtract `1` (`img.astype('uint8') - 1`). For visualization (`display_target`), multiplying `(target - 1) * 127` maps classes to `0` (dark/black), `127` (mid-gray/teal), and `254` (near-white/yellow in viridis, Fig. 11.4). Because raw files are sorted by breed, we shuffle `input_img_paths` and `target_paths` with the **exact same random seed (`random.Random(1337)`)** so image-mask pairs stay strictly aligned! All images are resized to `img_size = (200, 200)` and loaded into memory (`input_imgs` `float32` shape `(7390, 200, 200, 3)`, `targets` `uint8` shape `(7390, 200, 200, 1)`), reserving the last `num_val_samples = 1000` for validation (`6,390` train / `1,000` val).

Symmetric Encoder-Decoder Architecture: Why Strided `Conv2D` Replaces `MaxPooling2D` + How `Conv2DTranspose` Upsamples (pp. 395–397): `get_model(img_size=(200, 200), num_classes=3)` starts with `layers.Rescaling(1./255)` and uses `padding='same'` everywhere to prevent border shrinkage from distorting spatial dimensions. **Encoder (first half):** 6 `Conv2D` layers (3 pairs of 64, 128, 256 filters with 3×3 kernels) downsampling 3 times by a factor of 2 via `strides=2` on every other layer (`200×200×3 -> 100×100×64 -> 50×50×128 -> 25×25×256`), compressing each spatial cell so it summarizes a wide patch of the image. **Why strides instead of `MaxPooling2D`?** In classification we only care *whether* a feature exists; in segmentation we care deeply *where* it sits. A `2×2` max pool outputs one scalar per 4-pixel window with zero record of which of the 4 positions produced it, destroying spatial precision. Strided convolutions preserve far more location information (Chollet notes this rule applies to EVERY location-sensitive model, including generative image models later in the book). **Decoder (second half):** 6 `Conv2DTranspose` layers (`256, 256[s=2], 128, 128[s=2], 64, 64[s=2]`) act as learnable inverse/upsampling convolutions (`(50,50,128) -> (100,100,64)`), expanding `(25, 25, 256)` back to `(200, 200, 64)`, followed by `layers.Conv2D(3, 3, activation='softmax', padding='same')` producing `(None, 200, 200, 3)` per-pixel probabilities. Exact total: **`2,880,643` trainable parameters (`10.99 MB`, 0 non-trainable, p. 396)**.

Evaluating Masks with Intersection over Union (`IoU`) & Training Curves (pp. 397–400, Figs. 11.5–11.6): Plain pixel accuracy misleads when background dominates; instead Chollet introduces **Intersection over Union (IoU)** = `(Area of Overlap between predicted & ground-truth masks) / (Area of Union of both masks)` in `[0, 1]` (`1` = perfect match, `0` = complete miss). In Keras 3, instantiate `foreground_iou = keras.metrics.IoU(num_classes=3, target_class_ids=(0,), name='foreground_iou', sparse_y_true=True, sparse_y_pred=False)` — crucial flags because targets are sparse integer IDs (`0, 1, 2`) while predictions are dense 3-way softmax vectors! Compile with `optimizer='adam'` (3rd Edition update!) and `loss='sparse_categorical_crossentropy'`, save best weights via `ModelCheckpoint('oxford_segmentation.keras', save_best_only=True)`, and fit `epochs=50`, `batch_size=64`. Fig. 11.5 shows training loss dropping smoothly (`~0.94 -> ~0.07`) while validation loss bottoms out (`~0.355` around epochs 18–21) and starts clearly overfitting around epoch 25 (climbing to `~0.85` by epoch 50). Reloading `oxford_segmentation.keras` and running `np.argmax(pred, axis=-1) * 127` on `val_input_imgs[4]` (Fig. 11.6) produces a crisp foreground/contour dog mask with only minor geometric background artifacts.

Figure 11.6 Predicted Mask Artifacts (p. 400): Inspecting the test pet mask produced by `display_mask(mask)` (`np.argmax(pred, axis=-1) * 127`), Chollet explicitly notes that **the couple of small artifacts in the predicted mask are caused by geometric shapes in the foreground and background** of the photo, though the overall segmentation works nicely.

### Principle: Replace MaxPooling with Strided Convolutions Whenever Pixel Location Matters
- **Rule:** In dense-prediction architectures (segmentation, generative decoding), downsample with strided `Conv2D(..., strides=2, padding='same')`, upsample with matching `Conv2DTranspose(..., strides=2, padding='same')`, and measure per-class mask overlap with `keras.metrics.IoU`.
- **Rationale:** `MaxPooling2D` discards within-window coordinates to gain translation invariance for classification—the exact opposite of segmentation's need to reconstruct sharp pixel boundaries.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet builds the full Oxford-IIIT Pets semantic segmentation pipeline (7,390 images, 1,000 val, 200×200 RGB + 3-class trimap shifted 1,2,3 -> 0,1,2, seed 1337 paired shuffle), designs the 2,880,643-parameter strided-Conv2D + Conv2DTranspose encoder-decoder, explains why strided convolutions beat MaxPooling2D for location sensitivity, introduces IoU (`keras.metrics.IoU` with `sparse_y_true=True, sparse_y_pred=False`), trains 50 epochs with Adam + `ModelCheckpoint`, and visualizes overfitting ~epoch 25 and test prediction artifacts (pp. 390–400, Figs. 11.3–11.6).

**What we infer:**
- MEAP V03 errata verified visually on PDF pp. 399–405: (1) On p. 394, code sets `img_size = (200, 200)` while callout `#1` still says '180x180, like in the last chapter' (carryover typo; `model.summary()` on p. 396 confirms `(None, 200, 200, 3)`); (2) Callout `#5` on p. 394 has typo 'RBG values'; (3) p. 397 cross-references 'generative models from chapter 12' (2nd-edition numbering; in 3rd Edition Ch. 12 is Object Detection and generative image models moved later); (4) p. 399 prose says 'best performing model according to validation accuracy' though `ModelCheckpoint` actually monitors default `val_loss` and the metric is `foreground_iou`; (5) Adding U-Net skip connections from encoder stages (`100×100`, `50×50`) to matching decoder stages dramatically sharpens boundaries beyond this simple sequential encoder-decoder.

*Worked example reproduces Chollet's exact 3rd Edition encoder-decoder, `keras.metrics.IoU`, and compilation setup (verified on PDF pp. 399–403).*

### Worked Example (Created): Oxford-IIIT Pets 3-Class Semantic Segmentation Model & Foreground IoU (pp. 395–398)
- **Scenario:** Segment foreground pet (0), background (1), and contour (2) on 200×200 RGB images from 6,390 training / 1,000 validation Oxford-IIIT Pets samples.
- **Implementation:** Build 6 strided `Conv2D` encoder layers + 6 `Conv2DTranspose` decoder layers + final 3-channel `softmax`, monitor `foreground_iou` (`target_class_ids=(0,)`), compile with `adam` + `sparse_categorical_crossentropy`, and checkpoint best `val_loss`.

```text
import keras
from keras import layers

def get_model(img_size=(200, 200), num_classes=3):
    inputs = keras.Input(shape=img_size + (3,))
    x = layers.Rescaling(1./255)(inputs)
    # Encoder: strided Conv2D downsampling (200 -> 100 -> 50 -> 25)
    x = layers.Conv2D(64, 3, strides=2, activation="relu", padding="same")(x)
    x = layers.Conv2D(64, 3, activation="relu", padding="same")(x)
    x = layers.Conv2D(128, 3, strides=2, activation="relu", padding="same")(x)
    x = layers.Conv2D(128, 3, activation="relu", padding="same")(x)
    x = layers.Conv2D(256, 3, strides=2, activation="relu", padding="same")(x)
    x = layers.Conv2D(256, 3, activation="relu", padding="same")(x)
    # Decoder: Conv2DTranspose upsampling (25 -> 50 -> 100 -> 200)
    x = layers.Conv2DTranspose(256, 3, activation="relu", padding="same")(x)
    x = layers.Conv2DTranspose(256, 3, activation="relu", padding="same", strides=2)(x)
    x = layers.Conv2DTranspose(128, 3, activation="relu", padding="same")(x)
    x = layers.Conv2DTranspose(128, 3, activation="relu", padding="same", strides=2)(x)
    x = layers.Conv2DTranspose(64, 3, activation="relu", padding="same")(x)
    x = layers.Conv2DTranspose(64, 3, activation="relu", padding="same", strides=2)(x)
    outputs = layers.Conv2D(num_classes, 3, activation="softmax", padding="same")(x)
    return keras.Model(inputs, outputs)

foreground_iou = keras.metrics.IoU(
    num_classes=3, target_class_ids=(0,), name="foreground_iou",
    sparse_y_true=True, sparse_y_pred=False,
)
model = get_model()
model.compile(optimizer="adam", loss="sparse_categorical_crossentropy", metrics=[foreground_iou])
```

- **Outcome:** 2,880,643 trainable params; validation loss reaches ~0.355 around epochs 18–21 before overfitting past epoch 25; reloading `oxford_segmentation.keras` yields crisp pet silhouettes.

### How to Apply
1. Sort input and mask file paths deterministically, filter hidden files, and shuffle BOTH lists with the exact same `random.Random(seed)` instance.
2. Load masks with `color_mode='grayscale'` and verify integer label range starts at `0` (`0..num_classes-1`).
3. Choose an input resolution divisible by `2^k` (here `200 / 8 = 25`) matching `k` stride-2 encoder/decoder stages with `padding='same'`.
4. Configure `keras.metrics.IoU(..., sparse_y_true=True, sparse_y_pred=False)` for your target foreground class(es) instead of relying on raw pixel accuracy.
5. Attach `ModelCheckpoint(..., save_best_only=True)` and visually inspect `np.argmax(pred, axis=-1)` masks on held-out images.
- **Where to use:** Domain-specific semantic segmentation (medical scans, industrial defect maps, satellite imagery) where you already have a few thousand pixel-labeled masks and need a lightweight, fast, self-contained model.
- **When NOT to use:** When you have almost no labeled masks or need open-vocabulary/interactive object selection—use pretrained Segment Anything (Sec. 11.2.2) instead of training from scratch.
- **Verification:** Verify `model.output_shape == (None, H, W, num_classes)`, plot a random shuffled `(input_imgs[k], targets[k])` pair to confirm alignment, and check `foreground_iou` climbs as `val_loss` drops.

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Shuffling `input_img_paths` and `target_paths` with different seeds (or shuffling only one)—silently scrambles every image-mask pair so the network learns garbage.
- [Anti-pattern] Forgetting to subtract 1 from 1-indexed trimap PNGs (`{1, 2, 3}`), causing an out-of-range class index `3` crash in 3-class `sparse_categorical_crossentropy`.
- [Anti-pattern] Using `MaxPooling2D` in a segmentation encoder, unnecessarily destroying sub-window spatial precision.
- [Anti-pattern] Leaving `sparse_y_pred=True` (default) on `keras.metrics.IoU` when the model outputs dense softmax probabilities.

### Links
- [undefined] **undefined/undefined**: Directly contrasts Chapter 8's classification convnets (which use `MaxPooling2D` for translation invariance) with segmentation's strided `Conv2D` (which preserves spatial coordinates).
- [undefined] **undefined/undefined**: Chapter 9's residual connections, BatchNormalization, and depthwise separable convolutions can upgrade this scratch encoder-decoder into a U-Net/Xception-style architecture.
- [undefined] **undefined/undefined**: Fig. 11.5 exhibits Chapter 5's classic overfitting divergence around epoch 25, resolved via `ModelCheckpoint(save_best_only=True)`.

- **Search terms:** Oxford-IIIT Pets, trimap mask, Conv2DTranspose, strided convolution vs MaxPooling2D, encoder-decoder segmentation, Intersection over Union, keras.metrics.IoU, sparse_y_true, sparse_y_pred, per-pixel softmax, máscara trimap, convolução com stride

---

## §11.2.2–11.3 · Zero-Shot Promptable Segmentation with Segment Anything (SAM) in KerasHub: Point & Box Prompts (pp. 401–414)

> **Plain idea:** Meta AI's Segment Anything Model (SAM) was pretrained on 11 million images and over 1 billion masks so it already understands object boundaries for almost anything—no fixed class list and no fine-tuning required. Load `SAMImageSegmenter.from_preset('sam_huge_sa1b')` via KerasHub, resize-and-pad your image to `1024×1024` without distorting aspect ratio, pass foreground/background point prompts or an approximate bounding box, and get 4 quality-ranked candidate masks (plus IoU predictions) ready for direct use or rapid dataset annotation.

What SAM Is & KerasHub Presets (pp. 401–404, Fig. 11.7): Released by Meta AI in April 2023, SAM was trained on **11 million diverse images and >1 billion object masks**. Unlike closed-set classifiers/segmenters, SAM is class-agnostic and **promptable**: you show it a spatial hint of what you want segmented, zero-shot, with zero fine-tuning. Because SAM expects `1024×1024` inputs and forcibly stretching non-square images distorts object geometry, Chollet uses `ops.image.resize(x, (1024, 1024), pad_to_aspect_ratio=True)` — scaling the longest side to `1024` px and zero-padding the remaining border (creating black letterbox bars top/bottom on `fruits.jpg`, Fig. 11.7). In **KerasHub**, pretrained models follow the universal `.from_preset()` pattern (a preset bundles both compatible architecture config and pretrained weights): `model = keras_hub.models.SAMImageSegmenter.from_preset('sam_huge_sa1b')`. Visualization utilities (`show_image`, `show_mask` with translucent dodger-blue `RGBA(30/255, 144/255, 255/255, 0.6)`, `show_points` with green stars for `label==1` and red stars for `label==0`, and `show_box` rectangle patch) share a single Matplotlib `ax`.

Point Prompts, 4 Ranked Candidate Masks & Handling Ambiguity (pp. 405–411, Figs. 11.8–11.11): Points carry binary labels: `1` = foreground (include this object), `0` = background (exclude this region); you can pass multiple positive and negative points to disambiguate tricky boundaries. Prompting with a single peach point `input_point = np.array([[580, 450]])`, `input_label = np.array([1])` (Fig. 11.8) via `model.predict({'images': ops.expand_dims(image, axis=0), 'points': ops.expand_dims(input_point, axis=0), 'labels': ops.expand_dims(input_label, axis=0)})` returns a dictionary with `outputs['masks']` of shape **`(1, 4, 256, 256)`** (four `256×256` logit candidate masks ranked by decreasing match quality) and `outputs['iou_pred']` (their predicted quality scores). `get_mask` selects candidate `index=0`, expands trailing channel `(256, 256, 1)`, resizes back to `(1024, 1024, 1)` via `resize_and_pad`, and thresholds logits `> 0.0`—cleanly isolating the peach (Fig. 11.9). Moving the point to `(300, 550)` on the second banana isolates that single banana (`index=0`, Fig. 11.10), while plotting the remaining three candidates (`outputs['masks'][0][1:]`, Fig. 11.11) shows `Mask 1` = single banana and `Mask 2` / `Mask 3` = **both bananas together**—demonstrating how SAM handles inherent single-click ambiguity across part/whole/group scales!

Box Prompts, Bootstrapping Datasets & Sec. 11.3 Summary (pp. 411–414, Figs. 11.12–11.13): Alternatively, pass an approximate bounding box via its top-left and bottom-right corners—e.g. `input_box = np.array([[520, 180], [770, 420]])` around the mango (Fig. 11.12). The box does NOT need pixel-tight accuracy (slight overlap with adjacent peaches is fine). Because SAM expects shape `(batch, num_boxes, 2, 2)`, call `model.predict({'images': ops.expand_dims(image, axis=0), 'boxes': ops.expand_dims(input_box, axis=(0, 1))})`—cleanly segmenting the mango (Fig. 11.13). Chollet highlights a huge engineering multiplier (p. 414): **use SAM to rapidly auto-annotate large segmentation mask datasets** (for example, turning cheap human clicks or detector boxes into pixel-exact training masks for a smaller, faster production segmenter). Sec. 11.3 summarizes both paradigms—strided `Conv2D`/`Conv2DTranspose` from scratch vs. pretrained SAM in KerasHub (noting SAM's broader family supports point, box, image, and text prompting).

### Principle: Use Promptable Foundation Models (SAM) for Zero-Shot Masks and Label Bootstrapping
- **Rule:** Before hand-drawing thousands of pixel masks, load `SAMImageSegmenter.from_preset('sam_huge_sa1b')`, preserve aspect ratio via `pad_to_aspect_ratio=True`, inspect all 4 ranked candidates (`iou_pred`) when prompts are ambiguous, and distill SAM masks into a compact production model when low latency is needed.
- **Rationale:** SAM's 1B+ mask pretraining amortizes general object-boundary perception across virtually any visual domain, collapsing weeks of manual polygon annotation into interactive clicks or detector-box pipelines.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet introduces Meta AI's SAM (April 2023, 11M images, >1B masks), explains `pad_to_aspect_ratio=True` for `1024×1024` inputs, loads `keras_hub.models.SAMImageSegmenter.from_preset('sam_huge_sa1b')`, provides visualization helpers, demonstrates point prompts (`(580, 450)` peach, `(300, 550)` banana + all 4 `(1, 4, 256, 256)` candidate masks & `iou_pred`) and box prompts (`[[520, 180], [770, 420]]` mango with `axis=(0, 1)`), and recommends SAM for rapidly creating large mask-annotated datasets (pp. 401–414, Figs. 11.7–11.13).

**What we infer:**
- MEAP V03 subtle code/figure catches verified on PDF pp. 409–418: (1) On p. 407, `def get_mask(sam_outputs, index=0):` accidentally reads global `outputs['masks'][0][index]` instead of its `sam_outputs` parameter—use `sam_outputs['masks'][0][index]` in production! (2) `show_box()` on p. 404 sets `edgecolor='green'`, whereas printed Figs. 11.12–11.13 display a red box around the mango. (3) Prompt coordinates `(x, y)` in SAM are in `(width, height)` pixel order on the `1024×1024` padded canvas—not `(row, col)` NumPy order! (4) Thresholding `> 0.0` corresponds to `sigmoid(0.0) = 0.5` probability because SAM outputs raw mask logits. (5) `sam_huge_sa1b` is heavy (~2.5 GB ViT-H backbone); for real-time edge inference, use SAM offline to auto-label a dataset and train a lightweight student segmenter.

*Worked example reproduces Chollet's exact KerasHub SAM point- and box-prompting pipeline (with the `sam_outputs` parameter bug fixed, verified on PDF pp. 407–418).*

### Worked Example (Created): Zero-Shot Point & Box Prompting with KerasHub SAM (`sam_huge_sa1b`, pp. 402–413)
- **Scenario:** Segment a peach (point prompt), a banana (and inspect all 4 multi-granularity candidate masks), and a mango (box prompt) from `fruits.jpg` without any training.
- **Implementation:** Resize and zero-pad to `(1024, 1024)` preserving aspect ratio, load `SAMImageSegmenter.from_preset('sam_huge_sa1b')`, call `model.predict(...)` with properly batched `points`/`labels` or `boxes` (`axis=(0, 1)`), resize the chosen `256×256` logit mask back to `1024×1024`, and threshold `> 0.0`.

```text
import numpy as np
import keras, keras_hub
from keras import ops

image_size = (1024, 1024)
def resize_and_pad(x):
    return ops.image.resize(x, image_size, pad_to_aspect_ratio=True)

model = keras_hub.models.SAMImageSegmenter.from_preset("sam_huge_sa1b")
image = resize_and_pad(image_array)  # (1024, 1024, 3)

# 1) Point prompt on peach (1=foreground, 0=background)
outputs = model.predict({
    "images": ops.expand_dims(image, axis=0),
    "points": ops.expand_dims(np.array([[580, 450]]), axis=0),
    "labels": ops.expand_dims(np.array([1]), axis=0),
})
# outputs['masks'].shape == (1, 4, 256, 256); outputs['iou_pred'] ranks quality

def get_mask(sam_outputs, index=0):
    mask = np.expand_dims(sam_outputs["masks"][0][index], axis=-1)
    mask = resize_and_pad(mask)
    return ops.convert_to_numpy(mask) > 0.0

peach_mask = get_mask(outputs, index=0)

# 2) Box prompt around mango: top-left [520,180], bottom-right [770,420]
input_box = np.array([[520, 180], [770, 420]])
box_outputs = model.predict({
    "images": ops.expand_dims(image, axis=0),
    "boxes": ops.expand_dims(input_box, axis=(0, 1)),  # (1, 1, 2, 2)
})
mango_mask = get_mask(box_outputs, index=0)
```

- **Outcome:** Zero-shot crisp masks for peach, banana (plus single vs. pair alternatives in `masks[0][1:]`), and mango despite coarse box overlap with neighboring fruits.

### How to Apply
1. Preprocess arbitrary images with `ops.image.resize(x, (1024, 1024), pad_to_aspect_ratio=True)` and express point/box coordinates in that padded `1024×1024` `(x, y)` space.
2. Load `keras_hub.models.SAMImageSegmenter.from_preset('sam_huge_sa1b')` (or a smaller SAM preset if GPU memory is tight).
3. Start with a box prompt (when a detector or user draws an approximate rectangle) or foreground (`1`) + negative background (`0`) points for interactive refinement.
4. Inspect `outputs['iou_pred']` and alternative masks `outputs['masks'][0][1:]` whenever a single point could mean a sub-part, single object, or object group.
5. For production deployment at high FPS, run SAM offline as a label-generation factory and train a small task-specific segmentation network on the generated masks.
- **Where to use:** Interactive photo/video cutouts, open-vocabulary segmentation without retraining, detector-box-to-mask pipelines, and semi-automated dataset annotation (Ch. 6 Sec. 6.2.1).
- **When NOT to use:** Hard real-time embedded/mobile inference (ViT-H is far too heavy) or fully unattended pipelines with no prompt source (unless paired upstream with an object detector or text-grounding model).
- **Verification:** Verify `boxes` has 4D shape `(batch, num_boxes, 2, 2)`, overlay the prompt star/box on the padded `1024×1024` canvas before calling `predict()`, and check `outputs['iou_pred']` scores.

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Forcibly stretching rectangular photos to `1024×1024` without `pad_to_aspect_ratio=True`, warping object geometry and hurting mask accuracy.
- [Anti-pattern] Passing a 2D/3D box tensor instead of `(batch, num_boxes, 2, 2)` (`ops.expand_dims(input_box, axis=(0, 1))`), triggering shape errors.
- [Anti-pattern] Always taking `masks[0][0]` blindly on ambiguous single-point clicks without checking `outputs['iou_pred']` or candidate masks `1..3`.
- [Anti-pattern] Deploying `sam_huge_sa1b` directly on an edge device when SAM should instead be used offline to bootstrap training masks for a compact model.

### Links
- [undefined] **undefined/undefined**: Directly operationalizes Chapter 6's advice to invest in productive annotation tooling: SAM turns clicks or coarse boxes into high-precision segmentation datasets.
- [undefined] **undefined/undefined**: Chapter 12's RetinaNet detector outputs bounding boxes that feed straight into SAM's box-prompt API to produce instance masks without manual clicks.
- [undefined] **undefined/undefined**: Parallels Chip Huyen's foundation-model adaptation spectrum in *AI Engineering*: zero-shot prompting first (SAM), then distilling into a specialized small model only when latency/cost demands it.

- **Search terms:** Segment Anything, SAM, SAMImageSegmenter, sam_huge_sa1b, KerasHub, from_preset, pad_to_aspect_ratio, point prompt, box prompt, iou_pred, zero-shot segmentation, 11 million images 1 billion masks, prompt de ponto, prompt de caixa

---

## All 13 Inspected Figures (Original Redraws)

### Figure 11.1 (p. 389, PDF 394) — The three main computer vision tasks: classification, segmentation, detection
- **What it shows:** 2×2 grid applying single-label multi-class classification, multi-label classification, pixel-level image segmentation, and bounding-box object detection to the exact same outdoor cycling photo.
- **How to read:** Compare output structure across the four quadrants: radio buttons (1 exclusive class) -> checkboxes (N independent tags) -> colored silhouettes (class per pixel) -> labeled rectangles (box + class per object).
- **Key insight:** The input image is identical—the business problem dictates which output representation (and annotation cost) you should train for.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-01.svg

```text
[Single-label: (o) Biking] | [Multi-label: [x] Bike [x] Person [x] Tree]
[Segmentation: pixel masks]| [Detection: boxes for lamp, person, bike]
```

### Figure 11.2 (p. 390, PDF 395) — Semantic segmentation vs. instance segmentation vs. panoptic segmentation
- **What it shows:** Side-by-side comparison of four cats sleeping in a basket: semantic segmentation merges all four into a single `cat` mask, while instance/panoptic distinguishes `cat 1`, `cat 2`, `cat 3`, `cat 4` plus `background`.
- **How to read:** Check whether individual touching cats share one color (semantic) or receive unique colors/IDs (instance), and whether background pixels also keep a semantic class (panoptic).
- **Key insight:** Panoptic segmentation unifies semantic ('stuff' like background/road) and instance ('things' like cat 1..4) into the richest pixel-level representation.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-02.svg

```text
Semantic:  [background] + [cat (all 4 merged)]
Instance:  [cat 1] [cat 2] [cat 3] [cat 4]
Panoptic:  [stuff: background] + [cat #1..#4]
```

### Figure 11.3 (p. 392, PDF 397) — An example image (Oxford-IIIT Pets input pipeline)
- **What it shows:** Sample #9 (`input_img_paths[9]`, an Abyssinian cat RGB JPG) entering the paired-seed (`1337`) shuffle, `(200, 200)` resize, and 6,390/1,000 in-memory train/val split.
- **How to read:** Follow left to right from raw breed-sorted JPG to seed-1337 shuffled float32 tensor `(7390, 200, 200, 3)` split cleanly into train and validation slices.
- **Key insight:** Shuffling inputs and mask paths with the exact same RNG seed breaks breed ordering without ever desynchronizing image-mask pairs.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-03.svg

```text
images/*.jpg (sorted) -> Random(1337).shuffle + resize(200,200) -> Train 6,390 | Val 1,000
```

### Figure 11.4 (p. 393, PDF 398) — The corresponding target mask (3-class trimap)
- **What it shows:** Single-channel grayscale trimap for sample #9 (`target_paths[9]`) showing raw PNG values `{1, 2, 3}` mapped to training labels `{0, 1, 2}` and display intensities `{0, 127, 254}`.
- **How to read:** Match the 3 regions (dark purple interior = foreground 0, teal exterior = background 1, yellow rim = contour 2) to the remapping table on the right.
- **Key insight:** Subtracting 1 turns 1-indexed trimap PNGs into 0-indexed integer targets directly compatible with a 3-channel softmax and `sparse_categorical_crossentropy`.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-04.svg

```text
Raw {1:fg, 2:bg, 3:contour} --(-1)--> Train {0, 1, 2} --(*127)--> Display {0, 127, 254}
```

### Figure 11.5 (p. 399, PDF 404) — Displaying training & validation loss curves
- **What it shows:** 50-epoch training (`r--`) vs. validation (`b`) sparse categorical crossentropy curves for the 2.88M-parameter scratch segmentation model on Oxford-IIIT Pets.
- **How to read:** Track where solid blue validation loss stops falling (~0.355 around epochs 18–21) and diverges sharply upward past epoch 25 while dashed red training loss continues toward ~0.07.
- **Key insight:** Because validation loss climbs from ~0.36 to ~0.85 in the second half, `ModelCheckpoint(save_best_only=True)` is mandatory to recover the pre-overfit model.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-05.svg

```text
Loss | train: 0.94 -> 0.45 (ep10) -> 0.28 (ep20) -> 0.07 (ep50)
     | val:   0.84 -> 0.43 (ep10) -> 0.36 (ep18-21, BEST) -> 0.85 (ep50)
```

### Figure 11.6 (p. 400, PDF 405) — A test image and its predicted segmentation mask
- **What it shows:** End-to-end inference on `val_input_imgs[4]` (white dog portrait) through the strided Conv2D encoder + Conv2DTranspose decoder to the predicted 3-class argmax mask.
- **How to read:** Compare the input dog silhouette on the left, the symmetric 200->25->200 down/upsampling architecture in the center, and the predicted dog mask + minor right-side artifact on the right.
- **Key insight:** Even a compact 2.88M-parameter scratch convnet without skip connections captures clean foreground and contour geometry when strided convolutions preserve spatial coordinates.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-06.svg

```text
(1,200,200,3) -> [Conv2D s=2: 200->25] -> [Conv2DTranspose s=2: 25->200] -> argmax*127 mask
```

### Figure 11.7 (p. 402, PDF 407) — Our test image (SAM fruit bowl + resize_and_pad)
- **What it shows:** Non-square fruit-bowl photo (`fruits.jpg`: 2 bananas, 1 mango, 3 peaches) transformed via `ops.image.resize(..., (1024, 1024), pad_to_aspect_ratio=True)` into a zero-padded square canvas.
- **How to read:** Notice the black zero-padded letterbox bars top and bottom of the `1024×1024` canvas—preserving every fruit's true aspect ratio.
- **Key insight:** Never stretch non-square inputs to fit a square foundation model; resize the longest side and zero-pad the remainder.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-07.svg

```text
Raw fruits.jpg (non-square) --[pad_to_aspect_ratio=True]--> [0-pad | image | 0-pad] (1024,1024,3)
```

### Figure 11.8 (p. 406, PDF 411) — A prompt point, landing on a peach
- **What it shows:** Green star prompt at `(580, 450)` with `label=1` (foreground) overlaid on the `1024×1024` padded fruit canvas alongside the exact KerasHub `model.predict` dict contract.
- **How to read:** Verify that the star sits squarely on the left peach inside the bowl and that `images`, `points`, and `labels` all get a leading batch axis via `ops.expand_dims(..., axis=0)`.
- **Key insight:** A single `(x, y)` click plus binary label (`1` include / `0` exclude) is enough to query SAM zero-shot.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-08.svg

```text
inputs = {images:(1,1024,1024,3), points:(1,1,2)=[[[580,450]]], labels:(1,1)=[[1]]}
```

### Figure 11.9 (p. 408, PDF 413) — Segmented peach
- **What it shows:** Decoding pipeline from SAM's `(1, 4, 256, 256)` logit masks (`index=0`, upsampled to `1024×1024`, thresholded `> 0.0`) to the translucent blue mask cleanly wrapping the prompted peach.
- **How to read:** Follow steps 1–4 on the left to see how raw `256×256` logits become a full-resolution boolean overlay aligned with the input canvas on the right.
- **Key insight:** SAM returns 4 ranked masks plus `iou_pred`; thresholding logits at `> 0.0` extracts crisp object boundaries with zero fine-tuning.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-09.svg

```text
outputs['masks'] (1,4,256,256) -> [0][0] -> resize_and_pad -> > 0.0 -> Blue peach mask
```

### Figure 11.10 (p. 410, PDF 415) — Segmented banana
- **What it shows:** Moving the single foreground point prompt to `(300, 550)` on the second banana from the left cleanly segments that single banana (`index=0`).
- **How to read:** Note that neither the model weights nor the image changed—only the prompt coordinate shifted from `(580, 450)` to `(300, 550)`.
- **Key insight:** SAM's 1B+ mask pretraining gives it open-world objectness so arbitrary new targets can be segmented on demand.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-10.svg

```text
Point (300, 550), label=1 -> SAM -> Mask index=0 isolates banana #2 cleanly
```

### Figure 11.11 (p. 411, PDF 416) — Alternative segmentation masks for the banana prompt
- **What it shows:** Three-panel display of SAM's secondary candidate masks (`outputs['masks'][0][1:]`): Mask 1 selects the single right banana, while Mask 2 and Mask 3 group BOTH bananas together.
- **How to read:** Compare Mask 1 (single instance) against Masks 2–3 (semantic pair) all generated from the exact same click at `(300, 550)`.
- **Key insight:** Because one point click is inherently ambiguous (part vs. object vs. pair), SAM hedges by emitting 4 multi-granularity mask candidates ranked by `iou_pred`.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-11.svg

```text
Point (300,550) -> [Mask 1: right banana] | [Mask 2: BOTH bananas] | [Mask 3: BOTH bananas]
```

### Figure 11.12 (p. 412, PDF 417) — Box prompt around the mango
- **What it shows:** Approximate bounding box defined by top-left `[520, 180]` and bottom-right `[770, 420]` corners drawn around the yellow mango inside the fruit bowl.
- **How to read:** Notice the bottom edge of the box intentionally overlaps the top of the adjacent peaches—proving SAM box prompts do not require pixel-tight precision.
- **Key insight:** Box prompts eliminate point-click scale ambiguity while remaining effortless to draw manually or emit from an object detector.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-12.svg

```text
input_box = [[520, 180], [770, 420]] (w=250, h=240) around mango
```

### Figure 11.13 (p. 413, PDF 418) — Segmented mango
- **What it shows:** Box-prompted SAM inference (`ops.expand_dims(input_box, axis=(0, 1))` giving `(1, 1, 2, 2)`) outputting a tight translucent blue segmentation mask strictly over the mango.
- **How to read:** Check the 4D `boxes` tensor expansion on the left and observe on the right how SAM excludes the overlapping peach corners inside the box.
- **Key insight:** Pairing rough bounding boxes with SAM creates a fast annotation engine capable of building large pixel-labeled training datasets.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-11-13.svg

```text
boxes (1,1,2,2) -> SAM.predict -> index=0 -> Crisp mango mask (peaches excluded)
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [UPDATES] SAM 2 (ICLR 2025 Outstanding Paper Honorable Mention): Streaming Memory Unifies Promptable Image & Real-Time Video Segmentation (2025-04-24)
- **Primary source:** https://arxiv.org/abs/2408.00714 (Nikhila Ravi, Valentin Gabeur, Yuan-Ting Hu, Ronghang Hu, Christoph Feichtenhofer et al. (Meta FAIR) · ICLR 2025 (Outstanding Paper Honorable Mention) · arXiv:2408.00714)
- **What changed:** While Chapter 11.2.2 covers the original April 2023 Segment Anything Model (`sam_huge_sa1b`, image-only), Meta FAIR's SAM 2 (accepted at ICLR 2025 with an Outstanding Paper Honorable Mention) introduced a streaming memory architecture trained on the SA-V video dataset that segments arbitrary objects across both images and real-time video with fewer interactive prompts and faster inference than SAM 1.
- **Relation to Ch. 5:** Updates Chapter 11.2.2's promptable segmentation workflow from static single-frame SAM 1 to unified image-and-video promptable tracking while confirming Chollet's practical advice on using SAM-family models for rapid dataset labeling.
- **Engineering takeaway:** For new zero-shot segmentation or dataset-annotation pipelines involving video frames or multi-view imagery, default to SAM 2 over SAM 1 for faster frame latency and temporal consistency.
