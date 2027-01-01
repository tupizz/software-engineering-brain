# DLWP3 Chapter 17: Image generation

- **Book:** Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)
- **Edition:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Pages:** pp. 621–662 (PDF 626–667)
- **URL:** https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch17-image-generation
- **Verification:** 9/10 (2026-12-31) · Ledger 36/40 extracted

> **Plain-language summary:** Generative image modeling learns a continuous latent vector space where every point decodes to a plausible unseen picture—interpolating the in-betweens of training images without possessing a true physical model of the world. While GANs have fallen out of favor, **Variational Autoencoders (VAEs)** enforce smooth, concept-editable latent spaces via stochastic Normal sampling + KL divergence, and **Diffusion Models** (iterated U-Net denoising autoencoders starting from pure white noise under a variance-preserving cosine schedule, stabilized with `AdamW` + Polyak EMA) dominate photorealistic generation. In Keras 3, overriding `compute_loss()` keeps self-supervised VAE and diffusion training 100% backend-agnostic across TF, JAX, and PyTorch, while `keras_hub.models.TextToImage.from_preset('stable_diffusion_3_medium')` unlocks text-conditioned latent diffusion and smooth spherical (`slerp`) latent-space walks across prompts.

## §17.1 · Latent Image Spaces, Why GANs Gave Way to VAEs & Diffusion, and Backend-Agnostic Keras 3 VAE Implementation (pp. 621–633)

> **Plain idea:** Image generators map points from a compact **latent vector space** to pixels (Fig. 17.1), optionally guided by a text encoder (Fig. 17.2)—interpolating unseen combinations like `'a horse riding a bike on the moon'` while still lacking a true physical model (extra fingers, nonsensical pedaling!). The 3rd edition drops GANs in favor of **VAEs** and **Diffusion**. Unlike classical autoencoders (fixed discontinuous code, Fig. 17.3), a **VAE** encodes each image into a probability distribution `(z_mean, z_log_var)`, samples `z = z_mean + exp(0.5 * z_log_var) * epsilon`, and trains with **Reconstruction Loss + KL Divergence** via Keras 3's backend-agnostic **`compute_loss()`**—producing a continuous 2D MNIST plane where digits morph seamlessly across a 30×30 grid (Fig. 17.4)!

Sec. 17.1 & 17.1.1 — Latent Image Spaces, Text-to-Image & Physical-Model Limits (pp. 621–623, Figs. 17.1–17.2): All deep image generation learns a low-dimensional **latent vector space** paired with a **generator / decoder** turning latent points into unseen 'in-between' images (Fig. 17.1). Adding a text encoder maps natural-language prompts into that latent space (**text-to-image**, Fig. 17.2). Crucial limitation (p. 623): the latent space holds statistical visual correlations, NOT a consistent physical world model—so hands get extra fingers and a bike-riding horse won't believably pedal or balance! Three major families: **Diffusion models**, **VAEs**, and **GANs**—Chollet explicitly skips GANs in the 3rd edition because diffusion models have largely replaced them.

Sec. 17.1.2 — Classical Autoencoders vs. Variational Autoencoders (pp. 623–625, Fig. 17.3): Co-discovered by **Kingma & Welling (Dec 2013)** and **Rezende, Mohamed & Wierstra (Jan 2014)**, VAEs combine deep learning with Bayesian inference. A **classical autoencoder** maps `x -> fixed code -> x'` (Fig. 17.3), which fails at both compression and structured generation because random points between training codes decode to garbage. A **VAE** maps `x` to distribution parameters **`(z_mean, z_log_var)`** and draws stochastic latent points **`z = z_mean + exp(0.5 * z_log_var) * epsilon`** (`epsilon ~ N(0, 1)`). Stochasticity forces every neighborhood around `z_mean` to decode cleanly -> **smooth, continuous latent manifold** ideal for **concept-vector editing** (smiling/frowning, face edits). Two joint losses: **Reconstruction loss** (match input `x`) + **KL Divergence regularization loss** (nudge encoder distributions toward unit Gaussian `N(0, 1)`).

Sec. 17.1.3 — Implementing a Backend-Agnostic Keras 3 VAE on MNIST (pp. 625–633, Listings 17.1–17.6, Fig. 17.4): Three components: (1) **Encoder (`69,076` params / `269.83 KB`, Listing 17.1):** `Input((28,28,1)) -> Conv2D(32, 3, strides=2, relu, same) -> Conv2D(64, 3, strides=2, relu, same) -> Flatten() (3136) -> Dense(16, relu) -> [z_mean(2), z_log_var(2)]`. **Important design rule (p. 626):** use **strided convolutions instead of `MaxPooling2D`** whenever spatial location matters for reconstruction (just like segmentation in Ch. 11!). (2) **`Sampler` layer (Listing 17.2):** uses `self.seed_generator = keras.random.SeedGenerator()` inside `__init__()` (mandatory for backend-agnostic `keras.random.normal` inside `call()`!) and `z_mean + ops.exp(0.5 * z_log_var) * epsilon`. (3) **Decoder (`65,089` params / `254.25 KB`, Listing 17.3):** `Input((2,)) -> Dense(7*7*64, relu) -> Reshape((7,7,64)) -> Conv2DTranspose(64, 3, strides=2, relu, same) -> Conv2DTranspose(32, 3, strides=2, relu, same) -> Conv2D(1, 3, sigmoid, same)`. **Major 3rd-Edition Keras 3 Upgrade (`compute_loss()`, Listing 17.4, pp. 629–631):** instead of writing a backend-specific `train_step()` (`tf.GradientTape` vs. PyTorch `loss.backward()`), override **`compute_loss(self, x, y, y_pred, sample_weight=None, training=True)`**! Keep `call(inputs)` returning `self.encoder(inputs)` (`y_pred = (z_mean, z_log_var)`), compute `reconstruction_loss = ops.mean(ops.sum(binary_crossentropy(x, reconstruction), axis=(1, 2)))` + `kl_loss = -0.5 * (1 + z_log_var - ops.square(z_mean) - ops.exp(z_log_var))`, update `Mean` trackers, and return `reconstruction_loss + ops.mean(kl_loss)`—works identically on TF, JAX, and PyTorch! Train on all **70,000** concatenated MNIST digits (`train + test`, no targets `y` passed to `fit()`, no external `loss` in `compile(optimizer=Adam())`) for **30 epochs** (`batch_size=128`, Listing 17.5), then decode a **`30 × 30` (900-digit)** grid over `[-1, 1] × [-1, 1]` (Listing 17.6, Fig. 17.4) revealing continuous morphing across digit classes!

