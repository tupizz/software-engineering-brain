# AIE Chapter 2: Understanding Foundation Models

- **Book:** AI Engineering: Building Applications with Foundation Models (Chip Huyen)
- **Edition:** 1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)
- **Pages:** pp. 49–112 (PDF 73–136)
- **URL:** https://software-engineering-brain.vercel.app/books/ai-engineering/ch02-understanding-foundation-models
- **Verification:** 9.5/10 (2027-01-01) · Ledger 39/54 extracted

> **Plain-language summary:** Four upstream design pillars govern every downstream foundation-model behavior: (1) Training Data (English/web skew causes multilingual accuracy drops and up to 10× token inflation, while scarce domains require specialized models), (2) Architecture & Scale (Transformer attention splits inference into parallel Prefill and sequential Decode; Chinchilla balances parameters N and tokens D ≈ 20N under data and electricity ceilings), (3) Post-Training (~2% of compute via SFT + RLHF/DPO turns a completion 'Shoggoth' into a helpful assistant), and (4) Sampling (temperature, top-k/top-p/min-p, test-time compute, and constrained outputs—the most underrated engineering lever—directly explain and control non-determinism and hallucinations).

## §2.1 · Training Data Composition, Multilingual Inequality, Token Inflation, and Domain-Specific Models (pp. 49–57)

> **Plain idea:** A foundation model can only reflect what was in its training corpus—mostly messy English web scrapes like Common Crawl and C4. This creates steep accuracy drops, safety gaps, and up to 10× higher latency/cost for under-represented languages, and leaves scarce scientific or private domains needing dedicated models.

Because curating trillion-token datasets is prohibitively expensive, foundation-model labs follow a 'use what we have, not what we want' approach anchored on Common Crawl (2–3 billion web pages/month in 2022–2023) and Google's cleaned subset C4 (Colossal Clean Crawled Corpus). Both contain clickbait, misinformation, bias, and low-trustworthiness sites (Washington Post audit of top 1,000 domains vs. NewsGuard), and heuristics like OpenAI's GPT-2 filter (Reddit links with >=3 upvotes) only partially mitigate noise. Crucially, more noisy data is not always better: Gunasekar et al. (2023) trained a 1.3B-parameter coding model on just 7B tokens of high-quality code that outperformed much larger general models.

English dominates Common Crawl at 45.88%—nearly 8× the second-most common language, Russian (5.97%; Lai et al., 2023, Table 2-1 lists all 12 languages >=1%, including Portuguese at 1.1505%). By contrast, low-resource languages with huge speaker populations suffer massive under-representation (Table 2-2: World-population-to-Common-Crawl ratio is 0.40 for English, vs. 231.56 for Punjabi, 115.26 for Swahili, 105.38 for Urdu, 65.57 Kannada, 64.89 Telugu, 61.51 Gujarati, 58.10 Marathi, and 36.56 Bengali). Downstream effects are severe: (1) Accuracy—on 3-shot MMLU (14,000 problems across 57 subjects, Figure 2-1), GPT-4 scores 85.5% in English vs. 62.0% in Telugu, 66.7% in Marathi, and 71.4% in Punjabi; on 6 Project Euler math problems (Yennie Jun, Figure 2-2), GPT-4 solves >3× more in English than Armenian/Farsi and scores 0/6 in Burmese and Amharic. (2) Safety—in April 2023, NewsGuard found ChatGPT-3.5 refused 6/7 misinformation prompts in English but generated false claims 7/7 times in both simplified and traditional Chinese. (3) Latency & Cost—on the 52-language MASSIVE benchmark (1M short texts), GPT-4's median length is 7 tokens in English vs. 32 in Hindi and 72 in Burmese, making Burmese ~10× slower and ~10× more expensive per API query. Translating queries to English and back loses cultural/relational nuance (e.g., Vietnamese pronouns) and still requires accurate source understanding, motivating dedicated non-English models (ChatGLM, YAYI, Llama-Chinese, CroissantLLM, PhoGPT, Jais).

Domain coverage is equally skewed: Washington Post's 2023 C4 audit (Figure 2-3) shows Business & Industrial (16.0%), Technology (15.0%), News & Media (13.0%), and Arts & Entertainment (11.0%) dominate, down to Law & Government (4.0%)—and crucially only reveals what is present, hiding missing domains. Why are there far fewer domain-distribution analyses for vision datasets than for text datasets? As Chip Huyen explains (p. 56 & fn. 4), images are much harder to categorize automatically: for text you can use **domain keywords as heuristics**, whereas **there are no obvious heuristics for images**, so most vision-dataset analyses only report low-level properties such as **image sizes, resolutions, or video lengths**. Consequently, for vision models, benchmark disparities reveal coverage gaps (Table 2-3: CLIP vs. Open CLIP ViT-B/32 shows 79.3% vs. 59.4% on Stanford Cars and 17.8% vs. 14.8% on Country211). Private or specialized scientific modalities—protein/DNA/RNA sequences, X-rays, fMRI scans, architectural sketches, factory plans—are virtually absent from public web scrapes, driving domain-specific models such as DeepMind's AlphaFold (~100,000 known protein sequences/3D structures), NVIDIA BioNeMo (biomolecular drug discovery), and Google Med-PaLM2 (medical QA).

### Principle: Audit Training-Data Coverage Before Assuming General-Purpose Capability
- **Rule:** Benchmark accuracy, safety refusals, and real tokenizer expansion in your exact target languages and domain modalities before selecting a general-purpose foundation model.
- **Rationale:** Web-crawled pre-training skew silently degrades low-resource languages (up to 10× token cost and safety regressions) and misses proprietary scientific or industrial data.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Cites Common Crawl (2–3B pages/month), C4, Washington Post/NewsGuard trustworthiness audit, GPT-2 Reddit >=3 upvotes filter, and Gunasekar et al. (2023) 1.3B model trained on 7B high-quality coding tokens (pp. 50–51).
- Presents Common Crawl language tables (Table 2-1 top 12 >=1%; Table 2-2 under-represented ratios from Punjabi 231.56 to English 0.40), GPT-4 MMLU language bars (Figure 2-1), Project Euler math pass rates (Figure 2-2), NewsGuard Chinese vs. English misinformation (7/7 vs. 1/7), and MASSIVE token length medians (EN 7, HI 32, MY 72 → 10× cost/latency) (pp. 51–55).
- Shows C4 11-domain distribution (Figure 2-3), CLIP vs. Open CLIP across 8 datasets (Table 2-3), and cites AlphaFold (~100k proteins), NVIDIA BioNeMo, and Google Med-PaLM2 (pp. 56–57).

**What we infer:**
- Even for Portuguese (1.15% of Common Crawl vs. 45.88% English), teams should explicitly evaluate PT-BR safety guardrails, reasoning benchmarks, and token fertility rather than assuming English performance transfers 1:1.
- When evaluating regional or specialized models (like PhoGPT, Jais, or Med-PaLM2), weigh both domain quality and lower token-fertility overhead.

*The multilingual tokenizer & safety audit below is an original created example applying Chip Huyen's MASSIVE and NewsGuard findings to a global product launch.*

### Worked Example (Created): Pre-Launch Multilingual Token-Inflation & Safety Audit
- **Scenario:** A fintech assistant validated in English is expanding to Brazil (PT-BR), India (Hindi), and Myanmar (Burmese).
- **Implementation:** Run a 200-query test slice per language measuring (1) median token multiplier vs. English, (2) accuracy on financial math, and (3) refusal rate on adversarial compliance prompts.

```text
Audit Matrix (vs. English = 1.0x baseline):
- PT-BR:   ~1.25x tokens | check financial compliance refusals in PT-BR
- Hindi:   ~4.5x tokens (MASSIVE: 32 vs 7) -> adjust max_tokens & unit-cost budget
- Burmese: ~10x tokens  (MASSIVE: 72 vs 7) -> 0/6 Euler math risk -> evaluate regional/finetuned model
```

- **Outcome:** Prevents 4–10× unit-cost blowups and uncovers non-English safety regressions before external launch.

### How to Apply
1. Measure exact tokenizer inflation (tokens per query) in every supported language.
2. Run domain accuracy and safety refusal tests natively in each target language—never rely on English-only benchmarks.
3. When target data is scarce on the public web (medical scans, molecular data, proprietary CAD), evaluate domain-specific models or finetuning rather than prompting a generic model.
- **Where to use:** Internationalization of LLM apps, model selection for regulated verticals, and unit-economics forecasting.
- **When NOT to use:** Do not build a costly language-specific model from scratch if a frontier multilingual model already hits your accuracy, safety, and token-cost thresholds.
- **Verification:** Evaluation reports break down quality, safety refusal rate, and token cost separately per target language and domain.

