# DLWP3 Chapter 12: Object detection

- **Book:** Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)
- **Edition:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Pages:** pp. 415–433 (PDF 420–438)
- **URL:** https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch12-object-detection
- **Verification:** 9/10 (2026-12-31) · Ledger 11/15 extracted

> **Plain-language summary:** Object detection predicts both the class and bounding-box coordinates of every object in an image—powering counting, video tracking, and cropping for downstream classifiers/OCR at far lower compute and annotation cost than pixel-level segmentation. Single-stage detectors (RetinaNet, SSD, YOLO) predict boxes and classes jointly in one pass for real-time speed; in practice you fine-tune a pretrained KerasHub detector (`retinanet_resnet50_fpn_coco`) with strict bounding-box format conversion (`rel_yxyx` -> `yxyx`), box-aware preprocessing/augmentation layers, dual regression + classification losses, and mean Average Precision (mAP) evaluation.

## §12.1–12.1.2 · Why Detection Beats Segmentation for Boxes, Two-Stage R-CNNs vs. Single-Stage Detectors (RetinaNet, SSD, YOLO) (pp. 415–417)

> **Plain idea:** Even though segmentation masks strictly contain bounding boxes, object detection exists because it runs much faster and needs only cheap rectangles instead of painstaking pixel polygons—ideal for counting, frame-by-frame tracking, and cropping for OCR. Architectures split into heavy two-stage R-CNNs (propose thousands of candidate regions, then classify each patch) and fast single-stage detectors (RetinaNet, SSD, YOLO) that predict boxes and classes jointly in one pass.

Core Use Cases & Why Detection Exists Alongside Segmentation (pp. 415–416): Object detection draws labeled bounding boxes around objects, answering both *what* is in the image and *where* it is. Chollet highlights three high-value applications: (1) **Counting** object instances, (2) **Tracking** movement across video frames, and (3) **Cropping** an object to feed a higher-resolution patch into a classifier or **Optical Character Recognition (OCR)** model. Why not always use instance segmentation and take the tightest box around the mask? Because segmentation is a strict superset of detection—and that extra information carries two steep penalties: (a) **computational cost** (detectors run much faster than segmenters) and (b) **data labeling cost** (pixel-precise masks are far more time-consuming to annotate than bounding boxes). Rule: always use object detection whenever pixel-level contours are unnecessary.

Sec. 12.1.1 — Two-Stage Region-Based Convnets (R-CNN family: Fast R-CNN, Faster R-CNN, Mask R-CNN, pp. 416–417): Stage 1 takes an image and emits a few thousand partially overlapping **region proposals** around object-like areas. In early R-CNN, Stage 1 was a **heuristic** called **Selective Search** (Chollet defines *heuristic* in ML as 'a bundle of hard-coded rules someone made up', contrasted with learned or theory-derived models); in later **Faster R-CNN**, Stage 1 became a learned deep network called a **Region Proposal Network (RPN)**. Stage 2 runs a classification convnet over every region proposal, discards low-scoring proposals, and refines surviving boxes to remove duplicates and tighten coordinates. **Chollet's pragmatic verdict (p. 417):** classifying thousands of patches per image makes R-CNN computationally expensive and unsuitable for real-time or embedded systems—so in practice you rarely need R-CNN: if you have a beefy server GPU, you're usually better off using a segmentation foundation model like SAM; if you're resource-constrained, use a single-stage detector!