### Principle: Enforce Latent Continuity via Stochastic KL Regularization & Override `compute_loss()` for Multi-Backend Self-Supervision
- **Rule:** Use strided convolutions (never max pooling) in image autoencoders, sample via `z_mean + exp(0.5 * z_log_var) * epsilon` with a `keras.random.SeedGenerator`, and implement custom self-supervised losses inside `compute_loss()` rather than backend-specific `train_step()`.
- **Rationale:** Strides preserve spatial geometry, stochastic sampling + KL divergence eliminates dead holes in latent space, and `compute_loss()` runs unchanged on TensorFlow, JAX, and PyTorch.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet explains latent-space image sampling & text-to-image conditioning (Figs. 17.1–17.2) and why models lack physical understanding; skips GANs in the 3rd edition; contrasts classical autoencoders (Fig. 17.3) with VAEs (Kingma & Welling 2013, Rezende et al. 2014); builds a 2D MNIST VAE (`69,076`-param strided Conv2D encoder, `Sampler` with `SeedGenerator` and `exp(0.5 * z_log_var)`, `65,089`-param Conv2DTranspose decoder, backend-agnostic `compute_loss()` summing BCE over `axis=(1,2)` + KL divergence); trains on 70,000 digits for 30 epochs (`batch_size=128`); and decodes a 30×30 latent grid (Fig. 17.4, pp. 621–633, Listings 17.1–17.6).

**What we infer:**
- Four MEAP V03 editorial quirks caught visually: (1) p. 624 contains raw AsciiDoc placeholder `FIGUER: A VAE maps an image... image::vae.png[image]` plus several `see figure TODO` tags; (2) pp. 624–625 prose writes `exp(z_log_variance)` without `0.5 *` (Listing 17.2 p. 628 correctly uses `ops.exp(0.5 * z_log_var)` because `std = sqrt(var) = exp(0.5 * log_var)`!); (3) p. 626 references 'image segmentation example of chapter 9' (segmentation is Chapter 11 in 3e!) and p. 632 references 'figure 12.18' (2nd-edition numbering for Fig. 17.4!); (4) Listing 17.4 sums `reconstruction_loss` over `(1,2)` while taking `ops.mean(kl_loss)` across both batch & latent dims—if you increase `latent_dim` far above 2, summing `kl_loss` over `axis=1` before `ops.mean` preserves the true ELBO scaling.

*Worked example reproduces Listings 17.2 and 17.4 directly from PDF pp. 633, 635–636.*

### Worked Example (Created): Backend-Agnostic Keras 3 `Sampler` & `VAE.compute_loss()` (Listings 17.2 & 17.4)
- **Scenario:** Train a self-supervised 2D MNIST VAE cleanly across TensorFlow, JAX, and PyTorch with zero backend-specific gradient code.
- **Implementation:** Use `keras.random.SeedGenerator()` inside `Sampler.call()` with `ops.exp(0.5 * z_log_var)`, override `VAE.compute_loss()` returning `reconstruction_loss + ops.mean(kl_loss)`, and call `vae.fit(mnist_digits)` without targets.

```text
from keras import layers, ops

class Sampler(keras.Layer):
    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        self.seed_generator = keras.random.SeedGenerator()
        self.built = True
    def call(self, z_mean, z_log_var):
        eps = keras.random.normal(ops.shape(z_mean), seed=self.seed_generator)
        return z_mean + ops.exp(0.5 * z_log_var) * eps

class VAE(keras.Model):
    def __init__(self, encoder, decoder, **kwargs):
        super().__init__(**kwargs)
        self.encoder, self.decoder, self.sampler = encoder, decoder, Sampler()
        self.reconstruction_loss_tracker = keras.metrics.Mean(name="reconstruction_loss")
        self.kl_loss_tracker = keras.metrics.Mean(name="kl_loss")
    def call(self, inputs):
        return self.encoder(inputs)
    def compute_loss(self, x, y, y_pred, sample_weight=None, training=True):
        z_mean, z_log_var = y_pred
        reconstruction = self.decoder(self.sampler(z_mean, z_log_var))
        rec_loss = ops.mean(ops.sum(keras.losses.binary_crossentropy(x, reconstruction), axis=(1, 2)))
        kl_loss = -0.5 * (1 + z_log_var - ops.square(z_mean) - ops.exp(z_log_var))
        self.reconstruction_loss_tracker.update_state(rec_loss)
        self.kl_loss_tracker.update_state(kl_loss)
        return rec_loss + ops.mean(kl_loss)
```

- **Outcome:** Runs identically on TF, JAX, and PyTorch (`vae.compile(optimizer=Adam())`, `vae.fit(mnist_digits, epochs=30, batch_size=128)`) and produces a globally smooth 30×30 morphing digit manifold.

### How to Apply
1. Use strided `Conv2D` in the encoder and `Conv2DTranspose` in the decoder (no `MaxPooling2D`).
2. Instantiate `keras.random.SeedGenerator()` inside `__init__()` for any stochastic layer using `keras.random` in `call()`.
3. Override `compute_loss(x, y, y_pred, ...)` instead of `train_step()` whenever your custom loss does not need manual gradient surgery.
4. Pass no external `loss` in `compile()` and pass only `x` (no `y`) to `fit()`.
- **Where to use:** Interpretable latent spaces, concept-vector editing, anomaly/reconstruction scoring, and latent compression modules (inside modern latent diffusion models like Stable Diffusion!).
- **When NOT to use:** Standalone photorealistic high-res image generation—VAEs tend to produce slightly blurry outputs; use diffusion models (Sec. 17.2–17.7) instead.
- **Verification:** Verify BOTH `reconstruction_loss` and `kl_loss` stay healthy (neither collapsing to 0—posterior collapse—nor exploding), and visually plot a 2D latent grid to confirm smooth transitions without dead zones.

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Forgetting the `0.5 *` factor in `ops.exp(0.5 * z_log_var)`—sampling with variance instead of standard deviation and destabilizing training.
- [Anti-pattern] Writing a TF-only `GradientTape` `train_step()` when `compute_loss()` achieves the exact same training loop portably across TF, JAX, and PyTorch.
- [Anti-pattern] Calling `keras.random.normal(...)` inside `call()` without storing a `keras.random.SeedGenerator()`—breaking JAX stateless RNG compatibility.

