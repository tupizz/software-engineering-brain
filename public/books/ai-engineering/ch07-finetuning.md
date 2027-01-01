# AIE Chapter 7: Finetuning

- **Book:** AI Engineering: Building Applications with Foundation Models (Chip Huyen)
- **Edition:** 1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)
- **Pages:** pp. 307–362 (PDF 331–386)
- **URL:** https://software-engineering-brain.vercel.app/books/ai-engineering/ch07-finetuning
- **Verification:** 9.5/10 (2027-01-01) · Ledger 34/44 extracted

> **Plain-language summary:** Finetuning adapts a foundation model by updating some or all of its weights—complementing rather than replacing prompting and RAG. Because RAG solves information/freshness failures ('RAG is for facts') while finetuning solves behavioral/format/DSL failures ('finetuning is for form'), teams should start with systematic prompting and simple BM25 RAG before investing in finetuning data, ML expertise, and serving infrastructure. Full finetuning of large models hits brutal GPU memory bottlenecks (weights + activations + gradients + Adam optimizer states = 56 GB+ even for a 7B FP16 model before activations), driving two foundational solutions: reduced precision / quantization (BF16/FP16/INT8/NF4/BitNet b1.58, AMP, QAT) and Parameter-Efficient Finetuning (PEFT)—dominated >10x by LoRA (W' = W + (α/r)AB), which adds zero merged inference latency, enables 98.6%-smaller multi-LoRA serving, and combines with 4-bit NF4 + paged optimizers in QLoRA to finetune 65B models on one 48 GB GPU. Model merging (linear averaging, task arithmetic, SLERP, TIES/DARE pruning, layer stacking / MoE sparse upcycling / SOLAR depthwise scaling) unlocks multi-task models without catastrophic forgetting or GPUs.

## §7.1 · Finetuning Overview: Transfer Learning & the Four Post-Training Finetuning Families (pp. 307–311)

> **Plain idea:** Finetuning is weight-based transfer learning: instead of training a specialized model from millions of examples, you start from a pre-trained or post-trained foundation model and unlock or steer capabilities using hundreds to thousands of examples across four forms—continued pre-training, supervised/infilling finetuning, preference finetuning, and long-context finetuning.

**Transfer Learning & Sample Efficiency:** Introduced by **Bozinovski & Fulgosi (1976)**, **transfer learning** reuses knowledge from a data-abundant source task to accelerate a data-scarce target task—famously illustrated by **Google's multilingual translation system (Johnson et al., 2016)**, which achieved zero-shot Portuguese-to-Spanish translation by transferring Portuguese–English and English–Spanish knowledge. Transfer learning dramatically improves **sample efficiency**: legal QA from scratch might need millions of examples, whereas finetuning a strong base LLM may require only a few hundred. **InstructGPT (OpenAI, 2022)** frames finetuning as *unlocking capabilities the base model already possesses* that are hard to elicit via prompting alone. Distinguish **weight-based finetuning** from **feature-based transfer** (extracting fixed embedding vectors—such as ImageNet backbones for object detection/segmentation or an LLM backbone with a new classifier head—without updating base weights).

**Four Distinct Forms of Finetuning:** Because any training after pre-training counts as finetuning, four specialized forms exist: (1) **Self-supervised finetuning (Continued Pre-Training)** on cheap unlabeled domain text (e.g., raw legal corpora or Vietnamese books) before expensive annotated pairs; (2) **Supervised Finetuning (SFT / Instruction Finetuning)** on annotated `(instruction, response)` pairs (open-ended like summarization or close-ended like classification), including **infilling finetuning** (fill-in-the-blank for text editing/code debugging, feasible even on models pre-trained autoregressively); (3) **Preference Finetuning** via RL/DPO on comparative `(instruction, winning response, losing response)` triples; (4) **Long-Context Finetuning**, which modifies positional embeddings to handle longer sequences (harder to train and risks degrading shorter-sequence quality).

**Case Study — Code Llama Multi-Stage Pipeline (Rozière et al., 2024, Figure 7-1):** Starting from **Llama 2 Foundation models (7B, 13B, 34B)**, Meta ran **500B tokens** of code + infilling training (infilling on 7B & 13B), then branched into: (a) **Long-context finetuning (20B tokens)** extending max context from **4,096 → 16,384 tokens** to yield **Code Llama**, plus **5B tokens** of instruction SFT to produce **Code Llama-Instruct**; and (b) **100B tokens** of Python code training + **20B tokens** long-context finetuning to yield **Code Llama-Python**. Application developers usually finetune an *already post-trained* checkpoint—the closer the base model is to your target task, the less adaptation effort is needed.

### Principle: Start From the Most Task-Aligned Post-Trained Checkpoint and Match Finetuning Stage to the Gap
- **Rule:** Use continued pre-training only for massive missing domain/language vocabulary, SFT/infilling for instruction and format alignment, preference finetuning for nuanced human tone/safety, and avoid DIY long-context finetuning unless no native long-context base model exists.
- **Rationale:** Finetuning unlocks latent knowledge; starting from a closer post-trained model slashes data requirements and avoids architectural pitfalls like short-context degradation in positional-embedding surgery.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Traces transfer learning to Bozinovski & Fulgosi (1976) and Google's zero-shot PT->ES multilingual translation (Johnson et al., 2016), cites InstructGPT (2022) on unlocking capabilities, and contrasts weight finetuning with feature-based transfer (ImageNet) (pp. 308–309).
- Distinguishes continued pre-training (self-supervised), SFT (including infilling finetuning on autoregressive bases), preference finetuning, and long-context finetuning (positional embedding edits, short-sequence degradation risk) (pp. 309–310).
- Walks through Code Llama's exact token stages from Llama 2 (7B/13B/34B): 500B code+infilling, 100B Python, 20B long-context (4,096->16,384), and 5B instruction SFT (Figure 7-1, pp. 310–311).

**What we infer:**
- Choosing an instruction-tuned domain base (e.g., Code Llama-Instruct or Qwen-Coder) as the starting checkpoint compounds sample efficiency before you annotate a single custom example.

*The Code Llama stage selector below translates Rozière et al.'s pipeline (Figure 7-1) into a practical base-model & stage decision flow.*

### Worked Example (Created): Choosing the Right Base Checkpoint & Finetuning Stage (Code Llama Pattern)
- **Scenario:** A developer-tools team wants an autocomplete + code-review assistant supporting 16K-token files in a niche JVM language.
- **Implementation:** Start from an already long-context, instruction-tuned code model (avoiding DIY positional-embedding surgery), run continued pre-training on unlabeled internal JVM repos only if syntax fluency is missing, then apply infilling SFT + instruction SFT on curated code-review pairs.

```text
Base(16K Code-Instruct) -> [If missing language: Continued Pre-Training (unlabeled code)] -> Infilling SFT (fill-in-the-middle) -> Instruction SFT (review pairs) -> Eval (short + long context)
```

- **Outcome:** Cuts annotated dataset size from millions to a few thousand examples while avoiding short-sequence regressions from DIY context extension.

### How to Apply
1. Pick the closest post-trained checkpoint that already matches your domain and target context length.
2. Select the minimal stage: continued pre-training (unlabeled corpus) -> SFT/infilling -> preference FT.
3. Verify both target-task and short-sequence benchmarks after any long-context adaptation.
- **Where to use:** Specialized code assistants, infilling editors, non-English domain summarization, and narrow enterprise classifiers.
- **When NOT to use:** Do not run continued pre-training from scratch when a post-trained open-weight model already speaks your language and domain fluently. Do not attempt DIY long-context positional-embedding finetuning if you cannot re-evaluate short-sequence tasks for regression.
- **Verification:** Verify whether an existing post-trained checkpoint already matches your context window and domain before planning multi-stage training. When applying long-context finetuning, run side-by-side short-sequence regression benchmarks.

### Trade-Offs & Common Mistakes
- **Weight finetuning vs. feature-based transfer (frozen embeddings + head)?** Feature-based transfer is ultra-cheap and safe for pure classification/retrieval, whereas weight finetuning is necessary to steer open-ended generation, infilling, or multi-step instruction adherence.
- [Anti-pattern] Confusing feature-based transfer (frozen embeddings + downstream head) with weight finetuning.
- [Anti-pattern] Assuming autoregressive pre-trained models cannot be finetuned for fill-in-the-middle/infilling tasks.

### Links
- [extends] **deep-learning-python-3e/ch15-language-models-and-the-transformer**: Builds on DLWP3 Ch. 15's Transformer pre-training and positional encodings to explain post-training stages and long-context extension.

- **Search terms:** transfer learning Bozinovski Fulgosi 1976 Google multilingual translation Johnson 2016 sample efficiency InstructGPT feature-based transfer continued pre-training SFT infilling finetuning preference finetuning long-context finetuning Code Llama Figure 7-1 4096 16384

---

## §7.2 · When to Finetune vs. Prompting vs. RAG: Facts vs. Form & the 5-Step Adaptation Workflow (pp. 311–319)

> **Plain idea:** Finetuning is for form (behavior, tone, rare SQL dialects, custom DSLs, bias mitigation, distilling big models into tiny fast ones); RAG is for facts (private or up-to-date knowledge). Because general-purpose models rapidly overtake expensive custom models (GPT-4 crushed $1.3M–$2.6M BloombergGPT zero-shot) and finetuning can degrade off-task quality, always start with systematic prompting and simple BM25 RAG.

**Valid Reasons to Finetune:** (1) **Task-specific quality & uncommon formats/dialects** (rare SQL dialects, customer-specific queries, strict JSON/YAML, domain-specific languages / semantic parsing); (2) **Bias mitigation** (Wang & Russakovsky 2023; Garimella et al. 2022 showed finetuning BERT-like models on text by women reduced gender bias and text by African authors reduced racial bias); (3) **Distilling small fast models to beat giant models on one task**—**Grammarly** finetuned **Flan-T5** (Chung et al., 2022) on just **82,000 `(instruction, output)` pairs** and outperformed a GPT-3 editing variant while being **60x smaller**! (4) **Bypassing context-length example caps** (Figure 7-2): before prompt caching, baking few-shot examples into weights saved input tokens; with prompt caching (Ch. 9), cost savings shrank, yet prompts remain bounded by max context length while finetuning accepts unlimited examples.

**Reasons NOT to Finetune & the BloombergGPT Warning:** (1) **Off-task performance degradation** (sometimes loosely called *alignment tax*, Bai et al. 2020): finetuning an e-commerce model solely on `changing orders` can wreck `product recommendations` and `general feedback` (mitigate by multi-task training, separate models, or model merging). (2) **High ongoing TCO**: manual expert annotation, ML training talent (optimizers, LR, overfitting), inference hosting (Ch. 9), and base-model obsolescence (new frontier models may outpace your finetuned model faster than you maintain it). (3) **Unsystematic prompting disguised as 'we need finetuning'**: unclear instructions, unrepresentative examples, weak metrics—or engineers wanting to learn finetuning as a resume skill (fn. 3). (4) **Case Study — BloombergGPT vs. GPT-4 (Table 7-1):** In March 2023, Bloomberg trained a 50B finance LLM consuming **1.3M A100 GPU hours (~$1.3M–$2.6M compute alone, Wu et al. 2023)**. That exact month, **GPT-4-0314 (zero-shot)** beat BloombergGPT overwhelmingly (**FiQA weighted F1: `87.15` vs. `75.07`**; **ConvFinQA accuracy: `76.48` vs. `43.41`**, Li et al. 2023)—and open-weight mid-size models like Llama 3-70B-Instruct and Qwen2-72B-Instruct soon matched GPT-4.

**Finetuning vs. RAG — 'Finetuning is for Form, RAG is for Facts' (Table 7-2 & Figure 7-3):** Diagnose failure mode first! **Information-based failures** (private enterprise data or post-cutoff events like Taylor Swift's 11th studio album) demand **RAG**. In **Ovadia et al. (2024, Table 7-2)** on current-events QA, **Base + RAG crushed every finetuning variant—and even beat Finetuned + RAG** across all three 7B models (`Mistral-7B`: Base `0.481` → Base+RAG **`0.875`** vs. FT-par `0.588`, FT-par+RAG `0.830`; `Llama 2-7B`: `0.353` → **`0.585`** vs. FT-reg `0.219`, FT-reg+RAG `0.326`; `Orca 2-7B`: `0.456` → **`0.876`** vs. FT-par+RAG `0.826`). On MMLU, RAG beat finetuning on almost all categories; combining RAG + finetuning improved over RAG alone only **43% of the time** (and did NOT improve **57%** of the time). Conversely, **behavioral failures** (factually right but wrong engineering-spec detail, non-compiling HTML, rare DSL semantic parsing) call for **finetuning** (Llama 3.1 authors, Dubey et al. 2024: *'post-training should align the model to know what it knows rather than add knowledge'*). Low-quality finetuning data actually *worsens* hallucinations.

**Chip Huyen's 5-Step Adaptation Workflow (Figure 7-3, inspired by OpenAI 2023):** Define evaluation criteria & pipeline FIRST (Ch. 4), then iterate: **(1)** Systematic prompting & prompt versioning (Ch. 5); **(2)** Add **1 to 50** few-shot examples; **(3)** If failing on missing/stale facts, start with **simple term-based RAG (BM25)**; **(4a)** If information failures persist, upgrade to complex RAG (embeddings/hybrid — adds *inference* pipeline complexity); **(4b)** If behavioral/format/safety failures persist, finetune (adds *model development* complexity, keeps inference unchanged); **(5)** Combine RAG + finetuning only when evals prove joint gain.

### Principle: RAG Is for Facts, Finetuning Is for Form—Exhaust Prompting and BM25 First
- **Rule:** Diagnose whether failures are factual/freshness gaps (solve with BM25 -> hybrid RAG) or style/format/latency-distillation gaps (solve with finetuning), and never finetune until systematic prompt experiments + an evaluation pipeline exist.
- **Rationale:** Empirical evidence (BloombergGPT vs. GPT-4; Ovadia et al. 2024) proves finetuning is poor for injecting volatile facts, carries heavy maintenance cost, and can degrade unrepresented tasks by 4–40+ points.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Cites Grammarly Flan-T5 (60x smaller than GPT-3 editing variant with 82,000 examples, Chung et al. 2022), bias mitigation (Wang & Russakovsky 2023; Garimella et al. 2022), and prompt-caching impact on Figure 7-2 (pp. 312, 315–316).
- Presents BloombergGPT ($1.3M–$2.6M, 1.3M A100 hrs, Wu et al. 2023) vs. GPT-4-0314 in Table 7-1 (Li et al. 2023), and Ovadia et al. (2024) current-events QA in Table 7-2 plus MMLU 43% vs. 57% split (pp. 314–318).
- Formulates 'finetuning is for form, and RAG is for facts', cites Llama 3.1 post-training principle (Dubey et al. 2024), and lays out the 5-step adaptation workflow (Figure 7-3, pp. 317–319).

**What we infer:**
- Always include an explicit 'new frontier model outperforms our finetuned model by +X%' switchover threshold in the project's maintenance policy before starting finetuning.

*The failure-mode triage script below operationalizes Chip Huyen's 'RAG is for facts, finetuning is for form' decision framework (Figure 7-3).*

### Worked Example (Created): Triage Matrix: Prompting vs. BM25 RAG vs. Finetuning (Facts vs. Form)
- **Scenario:** An enterprise chatbot hallucinates current product pricing AND fails to output valid proprietary YAML schemas.
- **Implementation:** Fix both systematically via the 5-step flow: (1) tighten prompt + 10 few-shot YAML examples; (2) add BM25 RAG over live pricing tables (solving information failures first, just as Ovadia et al. proved Base+RAG jumps from 0.481 to 0.875 on Mistral-7B); (3) finetune ONLY if YAML parse failures persist after structured-output decoding and prompting.

```text
Step 1: Prompt + Eval Pipeline -> Step 2: 1-50 Few-Shot -> Step 3: BM25 RAG (Facts) -> Step 4a: Hybrid RAG | Step 4b: Finetune (Form/DSL) -> Step 5: Combine ONLY if Eval(FT+RAG) > Eval(Base+RAG)
```

- **Outcome:** Solves factual errors rapidly without training overhead and avoids the 57% MMLU trap where FT+RAG underperforms Base+RAG.

### How to Apply
1. Build an evaluation pipeline first and run disciplined, versioned prompt + 1–50 few-shot experiments.
2. Categorize remaining failures into information/freshness gaps vs. behavior/style/DSL gaps.
3. Solve information gaps with BM25 -> hybrid RAG; reserve finetuning for persistent form/format/distillation/bias gaps and verify off-task regression.
- **Where to use:** Architectural go/no-go reviews deciding between prompting, RAG, distillation (Grammarly Flan-T5 60x smaller), or custom domain finetuning.
- **When NOT to use:** Do not finetune to memorize frequently changing catalogs, news, or user-specific private records—use RAG. Do not finetune on a single narrow sub-task if the same model must continue answering other prompt categories unless you include representative data for all tasks.
- **Verification:** Audit error logs to classify % of failures as information-based vs. behavior/format-based before picking RAG vs. finetuning. Include regression tests for ALL existing tasks (not just the target task) whenever evaluating a finetuned checkpoint.

### Trade-Offs & Common Mistakes
- **Complex embedding RAG vs. Finetuning?** Embedding RAG adds online inference components and latency/vector-DB cost, whereas finetuning moves complexity into offline model development/maintenance while keeping inference topology unchanged.
- [Anti-pattern] Jumping to finetuning after sloppy, unversioned prompt trials without defining metrics.
- [Anti-pattern] Assuming 'RAG + Finetuned model' always beats 'RAG + Base model'—Ovadia et al. showed Base+RAG beat FT+RAG 57% of the time on MMLU and across all three models on current-events QA.

### Links
- [complements] **ai-engineering/rag-and-agents**: Directly pairs Chapter 6's BM25/hybrid RAG mechanics with Chapter 7's empirical evidence (Table 7-2) showing when RAG beats finetuning.

- **Search terms:** when to finetune RAG vs finetuning facts vs form Grammarly Flan-T5 60x 82000 bias mitigation BloombergGPT Table 7-1 GPT-4-0314 FiQA ConvFinQA Ovadia 2024 Table 7-2 MMLU 43% 57% alignment tax semantic parsing prompt caching Figure 7-2 Figure 7-3

---

## §7.3 · Memory Bottlenecks, Back-of-the-Napkin Memory Math, Floating-Point Formats & Quantization (pp. 319–332)

> **Plain idea:** Finetuning needs far more GPU memory than inference because backpropagation stores weights, activations, gradients, and Adam optimizer states for every trainable parameter. Calculating memory up front (Inference ≈ N×M×1.2; Training = weights + activations + gradients + optimizer states) reveals why precision reduction (FP32→BF16/FP16→INT8/INT4/BitNet b1.58), gradient checkpointing, and PEFT are indispensable.

**Backpropagation & Trainable vs. Frozen Parameters (Figure 7-4):** Inference runs only the **forward pass** (no parameter updates). Training adds the **backward pass**: (1) compute **loss** (prediction vs. ground truth); (2) compute **1 gradient** ($\partial L / \partial w$) per *trainable* parameter (frozen parameters need zero gradients!); (3) update trainable weights via an **optimizer**: **vanilla SGD = 0 states**, **Momentum = 1 state**, **Adam = 2 states** per trainable parameter (Adam dominates transformers). Thus every trainable parameter under Adam requires **3 extra values** (1 gradient + 2 optimizer states)!

**Exact Memory Math Formulas & Activation Checkpointing (Figure 7-5):** Let $N$ = parameter count and $M$ = bytes per parameter. **Inference memory:** weights = $N \times M$; assuming activations + KV cache add ~20% overhead (grows linearly with sequence length and batch size), $\text{Inference Memory} \approx N \times M \times 1.2$. Example: **13B model at 2 bytes (16-bit)** → $13\text{B} \times 2 = 26\text{ GB}$ weights, total $\approx 26 \times 1.2 = \mathbf{31.2\text{ GB}}$ (won't fit a 24 GB GPU!); **70B at 16-bit** = **140 GB** weights alone. **Training memory:** $\text{Training Memory} = \text{model weights} + \text{activations} + \text{gradients} + \text{optimizer states}$. Example (13B, Adam, 2 bytes/value): **Full FT (13B trainable)** → gradients + optimizer = $13\text{B} \times 3 \times 2 = \mathbf{78\text{ GB}}$; with **1B trainable** → $1\text{B} \times 3 \times 2 = \mathbf{6\text{ GB}}$! Worse, storing activations for gradients can **dwarf model weights**—**Korthikanti et al. (2022, Figure 7-5)** showed baseline per-GPU memory for Megatron 22B/175B/530B/1T hits **105–163 GB** (shattering the 80 GB A100 ceiling). **Gradient checkpointing (activation recomputation)** discards activations and recomputes them during backprop, slashing total memory to **55–59 GB** at the cost of extra training compute time.

**Floating-Point Formats: Range vs. Precision (Figure 7-6 & Table 7-3):** IEEE 754 floats allocate **1 sign bit** + **range (exponent) bits** + **precision (significand) bits**: **FP64** (8 bytes, default in NumPy/pandas, rare in DL), **FP32** (4 bytes: 1 sign + 8 range [`1e-38` to `3e+38`] + 23 precision), **FP16** (2 bytes: 1 sign + 5 range [`6e-8` to `65,504`] + 10 precision), **BF16** (2 bytes, Google TPU: 1 sign + 8 range [FP32 range!] + 7 precision), and **TF32** (19 bits [!] despite the name, NVIDIA GPU: 1 sign + 8 range + 10 precision). **Table 7-3** proves the critical FP16 vs. BF16 trade-off: `1234.56789` becomes `1235.0` in FP16 (`0.035%` error) vs. `1232.0` in BF16 (`0.208%` error), yet values `> 65,504` like `123456.789` overflow to **`INF` in FP16** while remaining finite (`123392.0`) in BF16! **Production pitfall:** always load a model in its intended native format—loading BF16-trained **Llama 2** (and later **Llama 3.1**) in FP16 caused severe silent quality degradation for countless teams.

**Quantization (Inference PTQ vs. Training QAT / Mixed Precision & BitNet b1.58, Table 7-4):** Strictly, *quantization* targets integers (INT8/INT4), though industry uses it for all precision reduction (including minifloats FP8/FP4, the IEEE 4-bit minimum). Decide **what** to quantize (**weights** are quantized far more commonly than activations because weight quantization has more stable accuracy impact; KV cache is covered in Ch. 9) and **when**: **Post-Training Quantization (PTQ)** dominates inference (e.g., `LLM.int8()` Dettmers et al. 2022, 4-bit QLoRA 2023, Apple's on-device 2-bit/4-bit mix averaging **3.5 bits/weight** 2024, NVIDIA Blackwell 4-bit float, PyTorch/HF/TFLite one-liners). Pushing the 1-bit limit (`BinaryConnect`, `Xnor-Net` [acquired by Apple for ~$200M], `BitNet`), Microsoft's **BitNet b1.58 (Ma et al., 2024, Table 7-4)** matches 16-bit Llama 2 up to 3.9B parameters (**3B Avg: `50.2` vs. `49.7`**; **3.9B Avg: `51.2`**). **Two Reasons Lower Precision Speeds Up Computation (p. 330):** (1) smaller memory footprint allows **larger batch sizes** (processing more inputs in parallel), and (2) **faster bit-level arithmetic** (adding two numbers bit by bit at $t$ ns/bit takes **`16t` ns** in 16-bit vs. **`32t` ns** in 32-bit, though format-conversion overhead can occasionally offset latency gains). For training, **Quantization-Aware Training (QAT)** simulates low precision during high-precision training to prevent PTQ drop (does NOT speed up training; e.g., **LLM-QAT** quantizes weights/activations to 4-bit while keeping embeddings in 16-bit). Direct low-precision training (e.g., **Character.AI 2024** training entirely in INT8 to remove train/serve precision mismatch) is harder because small rounding errors compound in backprop and loss updates—so **Automatic Mixed Precision (AMP)** keeps master weights/sensitive ops in FP32 while running forward/backward ops in BF16/FP16/FP8.

### Principle: Budget Memory Before Provisioning Hardware and Always Match the Model's Native Numerical Format
- **Rule:** Estimate inference VRAM as N*M*1.2 and training VRAM as Weights + Activations + Trainable*(1+OptimizerStates)*M; enable gradient checkpointing + AMP/BF16 (never loading BF16 checkpoints in FP16) before scaling up GPU count.
- **Rationale:** Unchecked activations and Adam states easily consume 4x–6x the weight footprint (causing CUDA OOM), while FP16 overflow (>65,504 -> INF) silently corrupts BF16-trained LLMs.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Explains forward/backward pass (Figure 7-4), SGD (0) / Momentum (1) / Adam (2) optimizer states, inference formula N*M*1.2 (13B FP16 = 31.2 GB; 70B = 140 GB weights), training memory math (13B Adam = 78 GB vs. 1B trainable = 6 GB), and Korthikanti et al. (2022) activation recomputation (Figure 7-5) (pp. 320–325).
- Details FP64/FP32/FP16/BF16/TF32 (19 bits!) bit layouts (Figure 7-6), exact conversion error table (Table 7-3), and Llama 2 / Llama 3.1 BF16-loaded-as-FP16 bug (pp. 325–328).
- Covers PTQ vs. QAT vs. mixed precision (AMP), LLM.int8(), Apple 3.5 bpw on-device, NVIDIA Blackwell 4-bit float, BitNet b1.58 vs. Llama 2 (Table 7-4), Character.AI INT8 training, and LLM-QAT (pp. 328–332).

**What we infer:**
- Because format conversion adds compute overhead, always benchmark real end-to-end latency after quantizing—fewer bits do not guarantee faster wall-clock time on hardware lacking native low-bit kernels.

*The VRAM calculator function below encodes Chip Huyen's exact inference (`N*M*1.2`) and Adam training memory formulas from pp. 322–325.*

### Worked Example (Created): Back-of-the-Napkin VRAM Calculator: 7B, 13B & 70B Inference vs. Full Finetuning
- **Scenario:** Verify whether a 13B BF16 model fits on a 24 GB GPU for inference or an 80 GB A100 for full Adam finetuning.
- **Implementation:** 13B weights in 16-bit (2 bytes) = 26 GB -> Inference = 26 * 1.2 = 31.2 GB (fails on 24 GB; needs INT8 = 15.6 GB or INT4 = 7.8 GB!). Full Adam training gradients + 2 states = 13B * 3 * 2 = 78 GB -> 26 + 78 = 104 GB BEFORE activations (fails on 80 GB A100; cutting trainable params to 1B drops states to 6 GB!).

```text
def vram_gb(params_b, trainable_b, bytes_per_val=2, opt_states=2):
    weights = params_b * bytes_per_val
    infer_total = weights * 1.2
    grad_opt = trainable_b * (1 + opt_states) * bytes_per_val
    return {'infer_gb': infer_total, 'train_no_act_gb': weights + grad_opt}
# vram_gb(13, 13) -> {'infer_gb': 31.2, 'train_no_act_gb': 104.0}
# vram_gb(7, 7)   -> {'infer_gb': 16.8, 'train_no_act_gb': 56.0}
```

- **Outcome:** Prevents CUDA OOM surprises before provisioning GPUs and quantifies the exact savings of quantization and PEFT.

### How to Apply
1. Compute weights (N*M), inference (~N*M*1.2), and training gradients+optimizer states (Trainable*(1+states)*M).
2. Check native model dtype (BF16 vs FP16) so large weights never overflow FP16 (>65,504 -> INF).
3. Enable gradient checkpointing (activation recomputation) + AMP/PTQ to fit within GPU VRAM limits.
- **Where to use:** GPU procurement, cloud instance sizing, debugging CUDA OOM errors, and evaluating PTQ/QAT/BitNet compression.
- **When NOT to use:** Do not load BF16-trained weights in FP16 on GPUs that support BF16; check weight magnitude bounds to avoid silent INF overflow. Do not expect QAT to shorten training time—QAT adds quantization simulation overhead during high-precision training to protect *inference* quality.
- **Verification:** Confirm model card dtype (`bfloat16` vs `float16`) matches your loader `torch_dtype` before benchmarking or finetuning. Check peak GPU VRAM with gradient checkpointing toggled on vs. off before allocating multi-GPU clusters.

### Trade-Offs & Common Mistakes
- **FP16 vs. BF16 vs. INT4 quantization?** FP16 offers finer precision (10 mantissa bits) but overflows past 65,504; BF16 preserves FP32's huge range (8 exponent bits) with slightly coarser precision (7 bits); INT4/NF4/BitNet b1.58 slashes VRAM 4x–10x at the cost of conversion overhead and tighter accuracy tolerances.
- [Anti-pattern] Sizing training GPUs from model weights alone (14 GB for 7B FP16) and forgetting 42 GB of Adam states/gradients plus activations.
- [Anti-pattern] Assuming TF32 is a 32-bit format (it is actually 19 bits: 1 sign + 8 range + 10 precision).

### Links
- [prerequisite] **ai-engineering/inference-optimization**: Directly prepares Chapter 9's KV-cache memory math, memory-bandwidth bottlenecks, and inference quantization.

- **Search terms:** memory bottlenecks backpropagation forward pass backward pass Figure 7-4 SGD Momentum Adam memory math N*M*1.2 31.2 GB 78 GB gradient checkpointing activation recomputation Korthikanti 2022 Figure 7-5 FP32 FP16 BF16 TF32 19 bits Figure 7-6 Table 7-3 INF Llama 2 quantization PTQ QAT AMP BitNet b1.58 Table 7-4 Character.AI INT8

---

## §7.4 · Parameter-Efficient Finetuning (PEFT): Adapters, Soft Prompts, LoRA, Multi-LoRA & QLoRA (pp. 332–347)

> **Plain idea:** Full finetuning requires 56 GB+ (plus activations) even for a 7B model, and partial finetuning needs ~25% of weights to catch up. PEFT slashes trainable parameters by orders of magnitude—led overwhelmingly by LoRA, which factors weight deltas into tiny trainable matrices A and B that merge back with zero inference latency, enable 98.6% smaller multi-tenant serving, and pair with 4-bit NF4 quantization in QLoRA to finetune 65B models on one 48 GB GPU.

**Full vs. Partial FT vs. PEFT Origins (Figures 7-7 & 7-8):** For a **7B FP16** model, weights = 14 GB + Adam gradients/states (`7B × 3 × 2`) = 42 GB → **56 GB** *before activations* (exceeding consumer 12–24 GB and even 48 GB GPUs; **CPU offloading** like DeepSpeed Rasley et al. 2020 helps hardware utilization). **Partial finetuning** (updating only final task-specific layers) is parameter-inefficient: **Houlsby et al. (2019, Figure 7-7)** showed BERT-Large needed **~25%** trainable parameters to match full FT on GLUE. Instead, Houlsby inserted **two bottleneck adapter modules** (down-project → nonlinearity → up-project + residual skip, **Figure 7-8**) into each frozen transformer block, coming within **0.4%** of full FT using only **3%** trainable parameters! Catch: extra sequential layers increase *inference latency*. PEFT methods are also **sample-efficient** (strong results with a few thousand examples vs. tens of thousands–millions for full FT).

**Two PEFT Buckets & Practitioner Adoption (Figures 7-9 & 7-10):** (1) **Adapter-based (additive) methods**: Houlsby adapters, **LoRA** (Hu et al., 2021), **BitFit** (Zaken et al., 2021), **IA3** (Liu et al., 2022 — mixed-task batching ideal for multi-task FT), **LongLoRA** (Chen et al., 2023 — context extension). (2) **Soft prompt-based methods (Figure 7-9)**: prepend continuous, non-human-readable, backprop-optimized virtual vectors alongside embedded hard prompts—**prefix-tuning** (Li & Liang 2021, prepends at *every* transformer layer), **P-Tuning** (Liu et al. 2021), **prompt tuning** (Lester et al. 2021, prepends at *input embedding only*). Chip Huyen's Oct 2024 audit of **1,000+ open `huggingface/peft` issues (Figure 7-10)** shows **LoRA dominates by >10x** (~720 issues vs. QLoRA ~68, prompt tuning ~33, P-Tuning ~29, prefix-tuning ~23).

**LoRA Mechanics, Intrinsic Dimension & Configuration (Figure 7-11 & Table 7-5):** LoRA replaces extra layers with **mergeable low-rank factorization** of weight matrix $W \in \mathbb{R}^{n \times m}$: construct $A \in \mathbb{R}^{n \times r}$ and $B \in \mathbb{R}^{r \times m}$, form $W_{AB} = AB$, and merge via $W' = W + \frac{\alpha}{r} W_{AB}$ (e.g., $9 \times 9$ = 81 params factored at $r=1$ into $9\times 1$ + $1\times 9$ = 18 params). Freeze $W$, train only $A$ & $B$. On **GPT-3 175B**, LoRA matched or beat full FT using just **~4.7M trainable params (0.0027% of full FT)**! **Why it works:** **Li et al. (2018), Aghajanyan et al. (2020), and Hu et al. (2021)** showed pre-training compresses a model's **intrinsic dimension** (larger pre-trained models actually have *lower* intrinsic dimensions, making them easier to adapt with few params/examples). Attempts at low-rank *pre-training* (`SqueezeNet` 50x fewer params, `ReLoRA` up to 1.3B, `GaLore` 1B–7B) haven't yet scaled to 100B+ because full-rank pre-training may be required first. **Matrix selection & rank (Table 7-5):** With an **18M trainable budget** on GPT-3 175B (96 layers, $d=12,288$: `12,288 × 2 × 2 × 4 × 96 = 18,874,368`), applying LoRA to **all 4 attention matrices** $(W_q, W_k, W_v, W_o)$ at **$r=2$** beat higher rank on fewer matrices (**WikiSQL `73.7`**, **MultiNLI `91.7`**); if limited to 2 matrices, choose **$W_q, W_v$** (`73.7` / `91.3`). Empirical reports (Databricks Sooriyarachchi 2023; Fomenko et al. 2024) show applying LoRA to **feedforward (MLP) layers** gives the largest additional boost. Small ranks **$r \in [4, 64]$** usually suffice (higher $r$ may overfit, though Raschka 2023 needed $r=256$ on his tasks; Fireworks caps $r=32$ for hardware memory). Typical scaling ratio **$\alpha : r$ lies between `1:8` and `8:1`** (larger $\alpha$ when $r$ is small).

**Multi-LoRA Serving & Quantized LoRA / QLoRA (Figure 7-12, Tables 7-6 & 7-7):** Serving option 1 **merges $A, B$ into $W'$ offline** (zero extra inference latency — best for 1 model). Option 2 **keeps $W, A, B$ separate** for **multi-LoRA serving (Figure 7-12)**: small inference latency overhead, but for **100 customers** on a `4096 × 4096` (`16.8M`) matrix with $r=8$ (`65,536` params/adapter), merged copies need **`1.68B` params** whereas 1 shared base + 100 adapters needs only **`23.3M` params (-98.6%)** with rapid adapter swapping (used by **Apple 2024** to run multiple quantized LoRA adapters on a 3B on-device iPhone base model; public adapters shared on Hugging Face / AdapterHub). **Why QLoRA matters (Table 7-6):** LoRA adapter weights are tiny (`6.55 MB` vs. `26 GB` weights for Llama 2-13B; `37.7 MB` vs. `350 GB` for GPT-3-175B), so shrinking LoRA rank saves almost no total VRAM—quantizing the **base model weights** does! **QLoRA (Dettmers et al., 2023)** stores frozen base weights in **4-bit NormalFloat (NF4)** (exploiting zero-centered Gaussian weight distributions), dequantizes to **BF16** for forward/backward compute, and uses **paged optimizers** (CPU↔GPU spill on OOM) to finetune a **65B model on a single 48 GB GPU**. Its **Guanaco 65B (41 GB, Elo `1022 ± 1`)** and **Guanaco 33B (21 GB, Elo `992 ± 1`)** beat **ChatGPT (`966 ± 1`)** and **Bard (`902 ± 1`)** under GPT-4 judging (**Table 7-7**). Catch: NF4 quant/dequant slows training speed (related works: `QA-LoRA`, `ModuLoRA`, `IR-QLoRA`).

### Principle: Default to LoRA Across All Attention + Feedforward Matrices Before Attempting Full Finetuning
- **Rule:** Start with LoRA (r=8..32 across Wq/Wk/Wv/Wo + FFN layers) or QLoRA (NF4 + paged optimizers) when VRAM-bound; merge weights offline for single-model serving (0 latency penalty) or keep separate adapters for multi-tenant serving.
- **Rationale:** Spreading the parameter budget across more matrices at lower rank beats concentrating high rank on one matrix (Table 7-5), and quantizing base weights (QLoRA) beats shrinking already-tiny LoRA adapters (Table 7-6).

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Computes 7B FP16 full FT = 56 GB before activations, cites DeepSpeed CPU offloading, Houlsby et al. (2019) partial FT (~25%) vs. adapters (within 0.4% using 3%, Figures 7-7 & 7-8), IA3, BitFit, LongLoRA, and soft prompt variants (Figure 7-9) + huggingface/peft issue audit (Figure 7-10) (pp. 332–338).
- Derives LoRA W' = W + (α/r)W_AB (Figure 7-11), GPT-3 4.7M (0.0027%), intrinsic dimension papers, Table 7-5 18M budget breakdown (96 × 12,288 × 2 × 2 × 4 = 18,874,368), Databricks FFN boost, r∈[4,64], Raschka r=256, α:r ∈ [1:8, 8:1] (pp. 338–343).
- Computes 100-customer multi-LoRA storage (1.68B -> 23.3M, Figure 7-12), Apple 3B on-device adapters, Table 7-6 adapter vs. base VRAM, and QLoRA NF4 + paged optimizers + Guanaco Elo ratings (Table 7-7) (pp. 343–347).

**What we infer:**
- Only upgrade from LoRA to full finetuning when you have thousands+ high-quality examples, multi-GPU budget, and evidence that LoRA capacity is saturating on your eval suite.

*The LoRA parameter-count and multi-LoRA storage example reproduces Hu et al.'s GPT-3 18M calculation (p. 342) and Chip Huyen's 100-customer multi-LoRA math (p. 344).*

### Worked Example (Created): Sizing LoRA Target Matrices, Multi-LoRA Serving (100 Tenants) & QLoRA on One 48 GB GPU
- **Scenario:** Serve 100 tenant-customized 13B–65B models while staying inside single-GPU finetuning budgets.
- **Implementation:** Spread LoRA budget across all 4 attention projections + FFN layers (Table 7-5 proved r=2 across 4 matrices beats r=8 on 1 matrix). Keep adapters separate for 100 tenants: 16.8M + 100*(4096*8*2) = 23.3M params vs. 1.68B merged (-98.6%). For 65B training on 48 GB, quantize base weights with QLoRA NF4 + paged optimizers (Guanaco 65B = 41 GB, Elo 1022 > ChatGPT 966).

```text
# Single 4096x4096 matrix, r=8, 100 customers:
merged_100 = 100 * (4096 * 4096)              # 1,677,721,600 (1.68B)
multi_lora = (4096*4096) + 100*(4096*8*2)     #    23,330,816 (23.3M, -98.6%!)
# GPT-3 175B (96 layers, d=12288), r=2 across Wq,Wk,Wv,Wo:
gpt3_lora  = 96 * 4 * (12288 * 2 * 2)         #    18,874,368 (~18.9M = 0.01%)
```

- **Outcome:** Cuts multi-tenant storage by 98.6% and fits 65B finetuning onto a single 48 GB GPU without sacrificing quality.

### How to Apply
1. Start with LoRA (r=8..32, α:r between 1:8 and 8:1) targeting Wq, Wk, Wv, Wo + FFN layers.
2. Add QLoRA (NF4 base weights + BF16 compute + paged optimizers) when VRAM—not adapter size—is the bottleneck.
3. Merge (A, B) into W' offline for single-model zero-latency serving, or keep separate for multi-LoRA tenant swapping.
- **Where to use:** Single-GPU customization, small datasets (hundreds–thousands of pairs), on-device feature adapters (Apple 3B), and multi-tenant SaaS LLMs.
- **When NOT to use:** Do not use QLoRA when you already have ample GPU VRAM and want maximum training throughput—NF4 quantize/dequantize adds wall-clock training overhead. Do not expect LoRA to always beat full finetuning when you have massive datasets (100K–millions of examples) and deep domain shifts.
- **Verification:** Verify whether LoRA adapters are merged before single-model production deployment to guarantee zero serving latency overhead. Confirm target modules include all attention projections plus FFN linear layers when hardware allows.

### Trade-Offs & Common Mistakes
- **Merged LoRA vs. Separate Multi-LoRA serving, and LoRA vs. QLoRA?** Merging gives 0 extra latency for 1 model; separate adapters save 98.6% storage across 100 tenants with slight latency overhead. QLoRA dramatically lowers VRAM (65B on 48 GB) at the expense of slower training from NF4 quant/dequant.
- [Anti-pattern] Trying to shrink LoRA rank from r=16 to r=2 solely to save VRAM—Table 7-6 shows LoRA weights are <0.03% of total VRAM; quantize the base weights instead.
- [Anti-pattern] Applying LoRA only to Wq with high rank instead of spreading the same parameter budget across Wq, Wk, Wv, Wo, and FFN matrices.

### Links
- [extends] **deep-learning-python-3e/ch15-language-models-and-the-transformer**: Applies low-rank matrix factorization directly to the multi-head attention and FFN projections introduced in DLWP3 Ch. 15.

- **Search terms:** PEFT full finetuning 56 GB CPU offloading DeepSpeed partial finetuning 25% Houlsby 2019 3% 0.4% Figure 7-7 Figure 7-8 BitFit IA3 LongLoRA soft prompts prefix-tuning P-Tuning prompt tuning Figure 7-9 huggingface peft Figure 7-10 LoRA Figure 7-11 intrinsic dimension ReLoRA GaLore Table 7-5 multi-LoRA Figure 7-12 23.3M Apple 3B QLoRA NF4 paged optimizers Table 7-6 Guanaco Elo Table 7-7

---

## §7.5 · Model Merging & Multi-Task Finetuning: Summing, SLERP, TIES/DARE, Layer Stacking & Concatenation (pp. 347–357)

> **Plain idea:** Model merging combines parameters of multiple models offline—often without GPUs—into a single checkpoint that delivers multi-task capability, on-device compactness, or federated aggregation at 1x inference cost (unlike ensembling's N× serving cost). Three core families exist: Summing (linear average, task arithmetic, SLERP, TIES/DARE pruning), Layer Stacking (frankenmerging, MoE sparse upcycling, SOLAR depthwise upscaling), and Concatenation.

**Why Merge? Multi-Task FT, On-Device, Federated Learning & Ensembling Contrast (Figure 7-13):** Multi-task finetuning via *simultaneous FT* needs more data/compute, while *sequential FT* triggers **catastrophic forgetting** (Kirkpatrick et al., 2016). Model merging enables **parallel task finetuning** followed by merging—avoiding sequential forgetting while fitting multiple tasks onto constrained edge hardware (phones, cars, smartwatches, warehouse robots) and powering **federated learning** (McMahan et al., 2016). Unlike **ensembling** (combining *outputs* of $N$ models via majority vote/meta-model at $N\times$ inference cost), **model merging** mixes *parameters* into 1 model at **1× inference cost** (Figure 7-13)—dominating the Hugging Face Open LLM Leaderboard. Three structural families exist (**Figure 7-14**): **Summing**, **Layer Stacking**, and **Concatenation** (which can be mixed across layers).

**Approach 1 — Summing (Linear Combination, Task Vectors, SLERP, TIES & DARE; Figures 7-15, 7-16, 7-17):** (a) **Linear combination**: $\text{Merge}(A,B) = \frac{w_A A + w_B B}{w_A + w_B}$ (Figure 7-15 exact averaging example for $w_A=w_B=1$; rescale first if parameter scales differ; **Model Soups** Wortsman et al. 2022 averages full weights with zero latency increase; works best on models sharing a base, though optimal transport / **Git Re-Basin** Ainsworth et al. 2022 can align disparate models). Subtracting the base model from a finetuned model yields a **task vector** (delta parameters, directly extractable from LoRA)—enabling **task arithmetic (Ilharco et al., 2022)**: *add* task vectors to combine skills or *subtract* a task vector to erase unwanted behaviors (biases, invasive facial recognition). (b) **SLERP (Spherical Linear Interpolation, Figure 7-16)**: treats two weight vectors as points on a sphere and picks an interpolation point along their shortest geodesic arc (factor `0.5` = exact midpoint; defined for 2 vectors only—apply sequentially `((A+B)+C)` for 3+). (c) **Pruning redundant deltas (Figure 7-17)**: **TIES-Merging** (*TrIm, Elect Sign, and merge*, Yadav et al. 2023) proved keeping just the **top 20%** of task-vector parameters (resetting the redundant 80% back to base weights) matches 100% performance while preventing cross-task sign interference! **DARE** (*Drop And REscale*, Yu et al. 2023) similarly prunes redundant deltas—becoming essential as the number of merged models grows (note: pruning here improves *merge quality*, not model sparsity/speed).

**Approach 2 — Layer Stacking / Frankenmerging / MoE Upcycling / Depthwise Upscaling (Figures 7-18 & 7-19):** Takes layers from one or more models and stacks them (**passthrough / frankenmerging**)—creating novel architectures/sizes that typically require **further finetuning** to heal layer seams. Landmark examples: (1) **Goliath-120B** (alpindale 2023) stacked 72 of 80 layers from each of two Llama 2-70B finetunes (Xwin & Euryale); (2) **Sparse Upcycling to MoE (Komatsuzaki et al., 2022, Figure 7-18)** copies Attention & LayerNorm weights from a dense checkpoint, replicates MLP into $E$ experts, inserts a fresh router, and continues training—outperforming MoEs trained from scratch (and Together AI's **Mixture-of-Agents**, Wang et al. 2024, combined 6 weaker open models to rival GPT-4o); (3) **Depthwise Upscaling — SOLAR 10.7B (Kim et al., 2023, Figure 7-19)** copies a 32-layer 7B model, drops/sums 16 seam layers (`32 × 2 - 16 = 48 layers`), and runs continued pre-training to fill a larger GPU (e.g., upgrading 40 GB → 80 GB) far cheaper than training from scratch.

**Approach 3 — Concatenation (Figure 7-20):** Concatenates parameters side by side so parameter count equals the sum of constituents (e.g., concatenating LoRA rank $r_1$ and $r_2$ produces rank $r_1 + r_2$). Generally **not recommended**: it saves zero memory vs. serving models separately and rarely justifies the parameter bloat.

### Principle: Prune Redundant Task Deltas (TIES/DARE) Before Summing Same-Base Models, and Heal Stacked Layers With Continued Training
- **Rule:** Prefer TIES/DARE or SLERP over naive averaging when merging 2+ same-base models or LoRA adapters; reserve layer stacking (MoE upcycling, depthwise scaling) for cases where you can budget healing finetuning; skip concatenation.
- **Rationale:** 80% of finetuning parameter updates are small noisy deltas that cause cross-task sign interference when summed naively, while stacked layers introduce distribution mismatches at seams.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Contrasts simultaneous FT, sequential FT (catastrophic forgetting, Kirkpatrick et al. 2016), federated learning (McMahan et al. 2016), on-device merging, and ensembling vs. merging (Figures 7-13 & 7-14) (pp. 347–350).
- Derives weighted linear combination (Figure 7-15), Model Soups, task arithmetic (Ilharco et al. 2022), Git Re-Basin, SLERP (Figure 7-16), and TIES/DARE top-20% pruning curve (Figure 7-17) (pp. 350–354).
- Details Goliath-120B, Sparse Upcycling MoE (Komatsuzaki et al. 2022, Figure 7-18), Together AI Mixture-of-Agents, SOLAR 10.7B depthwise scaling (Kim et al. 2023, Figure 7-19), and LoRA concatenation (Figure 7-20) (pp. 354–357).

**What we infer:**
- Because summing merges require no GPUs, sweep SLERP/TIES interpolation weights directly on your validation suite to locate the Pareto-optimal multi-task checkpoint cheaply.

*The merging recipe below operationalizes TIES-Merging and task arithmetic (Figures 7-15..7-17) for multi-task LoRA composition.*

### Worked Example (Created): Parallel Multi-Task Finetuning + TIES-Merging Without Catastrophic Forgetting
- **Scenario:** Combine three same-base adapters (SQL generation, support chat, JSON extraction) into one on-device model without running 3x ensemble calls or triggering sequential forgetting.
- **Implementation:** Finetune each task adapter independently in parallel on the shared base model -> extract task vectors (delta = FT - Base) -> prune bottom 80% tiny deltas per TIES (keeping top 20%, Figure 7-17) -> resolve sign conflicts and sum on CPU (no GPU needed) -> evaluate all 3 tasks + safety.

```text
TaskVector_i = W_ft_i - W_base
Pruned_i     = keep_top_k_percent(TaskVector_i, k=20)
W_merged     = W_base + elect_sign_and_average(Pruned_1, Pruned_2, Pruned_3)
```

- **Outcome:** Delivers 1x inference latency/memory with strong performance across all 3 skills and zero sequential catastrophic forgetting.

### How to Apply
1. Train separate same-base task checkpoints in parallel (avoiding sequential forgetting).
2. Use SLERP for 2 models or TIES/DARE (pruning redundant 80% deltas) for 3+ models on CPU.
3. Use layer stacking (MoE sparse upcycling / SOLAR depthwise scaling) only when you budget healing continued training.
- **Where to use:** Multi-task consolidation, edge/on-device deployment, federated learning, task subtraction (unlearning bias), and MoE/depthwise upscaling.
- **When NOT to use:** Do not concatenate LoRA adapters expecting memory savings—it sums all parameters. Do not ship a frankenmerged/layer-stacked model straight to production without healing finetuning and full evaluation.
- **Verification:** Evaluate the merged model on EVERY constituent task AND out-of-domain safety benchmarks to confirm no task regressed. Verify constituent checkpoints share the same base model before applying naive linear/SLERP/TIES merging.

### Trade-Offs & Common Mistakes
- **Ensembling vs. Summing Merge vs. Layer Stacking vs. Concatenation?** Ensembling costs N× inference; Summing (Linear/SLERP/TIES/DARE) gives 1× cost with no GPU needed; Layer Stacking unlocks larger MoE/SOLAR capacities but requires healing FT; Concatenation gives no memory savings.
- [Anti-pattern] Thinking TIES/DARE task-vector pruning makes the merged model sparse or faster at inference—it only zeroes out deltas (resetting weights to base values) to prevent interference.
- [Anti-pattern] Attempting naive linear averaging of models with mismatched parameter scales without rescaling first.

### Links
- [complements] **arch-hard-parts/ch01-what-happens-when-there-are-no-best-practices**: Mirrors SAHP Ch. 1's multi-dimensional trade-off analysis across latency, memory footprint, and training cost.

- **Search terms:** model merging multi-task finetuning catastrophic forgetting Kirkpatrick federated learning ensembling vs merging Figure 7-13 Figure 7-14 linear combination Model Soups Figure 7-15 task vectors task arithmetic Git Re-Basin SLERP Figure 7-16 TIES-Merging DARE top 20% Figure 7-17 layer stacking frankenmerging Goliath-120B Sparse Upcycling MoE Figure 7-18 Mixture-of-Agents SOLAR 10.7B depthwise scaling Figure 7-19 concatenation Figure 7-20

---

## §7.6 · Finetuning Tactics: Progression vs. Distillation Paths, Frameworks & Hyperparameter Tuning (pp. 357–362)

> **Plain idea:** Running finetuning is the easy part; discipline around staging experiments and diagnosing loss curves is what prevents wasted GPU hours. Follow OpenAI's Progression Path (cheapest model for code → mid model for data → best model for ceiling → full price/performance sweep) or Distillation Path, pick API vs. open framework (LLaMA-Factory, unsloth, Axolotl, PEFT, LitGPT, DeepSpeed), and tune four core knobs: learning rate, batch size/gradient accumulation, epochs, and prompt loss weight (default 10%).

**Two Practical Base-Model Development Paths (OpenAI Best Practices):** (1) **Progression Path:** Step 1: test training/checkpoint code on the **cheapest, fastest model** (avoiding Chip Huyen's college horror story of an 8-hour overnight run crashing because the checkpoint folder didn't exist!); Step 2: test **data quality** on a **middling model** (if training loss fails to drop with more data, fix the data); Step 3: push quality ceiling on the **best model**; Step 4: train across all candidate models to map the **price/performance Pareto frontier**. (2) **Distillation Path:** Step 1: finetune the **strongest affordable model** on a small seed dataset (strong bases need fewer examples); Step 2: use it to **generate more training data**; Step 3: train a **cheaper small model** on that expanded dataset.

**Method & Framework Selection:** Start with **LoRA** before full finetuning—especially with small datasets (a few hundred examples, where full FT may NOT outperform LoRA) or multi-model serving. **Finetuning APIs** (provider/cloud/third-party) are fastest to start but restrict base models and hyperparameters. **Open-source single-node frameworks**: **LLaMA-Factory, unsloth, Hugging Face PEFT, Axolotl, LitGPT** (plus base model GitHub repos for full FT; *Llama Police* maintains an up-to-date catalog). **Multi-node distributed training**: **DeepSpeed, PyTorch Distributed, ColossalAI**.

**Four Essential Hyperparameters & Loss-Curve Diagnostics:** (1) **Learning Rate (`1e-7` to `1e-3`)**: rule of thumb = **end-of-pre-training LR × `0.1` to `1.0`**. Diagnostics: *fluctuating/spiking loss* → LR too high; *flat/sluggish loss* → LR too low. Push LR as high as the loss stays stable, and use **learning rate schedules** (larger early, smaller late). (2) **Batch Size & Gradient Accumulation**: batches `< 8` cause unstable updates; larger batches stabilize gradients and speed throughput but demand more VRAM. When VRAM forces micro-batches, use **gradient accumulation** (accumulate gradients over $k$ micro-batches before updating weights; traced to Watcharapichat et al., 2016 *Ako*). (3) **Number of Epochs**: large datasets (millions) need only **1–2 epochs**; small datasets (thousands) may improve for **4–10 epochs**. Diagnostics: *both train & val loss still dropping* → add epochs/data; *train loss dropping while val loss rises* → **overfitting**, cut epochs! (4) **Prompt Loss Weight (default `10%`)**: controls how much prompt tokens vs. response tokens contribute to loss (`100%` = equal weight; `0%` = learn from responses only; **`10%` default** = learn slightly from prompts but mostly from responses, since users supply prompts at inference).

### Principle: De-Risk Code on Cheap Models, Data on Mid Models, and Diagnose Every Run via Train vs. Validation Loss Curves
- **Rule:** Run a 5-minute smoke test with checkpoint saving on the cheapest model first, enforce effective batch size >= 8 via gradient accumulation, default prompt loss weight to 10%, and stop epochs the moment validation loss diverges upward.
- **Rationale:** Smoke-testing code and data separately catches bugs and bad datasets before burning flagship GPU hours, while train/val loss dynamics diagnose LR instability and overfitting immediately.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Details OpenAI's Progression Path (4 steps, plus 8-hour nonexistent checkpoint folder anecdote) and Distillation Path (3 steps), API vs. open frameworks (LLaMA-Factory, unsloth, PEFT, Axolotl, LitGPT, Llama Police; DeepSpeed, PyTorch Distributed, ColossalAI) (pp. 357–359).
- Specifies LR range 1e-7..1e-3 (0.1–1x end-of-pretrain LR), LR schedules, batch size <8 instability + gradient accumulation (Ako, Watcharapichat et al. 2016), epochs (1–2 for millions vs. 4–10 for thousands), and prompt loss weight default 10% (pp. 359–361).

**What we infer:**
- Always log effective batch size (`micro_batch × grad_accum × num_gpus`) alongside LR when comparing runs across different hardware setups.

*The training smoke-test & loss diagnostic checklist below implements OpenAI's Progression Path and Chip Huyen's four hyperparameter rules (pp. 357–361).*

### Worked Example (Created): De-Risked Progression Run & Loss-Curve Hyperparameter Diagnostics
- **Scenario:** Finetuning a 7B model on 5,000 instruction pairs on a single 24 GB GPU where micro-batch=2 causes noisy loss spikes.
- **Implementation:** Run 10-step smoke test + checkpoint save on a 1B model -> set micro_batch=2 with gradient_accumulation_steps=8 (effective batch=16 >= 8) -> set LR = 0.2 * pretrain_end_LR (e.g. 2e-5) with cosine schedule, prompt_loss_weight=0.10, max 6 epochs with early stopping when validation loss rises.

```text
effective_batch = micro_batch(2) * grad_accum(8) * gpus(1)  # = 16 (>= 8)
# Loss diagnosis:
#   fluctuating loss         -> lower LR
#   flat/slow loss           -> raise LR
#   train down & val UP      -> overfitting -> reduce epochs
#   prompt_loss_weight = 0.10 (default: learn mostly from responses)
```

- **Outcome:** Prevents 8-hour checkpoint crashes, stabilizes small-GPU updates via gradient accumulation, and stops overfitting automatically.

### How to Apply
1. Follow Progression Path (cheapest model for code -> mid model for data -> best model for ceiling -> price/perf sweep) or Distillation Path.
2. Choose API (fast) vs. open framework (LLaMA-Factory/unsloth/Axolotl/PEFT/LitGPT; DeepSpeed/PyTorch Distributed/ColossalAI for multi-node).
3. Tune LR (1e-7..1e-3, schedules), effective batch >= 8 (gradient accumulation), epochs (1–2 large / 4–10 small), and prompt loss weight (10%).
- **Where to use:** Every supervised or LoRA finetuning experiment before committing multi-hour GPU runs.
- **When NOT to use:** Do not launch an overnight flagship 70B run before verifying end-to-end data loading, evaluation, and checkpoint saving on a tiny model. Do not set prompt loss weight to 100% on repetitive system prompts unless you explicitly want the model to memorize prompt phrasing.
- **Verification:** Verify checkpoint write permissions and resume-from-checkpoint on a 10-step smoke test before full training. Inspect both train and validation loss curves after every epoch to confirm smooth convergence without overfitting.

### Trade-Offs & Common Mistakes
- **Finetuning API vs. Self-Hosted Open-Source Framework?** Finetuning APIs minimize ops setup for quick prototypes but lock you into provider base models and limited knobs; open frameworks (Axolotl, unsloth, LLaMA-Factory, DeepSpeed) give full hyperparameter/adapter control at the cost of provisioning GPUs.
- [Anti-pattern] Training with effective batch size 2 or 4 on a constrained GPU without enabling gradient accumulation, producing noisy oscillating loss.
- [Anti-pattern] Running 10 epochs on a large dataset blindly without tracking validation loss divergence.

### Links
- [prerequisite] **ai-engineering/dataset-engineering**: Bridges Chapter 7's takeaway ('finetuning is easy; getting data is hard') straight into Chapter 8's dataset curation, synthesis, and processing.

- **Search terms:** finetuning tactics progression path distillation path finetuning API LLaMA-Factory unsloth PEFT Axolotl LitGPT Llama Police DeepSpeed PyTorch Distributed ColossalAI learning rate 1e-7 1e-3 LR schedule batch size 8 gradient accumulation Ako epochs 1-2 4-10 overfitting prompt loss weight 10%

---

## All 20 Inspected Figures (Original Redraws)

### Figure 7-1 (p. 311, PDF 335) — Code Llama Multi-Stage Finetuning Pipeline (Rozière et al., 2024)
- **What it shows:** Llama 2 (7B/13B/34B) branches through 500B code+infilling tokens, 100B Python tokens, 20B long-context extension (4K→16K), and 5B instruction SFT.
- **How to read:** Inspect Figure 7-1 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-1) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-1.svg

```text
Llama 2 (7B/13B/34B) -> Code+Infilling(500B) -> [Long-Ctx(20B)->Code Llama -> Instruct(5B)->CL-Instruct | Python(100B)->Long-Ctx(20B)->CL-Python]
```

### Figure 7-2 (p. 316, PDF 340) — Few-Shot Prompting vs. Finetuning on Examples
- **What it shows:** Finetuning bakes unlimited examples into weights for shorter prompts; prompt caching narrows cost difference but context length still caps prompt examples.
- **How to read:** Inspect Figure 7-2 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-2) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-2.svg

```text
[Figure 7-2 — see SVG /media/figures/ai-engineering/fig-7-2.svg]
```

### Figure 7-3 (p. 318, PDF 342) — Application Development Flows: Prompting, RAG & Finetuning
- **What it shows:** Start with prompting + examples, add simple BM25 retrieval, then branch to complex RAG (facts) or finetuning (form) and combine only if evals show gains.
- **How to read:** Inspect Figure 7-3 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-3) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-3.svg

```text
Prompt -> Add Examples (1-50) -> Simple RAG (BM25) -> [Complex RAG (Facts) | Finetune (Form)] -> RAG + Finetuned Model
```

### Figure 7-4 (p. 322, PDF 346) — Forward & Backward Pass of a Simple Neural Network
- **What it shows:** Inference runs only forward activations; training runs backpropagation storing one gradient plus 0–2 optimizer states per trainable parameter.
- **How to read:** Inspect Figure 7-4 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-4) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-4.svg

```text
[Figure 7-4 — see SVG /media/figures/ai-engineering/fig-7-4.svg]
```

### Figure 7-5 (p. 325, PDF 349) — Activation Memory Dwarfs Model Weight Memory (Korthikanti et al., 2022)
- **What it shows:** Baseline per-GPU memory for 22B–1T models reaches 105–163 GB (exceeding 80 GB A100); selective activation recomputation cuts it to 55–59 GB.
- **How to read:** Inspect Figure 7-5 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-5) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-5.svg

```text
[Figure 7-5 — see SVG /media/figures/ai-engineering/fig-7-5.svg]
```

### Figure 7-6 (p. 327, PDF 351) — Floating-Point Numerical Formats: FP32, FP16, BF16 & TF32
- **What it shows:** Comparison of sign, exponent (range), and significand (precision) bits—highlighting BF16's FP32-wide range and TF32's 19-bit layout.
- **How to read:** Inspect Figure 7-6 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-6) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-6.svg