Sec. 12.1.2 — Single-Stage Detectors (RetinaNet, SSD, YOLO, p. 417): Predict bounding-box coordinates and class labels **jointly in a single deep network forward pass**. Main families: **RetinaNet**, **Single Shot Multi-Box Detectors (SSD)**, and **You Only Look Once (YOLO)** ('Yes, like the meme. That's on purpose'). Single-stage detectors—especially modern YOLO iterations—deliver far higher speed and efficiency than two-stage R-CNNs with only a minor potential accuracy trade-off, making YOLO arguably the most popular real-time detector (with a new version roughly every year, notably developed by different organizations). Building any detector from scratch is too specialized for an intro book (Chollet points curious readers to the ~450-line Keras.io RetinaNet tutorial); in practice, fine-tune a pretrained KerasHub detector.

### Principle: Choose Single-Stage Pretrained Detectors for Real-Time Boxes, SAM for Heavy Server Masks
- **Rule:** Use object detection whenever you need counting, tracking, or OCR cropping without pixel contours; prefer single-stage detectors (RetinaNet, YOLO) over two-stage R-CNNs for speed, and fine-tune pretrained backbones rather than coding detectors from scratch.
- **Rationale:** Two-stage R-CNNs get squeezed from both sides: single-stage detectors dominate latency-constrained edge/real-time deployments, while foundation segmentation models like SAM deliver strictly richer masks when heavy server GPUs are available.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet explains counting/tracking/cropping (OCR) use cases, proves why detection saves both compute and labeling cost over segmentation, contrasts two-stage R-CNN (Selective Search heuristic vs. Faster R-CNN RPN + second-stage classifier) against single-stage RetinaNet/SSD/YOLO, gives his practical take against needing R-CNN in most apps, and notes the ~450-line Keras.io RetinaNet from-scratch tutorial (pp. 415–417).

**What we infer:**
- MEAP V03 note: p. 415 prints '(see figure TODO)' and 'calling "bounding boxes"' (typo for 'called'). Note also that RetinaNet's original 2017 paper introduced Focal Loss specifically to solve extreme foreground-vs-background anchor class imbalance in dense single-stage grids—which is why RetinaNet closed the accuracy gap with two-stage R-CNNs!

*Created architectural selection example comparing R-CNN, Single-Stage (RetinaNet/YOLO), and SAM across 3 real production constraints.*

### Worked Example (Created): Selecting Between Single-Stage Detection, Two-Stage R-CNN, and SAM
- **Scenario:** An engineering team builds a toll-booth license-plate reader running at 30 FPS on an edge Jetson device: find each car, locate its plate, crop the plate, and pass it to OCR.
- **Implementation:** Pixel-precise masks are unnecessary (we only need tight crop rectangles), and 30 FPS on embedded hardware rules out both SAM and thousands-of-proposals R-CNN. Fine-tune a pretrained single-stage detector (RetinaNet or YOLO) on ~2,000 box-labeled frames—labeling takes ~10x less time than masks and inference meets the 33 ms frame budget.

```text
# Decision matrix:
# Need pixel masks + beefy server GPU?       -> SAM / Segmentation (Ch. 11)
# Need boxes (count/track/OCR) + real-time?  -> Single-stage (RetinaNet / YOLO)
# Need to write detector from scratch?       -> Almost never (use KerasHub presets)
```

- **Outcome:** Single-stage fine-tuning hits 30+ FPS on edge hardware while keeping annotation costs minimal.

### How to Apply
1. Confirm whether bounding boxes suffice (counting, tracking, cropping for OCR/classification) instead of pixel masks.
2. Rule out training a detector from scratch unless doing specialized detection research—start from a pretrained KerasHub single-stage detector.
3. Reserve two-stage R-CNN only for legacy pipelines or rare ultra-small-object benchmarks where single-stage detectors demonstrably fall short.
4. Budget box annotation time (far cheaper than polygon masks) and plan how downstream logic handles duplicate/overlapping boxes.
- **Where to use:** Autonomous vehicle perception (cars, pedestrians, signs), retail shelf counting, factory defect localization (Ch. 6 cookie conveyor!), video object tracking, and ROI cropping before OCR.
- **When NOT to use:** When exact pixel boundaries or area measurements matter (medical tumor volume, video background matting, robotic grasping of irregular shapes)—use image segmentation (Ch. 11).
- **Verification:** Measure end-to-end latency (ms/frame) on target deployment hardware and verify box labels cover every needed class before scaling annotation.

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Paying to label pixel-exact segmentation masks when the application only counts objects or crops regions for OCR.
- [Anti-pattern] Implementing a custom RetinaNet/YOLO architecture from scratch (~450+ lines of anchor/box-matching boilerplate) before fine-tuning a pretrained KerasHub preset.

### Links
- [undefined] **undefined/undefined**: Directly compares Chapter 12's bounding-box object detection against Chapter 11's pixel-level segmentation on compute speed and annotation cost.
- [undefined] **undefined/undefined**: Implements the exact detection framing recommended in Chapter 6's factory cookie-defect conveyor example (object detection + classification on embedded hardware).

- **Search terms:** object detection, bounding boxes, R-CNN, Fast R-CNN, Faster R-CNN, Mask R-CNN, Selective Search heuristic, Region Proposal Network, single-stage detector, RetinaNet, SSD, YOLO, counting tracking cropping OCR, detecção de objetos, estágio único

---

## §12.1.3–12.2 · Fine-Tuning Pretrained RetinaNet on Pascal VOC: Box Formats, Joint Augmentation, Dual Losses & mAP (pp. 417–433)

> **Plain idea:** Fine-tuning a pretrained RetinaNet (`retinanet_resnet50_fpn_coco`) on Pascal VOC takes four clean engineering steps: (1) parse XML annotations into a backend-agnostic `tf.data.Dataset`, (2) convert bounding boxes explicitly from `rel_yxyx` to absolute `yxyx` so Keras's box-aware `Resizing`, `RandomFlip`, and `MaxNumBoundingBoxes` transform images and rectangles together, (3) fine-tune the COCO-pretrained RetinaNet (minimizing `bbox_regression_loss + cls_logits_loss`), and (4) evaluate with **mean Average Precision (mAP)** plus visual `y_true` vs. `y_pred` galleries.

Loading Pascal VOC & The Six Bounding-Box Formats (pp. 418–424, Fig. 12.1): Introduced in 2005, **Pascal VOC 2007** has **20 object classes** (`0: aeroplane` .. `19: tvmonitor`), with ~10,000 train+val images and >23,000 annotated objects (`VOCdevkit/VOC2007/{JPEGImages,Annotations,ImageSets/Main}`). `parse_annotation()` parses each XML file via `xml.etree.ElementTree`, skips objects flagged `difficult == 1`, and normalizes `xmin, ymin, xmax, ymax` by image `(width, height)` into `[ymin, xmin, ymax, xmax]` (**`rel_yxyx`**). `get_dataset()` wraps `process_example()` in `tf.py_function` + `tf.ensure_shape` + `.prefetch(tf.data.AUTOTUNE)`—working regardless of Keras backend! Because rectangles can be encoded in six incompatible ways, Chollet documents all six formats (p. 424): **absolute pixel formats** `yxyx` `(ymin, xmin, ymax, xmax)`, `xyxy` `(xmin, ymin, xmax, ymax)`, `xywh` `(xmin, ymin, width, height)`, and **normalized `[0, 1]` relative formats** `rel_yxyx`, `rel_xyxy`, `rel_xywh`. Always track BOTH (1) coordinate ordering and (2) absolute vs. relative scaling, converting explicitly via `keras.utils.bounding_boxes.convert_format(rel_boxes, source='rel_yxyx', target='yxyx', height=h, width=w)`.

Joint Image + Bounding-Box Preprocessing & Augmentation Pipeline (pp. 424–428, Fig. 12.2): Any spatial transformation applied to an image MUST transform its bounding boxes identically—resize/pad shifts box coordinates, and a horizontal flip mirrors left/right box edges! Keras 3's spatial layers handle this automatically when passed `bounding_box_format='yxyx'` and a dict `{'images': image, 'bounding_boxes': {'boxes': abs_boxes, 'labels': labels}}`: (1) `keras.layers.Resizing(640, 640, interpolation='bilinear', pad_to_aspect_ratio=True, bounding_box_format='yxyx')`, (2) `keras.layers.RandomFlip(mode='horizontal', bounding_box_format='yxyx')`, (3) `keras.layers.MaxNumBoundingBoxes(max_number=100, bounding_box_format='yxyx')` (caps/pads every sample to fixed length 100 so variable box counts can be batched with `.batch(4, drop_remainder=True)`). Fig. 12.2 proves the joint transformation visually: the dining room image is letterbox-padded to `640×640` AND horizontally mirrored, and all three `chair` boxes follow the flipped chairs seamlessly.

Fine-Tuning RetinaNet in KerasHub & Dual Losses (pp. 429–430): Load a COCO-pretrained (80 classes) ResNet50-FPN RetinaNet via `keras_hub.models.ImageObjectDetector.from_preset('retinanet_resnet50_fpn_coco')`. Chollet contrasts two fine-tuning setups: (A) keep the 80-node COCO output head and let fine-tuning adapt it to VOC's 20 classes (`0..19`), OR (B) replace the final head cleanly with 20 untrained output nodes by reusing `Backbone.from_preset('retinanet_resnet50_fpn_coco')` and `RetinaNetObjectDetectorPreprocessor.from_preset(...)` inside `RetinaNetObjectDetector(backbone=backbone, num_classes=len(CLASSES), preprocessor=preprocessor)`. Before `model.fit(..., epochs=10)`, `prepare_for_training()` remaps each batch into `(x['images'], {'boxes': x['bounding_boxes']['boxes'], 'classes': x['bounding_boxes']['labels']})` and checkpoints via `ModelCheckpoint('pascal_voc_detection.keras', save_best_only=True, monitor='val_loss')`. Total loss is the sum of two components: **`bbox_regression_loss`** (bounding-box coordinate regression) + **`cls_logits_loss`** (object class classification).

Evaluating with mean Average Precision (mAP) & Visual Gallery Inspection (pp. 430–433, Fig. 12.3): Chollet breaks down **mAP** in 5 exact steps: (1) **IoU**: compute overlap/union between each predicted box and ground-truth box; if `IoU > threshold` (e.g. `0.5`), it's a match; (2) **TP / FP / FN**: matched prediction = True Positive (`TP`), unmatched prediction = False Positive (`FP`), unmatched ground-truth box = False Negative (`FN`); (3) **Precision & Recall**: `Precision = TP / (TP + FP)`, `Recall = TP / (TP + FN)`; (4) **Average Precision (AP)**: area under the Precision-Recall curve for each class; (5) **mAP**: average AP across all classes. Reloading `pascal_voc_detection.keras` and plotting `y_true` (cyan) against `y_pred` (yellow) via `plot_bounding_box_gallery` (Fig. 12.3) confirms tight matches on `car`, `bus`, `person`, and `horse` while visibly exposing a false positive (green cow statue labeled `horse`) that more training epochs can refine. Sec. 12.2 recaps two-stage vs. single-stage detectors and KerasHub fine-tuning.

Restoring Static Shapes After `tf.py_function` (`get_dataset`, p. 421) & Visual Inspection Snippet (`plot_bounding_box_gallery`, p. 431): Because `tf.py_function` runs arbitrary opaque Python code (`process_example`) outside TensorFlow's graph shape-inference engine, output tensors lose static shape metadata (`<unknown>`). The second `.map(...)` in `get_dataset` restores static shapes explicitly using `tf.ensure_shape(image, [None, None, 3])`, `tf.ensure_shape(bbox, [None, 4])`, and `tf.ensure_shape(label, [None])` so downstream Keras preprocessing and batching work cleanly. For visual inference verification (p. 431), reload with `model = keras.models.load_model('pascal_voc_detection.keras')`, fetch `images, gt_boxes = next(iter(eval_ds_prepared))`, run `predictions = model.predict(images)` (returning a dict with keys `'boxes'` and `'classes'`), and plot via `plot_bounding_box_gallery(images, bounding_box_format=BBOX_FORMAT, y_true={'boxes': gt_boxes['boxes'], 'labels': gt_boxes['classes']}, y_pred={'boxes': predictions['boxes'], 'labels': predictions['classes']}, scale=8, class_mapping=CLASSES)`.

### Principle: Enforce One Explicit Bounding-Box Format End-to-End Across Box-Aware Layers
- **Rule:** Convert raw dataset coordinates into the detector's required format once (`keras.utils.bounding_boxes.convert_format`), pass `bounding_box_format` into every spatial preprocessing/augmentation/padding layer (`Resizing`, `RandomFlip`, `MaxNumBoundingBoxes`), and visually plot `y_true` vs. `y_pred` alongside mAP.
- **Rationale:** Silent coordinate-order swaps (`xyxy` vs. `yxyx`), relative-vs-absolute mismatches, or augmenting images without updating boxes destroy detection supervision without throwing any runtime exception.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet builds the full Pascal VOC 2007 XML loader (20 classes, ~10k trainval images, >23k objects, skipping `difficult`), defines all 6 bounding-box formats (`yxyx`, `xyxy`, `xywh`, `rel_yxyx`, `rel_xyxy`, `rel_xywh`), wires `convert_format` + `Resizing(640,640, pad_to_aspect_ratio=True)` + `RandomFlip('horizontal')` + `MaxNumBoundingBoxes(100)`, loads `retinanet_resnet50_fpn_coco` (80-node adaptation vs. 20-node fresh head), trains 10 epochs monitoring `bbox_regression_loss + cls_logits_loss`, defines 5-step mAP, and plots Fig. 12.3 predictions (pp. 417–433, Figs. 12.1–12.3).

**What we infer:**
- MEAP V03 subtle code bugs & production cautions verified on PDF pp. 424–437: (1) p. 421 calls `plot_bounding_box_gallery` before importing it on p. 426 (`from keras.visualization import plot_bounding_box_gallery`), and prints `figure TODO`; (2) p. 426 runs `prepare_dataset()`—which includes `RandomFlip`—on BOTH `train_ds` AND `eval_ds`! In production, disable random augmentation (`augment=False`) and `shuffle_files=False` on `eval_ds` so validation metrics stay deterministic and uncorrupted; (3) p. 429 writes `RetinaNetObjectDetector(...)` without the `keras_hub.models.` prefix and then calls `model.fit()` on the 80-node `model` rather than `model_with_new_layer` (even though p. 430 prose says 'Since the final layer of the model is untrained...'); (4) Notice the two dict schemas: Keras preprocessing layers expect `{'images': ..., 'bounding_boxes': {'boxes': ..., 'labels': ...}}` while `RetinaNet.fit()` expects `(images, {'boxes': ..., 'classes': ...})`—renaming `'labels'` -> `'classes'` in `prepare_for_training()`!

*Worked example reproduces Chollet's exact KerasHub RetinaNet preprocessing + fine-tuning pipeline (with deterministic eval split hygiene noted, verified on PDF pp. 430–436).*

### Worked Example (Created): Box-Aware Preprocessing & Fine-Tuning RetinaNet (`retinanet_resnet50_fpn_coco`) on Pascal VOC (pp. 425–431)
- **Scenario:** Convert Pascal VOC `rel_yxyx` records to `640×640` `yxyx` batches (capped at 100 boxes), fine-tune a COCO-pretrained RetinaNet with a fresh 20-class head, and inspect predictions visually.
- **Implementation:** Convert `rel_yxyx` -> `yxyx` via `keras.utils.bounding_boxes.convert_format`, chain `Resizing(640, 640, pad_to_aspect_ratio=True)` + `RandomFlip('horizontal')` + `MaxNumBoundingBoxes(100)`, remap `'labels'` -> `'classes'` for `fit()`, and instantiate `RetinaNetObjectDetector` with COCO backbone + preprocessor + `num_classes=20`.

```text
import keras, keras_hub, tensorflow as tf

BBOX_FORMAT = "yxyx"
resizing = keras.layers.Resizing(640, 640, interpolation="bilinear",
    pad_to_aspect_ratio=True, bounding_box_format=BBOX_FORMAT)
flip = keras.layers.RandomFlip(mode="horizontal", bounding_box_format=BBOX_FORMAT)
max_boxes = keras.layers.MaxNumBoundingBoxes(max_number=100, bounding_box_format=BBOX_FORMAT)

def parse_record(rec):
    img = rec["image"]
    h, w = tf.shape(img)[0], tf.shape(img)[1]
    abs_boxes = keras.utils.bounding_boxes.convert_format(
        rec["objects"]["bbox"], source="rel_yxyx", target=BBOX_FORMAT, height=h, width=w)
    return {"images": img, "bounding_boxes": {
        "boxes": abs_boxes, "labels": tf.cast(rec["objects"]["label"], tf.int32)}}

def to_fit_tuple(x):
    return (x["images"], {"boxes": x["bounding_boxes"]["boxes"],
                          "classes": x["bounding_boxes"]["labels"]})

backbone = keras_hub.models.Backbone.from_preset("retinanet_resnet50_fpn_coco")
preproc = keras_hub.models.RetinaNetObjectDetectorPreprocessor.from_preset("retinanet_resnet50_fpn_coco")
model = keras_hub.models.RetinaNetObjectDetector(backbone=backbone, num_classes=20, preprocessor=preproc)
# model.fit(train_ds_prepared, validation_data=eval_ds_prepared, epochs=10, callbacks=[checkpoint])
```

- **Outcome:** `bbox_regression_loss + cls_logits_loss` drops rapidly thanks to the pretrained ResNet50-FPN backbone; `plot_bounding_box_gallery` overlays `y_true` vs. `y_pred` cleanly across eval batches.

### How to Apply
1. Audit your dataset's exact box format (`xyxy`, `yxyx`, `xywh`, or `rel_*`) and convert once into the detector's expected format (`yxyx` for RetinaNet).
2. Pass `bounding_box_format` to EVERY spatial layer (`Resizing` with `pad_to_aspect_ratio=True`, `RandomFlip`, `MaxNumBoundingBoxes`) and plot before/after samples (like Fig. 12.2) BEFORE training.
3. Apply random augmentation ONLY to training data—keep validation/test deterministic without flips or shuffling.
4. Remap target dict keys to match `fit()` (`{'boxes': ..., 'classes': ...}`) and save best checkpoints by `val_loss`.
5. Evaluate both quantitatively with mAP (at IoU 0.5 or COCO 0.5:0.95) and qualitatively with `plot_bounding_box_gallery(y_true=..., y_pred=...)`.
- **Where to use:** Fine-tuning custom object detectors on small-to-medium box-labeled datasets (1k–20k images) using KerasHub across TensorFlow, PyTorch, or JAX.
- **When NOT to use:** Do not keep COCO's 80-class head unchanged in production when your domain has a different class count or distinct non-COCO objects—always replace the final classification head with `num_classes=len(CLASSES)`.
- **Verification:** Visually inspect at least 4 preprocessed training samples (confirming flipped/padded boxes still wrap objects tightly) and verify `cls_logits_loss` and `bbox_regression_loss` both decrease over epochs.

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Resizing or flipping images with plain OpenCV/PIL/Keras layers without passing `bounding_box_format`, leaving boxes at stale coordinates.
- [Anti-pattern] Mixing up `xyxy` and `yxyx` formats (e.g., Pascal VOC XML is `xmin, ymin, xmax, ymax` while RetinaNet expects `yxyx`!), causing boxes to rotate/mirror onto empty background.
- [Anti-pattern] Running random horizontal flip on validation/test datasets inside a shared `prepare_dataset()` function.
- [Anti-pattern] Forgetting to rename `'labels'` to `'classes'` in the target dictionary passed to RetinaNet's `fit()`.

### Links
- [undefined] **undefined/undefined**: Applies Chapter 8's transfer-learning / fine-tuning principle to object detection by freezing or reusing a COCO-pretrained ResNet50-FPN backbone.
- [undefined] **undefined/undefined**: Reuses Chapter 11's IoU overlap definition (applied to rectangles rather than pixel masks) and aspect-ratio-preserving `pad_to_aspect_ratio=True` resizing.

- **Search terms:** RetinaNet, retinanet_resnet50_fpn_coco, Pascal VOC 2007, bounding box formats, yxyx xyxy xywh rel_yxyx, convert_format, MaxNumBoundingBoxes, plot_bounding_box_gallery, bbox_regression_loss, cls_logits_loss, mean Average Precision mAP, IoU threshold 0.5, fine-tuning object detection

---

## All 3 Inspected Figures (Original Redraws)

### Figure 12.1 (p. 423, PDF 428) — Bounding boxes in the Pascal VOC dataset
- **What it shows:** Equestrian show-jumping image with 4 overlapping ground-truth bounding boxes (`horse`, `person`, background `person`, background `horse`) paired with the 6 standard bounding-box coordinate formats.
- **How to read:** Verify on the left that one image can hold multiple overlapping instances of multiple classes, then use the right table to map between relative `[0,1]` formats (`rel_yxyx`) and absolute pixel formats (`yxyx`).
- **Key insight:** Every detection bug starts with format ambiguity—always pin down both coordinate order (`yxyx` vs `xyxy` vs `xywh`) and absolute vs. relative scaling.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-12-01.svg

```text
VOC XML (xmin,ymin,xmax,ymax) -> rel_yxyx [ymin/H, xmin/W, ymax/H, xmax/W]
  --convert_format(h,w)--> yxyx absolute pixels for RetinaNet
```

### Figure 12.2 (p. 428, PDF 433) — An image from Pascal VOC before preprocessing (top) and after preprocessing (bottom)
- **What it shows:** Room photo with 3 `chair` bounding boxes undergoing joint conversion (`rel_yxyx` -> `yxyx`), aspect-ratio-preserving `640×640` letterbox padding, horizontal flip, and `MaxNumBoundingBoxes(100)` capping.
- **How to read:** Track how the cardboard box moves from right to left and the 3 `chair` boxes mirror from left-center to right-center while staying locked tightly to the chairs inside the black top/bottom padding.
- **Key insight:** Passing `bounding_box_format` into Keras's `Resizing`, `RandomFlip`, and `MaxNumBoundingBoxes` guarantees image pixels and box coordinates never drift out of sync.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-12-02.svg

```text
Raw rel_yxyx (chairs left) -> [convert -> Resizing 640 pad -> RandomFlip horiz -> MaxBoxes 100] -> Flipped 640x640 yxyx (chairs right)
```

### Figure 12.3 (p. 432, PDF 437) — A gallery of predictions from the fine-tuned RetinaNet model
- **What it shows:** 4-image evaluation batch comparing ground-truth boxes (cyan) and fine-tuned RetinaNet predictions (yellow) on `car`, `bus`, `person`, and `horse` alongside the 5-step mAP evaluation pipeline.
- **How to read:** Compare cyan vs. yellow box overlap across the 4 tiles (tight TP matches on car, bus, person, horse; visible FP on the green cow statue predicted as `horse`), then trace steps 1–5 of mAP on the right.
- **Key insight:** Pair quantitative mAP (`IoU -> TP/FP/FN -> Precision/Recall -> AP -> mAP`) with visual `y_true`/`y_pred` galleries to see exactly whether errors are missed objects (FN), wrong classes (FP), or sloppy box alignment.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-12-03.svg

```text
Box IoU > 0.5 -> TP/FP/FN -> Precision & Recall -> AP per class -> mAP (mean across 20 classes)
```