### Links
- [undefined] **undefined/undefined**: Extends Chapter 7's Model subclassing workflow with Keras 3's backend-agnostic `compute_loss()` override as a cleaner alternative to custom `train_step()`.
- [undefined] **undefined/undefined**: Reapplies Chapter 11's image-segmentation rule of using strided convolutions rather than max pooling whenever spatial layout must be preserved for pixel reconstruction.

- **Search terms:** image generation, latent space sampling, text-to-image, skip GANs 3rd edition, Variational Autoencoder VAE, Kingma Welling 2013, Rezende 2014, z_mean z_log_var, SeedGenerator, exp(0.5 * z_log_var), strided Conv2D vs MaxPooling, compute_loss backend agnostic, KL divergence, 69076 encoder 65089 decoder, 30x30 MNIST latent grid, geração de imagens, autoencoder variacional

---

## §17.2–17.6 · Reverse Diffusion From Scratch: U-Net Noise-Mask Denoiser, Cosine Schedule, `AdamW` + Polyak EMA & Oxford Flowers (pp. 633–646)

> **Plain idea:** Autoencoders excel at **denoising** (including smartphone super-resolution—which hallucinates plausible craters onto a blurred moon printout, so never use it for forensics! Fig. 17.5). Repeat a small denoising step in a loop starting from **pure Gaussian white noise (`t = 1.0 -> 0.0`, Fig. 17.6)** and you get a **Reverse Diffusion Model**! Chollet builds one completely from scratch on **8,189 Oxford Flowers** (`128×128`, `crop_to_aspect_ratio=True`, Fig. 17.7): a residual **U-Net** predicting the **noise mask** under a variance-preserving **cosine schedule (`noise² + signal² == 1`, Fig. 17.8)**, trained with MAE loss inside `compute_loss()`, **`AdamW` + `InverseTimeDecay` + Polyak EMA (`use_ema=True`, overwrite every 100 batches)**, and monitored visually via a 3×6 `VisualizationCallback`—growing vivid blossoms in 100 epochs (~90 min on a free T4 GPU, Fig. 17.9)!