```text
FP32: 1s+8e+23m | FP16: 1s+5e+10m (max 65504) | BF16: 1s+8e+7m (FP32 range) | TF32: 1s+8e+10m (19 bits)
```

### Figure 7-7 (p. 334, PDF 358) — Adapters vs. Partial Finetuning on GLUE (Houlsby et al., 2019)
- **What it shows:** Partial top-layer finetuning needs ~25% of parameters to match full FT, whereas adapters stay within 0.4% using only 3%.
- **How to read:** Inspect Figure 7-7 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-7) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-7.svg

```text
[Figure 7-7 — see SVG /media/figures/ai-engineering/fig-7-7.svg]
```

### Figure 7-8 (p. 335, PDF 359) — Houlsby Bottleneck Adapters Inside a Transformer Block
- **What it shows:** Two trainable bottleneck modules (down-project → nonlinearity → up-project + residual skip) inserted per frozen BERT transformer layer.
- **How to read:** Inspect Figure 7-8 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-8) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-8.svg

```text
[Figure 7-8 — see SVG /media/figures/ai-engineering/fig-7-8.svg]
```

### Figure 7-9 (p. 337, PDF 361) — Combining Hard Prompts and Trainable Soft Prompts
- **What it shows:** Continuous backprop-optimized soft prompt vectors are prepended to embedded discrete hard prompts before frozen transformer layers.
- **How to read:** Inspect Figure 7-9 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-9) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-9.svg

