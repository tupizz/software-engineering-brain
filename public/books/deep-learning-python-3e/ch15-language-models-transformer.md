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