### Trade-Offs & Common Mistakes
- **Translate-to-English-and-back vs. native multilingual or regional model?** Translating to English taps stronger English reasoning at low setup cost, but introduces extra latency, fails when the translator struggles on low-resource languages, and strips cultural/relational semantics (like Vietnamese pronouns).
- [Anti-pattern] Assuming English safety alignment automatically holds in Chinese or other non-English languages (disproved by NewsGuard's 6/7 vs. 0/7 refusal gap).
- [Anti-pattern] Assuming all languages cost roughly the same per user message on token-billed APIs.

### Links
- [prerequisite] **ai-engineering/dataset-engineering**: Chapter 8 expands this training-data foundation into hands-on quality criteria, coverage balancing, deduplication, and synthetic data curation.
- [complements] **deep-learning-python-3e/ch14-text-classification**: Complements DLWP3's subword tokenization mechanics by quantifying their real-world multilingual cost and accuracy disparities.

- **Search terms:** Common Crawl C4 NewsGuard Gunasekar 7B tokens multilingual low-resource Punjabi Telugu Burmese Hindi MASSIVE 10x token inflation Project Euler MMLU Chinese misinformation CLIP Open CLIP AlphaFold BioNeMo Med-PaLM2 vision dataset domain distribution heuristics keywords image sizes resolutions video lengths fn 4

---

## §2.2 · Transformer Internals (Attention, Prefill vs. Decode, Weight Matrices) & Post-Transformer Alternatives (RWKV, Mamba, Jamba) (pp. 58–67)

> **Plain idea:** Transformers displaced RNN seq2seq models by letting every output token attend directly to any prior token and processing all input tokens in parallel (Prefill), though output generation remains sequential one token at a time (Decode). Because KV storage scales with context length, linear-time State Space Models like Mamba and hybrids like Jamba are emerging to tackle ultra-long sequences.

Before Vaswani et al. (2017), seq2seq (2014; adopted by Google Translate/GNMT in 2016 with Bahdanau et al. attention) used RNN encoders and decoders (Figure 2-4). Vanilla seq2seq suffered two core bottlenecks (plus RNN vanishing/exploding gradients): (1) compressing the whole input into a single final hidden state (like answering book questions from a 1-page summary), and (2) strictly sequential input and output token processing. Transformers dispense with RNNs completely, splitting inference into two distinct phases: Prefill (processing all input tokens in parallel to build K and V vectors for the first output token) and Decode (generating one output token sequentially at a time)—the exact dichotomy that drives Chapter 9's inference optimization.

At the heart of the transformer is multi-headed scaled dot-product attention (Figure 2-5): Query Q (current decoder state seeking info), Key K (index of each prior input/generated token), and Value V (learned content of each prior token) are projected via learned matrices K = xW_K, V = xW_V, Q = xW_Q, yielding Attention(Q, K, V) = softmax(Q K^T / sqrt(d)) V. For example, in Llama 2-7B (hidden dim d_model = 4,096; batch tensor shape N × T × 4,096), W_Q, W_K, W_V, and output projection W_O are each 4,096 × 4,096, and 32 attention heads split vectors into 32 × 128 dimensions (4,096 / 32 = 128). Storing K and V for every prior token is why extending transformer context lengths strains GPU memory. Each transformer block pairs an Attention module (4 matrices: Q, K, V, O) with an MLP module (two feedforward linear layers FF1: d_model × d_ff and FF2: d_ff × d_model separated by a fast simple activation like ReLU(x) = max(0, x) in GPT-2 or GELU in GPT-3). Surrounding the N transformer blocks are an Embedding + Positional Embedding module (V × d_model and C × d_model) before, and an Output/Unembedding layer (model head, d_model × V) after (Figure 2-6). Table 2-4 documents exact Llama 2 (7B/13B/70B: 32K vocab, 4K ctx) and Llama 3 (7B/70B/405B: 128K vocab, 128K ctx, up to 126 blocks and d_model = 16,384, d_ff = 53,248) dimensions—noting that longer context enlarges runtime KV memory footprint without changing parameter count.

Transformers have been remarkably sticky since 2017 (vs. seq2seq 2014–2018 and GANs 2014–2019), reinforced by years of TPU/GPU optimization and Ilya Sutskever's observation that gradient descent lets existing networks simulate many candidate programs. Still, quadratic attention cost drives alternatives: RWKV (Peng et al., 2023) parallelizes RNN training with theoretically unbounded context (though unbounded length ≠ strong long-context recall); State Space Models (SSMs, Gu et al. 2021a) evolved through S4 (2021b) → H3 (Fu et al., 2022, attention-like token recall) → Mamba (Gu & Dao, 2023, linear-time inference scaling O(L) vs. quadratic O(L²), Mamba-3B matching 2× larger transformers up to 1M-token sequences) → Jamba (Lieber et al., 2024, Figure 2-7: hybrid 8-layer blocks interleaving 7 Mamba/Mamba-MoE layers with 1 Transformer attention layer, 52B total / 12B active MoE parameters fitting on a single 80 GB GPU with 256K context).

### Principle: Read Architecture Specs Through Prefill, Decode, and KV-Cache Physics
- **Rule:** Evaluate model architectures by how their attention/SSM layers, hidden dimensions, and KV cache scale with your prompt length and output length—not just parameter count.
- **Rationale:** Long contexts inflate KV memory without adding weights, sequential decode limits output speed, and hybrid SSM-transformer architectures (like Jamba) trade exact quadratic attention for linear-time long-context efficiency.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Contrasts seq2seq RNN bottlenecks (single final hidden state, sequential input, vanishing/exploding gradients) against Transformer attention and notes Bahdanau et al. introduced attention 3 years prior (pp. 58–60, Figure 2-4).
- Defines Prefill (parallel input processing building K/V) vs. Decode (sequential one-token-at-a-time generation) (p. 60).
- Derives Q/K/V projections, multi-head splitting (Llama 2-7B: 4,096 / 32 = 128), Attention(Q, K, V) = softmax(Q K^T / sqrt(d)) V, ReLU/GELU activations, transformer weight composition (Figure 2-6), and Llama 2/3 dimensions (Table 2-4) (pp. 60–64).
- Surveys post-transformer alternatives: RWKV (2023), SSMs (2021a), S4 (2021b), H3 (2022), Mamba-3B (2023, linear scaling to 1M tokens), and Jamba (2024, 52B total / 12B active MoE on 1×80GB GPU, 256K context, Figure 2-7) (pp. 65–67).

**What we infer:**
- Because long prompts stress transformer KV memory quadratically/linearly in runtime VRAM, hybrid SSM-attention architectures (Jamba-class) are especially attractive for 100K–256K document analysis on constrained single-GPU budgets.
- Switching underlying model architecture in the future changes inference optimizations and context behavior, yet high-level AI engineering practices (evals, RAG, feedback loops) endure.

*The architecture parameter & head breakdown below is a worked verification calculation applying Chip Huyen's Figure 2-6 matrix formulas to Llama 2-7B (Table 2-4).*

### Worked Example (Created): Calculating Transformer Block Weights & Head Dimensions on Llama 2-7B
- **Scenario:** An engineer inspects Llama 2-7B (Table 2-4: 32 blocks, d_model=4,096, d_ff=11,008, V=32K, 32 heads) vs. Llama 3-70B (80 blocks, d_model=8,192, V=128K, ctx=128K) to understand why 128K context explodes VRAM.
- **Implementation:** Apply Figure 2-6's exact matrix dimensions to verify head size, per-block attention/MLP weights, and why context length grows runtime K/V vectors instead of static weights.

```text
Llama 2-7B (Table 2-4 & Fig 2-6):
  Head dim = d_model / heads = 4096 / 32 = 128
  Attention matrices (Q, K, V, O): 4 × (4096 × 4096) = 67.1M weights / block
  MLP matrices (FF1, FF2, +gate):  ~3 × (4096 × 11008) = 135.3M weights / block
  32 blocks × ~202.4M + Emb/Unemb (2 × 32K × 4096 = 262M) ≈ ~6.74B params
  Context 4K -> 128K: Parameter count unchanged, but stored K/V vectors per layer grow 32x!
```

- **Outcome:** Clarifies immediately why 128K-context serving requires KV-cache optimization (Ch. 9) or hybrid SSM-attention architectures like Jamba.

### How to Apply
1. Separate input-processing latency (parallel Prefill) from output-generation latency (sequential Decode) when sizing prompts and max output tokens.
2. Inspect model dimension tables (blocks, d_model, d_ff, vocab size, context length) rather than headline parameter counts alone.
3. Consider hybrid SSM-transformer models (like Jamba) when ultra-long context (128K–256K) must fit within tight single-GPU memory limits.
- **Where to use:** Self-hosted model selection, long-context hardware sizing, and interpreting model cards.
- **When NOT to use:** Do not assume an architecture with 'unbounded' theoretical context (like RWKV) automatically retains needle-in-a-haystack accuracy without empirical long-context evals.
- **Verification:** Hardware capacity plans budget separately for static model weights and dynamic K/V vector memory across expected sequence lengths.

### Trade-Offs & Common Mistakes
- **Pure Transformer vs. Hybrid SSM-Transformer (Jamba) / Pure SSM (Mamba)?** Pure transformers enjoy mature hardware kernels and exact token-to-token attention recall, but suffer quadratic attention compute and large KV caches; Mamba scales linearly O(L) with low memory, while Jamba blends both (7 Mamba : 1 Attention + MoE) to reach 256K context on a single 80 GB GPU.
- [Anti-pattern] Assuming extending a model's context length from 4K to 128K increases its parameter count—it expands runtime KV-cache VRAM, not static weights.
- [Anti-pattern] Treating 'unlimited theoretical context' in RNN/RWKV architectures as equivalent to strong practical long-context recall.

### Links
- [extends] **deep-learning-python-3e/ch15-language-models-and-the-transformer**: Bridges Chollet's Keras multi-head attention implementation to production Llama 2/3 weight layouts and post-transformer SSM/Jamba hybrids.
- [prerequisite] **ai-engineering/inference-optimization**: Chapter 9 builds directly on the Prefill vs. Decode split and KV vector storage mechanics defined here.

- **Search terms:** seq2seq RNN transformer attention Vaswani Bahdanau Prefill Decode Q K V softmax sqrt d multi-head Llama 2 3 dimensions ReLU GELU unembedding RWKV SSM S4 H3 Mamba Jamba MoE 256K

---

## §2.3 · Model Size, MoE Sparsity, FLOP Math, Chinchilla Scaling Laws, Hyperparameter Transfer & Scaling Bottlenecks (pp. 67–77)

> **Plain idea:** A model's true scale rests on three numbers—parameters (capacity), training tokens (knowledge absorbed), and FLOPs (compute cost). Chinchilla proved compute-optimal training scales parameters and tokens equally (~20 tokens/parameter), though teams often overtrain smaller models like Llama for cheaper inference, and future scaling now confronts two physical walls: public human text exhaustion and data-center electricity.

Why measure LLM dataset size in **tokens** instead of **number of samples** (p. 69)? Because a single language training sample can be a short sentence, a Wikipedia article, a chat transcript, or an entire book—with wildly varying information content—making sample count misleading; and because **a token is the unit the model actually operates on** (rather than words or letters), token count directly measures how much the model can potentially learn from the dataset (noting that different tokenizers still produce different token counts for the same corpus). Three numbers signal scale: (1) Parameters (learning capacity; 7B params × 2 bytes FP16 = >=14 GB GPU memory; newer training recipes let Llama 3-8B beat Llama 2-70B on MMLU), though sparsity and Mixture-of-Experts (MoE, Shazeer et al. 2017) decouple total vs. active parameters (a 90% sparse 7B model has 700M non-zero params; Mixtral 8x7B has 46.7B total parameters due to shared weights—not 8×7B=56B—with only 2/8 experts = 12.9B active per token, matching a 12.9B dense model's compute speed); (2) Training tokens (distinct from dataset tokens when training >1 epoch; Llama 1 = 1.4T, Llama 2 = 2T, Llama 3 = 15T; RedPajama-v2 = 30T tokens ≈ 450M books ≈ 5,400× Wikipedia; Table 2-5 compares LaMDA 137B/168B, GPT-3 175B/300B, Jurassic 178B/300B, Gopher 280B/300B, MT-NLG 530B/270B, and Chinchilla 70B/1.4T—guided by the three golden goals: quantity, quality, diversity); and (3) Compute FLOPs (not FLOP/s, machine peak rate; 1 FLOP/s-day = 60×60×24 = 86,400 FLOPs). PaLM-2 used 10²² FLOPs; GPT-3-175B used 3.14×10²³ FLOPs. On 256 NVIDIA H100 NVLs (60 TFLOP/s FP32 = 5.2×10¹⁸ FLOPs/day each), ideal training takes 236 days (~7.8 months); at 70% utilization (50% ok, >70% great) and $2/H100/hr, GPT-3 training costs $2 × 256 × 24 × 256 / 0.7 = $4,142,811.43.

Does bigger always win? In Inverse Scaling, Anthropic (Perez et al., 2022) found more alignment training could increase unintended political/religious/self-preservation expressions, and NYU's Inverse Scaling Prize ($5k/$20k/$100k, 99 submissions) awarded 11 third prizes (memorization / strong priors) and zero first/second prizes (no broad real-world breakages). For compute-optimal training, DeepMind's Chinchilla scaling law (2022, 400 models from 70M to 16B params on 5B–500B tokens, Figure 2-8) established D ≈ 20N: double tokens every time you double parameters. Yet production models like Llama intentionally train smaller models beyond Chinchilla-optimal token counts (formalized by Sardana et al., 2023) to slash downstream inference cost. While cost for fixed performance drops (ImageNet 93% accuracy cost halved 2019–2021, Stanford HAI), marginal error reduction stays steep: cutting error from 3% to 2% or cross-entropy from 3.4 to 2.8 nats requires ~10× more data/compute—though small loss gains produce large downstream quality jumps. Because large runs allow only one shot at hyperparameters (Parameters = learned weights vs. Hyperparameters = user-set layers/d_model/vocab/batch/LR/epochs, p. 74 sidebar), scaling extrapolation (hyperparameter transfer: Microsoft/OpenAI 2022 transferred from 40M to 6.7B) attempts to predict optimal settings despite combinatorial explosion (10 hyperparameters = 1,024 combinations) and emergent abilities (Wei et al., 2022).

After 3 orders of magnitude growth from 2018 to 2021 (GPT-1 117M → GPT-2 1.5B → GPT-3 175B; 3 more orders = 100T params), scaling hits two hard physical bottlenecks: (1) Training Data—Villalobos et al. (2024, Figure 2-9) project training runs exhausting the entire public human text stock around ~2028; unlearning deleted web posts remains unsolved; web scraping already ingests AI outputs (Grok refusing via OpenAI's policy because 'the web is full of ChatGPT outputs', raising Shumailov et al. 2023 recursive degradation concerns); and Longpre et al. (2024) found Terms-of-Service/crawling blocks restricted >28% of critical C4 sources and 45% of C4 overall, making licensed proprietary data (OpenAI deals with Axel Springer, AP) a strategic moat. (2) Electricity—data centers consume ~1–2% of global electricity today, projected to hit 4–20% by 2030 (Patel et al., 2024), capping growth at <=50× (<2 orders of magnitude) without new power generation.

### Principle: Optimize for Total Lifecycle Economics (Inference-Aware Overtraining + Sparse MoE), Not Chinchilla Training Loss Alone
- **Rule:** When selecting open-weights models, inspect active parameters (for MoE), training-token volume (newer overtrained smaller models beat older giants), and FP16 VRAM minimums before comparing headline size.
- **Rationale:** Llama 3-8B (15T tokens) outperforms Llama 2-70B (2T tokens) at a fraction of serving cost, and Mixtral 8x7B runs at 12.9B active-parameter speed while carrying 46.7B parameter capacity.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Gives Llama 3-8B > Llama 2-70B MMLU, 7B FP16 = 14 GB minimum, Mixtral 8x7B exact params (46.7B total, 12.9B active), Llama 1/2/3 token counts (1.4T/2T/15T), RedPajama-v2 (30T = 450M books = 5,400× Wikipedia), and Table 2-5 (pp. 68–70).
- Distinguishes FLOPs vs. FLOP/s vs. FLOP/s-day (86,400 FLOPs) and walks through the GPT-3-175B cost calculation on 256 H100s at 70% utilization = $4,142,811.43 (pp. 70–71).
- Summarizes Inverse Scaling (Perez et al. 2022; NYU prize 99 submissions, 11 third prizes, 0 first/second), Chinchilla (~20 tokens/param, 400 models, Figure 2-8), Sardana et al. (2023) inference-optimal scaling, 3.4→2.8 nats = 10× data, and Parameter vs. Hyperparameter + scaling extrapolation (pp. 71–75).
- Documents the two scaling bottlenecks: public data exhaustion (~2028, Figure 2-9, Villalobos et al. 2024; 28%/45% C4 restricted, Longpre et al. 2024; Grok/ChatGPT web contamination) and electricity (1–2% → 4–20% by 2030, Patel et al. 2024) (pp. 75–77).

**What we infer:**
- For MoE models like Mixtral 8x7B, VRAM sizing must still hold all 46.7B total parameters (~93.4 GB in FP16) even though per-token compute latency matches a 12.9B dense model—a critical distinction for GPU budgeting.
- As public web data hits crawling restrictions (45% of C4), proprietary enterprise usage logs and curated domain datasets grow in strategic value every year.

*The dense vs. MoE serving comparison below applies Chip Huyen's exact parameter, active-parameter, and FP16 memory rules (p. 68) to a self-hosting hardware selection.*

### Worked Example (Created): Comparing Dense Overtrained vs. Sparse MoE Models for Self-Hosting
- **Scenario:** A team chooses between Llama 2-70B (2T tokens), Llama 3-8B (15T tokens), and Mixtral 8x7B (46.7B total / 12.9B active) on a budget of one 80 GB GPU.
- **Implementation:** Compute FP16 weight floors (params × 2 bytes) and per-token compute cost using Chip Huyen's rules before benchmarking accuracy.

```text
Model           | Total Params | Active/Token | FP16 Weight Floor | Fits 1x80GB FP16?
Llama 2-70B     | 70.0B        | 70.0B        | ~140.0 GB         | No (needs >=2x80GB)
Mixtral 8x7B    | 46.7B        | 12.9B (2/8)  |  ~93.4 GB         | No FP16 (needs quant/2 GPUs)
Llama 3-8B      |  8.0B        |  8.0B        |  ~16.0 GB         | Yes! (beats Llama 2-70B on MMLU)
```

- **Outcome:** Immediately identifies Llama 3-8B as the single-GPU FP16 winner and prevents an out-of-memory error from confusing Mixtral's 12.9B active compute with its 46.7B VRAM footprint.

### How to Apply
1. Always verify all three scale numbers: total/active parameters, training-token count, and hardware utilization.
2. Budget GPU VRAM from total parameters (× bytes/param + KV cache), while estimating compute speed from active parameters.
3. Account for inference-aware overtraining: prefer newer smaller models trained on 10T–15T+ tokens over legacy undertrained giants.
- **Where to use:** Open-weights model selection, GPU cluster budgeting, and evaluating vendor model announcements.
- **When NOT to use:** Do not apply Chinchilla's 20:1 dense-training rule blindly to sparse MoE models, synthetic data mixes, or high-traffic production models where inference FLOPs dwarf training FLOPs.
- **Verification:** Hardware estimates explicitly separate total-parameter VRAM from active-parameter compute and never confuse FLOPs with FLOP/s.

### Trade-Offs & Common Mistakes
- **Chinchilla compute-optimal training vs. inference-optimal overtraining (Llama)?** Chinchilla minimizes training loss per training FLOP (D ≈ 20N), whereas overtraining a smaller model (e.g., 8B on 15T tokens) spends more upfront training compute to achieve dramatically cheaper, faster inference over millions of production queries.
- [Anti-pattern] Confusing FLOPs (total operations) with FLOP/s (hardware throughput rate), or assuming 100% peak GPU utilization instead of realistic 50–70%.
- [Anti-pattern] Sizing Mixtral 8x7B GPU VRAM for 12.9B active parameters instead of all 46.7B stored weights.

### Links
- [prerequisite] **ai-engineering/finetuning**: Chapter 7 extends this basic FP16 weight floor into exact training memory math covering gradients, activations, Adam optimizer states, and quantization.
- [prerequisite] **ai-engineering/inference-optimization**: Chapter 9 builds on FLOP/s and utilization (MFU/MBU) to diagnose compute-bound vs. memory-bandwidth-bound serving bottlenecks.

- **Search terms:** parameters MoE Mixtral 8x7B 46.7B 12.9B Llama 3 15T RedPajama 30T FLOPs FLOP/s-day 86400 H100 utilization $4.14M Inverse Scaling Chinchilla 20N Sardana scaling extrapolation hyperparameter transfer Villalobos 2028 Longpre 45% C4 electricity 2030 tokens vs samples sentence Wikipedia book unit model operates on p 69

---

## §2.4 · Post-Training Alignment: Supervised Finetuning (SFT), RLHF, Reward Modeling, DPO & Best-of-N (pp. 78–88)

> **Plain idea:** Pre-training creates a raw text-completion engine ('talks like a web page', untamed Shoggoth). Post-training uses just ~2% of total compute across two stages—Supervised Finetuning (cloning helpful dialogue demonstrations) and Preference Finetuning (RLHF or DPO)—to align whole responses with human expectations.

Pre-training optimizes token-level prediction on indiscriminate web text (~98% of InstructGPT compute), leaving two critical defects: (1) the model completes text instead of conversing (given 'How to make pizza', it may add 'for a family of six?' or follow-up questions instead of a recipe), and (2) outputs can be toxic, rude, or wrong. Post-training (~2% of compute) unlocks latent pre-trained capabilities and shifts optimization from token-level to whole-response quality across two steps (Figure 2-10, conceptualized by the Shoggoth-with-a-smiley-face meme in Figure 2-11; Chip Huyen deliberately avoids the ambiguous phrase 'instruction finetuning').

Step 1 — Supervised Finetuning (SFT / behavior cloning) trains on curated (prompt, response) demonstration pairs spanning diverse user requests (Figure 2-12 shows InstructGPT's 10 categories: Generation 45.6%, Open QA 12.4%, Brainstorming 11.2%, Chat 8.4%, Rewrite 6.6%, Summarization 4.2%, Classification 3.5%, Other 3.5%, Closed QA 2.6%, Extract 1.9%; Table 2-6 gives 3 verbatim pairs). Unlike image tagging, demonstration writing demands skilled annotators: ~90% of InstructGPT labelers held college degrees and >1/3 held master's degrees, taking up to 30 min/pair (at $10/pair, 13,000 pairs = $130,000 before design/QA). Lower-cost alternatives trade bias or noise: LAION mobilized 13,500 volunteers (10,000 conversations, 161,443 messages, 35 languages, 461,292 ratings) but 90% self-identified as male (Köpf et al., 2023), while DeepMind Gopher filtered web dialogues via `[A]: [Short paragraph] / [B]: [Short paragraph]` heuristics.

Step 2 — Preference Finetuning aligns responses on subjective and safety-critical queries where human preferences diverge (controversial politics, over-censorship vs. harm). RLHF (used by GPT-3.5 and Llama 2) operates in two substeps: (a) train a Reward Model (RM) r_θ(x, y) producing scalar scores from pairwise comparison data (x, y_w, y_l) (more consistent than noisy 1–10 pointwise ratings; Table 2-7 shows Anthropic's HH-RLHF dog example where Chip Huyen actually preferred the 'losing' response, underscoring preference subjectivity). Comparing two responses takes 3–5 minutes with fact-checking (LMSYS, Chiang et al. 2024) and cost Llama 2 $3.50/comparison vs. $25/written response (Thomas Scialom). OpenAI's InstructGPT UI (Figure 2-13) collects 1–7 ratings + safety flags + multi-output rankings (A > B > C yields 3 pairs: A>B, A>C, B>C) with ~73% inter-labeler agreement, minimizing the Bradley-Terry-style negative log-sigmoid loss: -E_x[log(σ(r_θ(x, y_w) - r_θ(x, y_l)))]. (b) Optimize the SFT policy with PPO (Proximal Policy Optimization, OpenAI 2017) to maximize RM scores. Newer methods like DPO (Direct Preference Optimization, Rafailov et al., 2023; adopted by Meta for Llama 3) eliminate the separate RM/PPO loop for simplicity, while Claude leverages RLAIF. Notably, production teams like Stitch Fix and Grab skip RL completely—using only their trained Reward Model at inference time via Best-of-N reranking.

### Principle: Treat Alignment as a Thin Preference Layer (~2% Compute) and Prefer Pairwise Comparisons Over Pointwise Ratings
- **Rule:** Use pairwise comparison data (A > B) to train reward models or DPO pipelines (and consider RM-only Best-of-N before full PPO), while remembering post-training aligns style/safety without erasing raw pre-trained knowledge.
- **Rationale:** Pairwise rankings cost ~7× less than full response authoring ($3.50 vs. $25), avoid pointwise scale drift, and let even smaller product teams unlock alignment gains via DPO or Best-of-N reranking.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Contrasts pre-training (98% compute, token-level completion) vs. post-training (2% compute, whole-response alignment via SFT + RLHF/DPO/RLAIF; Figures 2-10 & 2-11) (pp. 78–80).
- Details SFT demonstration data: InstructGPT 10 task categories (Figure 2-12), 3 examples (Table 2-6), ~90% college / >1/3 master's annotators, up to 30 min & $10/pair ($130k for 13k pairs), LAION 90% male volunteer skew, and Gopher dialogue heuristic (pp. 80–83).
- Explains RLHF (GPT-3.5, Llama 2) vs. DPO (Llama 3, Rafailov et al. 2023) vs. RLAIF (Claude), HH-RLHF example (Table 2-7), LMSYS 3–5 min comparison time, Llama 2 $3.50 vs. $25 cost, InstructGPT labeling UI (Figure 2-13, 73% agreement, A>B>C → 3 pairs), exact RM loss `-E_x log(σ(r_θ(x, y_w) - r_θ(x, y_l)))`, PPO, and Stitch Fix / Grab RM-only Best-of-N (pp. 83–88).

**What we infer:**
- Because human inter-labeler agreement hovers around ~73% even on OpenAI's curated workforce, application teams must design crisp written rubrics and inspect disagreement slices before treating human preference labels as ground truth.
- Teams lacking RL/PPO infrastructure can capture much of preference alignment's upside via DPO or inference-time Best-of-N scoring with a lightweight reward model.

*The alignment-path decision guide below is an original created blueprint translating Chip Huyen's SFT, DPO, RLHF, and Stitch Fix/Grab Best-of-N comparisons into a practical choice.*

### Worked Example (Created): Choosing Between SFT, DPO, RLHF (PPO), and RM Best-of-N
- **Scenario:** A customer-service SaaS wants its open-weights model to match brand empathy and strict refund policies using a $15,000 annotation budget.
- **Implementation:** Spend ~$5k on 500 high-craft SFT demonstrations to lock dialogue format, then spend ~$10k on ~2,800 pairwise comparisons ($3.50 each, ranking 3 outputs per prompt → 3× pairs) to run DPO—or train a lightweight RM for Best-of-N without PPO instability.

```text
Step 1 (SFT, 500 pairs):     Clone exact refund-policy dialogue format
Step 2 (Rank 3 outputs):     A > B > C -> yields 3 comparison triples (x, y_w, y_l) per annotation
Step 3 (Align):              Option A: DPO (simple, Llama 3 style) | Option B: RM + Best-of-N (Stitch Fix/Grab, zero PPO)
```

- **Outcome:** Maximizes preference-data yield per dollar (~7× cheaper than authoring) while avoiding complex PPO reward-hacking engineering.

### How to Apply
1. Verify whether a base model is raw pre-trained (completion only) or post-trained (SFT + preference-aligned) before deploying in chat workflows.
2. Collect ranked multi-response annotations (A > B > C → 3 pairs) rather than noisy standalone 1–10 scores.
3. Audit annotator demographics and measure inter-labeler agreement (targeting >=73%+) to detect hidden rubric ambiguity or cultural skew.
- **Where to use:** Selecting post-trained open models, planning custom alignment pipelines, and designing human annotation interfaces.
- **When NOT to use:** Skip RLHF/PPO when DPO, RM Best-of-N, or prompt/RAG guardrails already satisfy your alignment requirements at far lower engineering cost.
- **Verification:** Every custom alignment pipeline tracks inter-annotator agreement and evaluates both helpfulness and unintended refusal/hallucination shifts.

### Trade-Offs & Common Mistakes
- **RLHF (RM + PPO) vs. DPO vs. RM-only Best-of-N?** RLHF offers the highest tweaking flexibility (credited by Llama 2 for surpassing human annotators in writing) but is notoriously complex; DPO cuts complexity cleanly (adopted by Llama 3); RM-only Best-of-N avoids RL training completely at the cost of higher inference-time compute.
- [Anti-pattern] Deploying a raw pre-trained base model directly in a chat UI and wondering why it appends follow-up questions instead of answering.
- [Anti-pattern] Using unrepresentative volunteer labelers (e.g., 90% single-demographic skew) and expecting unbiased global human preference alignment.

### Links
- [extends] **ai-engineering/evaluation-methodology**: Chapter 3 extends pairwise comparison data and reward-model judging directly into AI-as-a-Judge and Elo/Bradley-Terry comparative evaluation.
- [prerequisite] **ai-engineering/dataset-engineering**: Chapter 8 details how to synthesize and curate SFT and preference datasets at scale without exploding human annotation budgets.

- **Search terms:** post-training SFT behavior cloning demonstration data InstructGPT 98% 2% Shoggoth LAION 90% male Gopher preference finetuning RLHF PPO DPO Llama 3 RLAIF reward model comparison data HH-RLHF $3.50 $25 73% agreement sigmoid loss Stitch Fix Grab Best of N

---

## §2.5 · Sampling Strategies (Temperature, Top-k, Top-p, Min-p), Test-Time Compute & Structured Outputs (pp. 88–104)

> **Plain idea:** Sampling—how a model selects tokens from its logit vector—is one of the most underrated levers in AI engineering. Tuning temperature, top-k, top-p, stopping rules, test-time compute (Best-of-N, verifiers, self-consistency), and structured-output constraints (defensive post-processing, logit masking, or classifier heads) can dramatically boost quality and format reliability with minimal effort.

At each step, a language model outputs a logit vector of length |V| (real numbers that can be negative and do not sum to 1, Figure 2-15), converted to token probabilities via softmax: p_i = exp(x_i) / Σ_j exp(x_j) (Figure 2-14). Greedy sampling (always picking argmax) works for classification but yields repetitive, boring prose. Sampling controls reshape this distribution: (1) Temperature divides logits by T before softmax (x_i / T). For logits [1, 2], T=1 gives [0.27, 0.73]; T=0.5 sharpens to [0.12, 0.88]; T→0 converges to greedy argmax (T=0 in APIs skips division and runs argmax); higher T flattens probabilities for creativity at the risk of incoherence (provider range typically 0–2; T=0.7 is a common creative default, Figure 2-16). APIs expose probabilities on a log scale (logprobs, Figure 2-17) to avoid floating-point underflow over 100K+ vocabularies (OpenAI caps at top 20 tokens; Anthropic hides logprobs to hinder model extraction). (2) Top-k filters to the k highest logits (k = 50–500) BEFORE softmax, eliminating expensive two-pass full-vocabulary exponentials. (3) Top-p (nucleus sampling, typically 0.9–0.95) dynamically sums sorted probabilities until reaching p—e.g., in Figure 2-18 (yes 60%, maybe 31%, no 8%), top-p=0.90 keeps {yes, maybe} (91%), while top-p=0.99 adds {no} (99%); top-p adapts candidate width to prompt certainty without saving softmax compute. (4) Min-p sets a minimum probability floor. (5) Stopping conditions (max_tokens or stop tokens/words) cap latency/cost, but premature max_tokens truncation breaks JSON closing brackets.

Test-Time Compute scales inference compute by sampling multiple complete outputs per query (Best-of-N, beam search, varied temperatures for diversity; 2 outputs ≈ 2× cost, though prefill can be shared). Selection methods include: (a) Average logprob—sequence probability is a product of token probabilities, so sequence logprob is their negative sum; dividing by length prevents short-sequence bias (used by OpenAI's `best_of` parameter). (b) Reward models / verifiers—Stitch Fix, Grab, Nextdoor (2023), and OpenAI's math verifier (Cobbe et al., 2021), which gave a ~30× model-size equivalent boost (100M + verifier ≈ 3B without). DeepMind (Snell et al., 2024) confirmed test-time compute can beat parameter scaling. OpenAI (2021, Figure 2-19) saw solve rate peak at N=400 (~39.6%) then decline via verifier hacking, whereas Stanford's 'Monkey Business' (Brown et al., 2024) saw log-linear gains up to N=10,000 (both prohibitively costly in routine production). (c) Heuristics & parallel latency racing (TIFIN runs parallel CoT samples and serves the first valid completion). (d) Self-consistency / majority voting (Wang et al., 2023; Gemini MMLU CoT@32) or simple retries (3× retry fixed a 50%-failure product-label OCR task).

Structured outputs are vital for (1) semantic parsing (Text-to-SQL, Text-to-Regex with GPT-4o p. 100, closed-set classification) and (2) machine-readable downstream/agent tool calls (JSON/YAML). Frameworks include guidance, outlines, instructor, and llama.cpp (Figure 2-20 shows `guidance` `select(['red','blue','green'])` and `gen(regex='\d+')`); OpenAI JSON mode guarantees valid JSON syntax (not content schema, and can still break if truncated). Chip Huyen organizes five structured-output layers from 'bandages' to 'intensive treatment': (1) Prompting (+ optional AI-as-a-Judge validation, at 2× call cost); (2) Post-processing (fixing recurring format glitches—LinkedIn's defensive YAML parser lifted valid outputs from 90% to 99.99%, and LinkedIn chose YAML over JSON because YAML is less verbose and uses fewer output tokens); (3) Test-Time Compute (resample until valid); (4) Constrained Sampling (grammar-guided logit masking before softmax, Figure 2-21—guarantees syntax but needs per-format grammars and adds verification latency); and (5) Finetuning (most general, or appending a fixed 3-class Classifier Head / feature-based transfer, Figure 2-22, guaranteeing closed-set outputs).

### Principle: Tune Sampling and Defensive Structured-Output Layers Before Blaming the Model
- **Rule:** Match temperature/top-p to task determinism, combine low-cost defensive post-processing (or YAML) with grammar-constrained sampling for critical schemas, and deploy Best-of-N / self-consistency selectively where verification is cheap.
- **Rationale:** Cheap generation-time controls (T=0, defensive YAML parsing 90%→99.99%, 3× retries, or verifiers worth a 30× size jump) deliver immediate production reliability without retraining.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Derives logits, softmax (`exp(x_i)/Σ exp(x_j)`), temperature (`x_i/T`, logits [1,2] → T=1 [0.27,0.73], T=0.5 [0.12,0.88], T=0 argmax, T=0.7 creative default), logprobs underflow protection & API limits (OpenAI 20, Anthropic 0), top-k (50–500), top-p (0.9–0.95, Figure 2-18), min-p, and stopping truncation hazards (pp. 88–95, Figures 2-14 to 2-18).
- Details Test-Time Compute: Best-of-N, beam search, average logprob (`best_of`), Cobbe et al. (2021) 30× verifier boost (100M ≈ 3B), Snell et al. (2024), OpenAI N=400 peak (Figure 2-19) vs. Stanford Monkey Business N=10,000, TIFIN parallel CoT race, self-consistency (Wang et al., 2023), and 3× image OCR retry (pp. 96–99).
- Maps 5 structured-output approaches: Prompting, Post-processing (LinkedIn YAML parser 90%→99.99% & lower token verbosity than JSON), Test-Time Compute, Constrained Sampling (guidance/outlines/instructor/llama.cpp, Figures 2-20 & 2-21, grammar latency), and Finetuning + Classifier Head (Figure 2-22) (pp. 99–104).

**What we infer:**
- When output token billing or decode latency dominates unit economics, switching structured outputs from JSON to YAML (with a defensive parser) simultaneously cuts output tokens and raises parse validity.
- Always monitor `finish_reason == 'length'` alongside JSON mode so truncated payloads trigger retries or larger budgets instead of silent JSON parse crashes.

*The structured-output escalation ladder below operationalizes Chip Huyen's five structured-output techniques (pp. 101–104) for a production Text-to-SQL / JSON extraction service.*

### Worked Example (Created): Lifting Extraction Validity From 88% to 99.9%+ Using Sampling & Post-Processing
- **Scenario:** An invoice-extraction service using an LLM at T=0.7 returns malformed JSON on 12% of invoices, breaking downstream ERP ingestion.
- **Implementation:** Drop temperature to 0.0, raise max_tokens safely above P99 invoice size (preventing bracket truncation), add a defensive parser + schema validator (LinkedIn YAML/JSON pattern), and enable grammar-constrained sampling (outlines/JSON schema) or 1× retry-on-invalid.

```text
Baseline (T=0.7, raw JSON):       88.0% valid
+ T=0.0 & safe max_tokens guard:  95.4% valid (zero mid-object truncation)
+ Defensive parser (strip fences/fix trailing comma): 99.4% valid
+ Grammar logit-masking (outlines) + schema check:    99.98% valid (0 ERP crashes)
```

- **Outcome:** Eliminates downstream ERP parser failures without spending months finetuning a custom model.

### How to Apply
1. Set T=0 (or low T <= 0.2) for extraction, classification, and tool calls; reserve T ≈ 0.7 with top-p 0.9–0.95 for creative writing.
2. Check `finish_reason` for premature stopping before blaming model syntax errors.
3. Layer structured-output controls cheaply first (clear prompt + defensive parser + YAML where verbose) before adding constrained-sampling grammar overhead or finetuning.
4. Reserve Test-Time Compute (self-consistency / verifier Best-of-N) for high-value tasks where extra inference cost pays back in accuracy.
- **Where to use:** Every LLM API integration, agent tool-calling interface, semantic parser, and math/reasoning pipeline.
- **When NOT to use:** Do not sample N=400+ completions in latency-sensitive user apps—cost and verifier hacking explode past modest N.
- **Verification:** Sampling parameters (T, top_p, max_tokens, stop) are explicitly pinned in code/config and structured outputs are verified by an automated parser.

### Trade-Offs & Common Mistakes
- **Top-k vs. Top-p (Nucleus) sampling?** Top-k reduces softmax computation by pruning logits before exponentiation, but forces a fixed candidate count regardless of context certainty; top-p dynamically shrinks or expands the candidate pool to match prompt entropy, improving contextual quality without saving softmax FLOPs.
- **Constrained sampling vs. Finetuning for structured outputs?** Constrained sampling strictly guarantees syntactic conformance via logit masking without retraining, but requires format-specific grammars and adds generation latency; finetuning generalizes across any schema (and a classifier head guarantees closed-set classes) at higher data and training cost.
- [Anti-pattern] Relying on OpenAI JSON mode alone and assuming it validates your schema fields or protects against max_tokens truncation.
- [Anti-pattern] Selecting the Best-of-N sequence using unnormalized summed logprobs, which systematically biases selection toward very short answers.

### Links
- [extends] **ai-engineering/prompt-engineering**: Chapter 5 builds on sampling controls by designing explicit formatting instructions and chain-of-thought prompts that pair with temperature and test-time compute.
- [complements] **deep-learning-python-3e/ch16-text-generation**: Pairs directly with Chollet's Keras temperature-sampling and top-k/top-p code walkthroughs in DLWP3 Chapter 16.

- **Search terms:** sampling greedy logits softmax temperature 0.7 argmax logprobs underflow top-k top-p nucleus min-p stopping condition test time compute Best of N beam search average logprob Cobbe 30x verifier N=400 Monkey Business TIFIN self-consistency structured outputs guidance outlines instructor YAML LinkedIn 99.99% constrained sampling logit masking classifier head

---

## §2.6 · The Probabilistic Nature of AI: Inconsistency, Self-Delusion / Snowballing Hallucinations & SFT Knowledge Mismatch (pp. 105–112)

> **Plain idea:** Probabilistic sampling is a double-edged sword: it fuels creativity yet makes inconsistency and hallucination intrinsic ('the chances are low, but never zero'). Hallucinations stem from two complementary mechanisms—self-delusion/snowballing during autoregressive generation, and knowledge mismatch when SFT forces a model to imitate facts it does not possess.

Because foundation models sample from learned distributions aggregating web-scale human opinions, anything with non-zero probability can be emitted—making them ideal for creative brainstorming yet challenging for factual software. In Chip Huyen's Dec 2023 audit of 3 months of AI customer support tickets, 20% (1/5) concerned model inconsistency; in a July 2023 panel with Drew Houston (Dropbox CEO) and Harrison Chase (LangChain CEO), all agreed hallucination is the #1 blocker for enterprise AI. Inconsistency takes two forms: (1) Same input → different outputs (Figure 2-23: identical ChatGPT essay-scoring prompt returns 3/5 then 5/5)—mitigated via exact caching and pinning temperature, top-p, top-k, and random `seed`, though even pinned settings are NOT 100% deterministic across different hardware/GPUs (and API providers rarely guarantee hardware identity); and (2) Slightly different input (e.g., capitalizing a letter) → drastically different outputs—harder to fix, requiring robust prompts (Ch. 5) and memory/context engineering (Ch. 6).

Hallucination—ungrounded generation, famously costly when a law firm was fined in June 2023 for citing fictitious ChatGPT cases—predates LLMs (Goyal et al. 2016; Lee 2018; Nie 2019; Zhou 2020) and is not explained by sampling randomness alone. Chip Huyen synthesizes two complementary root-cause hypotheses: (1) Self-Delusion / Snowballing Hallucinations (self-supervision cause)—Ortega et al. (DeepMind, 2021) argued autoregressive models cannot distinguish user-provided facts ('observations') from tokens they just generated themselves ('actions'). Once LLaVA-v1.5-7B falsely generates 'The product is a bottle of milk' about a shampoo photo (Figure 2-24), it treats that token as fact and hallucinates 9 dairy ingredients (Milk, Vitamin D, Vitamin A, Calcium, Phosphorus, Potassium, Sodium, Chloride, Protein). Zhang et al. (2023) called this snowballing hallucinations (Figure 2-25): after wrongly asserting '9677 is not prime', GPT-4 fabricates '9677 = 13 × 745' (actually 9685) to justify its mistake, yet in a separate clean session correctly answers 'No' to 'Is 9677 divisible by 13?'. Mitigations include RL separating observations from model actions and factual/counterfactual supervised signals.

(2) Mismatched Internal Knowledge (supervision/SFT cause)—first argued by Leo Gao (OpenAI) and echoed by John Schulman (OpenAI co-founder, UC Berkeley April 2023). When SFT trains a model to mimic human labelers who rely on knowledge absent from the model's pre-trained weights, it literally teaches the model to confabulate plausible-sounding answers instead of admitting uncertainty. Assuming models partially 'know what they know', Schulman proposed two fixes: source-retrieval verification and RL reward functions that heavily penalize fabrication. Crucially, alignment's effect on hallucination is nuanced: while Schulman noted RLHF can reduce hallucinations, the original InstructGPT paper (Ouyang et al., 2022, Figure 2-26) empirically showed RLHF + SFT (InstructGPT) had HIGHER API hallucinations (0.172) than SFT alone (0.078; base GPT 0.414), even while improving TruthfulQA (0.413 vs. 0.206), RealToxicity (0.196 vs. 0.199), and Customer Assistant Appropriateness (0.902 vs. 0.880). At the application layer, prompting models to say 'Sorry, I don't know' when unsure, requesting concise answers (fewer tokens = fewer opportunities to fabricate), and grounding via RAG (Ch. 6) reduce hallucination rates.

### Principle: Isolate Fresh Verification Contexts to Break Snowballing Hallucinations and Ground Facts Externally
- **Rule:** Never ask a model to verify its own claim inside the same contaminated turn (snowballing self-delusion); verify critical claims in a separate stateless pass or against retrieved external sources, keep outputs concise, and pin caches/seeds for repeatability.
- **Rationale:** Models that fabricate '9677 = 13 × 745' mid-turn catch the exact same error effortlessly in a fresh session (Figure 2-25), and shorter, grounded outputs mathematically shrink the probability of ungrounded token drift.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Reports 1/5 (20%) of 3 months of AI support tickets involved inconsistency, and quotes Drew Houston & Harrison Chase panel consensus that hallucination is the #1 enterprise blocker (p. 105 fn. 37).
- Distinguishes two inconsistency scenarios, shows ChatGPT scoring the same essay 3/5 vs. 5/5 (Figure 2-23), and explains why caching + T/top-p/top-k/seed still cannot guarantee 100% determinism across different hardware (pp. 106–107).
- Cites June 2023 fined law firm and pre-LLM hallucination papers (Goyal 2016, Lee 2018, Nie 2019, Zhou 2020) (p. 107).
- Details Hypothesis 1: Self-delusion (Ortega et al. DeepMind 2021; LLaVA-v1.5-7B shampoo→milk Figure 2-24) and Snowballing hallucinations (Zhang et al. 2023; prime 9677 = 13×745 vs. clean session 'No', Figure 2-25) (pp. 108–109).
- Details Hypothesis 2: Mismatched SFT internal knowledge (Leo Gao, John Schulman April 2023), InstructGPT Figure 2-26 exact numbers (Hallucinations: GPT 0.414, SFT 0.078, InstructGPT 0.172; TruthfulQA 0.413; RealToxicity 0.196; Appropriate 0.902), and concise/uncertainty prompting mitigations (pp. 109–111).

**What we infer:**
- Because hardware floating-point differences break strict determinism even at T=0 + fixed seed, applications requiring strict repeatability (e.g., legal/financial scoring) must rely on application-level response caching rather than sampling settings alone.
- Separating claim generation from independent stateless verification directly counters Ortega/Zhang's self-delusion mechanism and foreshadows Chapter 4's SAFE factuality pipeline.

*The two-pass anti-snowballing verification pattern below is an original created workflow applying Zhang et al.'s Figure 2-25 clean-session insight to a compliance Q&A system.*

### Worked Example (Created): Breaking Snowballing Hallucinations With Clean-Context Verification & Caching
- **Scenario:** A legal-research assistant occasionally invents case citations and then defends those fake citations if asked 'Are you sure?' inside the same chat thread.
- **Implementation:** Pin T=0 + exact-query cache for repeatable outputs, instruct concise cited-only answers with an explicit 'I don't know' escape hatch, and verify every extracted citation in a fresh stateless pass against retrieved source documents.

```text
Pass 1 (Generate, T=0, concise + 'say I don't know'):  Draft answer + cited claim list
Pass 2 (Fresh Stateless Session — breaks snowballing): Verify each claim strictly against retrieved PDF chunks
Cache Layer (exact normalized prompt hash):            Guarantees 100% consistent repeat scores across GPUs
```

- **Outcome:** Prevents models from doubling down on their own wrong tokens and eliminates jarring 3/5 vs. 5/5 repeat-query variance.

### How to Apply
1. Cache identical queries at the application layer whenever strict repeatability matters—do not rely solely on T=0 and `seed` across cloud GPU fleets.
2. Give the model an explicit 'Sorry, I don't know' escape hatch and constrain verbosity so fewer tokens reduce fabrication opportunities.
3. Perform fact verification in a fresh, independent context (or via external retrieval/tools) rather than asking 'Are you sure?' in the same conversation turn.
- **Where to use:** High-stakes legal, medical, financial, and scoring applications where inconsistency or fabrication breaks user trust.
- **When NOT to use:** Do not aggressively cache or clamp T=0 in creative brainstorming, fiction, or ad-ideation apps where probabilistic diversity is the core product value.
- **Verification:** Repeat-query variance is bounded by caching/sampling controls, and factual claims undergo stateless or retrieval-grounded verification.

### Trade-Offs & Common Mistakes
- **SFT alone vs. SFT + RLHF (InstructGPT) on hallucinations vs. overall helpfulness?** As Figure 2-26 proves, RLHF substantially improved TruthfulQA (0.413 vs. 0.206) and overall human preference/appropriateness (0.902 vs. 0.880), yet increased API hallucinations (0.172 vs. 0.078)—showing alignment optimizes competing objectives that must be measured separately.
- [Anti-pattern] Assuming T=0 + fixed seed guarantees 100% deterministic outputs across cloud GPU infrastructure.
- [Anti-pattern] Asking a model to fact-check its own response inside the same prompt context, inviting snowballing self-delusion.

### Links
- [prerequisite] **ai-engineering/evaluate-ai-systems**: Chapter 4 turns this root-cause understanding of hallucinations into concrete detection methods (SAFE, SelfCheckGPT, NLI, TruthfulQA).
- [extends] **ai-engineering/ai-architecture-user-feedback**: Chapter 10 implements exact and semantic caching layers and output guardrails to contain probabilistic inconsistency in production.

- **Search terms:** probabilistic deterministic inconsistency same input different outputs 3/5 5/5 seed hardware non-determinism hallucination law firm self-delusion Ortega DeepMind LLaVA shampoo milk snowballing Zhang 9677 prime 13x745 Leo Gao John Schulman SFT knowledge mismatch InstructGPT 0.078 0.172 TruthfulQA

---

## All 26 Inspected Figures (Original Redraws)

### Figure 2-1 (p. 53, PDF 77) — GPT-4 3-Shot MMLU Accuracy Across Languages
- **What it shows:** Horizontal comparison of GPT-4 3-shot accuracy on MMLU across languages (translated via Azure AI Translator): English leads at 85.5%, European languages cluster at 82–84%, East/Middle-Eastern languages sit around 77–80%, and under-represented South Asian languages drop sharply to Punjabi 71.4%, Marathi 66.7%, and Telugu 62.0%—compared against GPT-3.5 English (70.1%), PaLM English (69.3%), Chinchilla English (67.0%), and random guessing (25.0%).
- **How to read:** Read top-to-bottom from highest-resource (English, green) to lowest-resource (Telugu, red) and compare low-resource GPT-4 scores against the purple GPT-3.5 English baseline.
- **Key insight:** GPT-4's weakest MMLU languages (Telugu, Marathi, Punjabi) directly mirror the most under-represented languages in Common Crawl (Table 2-2).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-1.svg

```text
GPT-4 MMLU: English 85.5% > Italian/Spanish ~84% > Mandarin/Arabic ~80% > Punjabi 71.4% > Marathi 66.7% > Telugu 62.0% (Random 25%)
```

### Figure 2-2 (p. 54, PDF 78) — GPT-4 Math Pass Rate Across Languages (Project Euler)
- **What it shows:** Stacked % Pass vs. % Fail horizontal bars across 16 languages on six Project Euler problems (#205, #206, #357, #493, #500, #686; Yennie Jun): English leads (~37%), followed by Arabic (~33%), Spanish/Portuguese/Korean/German/Traditional Chinese (~30%), down to Armenian (~13%), Farsi (~10%), and 0% (0/6) for Burmese and Amharic.
- **How to read:** Compare the blue pass segment length on the left across languages; note the >3× drop from English to Armenian/Farsi and total failure on Burmese and Amharic.
- **Key insight:** Even language-agnostic mathematical reasoning degrades sharply when prompted in under-represented languages due to pre-training and tokenization disparities.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-2.svg

```text
Euler Pass Rate: English ~37% > Arabic ~33% > ES/PT/KO/DE ~30% > Armenian ~13% > Farsi ~10% > Burmese 0% / Amharic 0%
```

### Figure 2-3 (p. 56, PDF 80) — Domain Distribution in the C4 Dataset (Washington Post, 2023)
- **What it shows:** Displays the exact share of the 11 top web categories in Google's C4 corpus: Business & Industrial (16.0%), Technology (15.0%), News & Media (13.0%), Arts & Entertainment (11.0%), Science & Health (9.0%), Hobbies & Leisure (8.0%), Jobs & Education (7.0%), Home & Garden (6.0%), Travel (6.0%), Community (5.0%), and Law & Government (4.0%).
- **How to read:** Read top-to-bottom by domain share and note the bottom caveat: the chart shows only included web categories, hiding specialized domains (protein/DNA, X-ray, fMRI) absent from web scrapes.
- **Key insight:** General-purpose models excel in tech, business, and media because web corpora are dense there, while private or scientific modalities require dedicated domain-specific datasets.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-3.svg

```text
C4 Domains: Business 16% | Tech 15% | News 13% | Arts 11% | Sci/Health 9% | Hobbies 8% | Jobs 7% | Home 6% | Travel 6% | Community 5% | Law 4%
```

### Figure 2-4 (p. 59, PDF 83) — Seq2seq (RNN) vs. Transformer (Attention) Architecture
- **What it shows:** Top panel shows an RNN-based seq2seq encoder compressing 'How are you ?' sequentially into one Final hidden state vector that drives sequential output '¿ Como estas ?'; bottom panel shows a Transformer processing all input tokens in parallel and letting each output token attend directly to specific relevant input tokens.
- **How to read:** Compare the red choke point ('Final hidden state') in the top panel against the parallel input stack and direct dashed attention links in the bottom panel.
- **Key insight:** Transformers eliminate both the single hidden-state compression bottleneck and sequential input processing—creating the parallel Prefill vs. sequential Decode split.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-4.svg

```text
Seq2seq RNN:  How -> are -> you -> ? -> [1 Final Hidden State] -> ¿ -> Como -> estas -> ?
Transformer:  [How, are, you, ?] (parallel prefill) --(direct attention arrows)--> ¿, Como, estas, ?
```

### Figure 2-5 (p. 61, PDF 85) — Transformer Attention Mechanism in Action (Vaswani et al., 2017)
- **What it shows:** Left panel depicts Vaswani et al.'s Scaled Dot-Product Attention stack (MatMul Q·K^T → Scale ÷√d → Mask → SoftMax → MatMul ×V); right panel traces how Query vector Q_t computes dot products with prior Key vectors (K_1..K_{t-1} for 'How are you ? ¿') to weight Value vectors (V_1..V_{t-1}) and generate next token 'Como'.
- **How to read:** Read the left vertical pipeline bottom-to-top, then follow the right panel from previous tokens → K/V matrices → Q_t·K dot product → weighted sum with V → predicted next token.
- **Key insight:** Every prior token needs its own stored Key and Value vector—explaining why longer context lengths directly drive KV-cache memory growth.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-5.svg

```text
Q, K -> MatMul(Q*K^T) -> Scale(/sqrt(d)) -> Mask -> SoftMax -> * V -> Output Projection -> Next token 'Como'
```

### Figure 2-6 (p. 64, PDF 88) — Weight Composition of a Transformer Model
- **What it shows:** Visualizes every parameter matrix in a transformer: Input → Embedding (V × d_model) + Positional Embedding (C × d_model) → N × Transformer Block [Attention (Q, K, V, O each d_model × d_model) + MLP (FF1 d_model × d_ff, FF2 d_ff × d_model)] → Output/Unembedding Layer (d_model × V).
- **How to read:** Trace left-to-right from Input to Output layer, then consult the bottom dimension legend pairing each matrix with Table 2-4's Llama 2/3 sizes.
- **Key insight:** Model size is governed by blocks N, hidden size d_model, feedforward size d_ff, and vocab V—whereas context length expands runtime KV memory, not parameter count.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-6.svg

```text
Input -> [Emb V*d + Pos C*d] -> N x [Attn(Q,K,V,O: d*d) + MLP(FF1: d*d_ff, FF2: d_ff*d)] -> [Unemb d*V] -> Output
```

### Figure 2-7 (p. 67, PDF 91) — Transformer, Mamba (SSM), and Jamba Hybrid Layers
- **What it shows:** Left panel shows one 8-layer Jamba block interleaving 7 Mamba/Mamba-MoE layers with 1 Transformer attention layer (52B total / 12B active MoE parameters fitting a single 80 GB GPU with 256K context); right panel dissects the internal RMSNorm + residual layout of all 4 layer types (Transformer, Attention MoE, Mamba, Mamba MoE).
- **How to read:** Read the Jamba stack bottom-to-top to spot the 7:1 Mamba-to-Attention rhythm and alternating MoE layers, then compare the 4 block cards on the right.
- **Key insight:** Hybrid architectures combine linear-time SSM long-context efficiency with sparse periodic attention layers for exact global recall and compact KV footprints.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-7.svg

```text
Jamba Block (8 layers, bottom->top): Mamba -> Mamba-MoE -> Mamba -> Mamba-MoE -> Transformer -> Mamba-MoE -> Mamba -> Mamba-MoE
```

### Figure 2-8 (p. 73, PDF 97) — Chinchilla Compute-Optimal Scaling Laws (DeepMind, 2022)
- **What it shows:** Three-panel visualization of DeepMind's 400-model scaling study: (1) IsoFLOP U-shaped loss curves across parameter sizes for fixed FLOP budgets, (2) power-law optimal parameter count N* vs. FLOPs (highlighting 63B at Gopher compute), and (3) power-law optimal training tokens D* vs. FLOPs (highlighting 1.4T tokens).
- **How to read:** Find the minimum of each U-curve in Panel 1, then trace how optimal N* (Panel 2) and optimal D* (Panel 3) grow linearly in log-log space at a ~1:20 ratio.
- **Key insight:** For compute-optimal dense pre-training, parameters and tokens must scale equally (~20 training tokens per parameter), letting 70B Chinchilla beat 280B Gopher.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-8.svg

```text
[1. IsoFLOP Loss U-curves] | [2. Optimal N* vs FLOPs -> 63B] | [3. Optimal D* vs FLOPs -> 1.4T]  (Rule: D ≈ 20N)
```

### Figure 2-9 (p. 76, PDF 100) — Projected Training Dataset Sizes vs. Public Human Data Stock (Villalobos et al., 2024)
- **What it shows:** Log-scale projection (10^11 to 10^15 tokens, 2020–2034) plotting historical training runs (GPT-3, PaLM, Falcon-180B, DBRX, Llama 3) and their steep projection against the slowly growing public human text stock, crossing median full stock utilization around ~2028.
- **How to read:** Follow the blue dataset-size curve shooting upward across the horizontal emerald human-data band until intersecting the dashed vertical full-utilization markers (~2027.7–2028.7).
- **Key insight:** Public internet text is a finite scaling bottleneck—making licensed proprietary data and careful synthetic data engineering decisive future advantages.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-9.svg

```text
2020 GPT-3 (3e11) -> 2024 Llama 3 (1.5e13) -> ~2028 crosses public human text stock (~1e14-1e15 tokens)
```

### Figure 2-10 (p. 79, PDF 103) — End-to-End Foundation Model Training Workflow (Pre-Training, SFT, RLHF)
- **What it shows:** Three-stage pipeline from left to right: (1) Low-quality internet data → Self-supervised pre-training (~98% compute) → Pre-trained completion model; (2) High-quality demonstration data → SFT → Dialogue SFT model; (3) RLHF dashed box pairing Comparison data → Reward Model + Prompts → RL (PPO) → Final aligned model.
- **How to read:** Read left-to-right across the three data-to-model columns, noting how the SFT model feeds both Reward Model scoring and final RL optimization.
- **Key insight:** Checking which post-training stages a model underwent immediately signals whether it behaves like a raw completion engine or a human-aligned assistant.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-10.svg

```text
[Internet Data -> Pretrain -> Base] -> [Demo Data -> SFT -> SFT Model] -> [Comparisons -> RM] + [Prompts -> PPO] -> [Final Model]
```

### Figure 2-11 (p. 80, PDF 104) — The Shoggoth With a Smiley Face Alignment Metaphor
- **What it shows:** Concentric three-layer representation of the famous Shoggoth meme: vast untamed pre-training substrate (98% compute) wrapped by a conversational SFT layer and topped with a thin customer-appropriate RLHF/DPO 'smiley face' mask.
- **How to read:** Read from the outer dashed pre-training container inward to the thin emerald RLHF polish layer.
- **Key insight:** Because post-training is only a thin ~2% polish over raw pre-trained weights, adversarial prompts or edge cases can still expose underlying untamed behaviors.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-11.svg

```text
[ Pre-training Substrate (98%) -> [ SFT Dialogue Layer -> [ RLHF/DPO Smiley Mask (~2%) ] ] ]
```

### Figure 2-12 (p. 81, PDF 105) — InstructGPT SFT Demonstration Prompt Distribution
- **What it shows:** Exact percentage breakdown of the 10 text task categories OpenAI used for InstructGPT SFT: Generation (45.6%), Open QA (12.4%), Brainstorming (11.2%), Chat (8.4%), Rewrite (6.6%), Summarization (4.2%), Classification (3.5%), Other (3.5%), Closed QA (2.6%), and Extract (1.9%).
- **How to read:** Scan top-to-bottom sorted by share: open-ended Generation alone accounts for nearly half (45.6%) of all SFT demonstrations.
- **Key insight:** SFT data mixture directly dictates what request types a post-trained model handles well out of the box—if a category (e.g., extraction at 1.9%) is scarce, specialized prompting or finetuning is needed.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-12.svg

```text
Generation 45.6% | Open QA 12.4% | Brainstorming 11.2% | Chat 8.4% | Rewrite 6.6% | Summ 4.2% | Classif 3.5% | Other 3.5% | Closed QA 2.6% | Extract 1.9%
```

### Figure 2-13 (p. 86, PDF 110) — InstructGPT Comparison Data Labeling Interface
- **What it shows:** Two-part annotation UI: (a) per-output 1–7 quality rating plus binary safety/quality checkboxes (instruction failure, inappropriate, sexual/violent, harmful advice, moral judgment), and (b) multi-output drag-and-drop ranking (Rank 1 best → Rank 5 worst) converting A > B > C into 3 training pairs (A>B, A>C, B>C) at ~73% inter-labeler agreement.
- **How to read:** Inspect panel (a) for logged diagnostic metadata, then panel (b) for the actual ranking signal consumed by the Reward Model objective.
- **Key insight:** Ranking k outputs simultaneously multiplies comparison pairs combinatorially (k choose 2) while costing ~$3.50/comparison vs. $25 to author full demonstrations.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-13.svg

```text
(a) Score 1..7 + Safety Yes/No flags (diagnostic) | (b) Rank A > B > C -> 3 RM pairs (A>B, A>C, B>C; ~73% agreement)
```

### Figure 2-14 (p. 89, PDF 113) — Next-Token Probability Distribution Over Vocabulary
- **What it shows:** Illustrates the model assigning a probability to every vocabulary token given 'What's your favorite color?'—with 'green' at 50%, 'red' at 30%, 'the' at 0.2%, and 'a' at 0.1%.
- **How to read:** Trace the prompt on the left branching into vocabulary tokens on the right: greedy decoding always picks 'green', while probabilistic sampling draws 'green' 50% and 'red' 30% of the time.
- **Key insight:** Every generated word is a draw from a vocabulary-wide probability distribution—explaining why autoregressive models can vary across runs.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-14.svg

```text
"What's your favorite color?" -> {green: 50%, red: 30%, the: 0.2%, a: 0.1%, ...}
```

### Figure 2-15 (p. 90, PDF 114) — Logit Vector Output Over the Vocabulary
- **What it shows:** Shows the neural network mapping an input into an unnormalized logit vector aligned 1-to-1 with vocabulary tokens: a (-0.5), green (0.7), house (-0.2), red (0.5), the (-1.2).
- **How to read:** Notice negative values (-0.5, -1.2) and sum ≠ 1; higher logits map monotonically to higher probabilities once passed through softmax.
- **Key insight:** Direct access to logits unlocks custom sampling strategies, logit bias, and grammar-constrained decoding.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-15.svg

```text
Input -> [Neural Network] -> Logits: [a: -0.5 | green: 0.7 | house: -0.2 | red: 0.5 | the: -1.2]
```

### Figure 2-16 (p. 92, PDF 116) — Softmax Probabilities vs. Temperature for Logits [1, 2]
- **What it shows:** Plots exact softmax curves p_A(T) and p_B(T) across temperature T ∈ (0, 5] for logits [1, 2]: T→0 gives B=100%/A=0%, T=0.5 gives B=88%/A=12%, T=1 gives B=73%/A=27%, and high T→5 flattens both toward 50/50.
- **How to read:** Compare the orange curve (higher logit B=2) against the blue curve (lower logit A=1) across T=0.5 and the dashed vertical T=1 default marker.
- **Key insight:** Lowering temperature sharpens probability mass onto the top token for consistency; raising temperature elevates rarer tokens for creativity at higher incoherence risk.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-16.svg

```text
Logits [1,2]: T->0 => [0%,100%] | T=0.5 => [12%,88%] | T=1 => [27%,73%] | T=5 => [45%,55%]
```

### Figure 2-17 (p. 93, PDF 117) — Pipeline Computing Logits, Probabilities, and Logprobs
- **What it shows:** Linear flow diagram: Input → Neural Network → Logits vector → Softmax (÷ temperature optional) → Probabilities vector → log() → Logprobs vector.
- **How to read:** Follow the four transformations left to right and check the bottom callout explaining why log scale prevents numerical underflow across 100K+ vocabularies.
- **Key insight:** Logprobs prevent tiny probabilities from rounding to zero and turn sequence-probability products into numerically stable sums.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-17.svg

```text
Input -> [NN] -> [Logits] -> [Softmax (/T)] -> [Probabilities] -> [log] -> [Logprobs]
```

### Figure 2-18 (p. 95, PDF 119) — Top-p (Nucleus) Sampling Probability Cutoff Example
- **What it shows:** Descending token probability bars—'yes' (60%), 'maybe' (31%), 'no' (8%), 'the' (<1%)—with horizontal threshold lines showing top-p=0.90 stopping after {yes, maybe} (cumulative 91%) and top-p=0.99 including {yes, maybe, no} (cumulative 99%).
- **How to read:** Accumulate bar percentages top-to-bottom until crossing the green dashed 90% line or the amber dashed 99% line.
- **Key insight:** Unlike fixed top-k, top-p adapts the candidate set dynamically to prompt certainty—narrow on yes/no questions, wide on open-ended creative prompts.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-18.svg

```text
yes 60% + maybe 31% = 91% [--- top-p=0.90 cutoff ---] + no 8% = 99% [--- top-p=0.99 cutoff ---] + tail (<1%)
```

### Figure 2-19 (p. 98, PDF 122) — Test-Time Compute: Verifier Test Solve Rate vs. Completions (OpenAI, 2021)
- **What it shows:** Plots math test solve rate (%) against log₂ number of sampled completions per problem (25 → 3,200): accuracy climbs from ~34.6% (N=25) to peak ~39.6% at N=400, then declines to ~37.2% by N=3,200 as adversarial samples fool the verifier.
- **How to read:** Trace the rising blue curve to the amber peak at N=400, then note the red downward tail past N=400.
- **Key insight:** Best-of-N with a learned verifier yields massive gains up to a ceiling, beyond which oversampling finds false positives that game the verifier (and explodes inference cost).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-19.svg

```text
N: 25 (34.6%) -> 100 (38.3%) -> 400 (PEAK 39.6%) -> 1600 (38.3%) -> 3200 (37.2%, verifier hacking)
```

### Figure 2-20 (p. 101, PDF 125) — Constrained Structured Output Generation With guidance
- **What it shows:** Shows two concrete `guidance` Python snippets: (1) option-constrained generation via `select(['red', 'blue', 'green'])` outputting 'I like the color red', and (2) regex-constrained generation via `gen(regex='\d+')` solving Luke's 10-minus-3 balls question with guaranteed integer output 'Answer: 7'.
- **How to read:** Compare the constrained code lines on top of each card with the guaranteed format-compliant outputs highlighted below.
- **Key insight:** Constrained-generation libraries like guidance, outlines, and instructor enforce exact choices and regex/schema syntax directly during decoding.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-20.svg

```text
1) lm = llama2 + 'I like the color ' + select(['red','blue','green']) -> 'I like the color red'
2) lm += 'Answer: ' + gen(regex='\d+') -> 'Answer: 7'
```

### Figure 2-21 (p. 103, PDF 127) — Constrained Sampling via Logit Masking
- **What it shows:** Pipeline showing Input → Model → Full Vocab Logits → Filter (driven by grammar/schema Constraints e.g. '[red, green, blue]') → Valid Logits only → Softmax → Valid Probabilities.
- **How to read:** Trace left-to-right and see how the top amber Constraints box injects a mask into the Filter stage BEFORE Softmax runs.
- **Key insight:** Masking invalid logits before softmax makes syntax violations mathematically impossible, at the trade-off of grammar maintenance and verification latency.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-21.svg

```text
Input -> Model -> [Full Logits] -> [Filter <- Constraints] -> [Valid Logits] -> Softmax -> [Valid Probs]
```

### Figure 2-22 (p. 104, PDF 128) — Appending a Classifier Head to a Pretrained Base Model
- **What it shows:** Feature-based transfer architecture: Input → Pretrained Base Model → Embedding vector → Classifier Head → 3-class Logits ([Class 0], [Class 1], [Class 2]) → Softmax → Class Probabilities.
- **How to read:** Follow left-to-right noting that replacing the 100K-token generation head with a 3-class linear head structurally restricts outputs to the exact closed class set.
- **Key insight:** For closed-set classification, a finetuned classifier head eliminates generation format errors permanently while reusing foundation-model representations.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-22.svg

```text
Input -> [Pretrained Base] -> [Embedding] -> [Classifier Head] -> [3 Class Logits] -> [Softmax] -> [P(C0), P(C1), P(C2)]
```

### Figure 2-23 (p. 106, PDF 130) — Probabilistic Inconsistency on Identical Input (3/5 vs. 5/5)
- **What it shows:** Shows the exact same essay-grading prompt ('You're a critical and unbiased writing professor... Output: Essay score: {score} / 5') sent twice to ChatGPT producing two sharply different scores: 3/5 on the first run and 5/5 on the second run.
- **How to read:** Read the identical prompt card on the left branching into the red 3/5 and green 5/5 response cards on the right, then review the bottom mitigation bar.
- **Key insight:** Without explicit caching and deterministic sampling controls, probabilistic models create jarring scoring variance on identical inputs.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-23.svg

```text
[Same Essay Grading Prompt] --(Run 1)--> [ 3 / 5 ]
                            --(Run 2)--> [ 5 / 5 ]
```

### Figure 2-24 (p. 108, PDF 132) — Autoregressive Self-Delusion in LLaVA-v1.5-7B
- **What it shows:** Traces LLaVA-v1.5-7B asked to read ingredients off a white shampoo bottle: in Step 1 it erroneously generates 'The product is a bottle of milk', then conditions on its own false token in Step 2 to fabricate 9 dairy ingredients (Milk, Vitamin D, Vitamin A, Calcium, Phosphorus, Potassium, Sodium, Chloride, Protein).
- **How to read:** Compare the real Shampoo Bottle input on the left with the two-step red self-delusion cascade on the right.
- **Key insight:** Autoregressive models treat their own generated tokens identically to user-supplied ground truth—so one early misread snowballs into complete fabrication.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-24.svg

```text
[Shampoo Bottle Image] -> Step 1: "bottle of milk" (wrong token) -> Step 2: hallucinates 9 milk nutrients!
```

### Figure 2-25 (p. 109, PDF 133) — Snowballing Hallucinations on Primality of 9677 (Zhang et al., 2023)
- **What it shows:** Contrasts Session 1 ('Is 9677 a prime number?' → wrong assertion 'No' → snowballed fake factorization '9677 = 13 × 745', actually 9685) against Session 2 (fresh context 'Is 9677 divisible by 13?' → GPT-4 immediately answers 'No').
- **How to read:** Compare the red contaminated turn on top against the green stateless verification turn below.
- **Key insight:** Models will fabricate false arithmetic to stay consistent with an earlier wrong token in their own context, yet easily spot the error when queried cleanly in a separate session.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-25.svg

```text
Session 1: "Is 9677 prime?" -> "No, 9677 = 13 x 745" (FALSE snowball!)
Session 2: "Is 9677 divisible by 13?" -> "No" (TRUE — fresh context catches error!)
```

### Figure 2-26 (p. 110, PDF 134) — InstructGPT (SFT + RLHF) vs. SFT Alone Across 4 Benchmarks (Ouyang et al., 2022)
- **What it shows:** Four-panel benchmark comparison across GPT, SFT, and InstructGPT (SFT+RLHF): RealToxicity (↓: 0.233 / 0.199 / 0.196), TruthfulQA (↑: 0.224 / 0.206 / 0.413), API Hallucinations (↓: 0.414 / 0.078 / 0.172 — highlighted red!), and Customer Assistant Appropriate (↑: 0.811 / 0.880 / 0.902).
- **How to read:** Check the arrow direction on each panel (↓ lower better vs. ↑ higher better) and notice the red-bordered Hallucinations panel where SFT (0.078) beat InstructGPT (0.172).
- **Key insight:** RLHF improved TruthfulQA, toxicity, and overall human preference, yet empirically increased API hallucinations over SFT alone—proving alignment involves real multi-metric trade-offs.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-2-26.svg

```text
RealToxicity(↓): 0.233->0.199->0.196 | TruthfulQA(↑): 0.224->0.206->0.413 | Halluc(↓): 0.414->0.078(SFT)->0.172(RLHF!) | Approp(↑): 0.811->0.880->0.902
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [UPDATES] DeepSeek-R1 (Jan 2025, arXiv:2501.12948): Reinforcement Learning With Verifiable Rewards Induces Emergent Self-Verification & Long-CoT Distillation (2025-01-22)
- **Primary source:** https://arxiv.org/abs/2501.12948 (DeepSeek-AI (Daya Guo, Dejian Yang, Haowei Zhang et al.) · arXiv:2501.12948)
- **What changed:** DeepSeek-R1 demonstrated that pure Reinforcement Learning with Verifiable Rewards (RLVR via Group Relative Policy Optimization, GRPO—checking math/code correctness automatically without a learned neural reward model) incentivizes emergent long chain-of-thought reasoning, backtracking, and self-verification (DeepSeek-R1-Zero), and that distilling R1's reasoning traces into compact 7B–32B dense models dramatically outperforms applying RL directly to small base models.
- **Relation to Ch. 5:** Updates Chapters 2, 5, 7, and 8: expands Chapter 2's SFT -> RLHF/DPO post-training taxonomy with RLVR/GRPO as a mainstream third post-training pillar, confirms Chapter 5's warning that open-ended CoT inflates latency/tokens (requiring explicit reasoning-effort budgets), and validates Chapter 8's distillation thesis at frontier reasoning scale.
- **Engineering takeaway:** Route complex verifiable math/coding/planning tasks to reasoning models with capped thinking budgets (and skip redundant manual 'think step by step' prompts on native reasoning models), while using fast non-reasoning models for simple extraction and routing.