```text
[Figure 7-9 — see SVG /media/figures/ai-engineering/fig-7-9.svg]
```

### Figure 7-10 (p. 338, PDF 362) — PEFT Popularity Proxy: huggingface/peft Open GitHub Issues (Oct 2024)
- **What it shows:** Across 1,000+ issues, LoRA (~720) dominates QLoRA (~68), prompt tuning (~33), P-Tuning (~29), and prefix-tuning (~23) by over 10x.
- **How to read:** Inspect Figure 7-10 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-10) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-10.svg

```text
[Figure 7-10 — see SVG /media/figures/ai-engineering/fig-7-10.svg]
```

### Figure 7-11 (p. 339, PDF 363) — LoRA Low-Rank Adaptation: W' = W + (α/r)AB
- **What it shows:** Keep full-rank W frozen; update only low-rank A (n×r) and B (r×m), then merge into W' for zero inference latency penalty.
- **How to read:** Inspect Figure 7-11 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-11) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-11.svg

```text
W_frozen (n x m) + (alpha/r) * [A (n x r) * B (r x m)] -> W' (n x m, 0 extra latency when merged)
```

### Figure 7-12 (p. 344, PDF 368) — Multi-LoRA Serving With Shared Base Matrix W
- **What it shows:** Keeping adapters (A_i, B_i) separate cuts 100-customer storage from 1.68B to 23.3M parameters (-98.6%) with rapid task switching.
- **How to read:** Inspect Figure 7-12 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-12) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-12.svg