Sec. 17.2 — From Super-Resolution Hallucination to Reverse Diffusion (pp. 633–635, Figs. 17.5–17.6): Denoising autoencoders power smartphone super-resolution (Fig. 17.5), NOT by magically recovering lost Blade Runner pixels, but by hallucinating high-res details from training priors (photographing a severely blurred moon printout yields hallucinated crisp lunar craters!). Turning that hallucination engine onto **pure white noise** in an iterative denoising loop creates **reverse diffusion** (Fig. 17.6; Michelangelo's statue-inside-stone analogy).

Sec. 17.2.1 & 17.2.2 — Oxford Flowers 102 & Residual U-Net Noise-Mask Denoiser (pp. 635–639, Fig. 17.7): Load `102flowers.tgz` (**`8,189` images**, `102` species) with `labels=None`, `image_size=(128, 128)`, **`crop_to_aspect_ratio=True`** (never distort aspect ratio in generation!), and `rebatch(32, drop_remainder=True)`. Architecture (`get_model`, `widths=[32, 64, 96, 128]`, `block_depth=2`): takes **`[noisy_images (128,128,3), noise_rates (1,1,1)]`**, upsamples `noise_rates` via nearest-neighbor to `(128,128,1)` and concatenates with `Conv2D(32, 1)(noisy_images)`. Each `residual_block` uses **`BatchNormalization(center=False, scale=False)` -> `Conv2D(3x3, activation='swish')` -> `Conv2D(3x3)` + residual** (with 1×1 projection if channels differ). Downsampling uses **`AveragePooling2D(2)`** storing `skips`; upsampling uses **bilinear `UpSampling2D(2)`** + `Concatenate([x, skips.pop()])`. Final layer: **`Conv2D(3, kernel_size=1, kernel_initializer='zeros')`** outputting **`pred_noise_masks`** (zero-initialization sets the starting prior before training to 'no noise'!).

Sec. 17.2.3 — Continuous Diffusion Time & Variance-Preserving Cosine Schedule (pp. 639–640, Listing 17.7, Fig. 17.8): Continuous `diffusion_times` run from **`1.0` (pure noise)** down to **`0.0` (clean signal)**. `diffusion_schedule()` maps `t in [0, 1]` linearly across angles from `arccos(max_signal_rate=0.95)` to `arccos(min_signal_rate=0.02)`, returning **`signal_rates = cos(angles)`** and **`noise_rates = sin(angles)`**—guaranteeing the Pythagorean variance-preserving invariant **`noise_rates ** 2 + signal_rates ** 2 == 1`**! (Note PyTorch users need `ops.convert_to_numpy(...)` before `plt.plot`.)

Sec. 17.3–17.6 — `DiffusionModel` Training (`compute_loss`), DDIM-Style Reverse Sampling & Polyak EMA (pp. 640–646, Fig. 17.9): Normalize images with `keras.layers.Normalization()` (`model.normalizer.adapt(dataset)`—crucial so images have zero mean / unit variance matching `N(0,1)` noise!). In `call(images)`: sample random `noise_masks ~ N(0,1)` and `diffusion_times ~ U(0,1)`, mix **`noisy_images = signal_rates * images + noise_rates * noise_masks`**, and call `denoise()`, which predicts `pred_noise_masks` and reconstructs **`pred_images = (noisy_images - noise_rates * pred_noise_masks) / signal_rates`**. Loss in backend-agnostic `compute_loss()`: **Mean Absolute Error (`MAE`)** between true `noise_masks` and `pred_noise_masks`. **Generation (`generate(num_images, diffusion_steps)`, p. 643):** start from pure `N(0,1)` noise, step `t` from `1.0` downward by `step_size = 1.0 / diffusion_steps` (`20` steps in `VisualizationCallback`), predict `(pred_images, pred_noises)`, re-mix at `next_diffusion_times = t - step_size` via `next_signal_rates * pred_images + next_noise_rates * pred_noises`, then denormalize (`mean + pred_images * variance**0.5`) and clip to `[0, 255]`. **Training recipe (pp. 644–646):** **`AdamW`** with **`InverseTimeDecay(1e-3, decay_steps=1000, decay_rate=0.1)`** + **Polyak Averaging (`use_ema=True, ema_overwrite_frequency=100`)** to smooth noisy loss landscapes + `VisualizationCallback(20 steps, 3×6 grid)` because there is no simple scalar metric for image aesthetics! `100` epochs takes **~90 minutes on a free Colab T4** (Colab notebook tip: chain `5 × model.fit(..., epochs=20)` calls to avoid notebook output truncation!).

Fixed Batch Size via `.rebatch(batch_size, drop_remainder=True)` (p. 636, callout #3): Dropping the last irregular batch guarantees **every training batch has the exact same static size (`32`)**, simplifying diffusion noise sampling and compiled graph execution.

### Principle: Predict Noise Masks Under a Variance-Preserving Cosine Schedule & Stabilize Diffusion with Polyak EMA
- **Rule:** Normalize images to zero mean / unit variance matching `N(0,1)` noise, preserve `signal² + noise² == 1`, zero-initialize the U-Net output conv, train with MAE on predicted noise masks, and enable `AdamW(..., use_ema=True)` plus visual epoch callbacks.
- **Rationale:** Matched image/noise scales and unit-variance mixing keep activations well-conditioned at every `t in [0, 1]`, while Polyak EMA dampens weight jitter across noisy random-time batches.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet explains super-resolution hallucinations (Blade Runner & blurred moon printout, Fig. 17.5) and iterative reverse diffusion (Fig. 17.6, Michelangelo quote); loads Oxford Flowers 102 (`8,189` images, `crop_to_aspect_ratio=True`, `128×128`, Fig. 17.7); builds a Swish residual U-Net (`widths=[32,64,96,128]`, `block_depth=2`, `AveragePooling2D`, bilinear `UpSampling2D`, zero-init output conv); defines the cosine schedule (`min_signal_rate=0.02, max_signal_rate=0.95`, `noise² + signal² == 1`, Listing 17.7, Fig. 17.8); implements `DiffusionModel` with `Normalization`, MAE `compute_loss()`, `denoise()`, and deterministic DDIM-style `generate()`; trains 100 epochs (~90 min on T4) with `AdamW(InverseTimeDecay, use_ema=True, ema_overwrite_frequency=100)` + `VisualizationCallback(20 steps, 3×6)` (Fig. 17.9, pp. 633–646).

**What we infer:**
- Three MEAP V03 details caught visually: (1) p. 640 under heading `17.3 The training process` still contains the author's drafting note `'explain normalization random diffusion times and random noise masks loss: mean abs error...'`; (2) p. 645 `ModelCheckpoint(save_best_only=True)` omits `monitor='loss'` even though `model.fit(dataset, ...)` passes no `validation_data`, so Keras will warn that `val_loss` is unavailable unless `monitor='loss'` is added; (3) `generate()`'s deterministic update (`next_signal * pred_images + next_noise * pred_noises` without injecting fresh random noise each step) is mathematically **DDIM** (*Denoising Diffusion Implicit Models*, Song et al. 2020), which is why crisp flowers emerge in just **20 steps** instead of 1,000 DDPM steps! Also note `call()` references global `batch_size`—using `ops.shape(images)[0]` makes it safer for variable batch sizes.

*Worked example reproduces Listing 17.7 and `DiffusionModel`'s `denoise()`, `call()`, `compute_loss()`, and `generate()` directly from PDF pp. 644–648.*

### Worked Example (Created): Cosine Diffusion Schedule, Noise-Mask MAE Training & 20-Step Reverse Sampling (Listing 17.7 & Sec. 17.3–17.4)
- **Scenario:** Train a self-supervised reverse diffusion model on 128×128 Oxford Flowers images and sample new flowers from pure Gaussian noise in 20 steps.
- **Implementation:** Compute variance-preserving `(noise_rates, signal_rates)` via `arccos`, mix clean normalized images with `N(0,1)` noise at random `t`, minimize MAE on `pred_noise_masks` in `compute_loss()`, and step `t` from `1 -> 0` in `generate()`.

```text
def diffusion_schedule(diffusion_times, min_signal_rate=0.02, max_signal_rate=0.95):
    start_angle = ops.cast(ops.arccos(max_signal_rate), "float32")
    end_angle   = ops.cast(ops.arccos(min_signal_rate), "float32")
    angles = start_angle + diffusion_times * (end_angle - start_angle)
    return ops.sin(angles), ops.cos(angles)  # noise_rates, signal_rates (sin^2 + cos^2 == 1)

# Inside DiffusionModel (Sec. 17.3-17.4):
def denoise(self, noisy_images, noise_rates, signal_rates):
    pred_noise = self.denoising_model([noisy_images, noise_rates])
    pred_images = (noisy_images - noise_rates * pred_noise) / signal_rates
    return pred_images, pred_noise

def generate(self, num_images, diffusion_steps=20):
    noisy = keras.random.normal((num_images, self.image_size, self.image_size, 3), seed=self.seed_generator)
    step_size = 1.0 / diffusion_steps
    for step in range(diffusion_steps):
        t = ops.ones((num_images, 1, 1, 1)) - step * step_size
        nr, sr = diffusion_schedule(t)
        pred_imgs, pred_noise = self.denoise(noisy, nr, sr)
        next_nr, next_sr = diffusion_schedule(t - step_size)
        noisy = next_sr * pred_imgs + next_nr * pred_noise
    return ops.clip(self.normalizer.mean + pred_imgs * self.normalizer.variance ** 0.5, 0.0, 255.0)
```

- **Outcome:** With `AdamW(InverseTimeDecay, use_ema=True, ema_overwrite_frequency=100)`, 100 epochs (~90 min on T4) produces sharp, varied flower imagery from pure noise in just 20 steps.

### How to Apply
1. Use `crop_to_aspect_ratio=True` and `model.normalizer.adapt(dataset)` before training.
2. Zero-initialize the U-Net output `Conv2D(3, 1, kernel_initializer='zeros')` and condition every call on `noise_rates`.
3. Enable `AdamW(..., use_ema=True, ema_overwrite_frequency=100)` with learning-rate decay (`InverseTimeDecay`).
4. Attach a `VisualizationCallback` generating fixed grids every epoch (and pass `monitor='loss'` if using `ModelCheckpoint(save_best_only=True)` without validation split).
- **Where to use:** Learning diffusion mechanics from first principles, unconditional domain-specific image generation, and custom scientific/medical synthesis.
- **When NOT to use:** General-domain text-to-image generation (use pretrained Stable Diffusion 3 in Sec. 17.7!) or forensic enhancement where hallucinated pixels destroy evidentiary integrity.
- **Verification:** Verify `noise_rates**2 + signal_rates**2 == 1.0` across `t in [0, 1]`, confirm `model.normalizer.is_adapted` before `fit()`, and inspect `VisualizationCallback` grids for progressive petal sharpness across epochs.

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Forgetting `model.normalizer.adapt(dataset)`—leaving `[0, 255]` pixel values mismatched by 255× against `N(0,1)` Gaussian noise!
- [Anti-pattern] Relying solely on scalar MAE noise loss to judge generative quality—MAE plateaus long before visual quality finishes improving.
- [Anti-pattern] Trusting AI super-resolution for forensic or medical diagnostics where hallucinated details look crisp but never existed.

### Links
- [undefined] **undefined/undefined**: Reuses Chapter 11's U-Net encoder-decoder skip-connection architecture for dense pixel-level noise-mask prediction.

- **Search terms:** diffusion models, reverse diffusion, super-resolution Blade Runner moon craters, Oxford Flowers 102 8189 images, crop_to_aspect_ratio, U-Net noise mask denoiser, Swish residual block, zero kernel_initializer, cosine diffusion schedule noise^2 + signal^2 = 1, DiffusionModel compute_loss MAE, DDIM 20 steps, AdamW InverseTimeDecay Polyak EMA use_ema, VisualizationCallback, modelos de difusão, agenda cosseno

---

## §17.7–17.8 · Pretrained Stable Diffusion 3 (`keras_hub.models.TextToImage`), JAX `StatelessScope`, SLERP Prompt Morphing & 4-Way Grids (pp. 646–662)

> **Plain idea:** Plugging a pretrained text encoder (like BERT/CLIP) into a diffusion model yields **text-to-image** generation—accessible in two lines via `keras_hub.models.TextToImage.from_preset('stable_diffusion_3_medium', dtype='float16')` (auto-compiled, batched prompts, configurable `num_steps` & `guidance_scale`, Figs. 17.10–17.11). To prove manifold continuity directly, Chollet walks Stable Diffusion 3's text latent space using **spherical linear interpolation (`slerp`)** with **fixed random noise latents (`seed=42`, shape `(1, H//8, W//8, 16)`)** and `@jax.jit` + `keras.StatelessScope`: morphing a Victorian brass butterfly into a bioluminescent plasma butterfly over 64 frames, and building a seamless **4-way 8×8 grid** across seashell, teacup, orchid, and origami crane (Fig. 17.12)!

Sec. 17.7 & 17.7.1 — Text Conditioning & KerasHub `TextToImage` (pp. 646–650, Figs. 17.10–17.11): Training text-to-image diffusion from scratch requires millions of captioned images, so we load **`keras_hub.models.TextToImage.from_preset('stable_diffusion_3_medium', image_shape=(512,512,3), dtype='float16')`**. Five key capabilities of `TextToImage`: (1) **End-to-end pipeline** (tokenization -> text encoding -> latent diffusion -> image decoding); (2) **Automatic compilation** on the first `.generate()` call (slower first call, fast cached subsequent calls across TF/JAX/PyTorch); (3) **Batch prompt lists** (`['cat wearing a top hat, photorealistic', 'neon sci-fi skyline at night, illustration']`, Figs. 17.10–17.11); (4) **`dtype='float16'`** half precision cutting VRAM and inference latency substantially on modern GPUs; (5) **Two core generation knobs**: **`num_steps`** (`25–28`, speed vs. quality) and **`guidance_scale`** (`7.0–7.5`, creativity vs. strict prompt adherence).

Sec. 17.7.2 — Latent-Space Walking, JAX `StatelessScope`, `slerp` & 4-Way 8×8 Grids (pp. 651–662, Fig. 17.12): Access SD3's lower-level `Backbone` (`encode_text_step`, `denoise_step`, `decode_step`) and `StableDiffusion3TextToImagePreprocessor`. **How to JIT-compile a Keras 3 model in JAX cleanly (p. 654):** pass `(trainable_variables, non_trainable_variables)` into `@jax.jit` and enter **`with keras.StatelessScope(state_mapping=mapping):`** wrapping `ops.fori_loop(0, num_steps, body_fun, latents)`! **Why `slerp` (Spherical Linear Interpolation, p. 655) beats standard linear interpolation (`lerp`) in high-dimensional spaces:** Gaussian/text embeddings live near a hypersphere surface; cutting straight through the interior (`lerp`) shrinks vector norm and causes blurry/muddy artifacts, whereas `slerp` travels along the **great-circle arc** (`s0 = sin(theta_0 - theta_t)/sin(theta_0)`, computed in `float32` for stability, falling back to `lerp` if `|dot| > 0.9995`). **Crucial trick for coherent morphing (pp. 656–659):** keep the initial noise latents **`latents = keras.random.normal((1, height // 8, width // 8, 16), seed=42)` FIXED** across every frame so camera angle and object layout stay locked while style morphs (`Victorian mechanical butterfly` <-> `Bioluminescent plasma butterfly`, 64 frames, rubber-band looping GIF)! Extending to **4-way interpolation (pp. 657–661, Fig. 17.12):** interpolate `Prompt 1 (seashell) <-> Prompt 2 (teacup)`, `Prompt 3 (orchid) <-> Prompt 4 (origami crane)`, then `slerp` between those two 8-step paths to produce an **8×8 (64-image) grid** of smooth row-and-column transitions!

Text-Conditioned Diffusion Training vs. Generation Walkthrough (p. 646) & `preprocessor.generate_preprocess` (p. 653): To add language understanding to a diffusion model, plug in a text encoder such as **BERT or CLIP**. At **training time**, the model receives `(image, text description)` pairs; the text encoder outputs contextualized text embeddings that are **combined with image representations at various stages of the diffusion process**, teaching the denoiser to leverage both text and visual features. At **generation time**, start from pure noise plus a text prompt and repeatedly denoise to hallucinate visual features associated with that prompt. In the low-level SD3 latent-walk helper (p. 653), prompts are tokenized via `token_ids = preprocessor.generate_preprocess([prompt])` alongside an empty negative prompt `negative_token_ids = preprocessor.generate_preprocess([''])` before calling `backbone.encode_text_step(token_ids, negative_token_ids)`.

### Principle: Run Pretrained Diffusion in `float16`, Fix Noise Seeds for Coherence & Walk High-D Latents with `slerp`
- **Rule:** Use `TextToImage.from_preset(..., dtype='float16')` for production/prototyping, tune `num_steps` and `guidance_scale` explicitly, and when interpolating high-dimensional prompt embeddings always cast to `float32` for `slerp` while locking the initial noise latent tensor.
- **Rationale:** Half precision halves VRAM and speeds GPU math; locking initial noise isolates prompt semantics from random layout shifts; and spherical arcs preserve embedding norm across high-D space.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet explains text-conditioned diffusion (BERT/CLIP) and loads `stable_diffusion_3_medium` via `keras_hub.models.TextToImage` (`float16`, batch prompts, `num_steps=25–28`, `guidance_scale=7.0–7.5`, Figs. 17.10–17.11); demonstrates lower-level `Backbone` (`encode_text_step`, `denoise_step`, `decode_step`) with `@jax.jit` + `keras.StatelessScope` + `ops.fori_loop`; implements `slerp` in `float32` (`dot_threshold=0.9995`) with fixed `seed=42` latents `(1, H//8, W//8, 16)`; runs 64-frame butterfly morphing and 4-way 8×8 grid (seashell, teacup, orchid, origami crane, Fig. 17.12); and wraps up Chapter 17 (pp. 646–662).

**What we infer:**
- Two MEAP V03 editorial leftovers caught visually: (1) p. 647 passes `height=1024, width=1024` to `TextToImage.from_preset`, whereas p. 648 and p. 652 pass `image_shape=(512, 512, 3)` (`image_shape` is the canonical KerasHub SD3 kwarg, while `height`/`width` may be passed to `generate()`); (2) pp. 655–657 prose says 'dog' becomes 'cat' and saves `dog_to_cat_64.gif`, while the actual code prompts are `'Victorian mechanical butterfly...'` and `'Bioluminescent butterfly...'`! Also notice SD3's `(H//8, W//8, 16)` latent tensor uses a **16-channel VAE** internally—showing how VAEs (Sec. 17.1) and diffusion (Sec. 17.2) combine in modern latent diffusion!

*Worked example distills the KerasHub `TextToImage` batch call and `slerp()` function from PDF pp. 653, 660.*

### Worked Example (Created): Stable Diffusion 3 `TextToImage` in `float16` & `slerp()` Latent Interpolation (pp. 648, 655)
- **Scenario:** Generate photorealistic and illustrated images from text prompts in `float16`, and compute smooth spherical interpolations between high-dimensional embeddings.
- **Implementation:** Load `stable_diffusion_3_medium` in `float16`, call `model.generate(prompts, num_steps=25, guidance_scale=7.5)`, and use `slerp()` in `float32` for prompt-embedding transitions.

```text
import keras_hub
from keras import ops

model = keras_hub.models.TextToImage.from_preset(
    "stable_diffusion_3_medium", image_shape=(512, 512, 3), dtype="float16"
)
images = model.generate(
    ["A photograph of a cat wearing a top hat, photorealistic",
     "A neon sci-fi skyline at night, illustration"],
    num_steps=25, guidance_scale=7.5,
)

def slerp(v1, v2, num, dot_threshold=0.9995):
    ori_dtype = v1.dtype
    v1, v2 = ops.cast(v1, "float32"), ops.cast(v2, "float32")
    dot = ops.sum(v1 * v2 / (ops.linalg.norm(ops.ravel(v1)) * ops.linalg.norm(ops.ravel(v2))))
    def interp(t):
        if ops.abs(dot) > dot_threshold:
            return (1 - t) * v1 + t * v2
        theta_0 = ops.arccos(dot)
        return (ops.sin(theta_0 * (1 - t)) * v1 + ops.sin(theta_0 * t) * v2) / ops.sin(theta_0)
    return ops.cast(ops.stack([interp(t) for t in ops.linspace(0, 1, num)], axis=0), ori_dtype)
```

- **Outcome:** Compiles once on first `.generate()` call, runs fast in `float16`, and produces artifact-free 64-frame prompt morphs and 8×8 grids when paired with fixed `seed=42` latents.

### How to Apply
1. Load `keras_hub.models.TextToImage.from_preset('stable_diffusion_3_medium', dtype='float16')` on any GPU supporting half precision.
2. Pass prompt lists in batches and tune `num_steps` (`25–28`) and `guidance_scale` (`7.0–7.5`).
3. For latent walks, lock initial noise latents `(1, H//8, W//8, 16)` with a fixed seed and interpolate both `positive_embeddings` and `positive_pooled_embeddings` via `slerp` in `float32`.
4. On JAX, wrap low-level backbone loops in `@jax.jit` + `keras.StatelessScope(state_mapping=...)` for fast batch generation.
- **Where to use:** Creative ideation, visual prototyping, synthetic asset generation, and smooth animation morphing.
- **When NOT to use:** Tasks requiring guaranteed physical accuracy, exact typography/diagrams, or deterministic forensic fidelity.
- **Verification:** Verify `dtype='float16'` fits VRAM comfortably, time the 2nd `.generate()` call (post-compilation), and check that `slerp` handles near-collinear embeddings (`|dot| > 0.9995`) without `NaN` from `arccos`.

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Running `slerp` directly in `float16` without casting to `float32`—triggering precision loss or `NaN` near `arccos(1.0)`.
- [Anti-pattern] Resampling fresh random noise latents for each frame of a prompt interpolation—causing chaotic jumping frames instead of smooth style morphing.
- [Anti-pattern] Benchmarking `TextToImage.generate()` on call #1 only—mistaking one-time XLA/graph compilation overhead for per-image latency.

### Links
- [undefined] **undefined/undefined**: Completes Chapter 16's foundation-model arc by showing diffusion models alongside LLMs as self-supervised reconstruction foundation models in KerasHub.
- [undefined] **undefined/undefined**: Introduces `dtype='float16'` half-precision speedups that Chapter 18 systematizes into full mixed-precision, float8, and quantization workflows.

- **Search terms:** Stable Diffusion 3, stable_diffusion_3_medium, keras_hub TextToImage, float16 VRAM, num_steps 25 28, guidance_scale 7.0 7.5, latent space walking, slerp spherical linear interpolation, dot_threshold 0.9995, keras.StatelessScope jax.jit, ops.fori_loop, fixed noise latents seed=42, 4-way interpolation 8x8 grid, difusão latente, interpolação esférica

---

## All 12 Inspected Figures (Original Redraws)

### Figure 17.1 (p. 622, PDF 627) — Sampling New Images from a Learned Latent Vector Space
- **What it shows:** A latent point `z` sampled from a continuous latent image manifold flowing through a Decoder/Generator into a novel interpolated image.
- **How to read:** Follow left-to-right from the red sampled point inside the manifold -> vector `z` -> Decoder -> generated image.
- **Key insight:** Generative image models turn arbitrary points in a compact continuous vector space into unseen in-between images.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-01.svg

```text
[Latent Image Space (z)] -> [Vector z] -> [Decoder / Generator] -> [Novel Generated Image]
```

### Figure 17.2 (p. 622, PDF 627) — Language-Guided Text-to-Image Generation
- **What it shows:** Prompt `'Horse riding bike on the moon'` encoded by a Text Encoder into a shared text/image latent space and decoded into an image, noting the absence of a physical world model.
- **How to read:** Trace the prompt through Text Encoder -> shared latent point -> Image Decoder -> generated scene.
- **Key insight:** Text conditioning composes novel visual combinations smoothly, yet lacks physical understanding (pedaling, gravity, finger counts).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-02.svg

```text
Text Prompt -> [Text Encoder] -> [Shared Text/Image Latent] -> [Image Decoder] -> Generated Image
```

### Figure 17.3 (p. 624, PDF 629) — Classical Autoencoder vs. Variational Autoencoder (VAE)
- **What it shows:** Top: Classical autoencoder compressing `x -> fixed code z -> x'`. Bottom: VAE mapping `x -> (z_mean, z_log_var) -> stochastic Sampler(eps ~ N(0,1)) + KL regularization -> Decoder -> x'`.
- **How to read:** Compare the fixed amber bottleneck on top against the split `(z_mean, z_log_var)` + stochastic `Sampler` + KL regularization below.
- **Key insight:** Stochastic sampling around `(z_mean, z_log_var)` plus KL regularization forces the VAE latent space to be globally continuous and structured.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-03.svg

```text
AE:  x -> Encoder -> fixed z -> Decoder -> x'
VAE: x -> Encoder -> (z_mean, z_log_var) -> z = mean + exp(0.5*lv)*eps (+ KL) -> Decoder -> x'
```

### Figure 17.4 (p. 633, PDF 638) — Continuous 2D MNIST Latent Space Decoded by the VAE
- **What it shows:** Schematic map of the 30×30 (900-digit) grid sampled over `z[0], z[1] in [-1, 1]` showing smooth transitions (`9 -> 8 -> 3 -> 2 -> 6 -> 0`) beside the exact Encoder (`69,076` params) and Decoder (`65,089` params) summary.
- **How to read:** Move horizontally (`z[0]`) or vertically (`z[1]`) across the color-coded digit regions to see continuous morphing with zero dead holes.
- **Key insight:** Specific directions in a VAE latent space encode continuous semantic factors, enabling direct concept-vector editing.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-04.svg

```text
z[1]^ [9 9 8 8] -> [8 3 5 6] -> [2 6 0 0] -> z[0]  (smooth 30x30 manifold, 70k MNIST digits, 30 epochs)
```

### Figure 17.5 (p. 634, PDF 639) — Denoising Autoencoders, Super-Resolution & Forensic Warning
- **What it shows:** Noisy/low-res input flowing through a Denoising Autoencoder Super-Resolution model to a crisp output, highlighting Chollet's Blade Runner / moon-crater hallucination warning.
- **How to read:** Read left-to-right and note the right-hand warning explaining why crisp output is educated hallucination rather than true pixel recovery.
- **Key insight:** Super-resolution hallucinates plausible high-res priors—making it great for photography and generative diffusion, but invalid for forensics.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-05.svg

```text
[Noisy Low-Res] -> [Denoising Super-Res AE] -> [Crisp Output (Hallucinated Priors — NOT forensic!)]
```

### Figure 17.6 (p. 634, PDF 639) — Reverse Diffusion: Sculpting Pure Noise Into an Image
- **What it shows:** 5-stage timeline (`t = 1.0, 0.75, 0.50, 0.25, 0.0`) showing Noise Rate (`sin`) shrinking as Signal Rate (`cos`) grows from pure Gaussian noise to a crisp clean image.
- **How to read:** Compare the red (noise) and green (signal) bars inside each stage from left (`t=1.0`) to right (`t=0.0`).
- **Key insight:** Iteratively applying a single denoising network in a loop transforms pure white noise into high-fidelity imagery.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-06.svg

```text
[t=1.0 Pure Noise] -> [t=0.75] -> [t=0.50] -> [t=0.25] -> [t=0.0 Clean Image]
```

### Figure 17.7 (p. 637, PDF 642) — Oxford Flowers 102 Prep & Residual U-Net Noise-Mask Denoiser
- **What it shows:** Left: Oxford Flowers 102 preprocessing (`8,189` images, `crop_to_aspect_ratio=True`, `Normalization().adapt`). Right: Residual U-Net (`widths=[32,64,96,128]`, Swish ResBlocks, AvgPool down, Bilinear UpSample + skip concats, zero-init `Conv1x1` predicting `pred_noise_masks`).
- **How to read:** Trace `noisy_images + noise_rate` down the encoder, through the 128-channel bottleneck, and up the skip-connected decoder to `pred_noise_masks`.
- **Key insight:** Conditioning a zero-initialized residual U-Net on `noise_rates` lets one shared network denoise at every noise level `t in [0, 1]`.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-07.svg

```text
noisy_img + noise_rate -> Down(32,64,96) ==skips==> Up(96,64,32) -> Conv1x1(init=zeros) -> pred_noise_mask
                                  \-> Bottleneck(128) -/
```

### Figure 17.8 (p. 640, PDF 645) — Cosine Diffusion Schedule: Signal Rate vs. Noise Rate
- **What it shows:** Exact curves of `noise_rates = sin(theta)` (blue, `0.31 -> 0.9998`) and `signal_rates = cos(theta)` (amber, `0.95 -> 0.02`) across `t in [0, 1]`, paired with the variance-preserving law `noise² + signal² == 1`.
- **How to read:** Read left-to-right (`t=0` clean -> `t=1` pure noise) for forward noising, and right-to-left (`t=1 -> 0`) for reverse generation.
- **Key insight:** Mapping diffusion time to trigonometric angles keeps the combined noisy image variance constant across the entire schedule.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-08.svg

```text
1.0 | *signal(0.95)         /---noise(0.9998)
0.5 |              \       /
0.0 | noise(0.31)---\-----*signal(0.02)   (sin^2 + cos^2 == 1)
```

### Figure 17.9 (p. 646, PDF 651) — Oxford Flowers Diffusion Training & Polyak EMA Sampling Loop
- **What it shows:** 3-stage workflow: (1) MAE noise-mask training in `compute_loss()`, (2) `AdamW` + `InverseTimeDecay` + Polyak EMA (`use_ema=True`, every 100 batches), (3) 20-step 3×6 `VisualizationCallback` across 100 epochs (~90 min on T4).
- **How to read:** Follow left-to-right from training objective -> optimizer stability tricks -> visual quality monitoring.
- **Key insight:** Polyak exponential moving average of weights and per-epoch visual grids are essential practical ingredients for training crisp diffusion models.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-09.svg

```text
[1. MAE Noise Loss] -> [2. AdamW + InverseTimeDecay + Polyak EMA(100)] -> [3. 20-step 3x6 Visual Grid]
```

### Figure 17.10 (p. 649, PDF 654) — KerasHub Stable Diffusion 3 TextToImage End-to-End Pipeline
- **What it shows:** Batch prompt input (`'cat wearing a top hat, photorealistic'`) entering `StableDiffusion3TextToImage` (`float16`, auto-compiled, `num_steps=25`, `guidance_scale=7.5`) and returning `uint8` images.
- **How to read:** Trace the prompt left-to-right through the unified KerasHub `TextToImage` class to final PIL-ready `uint8` arrays.
- **Key insight:** KerasHub encapsulates tokenization, multi-encoder text conditioning, compiled latent diffusion, and VAE decoding behind a two-line API.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-10.svg

```text
Prompts -> [TextToImage('stable_diffusion_3_medium', float16, steps=25, cfg=7.5)] -> uint8 Images
```

### Figure 17.11 (p. 650, PDF 655) — Style Steering via Prompt Conditioning, `num_steps` & `guidance_scale`
- **What it shows:** Two trade-off sliders explaining Stable Diffusion 3's key generation controls: `num_steps` (`10` blurry -> `25–28` sweet spot -> `50+` diminishing returns) and `guidance_scale` (`1–3` loose/creative -> `7.0–7.5` balanced -> very high oversaturated).
- **How to read:** Use the green center dots as reliable starting defaults (`num_steps=25–28`, `guidance_scale=7.0–7.5`) when switching between photorealistic and illustrated styles.
- **Key insight:** Prompt phrasing selects style while `num_steps` and `guidance_scale` control compute budget and prompt adherence.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-11.svg

```text
num_steps: [10 fast/blurry] -- [25-28 sweet spot] -- [50+ slow] | guidance_scale: [1-3 loose] -- [7.0-7.5 balanced] -- [high rigid]
```

### Figure 17.12 (p. 661, PDF 666) — 4-Way SLERP Prompt Interpolation Across an 8×8 Latent Grid
- **What it shows:** Four corner prompts (seashell, porcelain teacup, white orchid, origami crane) interpolated via `slerp(1,2)`, `slerp(3,4)`, and `slerp(12,34)` into 64 images (`8×8`) using fixed `seed=42` latents `(1, H//8, W//8, 16)` and `@jax.jit` + `StatelessScope`.
- **How to read:** Follow the horizontal `slerp` edges (`1↔2`, `3↔4`) and vertical blend (`12↔34`) on the left, then read the right card explaining why `slerp` + fixed noise seeds preserve visual coherence.
- **Key insight:** Seamless multi-way spherical interpolation across unrelated objects demonstrates the continuous, interpolative structure of SD3's text-image manifold.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-17-12.svg

```text
[Seashell] <--slerp--> [Teacup]
     \       8x8       /
      +--slerp(12,34)--+
     /    (seed=42)    \
[Orchid]   <--slerp--> [Origami Crane]
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [UPDATES] CFG-Zero⋆ (Mar 2025) & Rectified-CFG++ (Oct 2025): Rectified Flow Transformers Replace U-Net Cosine DDIM and Fix Vanilla CFG Drift (2025-10-09)
- **Primary source:** https://arxiv.org/abs/2503.18886 (Weichen Fan, Amber Yijia Zheng, Raymond A. Yeh, Ziwei Liu (CFG-Zero⋆); Shreshth Saini, Shashank Gupta, Alan C. Bovik (Rectified-CFG++) · arXiv:2503.18886 (Mar 2025) & NeurIPS / arXiv:2510.07631 (Oct 2025))
- **What changed:** Chapter 17 teaches diffusion from scratch via a convolutional U-Net predicting noise masks under a cosine variance-preserving schedule (Secs. 17.2–17.6) and applies vanilla Classifier-Free Guidance (`guidance_scale=7.5`) on Stable Diffusion 3 (Sec. 17.7). By 2025, frontier visual generators (SD3/3.5, FLUX) standardized on **Rectified Flow / Flow Matching** with **Diffusion Transformers (DiT/MMDiT)** learning straight-line ODE velocity fields rather than curved Gaussian noise schedules—and 2025 papers (`CFG-Zero⋆` and `Rectified-CFG++`) showed that vanilla CFG causes off-manifold drift and oversaturation on flow models, introducing zero-init early-step scaling and predictor-corrector guidance for sharper, better-aligned images in fewer steps.
- **Relation to Ch. 5:** Updates Chapter 17's from-scratch U-Net + cosine-noise formulation and vanilla `guidance_scale` tuning with the modern Rectified Flow Transformer + geometry-aware guidance paradigm.
- **Engineering takeaway:** Keep Chollet's U-Net + cosine schedule to learn diffusion fundamentals, but adopt Flow Matching / DiT architectures and rectified guidance schemes when building or fine-tuning new production image/video generators.
