# Reference Chapters for `finetuning-lora-vs-rag`

## Ch. 7: Finetuning

- **Book:** AI Engineering: Building Applications with Foundation Models (AIE)
- **Part:** II · Context, Adaptation & Data
- **Pages:** pp. 307–362 (PDF pp. 331–386)
- **Focus:** PEFT, LoRA & Model Merging
- **URL:** https://software-engineering-brain.vercel.app/books/ai-engineering#finetuning

> **Core idea:** Use RAG for dynamic facts and finetuning for form, style, specialized behavior, bias mitigation, or distilling large models into fast small models—overcoming foundation-model VRAM bottlenecks through exact memory math, mixed precision/quantization, Parameter-Efficient Finetuning (LoRA/QLoRA), and multi-task model merging (SLERP/TIES/DARE).

### Section-by-Section Map

- **7.1 · Finetuning Overview & When to Finetune vs. RAG:** Positions finetuning as transfer learning across continued pre-training (self-supervised on domain text), infilling finetuning, supervised finetuning (SFT), preference finetuning, and long-context finetuning (illustrated by Code Llama). Establishes the golden decision rule—'Finetuning is for form; RAG is for facts'—backed by Ovadia et al. (2024) showing RAG beats finetuning on current-events QA and BloombergGPT vs. zero-shot GPT-4. Maps the adaptation workflow: Prompt → Few-shot → Simple RAG (BM25) → Complex RAG (information failures) or Finetuning (behavior/format/latency/distillation needs) → RAG + Finetuned model.
  - Finetuning shines for custom/uncommon output formats (DSLs, strict schemas), brand style, bias mitigation, and distilling a giant model into a fast small model (e.g., Grammarly's 60× smaller Flan-T5 beating GPT-3).
  - Do not finetune to inject frequently changing facts—use RAG instead, and beware of finetuning degrading performance on non-target tasks.
  - Never jump to finetuning before exhausting systematic prompting and eval pipelines; prompt experiments build the exact eval rubrics and data needed for finetuning.
- **7.2 · Memory Bottlenecks, Memory Math, Numerical Formats & Quantization:** Explains why training consumes dramatically more VRAM than inference: inference needs Weights + KV/Activations (~1.2 × N × M, e.g., ~31.2 GB for 13B FP16), whereas training requires Weights + Activations (often larger than weights; mitigated via gradient checkpointing) + Gradients (1 per trainable param) + Optimizer States (Adam adds 2 values per trainable param → 3× trainable params, so full 16-bit Adam finetuning of 7B requires 14 + 42 = 56 GB before activations). Compares FP32, FP16, BF16 (same 8-bit exponent range as FP32—preventing Llama 2 FP16 overflow bugs), TF32, INT8, INT4, and BitNet b1.58, contrasting Post-Training Quantization (PTQ), Quantization-Aware Training (QAT), and mixed-precision training.
  - Back-of-the-napkin memory rules: Inference ≈ 1.2 × N × bytes_per_param; Training = Weights + Activations + (1 + optimizer_states) × trainable_params × bytes (Adam = 3× trainable params).
  - Always load a model in its native precision family—loading a BF16-trained model like Llama 2 in FP16 causes overflow to INF and severe quality collapse.
  - Post-Training Quantization (PTQ) to 8-bit or 4-bit cuts inference VRAM by 2×–4× cheaply; QAT and mixed precision preserve training stability.
- **7.3 · PEFT: Adapters, Soft Prompts, LoRA & QLoRA:** Traces Parameter-Efficient Finetuning from partial layer freezing (inefficient, needing ~25% params) and Houlsby serial adapters (3% params but added inference latency) to Soft Prompting (Prefix/P-Tuning/Prompt Tuning) and the dominant method, LoRA (Low-Rank Adaptation). Details LoRA's W' = W + (α/r)AB factorization, intrinsic low dimensionality of pre-trained LLMs, target matrix placement (all attention + MLP matrices beat single-matrix high rank), compact ranks (r=4–64), zero-latency merged serving vs. multi-LoRA serving (1 base W + 100 tiny adapters: 23.3M vs. 1.68B params, powering Apple's on-device adapters), and QLoRA (NF4 4-bit base weights + BF16 compute + paged optimizers fitting 65B finetuning on a single 48 GB GPU).
  - LoRA adds zero inference latency when merged into W, and enables ultra-cheap multi-tenant / multi-task serving when adapters are kept separate and hot-swapped over one shared base model.
  - Applying LoRA at lower rank across more weight matrices (all Q/K/V/O + MLP layers) generally outperforms high rank on a single matrix.
  - QLoRA slashes base-weight VRAM 4× via NF4 quantization + paged optimizers, trading slightly longer training time (dequantization overhead) for single-GPU accessibility.
- **7.4 · Model Merging, Multi-Task Finetuning & Practical Finetuning Tactics:** Contrasts ensembling (higher inference cost) with Model Merging (combining weights into one model—solving catastrophic forgetting in sequential multi-task training and enabling on-device/federated deployments). Covers three merging families: Summing (linear/weighted averaging, task vectors & task arithmetic, SLERP spherical interpolation, plus TIES and DARE pruning top ~20% task-vector deltas to eliminate parameter interference), Layer Stacking / Frankenmerging (Goliath-120B, sparse MoE upcycling, SOLAR 10.7B depthwise upscaling), and Concatenation. Concludes with practical finetuning tactics: Progression vs. Distillation paths, API vs. OSS frameworks (Axolotl, Unsloth, LLaMA-Factory, PEFT, DeepSpeed), and core hyperparameters (learning rate 1e-7 to 1e-3, batch size >=8 with gradient accumulation, epochs vs. train/val loss overfitting, and prompt loss weight ≈ 10%).
  - Train task-specific adapters in parallel and merge them (using TIES/DARE pruning + SLERP/linear averaging) to prevent catastrophic forgetting without sequential multi-task training.
  - Follow the Progression Path (smoke-test code on cheapest model → validate data on mid-tier → push frontier → map cost/quality) or Distillation Path (finetune frontier on small data → synthesize data → finetune cheap student).
  - Watch validation loss vs. training loss to stop overfitting, use gradient accumulation when VRAM forces tiny micro-batches, and keep prompt loss weight low (~10%) so the model learns mainly from responses.

### Theoretical Foundation

Finetuning rests on a striking empirical property of pre-trained foundation models: despite containing billions of parameters, well-pre-trained LLMs exhibit very low intrinsic dimensionality for downstream task adaptation. Pre-training acts as a universal compression engine, meaning a tiny low-rank weight update ΔW = (α/r)AB modifying <0.1% of parameters—trained on a few hundred to a few thousand clean demonstrations—can reliably steer output style, domain dialect, or structured-output compliance.

The true engineering barrier in finetuning is VRAM arithmetic rather than training code. Full finetuning with Adam stores weights, gradients, two optimizer moments per parameter, and large intermediate activations—exploding memory by 4× to 10×+ over inference. Reducing trainable parameter count (LoRA) collapses gradient and optimizer memory, reducing base-weight precision (QLoRA NF4) collapses static weight memory, and recomputing activations (gradient checkpointing) trades modest extra FLOPs for massive VRAM savings.

Strategically, however, finetuning is an architectural commitment with ongoing maintenance debt: every new frontier base-model release can obsolete a stale finetuned checkpoint, and narrow finetuning risks alignment tax or regressions on adjacent tasks. Therefore, disciplined teams separate knowledge storage (RAG) from behavioral adaptation (LoRA/distillation) and use parallel task-vector merging to scale multi-task capabilities cleanly.

### Principles & Heuristics

- **Finetuning Is for Form; RAG Is for Facts:** Diagnose failure modes before adapting: fix missing or stale knowledge with RAG, and reserve finetuning for format/syntax compliance, domain style, bias correction, or distilling cost/latency into smaller models. *(RAG updates knowledge instantaneously without retraining and empirically outperforms finetuning on factual/current-event QA, whereas finetuning excels at internalizing complex behavioral rules.)*
- **Compute Memory Budgets Before Provisioning GPUs:** Run explicit memory math for weights, activations, gradients, and optimizer states—and match the model's native numerical format (BF16 vs. FP16)—before launching any training or serving job. *(Eliminates CUDA OOM surprises, prevents silent FP16 overflow bugs on BF16 models, and reveals immediately whether LoRA, QLoRA, or gradient checkpointing is required.)*
- **Default to LoRA / QLoRA Before Full Finetuning:** Start with LoRA/QLoRA across attention and MLP matrices (r = 8–32) and only escalate to full finetuning when you have tens of thousands of high-quality examples and multi-GPU budget. *(LoRA is orders of magnitude more memory- and sample-efficient, adds zero latency when merged, and supports modular multi-tenant adapter serving and task-vector merging.)*

### Inspected Diagrams & Visual Models

#### Figure 7-3 (p. 342) — Application Development Flows: Prompting, RAG, and Finetuning

- **What it shows:** A 2×2 evolution quadrant over time: starting at Prompt Engineering (Prompt -> Add examples), branching up into RAG / Context Optimization (Add simple retrieval -> Add complex retrieval) or right into Finetuning / Behavior Optimization (Finetune), and converging in the upper-right quadrant (RAG with finetuned model).
- **Key insight:** RAG and finetuning are orthogonal, complementary axes—context optimization vs. behavior optimization—that teams traverse incrementally based on observed failure modes rather than mutually exclusive religions.

```text
  ^ Context Optimization (RAG)          |  RAG + Finetuned Model
  |                                     |  (Peak Quality)
  |   [Add complex retrieval] ----------+-------> [RAG + FT]
  |             ^                       |             ^
  |             |                       |             |
  |   [Add simple retrieval] -----------+-----> [Finetune]
  |             ^                       |
  |             |                       |  Behavior Optimization
  |      [Add examples]                 |  (Finetuning)
  |         ^                           |
  |     [Prompt]                        |
  +-------------------------------------+------------------------->
        Prompt Engineering
```

#### Figure 7-6 (p. 351) — Numerical Formats: Sign, Range (Exponent), and Precision (Mantissa)

- **What it shows:** Bit-layout comparison of four floating-point formats: FP32 (1 sign + 8 range bits [1e-38 to 3e+38] + 23 precision bits), FP16 (1 sign + 5 range bits [6e-8 to 65504] + 10 precision bits), BF16 (1 sign + 8 range bits + 7 precision bits), and TF32 (1 sign + 8 range bits + 10 precision bits = 19 bits total).
- **Key insight:** BF16 keeps FP32's full 8-bit dynamic range in half the memory (16 bits), preventing gradient/activation overflow (>65,504 → INF) that frequently breaks FP16 training and BF16-trained model inference.

```text
Format | Sign | Range (Exp) | Precision (Mantissa) | Total | Max Range
-------+------+-------------+----------------------+-------+-----------
FP32   |  1   |   8 bits    |       23 bits        | 32 b  | ~3.4e+38
FP16   |  1   |   5 bits    |       10 bits        | 16 b  | 65,504 (!)
BF16   |  1   |   8 bits    |        7 bits        | 16 b  | ~3.4e+38
TF32   |  1   |   8 bits    |       10 bits        | 19 b  | ~3.4e+38
```

#### Figure 7-11 (p. 363) — LoRA Low-Rank Matrix Decomposition

- **What it shows:** Illustrates replacing weight matrix W (R^{n×m}, frozen) with W' = W + (α/r) * W_AB where W_AB = A (R^{n×r}) × B (R^{r×m}). During finetuning only the tiny low-rank matrices A and B are updated while W remains frozen; at inference W_AB can either be merged directly into W (zero extra latency) or kept separate for multi-LoRA serving.
- **Key insight:** Because r << min(n, m) (e.g., r=8 vs. n=m=4096), trainable parameters shrink by >250× (65K vs. 16.8M), collapsing gradient and Adam optimizer VRAM while preserving zero-latency merged deployment.

```text
Previous Layer ---------> [  W' (n x m)  ] ---------> Next Layer
                                 ^
                                 | (sum: W + (alpha/r) * W_AB)
                  [ W_AB ] ------+------ [ Frozen W ]
                   (n x m)                 (n x m)
                      ^
                      | (matrix multiply)
         [ A (n x r) ] x [ B (r x m) ]   <-- ONLY A & B are trained (r << n,m)
```

#### Figure 7-14 (p. 374) — Three Main Approaches to Model Merging

- **What it shows:** Visual comparison of combining two models (blue blocks and yellow blocks): (1) Summing (element-wise linear/SLERP/TIES/DARE blend producing purple combined layers of identical size), (2) Layer Stacking (interleaving/passthrough layers to build a deeper model, e.g., SOLAR/Goliath/MoE upcycling), and (3) Concatenation (widening matrices side-by-side, increasing parameter count/rank r1+r2).
- **Key insight:** Summing (especially with TIES/DARE delta pruning) merges multi-task skills at zero extra inference memory, whereas layer stacking creates upscaled or MoE architectures that typically need light post-merge finetuning.

```text
1. SUMMING (Linear / SLERP / TIES / DARE — same footprint, zero extra VRAM):
   [Blue Layers] + [Yellow Layers] ===> [Purple Blended Layers]

2. LAYER STACKING (Frankenmerge / Upscaling — deeper model, needs post-FT):
   [Blue L1..Lk] + [Yellow L1..Lk] ===> [Blue L1 | Yellow L2 | Blue L3 | ...]

3. CONCATENATION (Widened matrices — rank r1 + r2, higher footprint):
   [Blue r1] + [Yellow r2]         ===> [Blue r1 | Yellow r2]
```

### Worked Practical Examples

#### Memory Sizing Calculator for Full Finetuning vs. LoRA vs. QLoRA

- **Scenario:** An ML team wants to adapt a 13B-parameter open model on a single 24 GB or 48 GB GPU and needs to know whether Full Finetuning, LoRA, or QLoRA fits before provisioning cloud hardware.
- **Implementation:** Compute static model weights + trainable gradient/optimizer states (Adam = 3 values per trainable param) + activation overhead factor across Full FT (BF16), LoRA (BF16 base, 1% trainable), and QLoRA (NF4 4-bit base, 1% trainable in BF16).

```text
def estimate_vram_gb(params_b: float, weight_bytes: float, trainable_frac: float,
                     opt_states_per_param: int = 2, grad_bytes: float = 2.0,
                     act_overhead_gb: float = 4.0) -> dict:
    weights_gb = params_b * weight_bytes
    trainable_b = params_b * trainable_frac
    # 1 gradient + opt_states (Adam=2 -> total 3 tensors per trainable param)
    train_state_gb = trainable_b * (1 + opt_states_per_param) * grad_bytes
    total_gb = weights_gb + train_state_gb + act_overhead_gb
    return {'weights': round(weights_gb, 1), 'grad+opt': round(train_state_gb, 1), 'est_total_gb': round(total_gb, 1)}

# 13B Model Comparison:
# Full FT (BF16): weights=26.0 GB, grad+opt=78.0 GB -> ~108+ GB (needs 2x 80GB A100/H100)
# LoRA (BF16, 1%): weights=26.0 GB, grad+opt=0.8 GB -> ~30.8 GB (fits 1x 48GB GPU)
# QLoRA (NF4, 1%): weights=6.5 GB,  grad+opt=0.8 GB -> ~11.3 GB (fits 1x 24GB consumer GPU!)
```

- **Outcome:** Demonstrates immediately why Full FT of 13B blows past 100 GB while QLoRA drops total memory under 12 GB—saving thousands in GPU hours and avoiding blind OOM debugging.

### How to Apply

1. Exhaust prompting, few-shot examples, and RAG first; confirm via eval error analysis that remaining failures are behavioral (form, style, custom DSL, latency/cost distillation) rather than missing facts.
2. Compute inference and training VRAM requirements upfront and choose the base model's native numerical precision (typically BF16 for modern LLMs).
3. Follow the Progression or Distillation path: smoke-test your finetuning pipeline on a tiny/cheap model first, then validate that loss drops smoothly on clean data before scaling.
4. Start with LoRA/QLoRA targeting all attention and MLP linear layers (r=8–32), gradient accumulation to keep effective batch size >=8, prompt loss weight ≈ 10%, and early stopping on validation loss.
5. Evaluate the finetuned model on BOTH target tasks and general regression slices; if serving multiple tenants or skills, use Multi-LoRA serving or merge parallel task vectors with TIES/DARE + SLERP.

- **Where to use:** Strict custom format/DSL compliance, brand tone adherence, distilling expensive frontier prompts into fast/cheap 7B–14B models, bias reduction, and multi-tenant personalized adapters.
- **When to avoid:** Avoid finetuning to memorize rapidly changing business facts (use RAG), when you lack clean evaluated data, or when prompt caching + a strong off-the-shelf model already satisfies quality, latency, and cost SLOs.
- **Verification check:** Finetuned checkpoint beats both the prompted base model and RAG baseline on the private eval suite without regressing >2% on general/adjacent task slices, and VRAM/latency fit target serving hardware.

### Engineering Trade-Offs

- **Full Finetuning vs. LoRA vs. QLoRA?** Full finetuning yields the highest ceiling when you have massive clean datasets (10K–1M+ samples) and multi-GPU clusters, but risks overfitting and catastrophic forgetting on small data. LoRA reaches near-full-FT quality with 100×–1000× fewer trainable parameters and supports multi-adapter serving. QLoRA adds 4-bit base quantization to fit 65B models on one 48 GB GPU at the cost of slower training due to dequantization.
- **Model Merging vs. Model Ensembling?** Ensembling combines outputs from N distinct models at runtime—strong accuracy boost, works across completely different architectures, but multiplies inference cost and latency by N×. Model merging blends weights offline into one model with 1× inference cost, though it works best across models sharing the same base checkpoint.

### Comparison of Finetuning Methods

| Method | Trainable Params | VRAM Footprint | Inference Latency Impact | Best Use Case |
| --- | --- | --- | --- | --- |
| Full Finetuning | 100% | Very High (4×+ weights + activations) | None (same architecture) | Large datasets (10K+), major domain/behavior shift, multi-GPU |
| Partial Finetuning (top layers) | ~10%–25% | Medium–High | None | Largely superseded by LoRA due to poor parameter efficiency |
| Serial Adapters (Houlsby) | ~1%–3% | Low–Medium | Adds latency (extra forward layers) | Historical PEFT baseline; replaced by mergeable LoRA |
| LoRA (Low-Rank Adaptation) | ~0.01%–1% | Low (base weights in 16-bit + tiny A,B) | Zero if merged; slight overhead in multi-LoRA | Default PEFT for task adaptation, multi-tenant serving & merging |
| QLoRA (4-bit NF4 + LoRA) | ~0.01%–1% | Ultra-Low (65B on single 48 GB GPU) | Zero if merged (or low if quantized serving) | Budget/single-GPU finetuning of large 13B–70B open models |
| Soft Prompts (Prefix / Prompt Tuning) | <0.01% (virtual tokens) | Very Low | Consumes context tokens | Ultra-light task steering without touching model weight layers |

### Anti-Patterns & AI-Era Traps

- Finetuning a model to fix missing or up-to-date company knowledge instead of fixing RAG retrieval (leading to higher cost and worse factual accuracy).
- Loading a BF16-trained model (e.g., Llama 2/3) in FP16, silently overflowing large activations to INF and blaming the dataset or architecture.
- Evaluating a finetuned model only on the new target task while ignoring regressions on other production intents (catastrophic forgetting / alignment tax).
- LLM-Coding Trap: launching an overnight full-finetuning run generated by an AI script without smoke-testing checkpoint saving on a tiny model first or checking chat-template alignment.

### Big-Picture Connections

- **legacy-code** (Sprout/Wrap vs. Invasive Rewrite): LoRA adapters behave like non-invasive Wrappers/Seams on frozen base weights—allowing reversible, isolated specialization without corrupting the underlying foundation model.
- **fundamentos-arq** (Modularity & Component Reuse): Multi-LoRA serving applies architectural modularity to weights: one shared base model serves dozens of specialized customer or feature adapters with minimal memory duplication.