```text
1 Shared Base W (16.8M) + 100 LoRA Adapters (65.5K each) = 23.3M params vs. 1.68B merged (-98.6%)
```

### Figure 7-13 (p. 349, PDF 373) — Ensembling vs. Model Merging
- **What it shows:** Ensembling runs all constituent models per request and combines outputs (3x cost); merging combines weights offline into one 1x-cost checkpoint.
- **How to read:** Inspect Figure 7-13 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-13) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-13.svg

```text
[Figure 7-13 — see SVG /media/figures/ai-engineering/fig-7-13.svg]
```

### Figure 7-14 (p. 350, PDF 374) — Three Model Merging Approaches: Summing, Layer Stacking & Concatenation
- **What it shows:** Summing preserves model size without GPUs; layer stacking grows depth (needs healing FT); concatenation grows width with no memory savings.
- **How to read:** Inspect Figure 7-14 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-14) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-14.svg

```text
[Figure 7-14 — see SVG /media/figures/ai-engineering/fig-7-14.svg]
```

### Figure 7-15 (p. 351, PDF 375) — Linear Combination: Element-Wise Parameter Averaging
- **What it shows:** Exact numerical example averaging two layers with wA = wB = 1 (foundation of Model Soups, federated averaging, and task arithmetic).
- **How to read:** Inspect Figure 7-15 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-15) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-15.svg

