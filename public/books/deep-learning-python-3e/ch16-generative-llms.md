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