```text
[Figure 7-15 — see SVG /media/figures/ai-engineering/fig-7-15.svg]
```

### Figure 7-16 (p. 353, PDF 377) — Spherical Linear Interpolation (SLERP)
- **What it shows:** Interpolates two parameter vectors t1 and t2 along their shortest spherical geodesic arc; interpolation factor 0.5 selects midpoint m.
- **How to read:** Inspect Figure 7-16 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-16) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-16.svg

```text
[Figure 7-16 — see SVG /media/figures/ai-engineering/fig-7-16.svg]
```

### Figure 7-17 (p. 353, PDF 377) — TIES-Merging: Keeping Top-K% Task Vector Parameters (Yadav et al., 2023)
- **What it shows:** Keeping only the top 20% of finetuning deltas matches 100% performance while eliminating cross-task interference during merging.
- **How to read:** Inspect Figure 7-17 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-17) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-17.svg

```text
[Figure 7-17 — see SVG /media/figures/ai-engineering/fig-7-17.svg]
```

### Figure 7-18 (p. 355, PDF 379) — Sparse Upcycling: Dense Checkpoint to Mixture-of-Experts (Komatsuzaki et al., 2022)
- **What it shows:** Copy Attention and LayerNorm from a dense model, replicate MLP into E experts, attach a fresh router, and continue training.
- **How to read:** Inspect Figure 7-18 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-18) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-18.svg

```text
Dense Block (LN->Attn->LN->MLP) -> Copy LN/Attn + Duplicate MLP x E + Fresh Router -> Upcycled MoE Block
```

### Figure 7-19 (p. 356, PDF 380) — Depthwise Scaling: 32-Layer 7B to 48-Layer SOLAR 10.7B (Kim et al., 2023)
- **What it shows:** Duplicate a 32-layer checkpoint, drop/merge 16 seam layers (32×2 − 16 = 48), and heal with continued pre-training.
- **How to read:** Inspect Figure 7-19 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-19) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-19.svg

```text
32L 7B -> Copy -> Drop/Merge 16 seam layers -> Stack 24 + 24 = 48L -> Continued Pre-Training -> SOLAR 10.7B
```

### Figure 7-20 (p. 356, PDF 380) — LoRA Adapter Merging via Concatenation (Rank r1 + r2)
- **What it shows:** Concatenating two LoRA adapters creates a rank r1 + r2 adapter whose total parameter count equals the sum of both adapters.
- **How to read:** Inspect Figure 7-20 left-to-right (or top-to-bottom for stacked charts/layers) following color-coded arrows and numeric annotations.
- **Key insight:** Visual anchor from Chapter 7 (Figure 7-20) preserving every exact label, formula, and empirical number from Chip Huyen's original chart.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-7-20.svg

```text
[Figure 7-20 — see SVG /media/figures/ai-engineering/fig-7-20.svg]
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [UPDATES] Hugging Face TRL v1.21.0 (Dec 2026): First-Class GRPO/RLVR Trainers, vLLM-Backed Rollout Generation & Memory-Efficient LoRA/QLoRA Integration (2026-12-29)
- **Primary source:** https://github.com/huggingface/trl/releases/tag/v1.21.0 (Hugging Face TRL Maintainers · Hugging Face TRL Official GitHub Release v1.21.0)
- **What changed:** Through 2025–2026 (up to TRL v1.21.0 in Dec 2026), Hugging Face TRL standardized post-training by integrating `GRPOTrainer`, `DPOTrainer`, `SFTTrainer`, vLLM-accelerated online rollout generation, and native PEFT/QLoRA adapters—making verifiable-reward RL finetuning accessible on modest multi-GPU clusters rather than frontier-lab-only infrastructure.
- **Relation to Ch. 5:** Updates Chapters 7 and 8: preserves Chapter 7's memory math, LoRA/QLoRA rank trade-offs, and RAG-before-finetuning decision tree, while expanding accessible PEFT post-training beyond SFT and DPO to include online GRPO with programmatic reward functions (unit tests, SQL verifiers, format checkers).
- **Engineering takeaway:** When a verifiable programmatic oracle exists (JSON schema, SQL execution, unit tests) and prompting/RAG saturate, combine QLoRA/LoRA with GRPO in TRL before investing in expensive human-labeled preference datasets.
