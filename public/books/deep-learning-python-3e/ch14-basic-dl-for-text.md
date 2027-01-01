# DLWP3 Chapter 14: Basic deep learning for text

- **Book:** Deep Learning with Python, 3rd Edition (François Chollet, Matthew Watson)
- **Edition:** 3rd Edition MEAP V03 (Manning Publications, 2025)
- **Pages:** pp. 471–517 (PDF 476–522)
- **URL:** https://software-engineering-brain.vercel.app/books/deep-learning-python-3e/ch14-basic-dl-for-text
- **Verification:** 10/10 (2026-12-31) · Ledger 57/61 extracted

> **Plain-language summary:** Deep learning models do not 'understand' language like humans—they map raw text strings into statistical patterns over integer tokens. Before jumping to complex sequence models, engineer the tokenization pipeline (Standardization -> Splitting -> Indexing, with subword Byte-Pair Encoding eliminating out-of-vocabulary `[UNK]` tokens while keeping sequences compact) and establish fast bag-of-words baselines: on 20,000 IMDb reviews, a tiny 30,001-parameter bigram logistic regression reaches 90.12% test accuracy in under a minute on CPU, beating both a 15.4M-parameter one-hot Bidirectional LSTM (84.81%) and a 2.0M-parameter Embedding + Bi-LSTM trained from scratch (84.44%). Dense `Embedding` layers with `mask_zero=True` replace sparse 18-million-float inputs with compact learned geometry, and unsupervised CBOW pretraining on unlabeled reviews breaks small-data sequence overfitting—lifting the Bi-LSTM to 89.14% and setting the stage for contextual Transformers.

## §14.1–14.2 · From Rule-Based NLP to Modern Tokenization: Standardization, Splitting, Indexing & From-Scratch BPE (pp. 471–487)

> **Plain idea:** Natural languages evolved organically before anyone wrote grammar rules for them, which is why hand-coded linguistic rules failed for decades and statistical pattern recognition took over. Every deep learning text system begins by turning strings into integer IDs through three stages—**Standardization**, **Splitting (Tokenization)**, and **Vocabulary Indexing**—and modern LLMs overwhelmingly choose **subword Byte-Pair Encoding (BPE)** because it combines short sequences with zero out-of-vocabulary `[UNK]` tokens.

Sec. 14.1 — Natural vs. Machine Languages & The Arc of NLP (pp. 471–473): Unlike programming languages (where rules precede usage), natural languages evolved through chaotic human usage first, with grammar rules attempted only retroactively. Early 1950s NLP tried hardcoding linguistic rules: the famous **1954 Georgetown-IBM Russian-to-English demonstration** used just **6 grammar rules** and a **~200-word lookup table** to translate **60 handpicked sentences**, prompting headlines that machine translation would be solved within 5 years—until reality hit and a US government report sharply cut funding. By the late 1980s, statistical ML replaced hand-crafted rules (decision trees -> logistic regression); speech pioneer **Frederick Jelinek** famously quipped, *'Every time I fire a linguist, the performance of the speech recognizer goes up.'* In the 2010s, recurrent neural networks (**LSTMs**) enabled end-to-end sequence modeling, but struggled with long-range dependencies and inherently sequential (hard-to-parallelize) computation. Google's **Transformer** architecture solved parallelization and scaling, unlocking ChatGPT-era LLMs. Crucial reality check (p. 473): modern deep learning NLP does **not** literally 'understand' text in a human sense; it extracts and recombines statistical structure from text data.

Sec. 14.2 — The Three-Stage Text Preprocessing Pipeline (pp. 474–477, Fig. 14.1): Neural networks only accept numeric tensors, never raw strings. Converting raw text into numeric token tensors follows three stages: (1) **Standardization**—erasing encoding noise you do not want the model to waste capacity re-learning (lowercasing, removing punctuation, normalizing Unicode/diacritics). Historically, NLP also used **stemming** (`'running' -> 'run'`) or **lemmatization** (`'better' -> 'good'`), but **modern large-scale LLMs keep standardization very light** (often near-zero!) because capitalization, punctuation, tense, and plurality carry real semantic signal. (2) **Splitting (Tokenization)**—breaking text into units (characters, words, N-grams, or subwords). (3) **Indexing**—mapping each unique token in a finite **vocabulary** to an integer ID (`0` reserved for `[PAD]` padding, `1` often reserved for `[UNK]` unknown/out-of-vocabulary tokens).

Sec. 14.2.1 — Character vs. Word Tokenization on *Moby Dick* (pp. 477–481, Listings 14.1–14.4): Chollet builds both tokenizers from scratch in plain Python and benchmarks them on Melville's *Moby Dick* (test sentence: `'Call me Ishmael. Some years ago--never mind how long precisely.'`): (a) **Character tokenizer (`CharTokenizer`, Listings 14.1–14.2):** splits into single lowercase characters; tiny vocabulary of **64 tokens** covering the whole book with **zero `[UNK]`**, but turns that short opening sentence into **63 tokens**—forcing models to learn spelling from scratch over very long sequences. (b) **Word tokenizer (`WordTokenizer`, Listings 14.3–14.4):** uses regex splitting (separating punctuation as tokens); encodes the same line into just **13 tokens**, far shorter and semantically richer, **but** *Moby Dick* contains **~17,000 unique words**—capping `max_size=2,000` turns rare domain words like `'Ishmael'` or `'precisely'` into **`[UNK]`**, destroying meaning!

Sec. 14.2.2 — Subword Tokenization via Byte-Pair Encoding (BPE) & How to Choose (pp. 481–487, Listings 14.5–14.8): Originally invented as a **data compression algorithm by Phillip Gage in 1994** (and later adopted by GPT/ChatGPT), **Byte-Pair Encoding (BPE)** bridges character and word tokenization. Algorithm (`Listings 14.5–14.8`): (1) initialize the vocabulary with every base character (or byte) plus a special word-boundary marker (e.g., space/underscore prefix) so word boundaries survive decoding; (2) split every word in the corpus into its current symbol sequence and count frequencies of every adjacent token pair across the corpus; (3) **greedily merge the most frequent adjacent pair** into a single new subword token, add it to the vocabulary, and rewrite corpus words with that merge; (4) repeat until reaching `max_size` (`2,000` in Listing 14.7, taking ~1 minute on CPU). Result on *Moby Dick*: common words (`'call'`, `'years'`, `'never'`) become whole tokens while rare words (`'ishmael'`, `'precisely'`) decompose cleanly into known subword pieces—encoding the opening line into **16 tokens** with **ZERO `[UNK]` tokens across the entire novel**! **Practical Tokenizer Rule (p. 487):** (1) If using a **pretrained model**, you MUST use the **exact tokenizer** it was pretrained with (swapping tokenizers scrambles every ID!). (2) If training **from scratch**, **subword tokenization** is usually the default winner—except niche cases where **character-level** fits (e.g. spelling correction) or **word-level** fits (e.g. simple bag-of-words interpretability).

Scaling Limits of ASCII/Unicode & Word-Level Vocabularies (pp. 475, 481): Why not simply index character tokens via ASCII/Unicode code points (`ord('A') -> 65`, `ord('z') -> 122`)? Because that scales poorly across languages—**there are over a million characters in the Unicode specification** (p. 475), so building a data-driven **vocabulary** of tokens actually occurring in your training corpus is far more robust. Conversely, on modern web-scale corpora with **trillions of words**, a pure word-level vocabulary explodes into **hundreds of millions of terms**; aggressively capping vocabulary size forces too much text into `'[UNK]'`, discarding valuable information (p. 481).

BPE Lossless Compression Analogy & Listing 14.8 Rank-Ordered Inference Merging (pp. 481, 484–486): Subword tokenization repurposes **byte-pair encoding (BPE)**, a 1990s **lossless compression** algorithm (Phillip Gage, 1994), balancing two competing goals: **shorter token sequence length** (compressing example length) and a **small vocabulary** (fewer bytes needed to represent each token). During vocabulary training (Listing 14.7), `compute_sub_word_vocabulary()` stores both `vocab` and a `merges` dictionary mapping each learned pair `'first second'` to its integer **rank order** (earlier, more frequent merges have lower rank). At **inference time** (`SubWordTokenizer`, Listing 14.8, pp. 485–486), `split()` regex-splits input into words (`re.findall(r'[\w]+|[.,!?;]', inputs)`), inserts spaces between every character (`' '.join(re.findall(r'.', word))`), and calls `bpe_merge(word)`: inside a `while True` loop, it extracts all adjacent overlapping pairs (`re.findall(r'(?<!\S)\S+ \S+(?!\S)', word, overlapped=True)`), picks the **lowest-rank (earliest-learned / most frequent) merge** via `best = min(pairs, key=lambda pair: self.merges.get(pair, 1e9))`, breaks if `best not in self.merges`, substitutes every occurrence of `first second` with `firstsecond`, and repeats until no learned merge remains.

### Principle: Treat Tokenization as Compression + Vocabulary Engineering, Never an Afterthought
- **Rule:** Always match a pretrained model's exact tokenizer verbatim; when training from scratch, default to subword BPE with minimal destructive standardization so sequences stay short without creating `[UNK]` blind spots.
- **Rationale:** Tokenization directly sets both the sequence length the model must attend over and which distinctions (case, morphology, rare terms) survive into the input tensor.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet traces NLP history (1954 Georgetown-IBM 6-rule/200-word/60-sentence demo, Frederick Jelinek's linguist quote, 2010s LSTMs, Transformers, ChatGPT pattern-recognition reality check); defines Standardization -> Splitting -> Indexing (Fig. 14.1); explains why modern LLMs avoid heavy stemming/lemmatization; implements `CharTokenizer`, `WordTokenizer`, and Phillip Gage's (1994) BPE `SubWordTokenizer` from scratch on *Moby Dick* (`64` vocab / `63` tokens / `0 UNK` vs. `2,000` vocab / `13` tokens / rare `UNK` vs. `2,000` vocab / `16` tokens / `0 UNK`); and states the pretrained vs. from-scratch tokenizer selection rule (pp. 471–487, Listings 14.1–14.8).
- On pp. 475, 481, and 484–486, Chollet & Watson explicitly note that Unicode contains over a million characters (breaking naive `ord()` indexing), trillion-word datasets cause word vocabularies to reach hundreds of millions of terms, BPE is a 1990s lossless compression algorithm trading short token length against small vocabulary size, and Listing 14.8 (`SubWordTokenizer.bpe_merge`) applies learned merges in strict rank order (`min(pairs, key=lambda pair: self.merges.get(pair, 1e9))`).

**What we infer:**
- MEAP V03 erratum caught during visual inspection of Listing 14.5 (printed p. 482, PDF p. 487): the initialization loop writes `for word, count in counts:` instead of `for word, count in counts.items():`—running the verbatim snippet raises `ValueError: too many values to unpack` unless `.items()` is added. Also, production BPE tokenizers (SentencePiece, tiktoken, KerasHub) operate in C++/Rust over UTF-8 bytes so even unseen emojis/scripts never emit `[UNK]`.

*Worked example distills Listings 14.5–14.8 with the `.items()` bug fixed for runnable execution.*

### Worked Example (Created): From-Scratch Byte-Pair Encoding (BPE) Merge Loop on *Moby Dick* (Listings 14.5–14.8)
- **Scenario:** You need a 2,000-token vocabulary for *Moby Dick* (~17,000 unique words) that keeps sequence lengths close to word-level without turning `'Ishmael'` or `'precisely'` into `[UNK]`.
- **Implementation:** Count words with a word-boundary marker, split each word into initial characters, iteratively find and merge the single most frequent adjacent pair across all weighted word splits until `len(vocab) == 2000`, then greedily apply learned merges during encoding.

```text
from collections import Counter

def compute_sub_word_vocabulary(corpus_words, max_size=2000):
    counts = Counter(corpus_words)
    vocab = ["[UNK]"] + sorted({ch for w in counts for ch in w})
    # Note: MEAP V03 Listing 14.5 omits .items(); include .items() to run
    splits = {word: list(word) for word in counts}
    merges = []
    while len(vocab) < max_size:
        pair_counts = Counter()
        for word, count in counts.items():
            toks = splits[word]
            for i in range(len(toks) - 1):
                pair_counts[(toks[i], toks[i + 1])] += count
        if not pair_counts:
            break
        best_pair, _ = pair_counts.most_common(1)[0]
        merged = best_pair[0] + best_pair[1]
        vocab.append(merged)
        merges.append(best_pair)
        # Rewrite every word containing best_pair
        for word, toks in splits.items():
            out, i = [], 0
            while i < len(toks):
                if i < len(toks) - 1 and (toks[i], toks[i + 1]) == best_pair:
                    out.append(merged); i += 2
                else:
                    out.append(toks[i]); i += 1
            splits[word] = out
    return vocab, merges
```

- **Outcome:** On *Moby Dick*'s opening line: Char (`vocab=64`, `63` tokens, `0 UNK`) vs. Word (`vocab=2,000`, `13` tokens, rare words lost to `[UNK]`) vs. BPE (`vocab=2,000`, `16` tokens, **0 `[UNK]` across the whole novel**).

### How to Apply
1. First check if you are using a pretrained backbone (RoBERTa, Gemma, Llama)—if yes, load its exact paired tokenizer from KerasHub/Hugging Face and skip custom vocab building.
2. If training from scratch, inspect text domain artifacts (HTML tags like `<br />`, weird encodings) and strip only true noise—keep case/punctuation if semantic nuance matters.
3. Choose tokenizer granularity: Subword BPE for general NLP/generation, word-level for fast linear/bag-of-words baselines, character-level for typo/morphology-heavy tasks.
4. Reserve index `0` for `[PAD]` and reserve `[UNK]` (if non-byte-level), then verify round-trip `decode(encode(sample))` on edge-case inputs.
- **Where to use:** Every NLP, code, search, or multimodal text pipeline before feeding strings into an embedding or linear layer.
- **When NOT to use:** Never invent a custom tokenizer for an already-pretrained Transformer, and never run pure-Python BPE training on multi-gigabyte corpora (use SentencePiece/KerasHub C++ implementations instead).
- **Verification:** Measure the `[UNK]` rate on your validation set (target `0%` for BPE, `<2%` for word models) and inspect decoded round-trip strings to confirm whitespace and punctuation survive cleanly.

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Swapping tokenizers on a pretrained model—integer ID `412` means completely different words in two vocabularies, turning pretrained weights into random noise.
- [Anti-pattern] Applying aggressive stemming/lemmatization before feeding text to a deep sequence model or LLM—erasing tense, negation cues, and subtle register.
- [Anti-pattern] Forgetting to keep word-boundary markers in BPE so `decode()` cannot tell whether two subwords belong to the same word or separate words.

### Links
- [undefined] **undefined/undefined**: Chapter 15 applies these exact character, word, and pretrained RoBERTa subword tokenizers to language modeling, translation, and Transformer fine-tuning.
- [undefined] **undefined/undefined**: Connects directly to Chip Huyen's analysis of tokenizer fertility, context-window billing, and multilingual BPE inefficiencies in production LLMs.

- **Search terms:** NLP history, Georgetown IBM 1954, Frederick Jelinek linguist, text preprocessing pipeline, standardization splitting indexing, stemming lemmatization, CharTokenizer, WordTokenizer, Byte-Pair Encoding BPE, Phillip Gage 1994, SubWordTokenizer, Moby Dick tokenizer benchmark, UNK out of vocabulary, PAD token, história PLN, tokenização subpalavras, padronização texto

---

## §14.3–14.5 · Sets vs. Sequences: Raw IMDb Bag-of-Words Unigram (88.39%) & Bigram (90.12%) Baselines + CPU `tf.data` Pipelines (pp. 487–499)

> **Plain idea:** There are two fundamentally different ways to model text: treat a document as an unordered **set of words (bag-of-words / N-grams)** or as an ordered **sequence**. Always build the fast set baseline first—on raw IMDb movie reviews (`20k` train / `5k` val / `25k` test), a single-layer unigram logistic regression (`20,001` parameters) hits **88.39%** test accuracy in under a minute on CPU, and adding bigrams (`ngrams=2`, `30,001` parameters) pushes it to **90.12%**!

Sec. 14.3 — Two Paradigms: Sets vs. Sequences & Loading Raw IMDb (pp. 487–491, Listings 14.9–14.12): Unlike Chapter 4's pre-tokenized `keras.datasets.imdb`, Chapter 14 downloads Stanford's raw `aclImdb_v1.tar.gz` directory tree (`train/pos`, `train/neg`, `test/pos`, `test/neg`, plus `train/unsup/` unlabeled reviews). For supervised classification, **delete `train/unsup/` first** (Listing 14.9) so `text_dataset_from_directory` does not treat `unsup` as a 3rd class! Move **20%** of `train` (`5,000` files, seeded with `random.Random(1337)`) into `val/` -> **`20,000` train, `5,000` val, `25,000` test** (`batch_size=32`, Listings 14.11–14.12). Notice raw reviews contain HTML artifacts like `<br /><br />`.

Sec. 14.4 & 14.4.1 — Bag-of-Words Unigram Model (pp. 491–496, Fig. 14.2, Listings 14.13–14.16): A **bag-of-words** representation discards word order completely, turning each document into a binary multi-hot vector recording which vocabulary tokens appear at least once. Setup: `TextVectorization(max_tokens=20_000, split='whitespace', output_mode='multi_hot')` adapted ONLY on `train_ds.map(lambda x, y: x)` (zero validation leakage!). Mapping `train_ds`, `val_ds`, and `test_ds` through `text_vectorization` yields `(batch, 20000)` multi-hot vectors. Model (Listing 14.14): literally **logistic regression** — `Input((20000,)) -> Dense(1, activation='sigmoid')`, just **`20,001` parameters (`78.13 KB`)**, compiled with `optimizer='adam'`, `loss='binary_crossentropy'`, `metrics=['accuracy']`, trained with `EarlyStopping(monitor='val_loss', restore_best_weights=True, patience=2)`. Result (Fig. 14.2, Listing 14.16): stops around epoch 9 (~50% val->train gap, val plateaus smoothly ~`0.89` without catastrophic overfitting because a linear model has low capacity!), achieving **`88.39%` (`0.88388`) test accuracy** in under 1 minute on CPU!

Sidebar — *Preprocessing Text Efficiently* (p. 496): Why apply `TextVectorization` inside `dataset.map(..., num_parallel_calls=8)` BEFORE `model.fit()` instead of placing it as the first layer inside the model? Because string tokenization **must execute on CPU**, never GPU/TPU! Running it asynchronously in a multi-threaded `tf.data` input pipeline keeps the CPU feeding batches fast enough so the GPU remains the bottleneck (100% utilized) instead of stalling on string ops. Important multi-backend note (p. 496): **`tf.data` works seamlessly with ANY Keras 3 backend** — Chollet explicitly notes that the chapter's own training outputs were generated running Keras on the **JAX backend**! (When deploying for single-string inference, you can later wrap the same adapted `TextVectorization` layer around the trained model.)

Sec. 14.5 — Bigrams & The Exponential N-Gram Limit (pp. 496–499, Listings 14.17–14.19): Pure unigrams lose local word order (`'not good'` vs. `'good'`, `'United States'` vs. `'United'` + `'States'`). **N-grams** preserve tiny windows of local order while staying a bag-of-words set! Simply changing `TextVectorization(max_tokens=30_000, ngrams=2, output_mode='multi_hot')` (keeping both unigrams and 2-word pairs) and fitting the same 1-layer logistic regression (`30,001` parameters, `117.19 KB`) lifts IMDb test accuracy from `88.39%` to **`90.12%` (`0.90116`)**—beating all scratch recurrent models in the chapter! Why not push to 4-grams or 5-grams? **Combinatorial explosion**: the number of possible N-grams grows exponentially as `|V|^N`, creating massive sparse vocabularies where almost every higher-order N-gram appears once or never. Note also: Chollet observes that the simple binary `'multi_hot'` mode + `Dense(1)` is a fast linear benchmark; for multi-class or nuanced frequency tasks, TF-IDF (`output_mode='tf_idf'`) can also weight rare informative terms.

Sec. 14.3 Three-Way Word-Order Taxonomy (p. 488) & Sec. 14.5 Unigram vs. Bigram Frequency Competition (p. 497): Explicitly, Sec. 14.3 contrasts three ways to handle word order: (1) **set-based / bag-of-words models** that discard order completely, (2) **sequential models (RNNs / 1D convnets)** that ingest tokens strictly in sequence order, and (3) **hybrid Transformer models** that are inherently order-agnostic attention sets augmented with injected positional information. When adding bigrams (`ngrams=2`, `max_tokens=30_000`, Listing 14.17, p. 497), you have two vocabulary options: a bigram-only vocabulary, or letting **unigrams and bigrams compete by frequency for slots in the same 30,000-term vocabulary** (`TextVectorization(..., ngrams=2)` default)—for example, the frequent bigram `'United States'` enters the vocabulary ahead of a rarer unigram like `'ventriloquism'` if it occurs more often in the training text.

### Principle: Always Benchmark a Bag-of-Words Bigram Linear Model Before Building Sequence Models
- **Rule:** On any text classification task, adapt `TextVectorization(ngrams=2, output_mode='multi_hot')` strictly on training text, preprocess asynchronously on CPU via `tf.data.map()`, and train a 1-layer linear baseline first.
- **Rationale:** For topic/sentiment classification on modest datasets (~20k samples), local lexical presence carries most of the signal; a 30k-parameter linear bigram model trains in seconds, resists overfitting, and often beats complex from-scratch RNNs.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet contrasts set vs. sequence modeling; loads raw `aclImdb` (`20k` train / `5k` val / `25k` test after deleting `train/unsup`); trains unigram `TextVectorization(max_tokens=20_000, split='whitespace', output_mode='multi_hot')` + `Dense(1, sigmoid)` (`20,001` params, `78.13 KB`, `88.39%` test acc, Fig. 14.2); explains CPU-bound tokenization and multi-backend `tf.data` (explicitly noting JAX backend outputs); and upgrades to `max_tokens=30_000, ngrams=2` (`30,001` params, `90.12%` test acc) while explaining why 4-grams explode combinatorially (pp. 487–499, Listings 14.9–14.19).
- On p. 497, Chollet & Watson explain that `TextVectorization(max_tokens=30_000, ngrams=2)` allows both unigrams and bigrams to compete by frequency for the same vocabulary slots (illustrating `'United States'` beating `'ventriloquism'`).

**What we infer:**
- Notice `EarlyStopping(monitor='val_loss', restore_best_weights=True, patience=2)` is used across all IMDb experiments in Ch. 14—paired with `optimizer='adam'` (another 3rd-edition update over 2nd edition's `rmsprop` + `ModelCheckpoint`). Also note that because `Dense(1)` on 20k/30k binary features has convex logistic loss, it converges reliably without hyperparameter tuning, making it an ideal diagnostic baseline (Chapter 6's universal workflow).

*Worked example reproduces Listings 14.14, 14.17, and 14.18 directly from PDF pp. 498–503.*

### Worked Example (Created): 30,001-Parameter IMDb Bigram Logistic Regression (`90.12%` Test Accuracy, Listings 14.14, 14.17–14.19)
- **Scenario:** Establish a fast, leak-free, GPU-friendly text classification benchmark on 20,000 raw IMDb movie reviews before investing compute in recurrent or Transformer architectures.
- **Implementation:** Adapt a bigram `TextVectorization` layer on `train_ds` text only, vectorize train/val/test asynchronously via `tf.data.map(..., num_parallel_calls=8)`, and train a 1-unit sigmoid linear layer with Adam and `EarlyStopping`.

```text
import keras
from keras import layers

max_tokens = 30_000
text_vectorization = layers.TextVectorization(
    max_tokens=max_tokens,
    split="whitespace",
    ngrams=2,
    output_mode="multi_hot",
)
train_ds_no_labels = train_ds.map(lambda x, y: x)
text_vectorization.adapt(train_ds_no_labels)

bigram_train_ds = train_ds.map(lambda x, y: (text_vectorization(x), y), num_parallel_calls=8)
bigram_val_ds   = val_ds.map(lambda x, y: (text_vectorization(x), y), num_parallel_calls=8)
bigram_test_ds  = test_ds.map(lambda x, y: (text_vectorization(x), y), num_parallel_calls=8)

inputs = keras.Input(shape=(max_tokens,))
outputs = layers.Dense(1, activation="sigmoid")(inputs)
model = keras.Model(inputs, outputs)
model.compile(optimizer="adam", loss="binary_crossentropy", metrics=["accuracy"])

model.fit(
    bigram_train_ds,
    validation_data=bigram_val_ds,
    epochs=20,
    callbacks=[keras.callbacks.EarlyStopping(monitor="val_loss", restore_best_weights=True, patience=2)],
)
# Test accuracy: 0.90116 (90.12%) with only 30,001 params (117.19 KB)!
```

- **Outcome:** Unigram (`max_tokens=20_000`) reaches `88.39%` test accuracy (`20,001` params); Bigram (`max_tokens=30_000`, `ngrams=2`) reaches **`90.12%`** test accuracy (`30,001` params) in <1 minute on CPU.

### How to Apply
1. Remove any unlabeled/auxiliary subdirectories (like `train/unsup/`) before calling `text_dataset_from_directory()`.
2. Split validation deterministically from train BEFORE calling `text_vectorization.adapt(train_text_only)`.
3. Apply `text_vectorization` inside `tf.data.Dataset.map(..., num_parallel_calls=8)` so CPU string ops overlap with GPU/TPU training.
4. Run unigram (`ngrams=None`) then bigram (`ngrams=2`) with `Dense(1, sigmoid)` + `EarlyStopping(restore_best_weights=True)` to lock in a rock-solid baseline.
- **Where to use:** Text classification, spam/toxicity filtering, ticket routing, and baseline benchmarking—especially when labeled datasets are small-to-medium (1k–50k examples).
- **When NOT to use:** Tasks where exact syntax, long-range word order, or generative output is the core signal (translation, QA, code generation, summarization, subtle sarcasm across clauses).
- **Verification:** Verify `len(train_ds.class_names) == 2` (`['neg', 'pos']`), verify GPU utilization stays high (not starved by CPU tokenization), and check that bigram beats unigram on validation before moving to sequence models.

### Trade-Offs & Common Mistakes
- **** 
- **** 
- [Anti-pattern] Leaving `train/unsup/` in place when calling `text_dataset_from_directory()`—silently creating a broken 3-class problem with binary loss.
- [Anti-pattern] Adapting `TextVectorization` on `train + val + test` combined—leaking test vocabulary frequencies into preprocessing.
- [Anti-pattern] Placing `TextVectorization` inside the GPU training loop during multi-epoch training, stalling expensive accelerators on synchronous CPU string ops.

### Links
- [undefined] **undefined/undefined**: Reinforces Chapter 5's rule of fitting preprocessing strictly on training data and comparing against simple low-capacity baselines to diagnose overfitting.
- [undefined] **undefined/undefined**: Implements Chapter 6's universal ML workflow: verify data directory cleanliness, establish a fast linear baseline, and only scale complexity when justified.

- **Search terms:** sets vs sequences, bag of words, multi_hot, TextVectorization, aclImdb, train unsup delete, unigram 88.39, bigram ngrams=2 90.12, combinatorial explosion 4-grams, preprocessing text efficiently, CPU tokenization, tf.data JAX backend, conjuntos vs sequências, regressão logística texto

---

## §14.6 · Sequence Models, One-Hot Blowup vs. Dense Word Embeddings, `mask_zero=True` & Why Text Augmentation Is Hard (pp. 499–510)

> **Plain idea:** Feeding a 600-token sequence of 30,000-D one-hot vectors into a Bidirectional LSTM creates **18 million floats per review** and **15.4 million parameters**, training painfully slowly and scoring only **84.81%**. Swapping one-hot vectors for a learned dense **`Embedding(30_000, 64, mask_zero=True)`** cuts model size and compute by nearly **10×** (`1.99M` params) and teaches the LSTM to ignore trailing `[PAD]` zeros—yet training embeddings from scratch on just 20,000 reviews still overfits (`84.44%`), and naive word-swap text augmentation easily corrupts meaning.

Sec. 14.6 & 14.6.1 — Sequence Padding & One-Hot Bidirectional LSTM Bottleneck (pp. 499–503, Listings 14.20–14.24): To run batch computations efficiently in parallel on a GPU, **all inputs in a batch must form a rectangular (uniform-length) tensor** (p. 499), even though real IMDb reviews vary wildly in length; therefore, we truncate long reviews and pad short ones with `'[PAD]'` at index `0` via `TextVectorization(max_tokens=30_000, output_mode='int', output_sequence_length=600)` (Listing 14.20). Why `600`? Because the **average IMDb review is `233` words** and only **`5%` exceed `600` words**—truncating long tails while right-padding shorter reviews with **`0` (`[PAD]`)**. First naive attempt: write a custom `OneHotEncoding(depth=30_000)` layer (Listing 14.21, p. 501) built manually with `keras.ops`: flatten inputs (`flat_inputs = ops.reshape(ops.cast(inputs, 'int'), [-1])`), construct an identity matrix of all one-hot basis vectors (`one_hot_vectors = ops.eye(self.depth)`), gather per-token vectors (`outputs = ops.take(one_hot_vectors, flat_inputs, axis=0)`), and unflatten back to `ops.shape(inputs) + (self.depth,)` (producing shape `(32, 600, 30000)`—note: Listing 14.21 uses `ops.eye` + `ops.take`, NOT `ops.one_hot`!) feeding into `Bidirectional(LSTM(64)) -> Dropout(0.5) -> Dense(1, sigmoid)` (Listing 14.22). Cost catastrophe: each single review becomes `(600, 30000)` = **18,000,000 floating-point values** (99.997% zeros!), the Bi-LSTM explodes to **`15,393,409` parameters (`58.72 MB`)**, training crawls even on GPU, and test accuracy is only **`84.81%` (`0.84811`)**—worse than the 1-layer unigram baseline (`88.39%`)! (Chollet also adds a one-line forward reference to Chapter 15 on p. 501: while bidirectional sequence models work well for classification, text generation later requires unidirectional sequence models where each token state depends only on preceding tokens.)

Sec. 14.6.2 — Understanding Dense Word Embeddings & Semantic Geometry (pp. 503–506, Figs. 14.3–14.4): One-hot vectors are **binary, sparse, high-dimensional (`30,000-D`), hardcoded, and mutually orthogonal** (`'movie'` is mathematically just as unrelated to `'film'` as to `'tractor'`). **Word embeddings** are **dense, floating-point, low-dimensional (`64` to `1,024-D`), and learned from data** (Fig. 14.3). In a well-structured embedding space, **geometric distance** (cosine or L2) reflects semantic similarity AND **geometric directions** encode consistent relational transformations (Fig. 14.4): adding the same `'pet -> wild'` vector maps `Dog -> Wolf` and `Cat -> Tiger`, while `'canine -> feline'` maps `Dog -> Cat` and `Wolf -> Tiger`. Real-world analogies discovered in pretrained embeddings include `'king' + female_vector ≈ 'queen'` and `'king' + plural_vector ≈ 'kings'`. Crucial insight (p. 506): there is **no single universal 'best' word-embedding space**—a space ideal for movie sentiment differs from one ideal for legal contracts or French-to-English translation, so task-specific learning (or fine-tuning) matters.

Sec. 14.6.3 — The Keras `Embedding` Layer & `mask_zero=True` (pp. 506–509, Fig. 14.5, Listings 14.25–14.26): Conceptually, `layers.Embedding(input_dim=30_000, output_dim=64, mask_zero=True)` is a **differentiable lookup dictionary** backed by a `(input_dim, output_dim)` weight matrix (Fig. 14.5): it maps integer tensor `(batch, seq_len)` -> float tensor `(batch, seq_len, 64)` and updates rows via standard backpropagation. Total model size drops nearly **10×** from `15.39M` to **`1,986,177` parameters (`7.58 MB`)**, training vastly faster. Why is **`mask_zero=True`** essential? A short 4-word review (`'This movie was awful'`) gets padded with **596 trailing zeros (`[PAD]`)**! Without masking, the LSTM spends 596 timesteps churning through pad vectors, washing away its internal memory of `'awful'` before outputting the final hidden state! Setting `mask_zero=True` causes `Embedding` to emit a boolean mask `NotEqual(input, 0)` that Keras automatically propagates to downstream mask-aware layers (`Bidirectional(LSTM)`), instructing the RNN to **skip masked timesteps** and output the last real token's hidden state. Yet on 20k IMDb reviews trained from scratch, this model reaches only **`84.44%` (`0.84436`)** test accuracy—hitting **>99% training accuracy in ~5 epochs**! Why? **Data starvation / overfitting**: `20,000` reviews is simply too small to learn a rich 30,000-word 64-D embedding space AND recurrent sequence dynamics from scratch. Besides this implicit masking shorthand (`mask_zero=True`), Keras also supports **explicit or custom masking**: the **`LSTM` layer accepts an optional `mask` call argument** (`lstm_layer(inputs, mask=custom_mask)`, p. 508) whenever you need explicit control over which sequence positions are masked.

Sidebar — *Augmenting Text Data* (pp. 509–510): In computer vision (Chapter 8), random flips, crops, and rotations reliably fight small-data overfitting because they preserve class semantics. Why doesn't naive text augmentation (randomly swapping, deleting, inserting words, or replacing with thesaurus synonyms) work nearly as well? Because **natural language is discrete and brittle**—changing or deleting a single word (`'not'` or a subtle modifier) can completely flip sentiment or break grammar! Chollet notes that **using generative LLMs to synthesize realistic paraphrased or synthetic training examples** is the emerging, genuinely effective path for text augmentation. Bottom-line practical rule from the sidebar (p. 510): **it is usually a better idea to seek/collect more text examples than to sink time into naive text data augmentation techniques.**

### Principle: Replace Sparse One-Hot Inputs with Masked Dense Embeddings—and Watch for Small-Data Overfitting
- **Rule:** Always map integer token sequences through `Embedding(input_dim, output_dim, mask_zero=True)` rather than one-hot encoding, and whenever training accuracy races past 99% while validation stalls behind a bag-of-words baseline, reach for unsupervised pretraining rather than a bigger scratch RNN.
- **Rationale:** Embeddings compress 30,000-D orthogonal indicators into dense learnable coordinates (~10× fewer params) while `mask_zero=True` prevents trailing padding from erasing RNN hidden state—but learning semantics from scratch still demands far more text than 20k labeled samples provide.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet sets `output_sequence_length=600` (noting average IMDb length `233` words, only `5%` > `600`, `[PAD]` at index `0`); builds custom `OneHotEncoding(30_000)` + `Bidirectional(LSTM(64))` + `Dropout(0.5)` (`15,393,409` params, `58.72 MB`, `18M` floats/review, `84.81%` test acc); contrasts sparse hardcoded one-hot vectors vs. dense learned word embeddings (Fig. 14.3) and 2D semantic vector arithmetic (`Dog/Wolf/Cat/Tiger`, `king->queen`, Fig. 14.4); explains `Embedding` as a lookup table (Fig. 14.5) and `mask_zero=True` (`NotEqual(0)` mask forwarding, `1,986,177` params, `7.58 MB`, `84.44%` test acc, overfitting >99% train); and explains why naive word-swap text augmentation breaks meaning while LLM synthetic augmentation is emerging (pp. 499–510, Listings 14.20–14.26).
- Verified on pp. 499, 501, 508, and 510: GPU batch parallelism requires rectangular (uniform-length) tensors; Listing 14.21 builds `OneHotEncoding` using `ops.reshape` -> `ops.eye(self.depth)` -> `ops.take(..., axis=0)` -> `ops.reshape` (not `ops.one_hot`); `LSTM` accepts an optional `mask` call argument for explicit/custom masking (p. 508); and the text-augmentation sidebar explicitly advises seeking more text examples rather than sinking time into text augmentation (p. 510).

**What we infer:**
- Two MEAP V03 editorial quirks caught via visual inspection: (1) On printed pp. 504–506 (PDF pp. 509–511), the prose text references Figures `14.2`, `14.3`, and `14.4` off-by-one when referring to actual captions Figures `14.3`, `14.4`, and `14.5`. (2) On printed p. 508 (PDF p. 513), the `model.summary()` printout shows `Connected to` references (`input_layer_6`, `bidirectional_2`, `dropout_2`) that do not match the listed layer names (`input_layer_3`, `bidirectional_1`, `dropout_1`) due to notebook re-execution counters. Also note: in Keras 3, `mask_zero=True` works automatically with RNNs and `GlobalAveragePooling1D`, but custom layers must declare `self.supports_masking = True` or handle the `mask` argument in `call()`.

*Worked example reproduces Listings 14.20 and 14.25–14.26 directly from PDF pp. 505, 512–514.*

### Worked Example (Created): Padded Sequence Bi-LSTM with `Embedding(30_000, 64, mask_zero=True)` (Listings 14.20, 14.25–14.26)
- **Scenario:** Replace the 15.4M-parameter one-hot Bi-LSTM with a dense learned embedding that skips trailing `[PAD]` zeros cleanly.
- **Implementation:** Encode reviews to fixed length 600 (`output_mode='int'`), feed integer IDs into `Embedding(max_tokens, 64, mask_zero=True)` -> `Bidirectional(LSTM(64))` -> `Dropout(0.5)` -> `Dense(1, sigmoid)`.

```text
max_length = 600
max_tokens = 30_000
text_vectorization = layers.TextVectorization(
    max_tokens=max_tokens,
    split="whitespace",
    output_mode="int",
    output_sequence_length=max_length,
)
text_vectorization.adapt(train_ds.map(lambda x, y: x))

inputs = keras.Input(shape=(max_length,), dtype="int32")
x = layers.Embedding(input_dim=max_tokens, output_dim=64, mask_zero=True)(inputs)
x = layers.Bidirectional(layers.LSTM(64))(x)
x = layers.Dropout(0.5)(x)
outputs = layers.Dense(1, activation="sigmoid")(x)
model = keras.Model(inputs, outputs)
model.compile(optimizer="adam", loss="binary_crossentropy", metrics=["accuracy"])
# Total params: 1,986,177 (7.58 MB) — ~10x smaller than one-hot Bi-LSTM!
# Scratch test accuracy: 84.44% (overfits >99% train acc in 5 epochs).
```

- **Outcome:** Shrinks model from `15,393,409` params (`58.72 MB`) to `1,986,177` params (`7.58 MB`) and speeds up training dramatically, exposing the real bottleneck: 20k labeled reviews are too few to learn word embeddings from scratch (`84.44%` vs. `90.12%` bigram).

### How to Apply
1. Profile sequence length percentiles (mean, p95) before choosing `output_sequence_length` (IMDb: mean `233`, p95 `~600`).
2. Verify index `0` is strictly reserved for `[PAD]` in your tokenizer/TextVectorization layer.
3. Pass `mask_zero=True` on `layers.Embedding` whenever sequences contain right-padding fed into RNNs or pooling layers.
4. Compare scratch sequence val accuracy against your bigram baseline—if train acc spikes to >99% while val lags, switch to pretrained embeddings or pretrained Transformers.
- **Where to use:** Any neural sequence model ingesting discrete token IDs (text, categorical event streams, code tokens, recommender item IDs).
- **When NOT to use:** Never use `OneHotEncoding` on large vocabularies (`>1,000`) inside sequence models, and avoid training large scratch embedding matrices on tiny labeled corpora without pretraining.
- **Verification:** Inspect `model.summary()` to confirm parameter count equals `vocab * embed_dim + rnn_params` (not `vocab * 4 * units * 2` from one-hot), and test that appending extra `0` pads to a short input produces the exact same LSTM output when `mask_zero=True`.

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Forgetting `mask_zero=True` on padded RNN inputs—forcing the recurrent cell to step through hundreds of `[PAD]` tokens and erase the real sentence representation.
- [Anti-pattern] Using one-hot encoding for a 30,000-word sequence vocabulary (`(600, 30000)` = 18M floats per sample!), exhausting GPU memory and throughput.
- [Anti-pattern] Copying image-style random perturbations (random word drops/synonym swaps) blindly onto sentiment or legal text where a single word flips ground truth.

### Links
- [undefined] **undefined/undefined**: Applies Chapter 13's Bidirectional LSTM architecture to text, where both past and future sentence context carry genuine signal (unlike Jena weather forecasting).
- [undefined] **undefined/undefined**: Contrasts Chapter 8's label-preserving geometric image augmentations with discrete natural language, where tiny edits easily invert semantics.

- **Search terms:** sequence models text, output_sequence_length 600, average 233 words IMDb, OneHotEncoding 18 million floats, 15393409 params, Bidirectional LSTM 64, word embeddings, semantic vector arithmetic Dog Wolf Cat Tiger king queen, Keras Embedding layer, mask_zero True, NotEqual 0 mask, 1986177 params, augmenting text data synthetic LLM, embeddings densos, máscara padding

---

## §14.7–14.9 · Unsupervised Pretraining with CBOW Word2Vec (Mikolov et al. 2013) & Transfer to Bi-LSTM (84.44% -> 89.14%) (pp. 510–517)

> **Plain idea:** When labeled text is scarce, you can learn rich word geometry from **unlabeled text** via **self-supervised / unsupervised pretraining**. Chollet builds **Continuous Bag of Words (CBOW / Word2Vec)** from scratch on IMDb's labeled + unlabeled reviews (`train/pos`, `train/neg`, and `train/unsup/`), training a shallow network to predict each center word from its 8 surrounding context words (`context_size=4`, `window_size=9`). Copying those pretrained embedding weights into the Bi-LSTM (`lstm_embedding.embeddings.assign(cbow_embedding.embeddings)`) jumps test accuracy from **84.44% to 89.14%** (+4.7 points, beating the unigram baseline!)—introducing the core pretraining paradigm behind all modern NLP.

Sec. 14.7 — Unsupervised Representation Learning & CBOW Word2Vec (pp. 510–514, Fig. 14.6, Listings 14.27–14.30): Why did our scratch `Embedding + Bi-LSTM` stall at `84.44%`? Because `20,000` labeled reviews cannot teach the model the meaning of `30,000` words. Solution: **pretrain the embedding layer on an unsupervised pretext task** using **Word2Vec's Continuous Bag of Words (CBOW)** (Tomas Mikolov et al., 2013; Fig. 14.6). Core intuition (*distributional hypothesis*): words appearing in similar contexts share similar meanings, so predicting a missing center word from an unordered window of surrounding words forces the embedding matrix to place synonyms and semantically related words near each other! Data setup (Listing 14.27–14.28): re-load IMDb **WITH `train/unsup/` kept** (Chollet states `25,000` unlabeled + `25,000` labeled = **`50,000` total training reviews**), remove sequence padding (`output_sequence_length=None` so we never predict `[PAD]` tokens!), unbatch reviews, and slide a `tf.data` window of size **`window_size = 9`** (`context_size = 4` words left + `1` center target + `4` words right, `shift=1`, `drop_remainder=True`). Split each 9-token window into `(8 context tokens, 1 center target token)`, then **`batch(1024).cache()`**—caching the preprocessed sliding windows in RAM makes epochs 2–4 **>3× faster**! Architecture (Listing 14.29): `Input((8,)) -> Embedding(30_000, 64) -> GlobalAveragePooling1D() -> Dense(30_000)` (**`3,870,000` parameters, `14.76 MB`**), compiled with `optimizer='adam'`, `loss='sparse_categorical_crossentropy'`, trained for **4 epochs** (~`12%` accuracy over 30,000 possible words—strong signal given `0.003%` random chance!).

Sec. 14.8 — Priming the Bi-LSTM with Pretrained CBOW Embeddings (pp. 514–516, Listings 14.31–14.34): Instantiate a fresh `Embedding(30_000, 64, mask_zero=True) -> Bidirectional(LSTM(64)) -> Dropout(0.5) -> Dense(1, sigmoid)` classifier (`Listing 14.31`), copy the learned embedding table directly via **`lstm_embedding.embeddings.assign(cbow_embedding.embeddings)`** (`Listing 14.32`) while keeping it trainable so fine-tuning adapts the space to IMDb sentiment, and train with Adam + `EarlyStopping(patience=2)` (`Listing 14.33`). Result (`Listing 14.34`): test accuracy jumps from **`84.44%` -> `89.14%` (`0.89139`)**—a **+4.70 percentage point** leap that surpasses the bag-of-words unigram baseline (`88.39%`) and closes in on bigrams (`90.12%`)!

Sec. 14.9 — Limitations of Static Word Embeddings & Bridge to Chapter 15 (pp. 516–517): Why does CBOW + Bi-LSTM still trail modern Transformers (and even barely lose to simple bigrams at `90.12%`)? Two structural ceilings: (1) **Static, context-free embeddings**: CBOW assigns ONE fixed vector to `'bank'` regardless of whether the sentence talks about a `'river bank'` or `'bank account'`; (2) **Shallow pretraining**: only the first embedding lookup table was pretrained—the recurrent sequence layers still started random! In Chapter 15, pretraining an entire deep **Transformer** (RoBERTa / language models) produces **contextual representations** where every layer is pretrained, smashing past 90% easily.

### Principle: Unlock Unlabeled Data with Self-Supervised Pretraining Before Scaling Model Depth
- **Rule:** When labeled text is scarce, pretrain representations on unlabeled domain text (CBOW for static embeddings, or full pretrained language models in Ch. 15), remove padding before windowing, cache sliding-window batches, and transfer weights cleanly via `.embeddings.assign(...)`.
- **Rationale:** Self-supervised pretext tasks turn raw unlabeled text into millions of free training targets, teaching semantic geometry that prevents downstream sequence models from memorizing tiny labeled sets.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (3rd Edition MEAP V03 (Manning Publications, 2025)):**
- Chollet introduces Mikolov et al.'s (2013) CBOW Word2Vec (Fig. 14.6); keeps `train/unsup/` (`50,000` reviews as described on p. 510), strips sequence padding (`output_sequence_length=None`), builds sliding windows (`context_size=4`, `window_size=9`, `batch(1024).cache()` giving >3× speedup after epoch 1); trains `Embedding(30_000, 64) -> GlobalAveragePooling1D -> Dense(30_000)` (`3,870,000` params, `14.76 MB`, 4 epochs, ~`12%` acc); transfers via `lstm_embedding.embeddings.assign(cbow_embedding.embeddings)` to lift Bi-LSTM test accuracy from `84.44%` to `89.14%`; and summarizes Chapter 14's progression (pp. 510–517, Listings 14.27–14.34).

**What we infer:**
- Two MEAP V03 errata caught during visual inspection: (1) **Critical bug in Listing 14.29 (printed p. 513, PDF p. 518)**: the CBOW output layer writes `layers.Dense(max_tokens, activation='sigmoid')` paired with `loss='sparse_categorical_crossentropy'`! For 30,000-way mutually exclusive next/center-word classification, the activation MUST be `'softmax'` (or `from_logits=True` without activation)—using `'sigmoid'` with `sparse_categorical_crossentropy` mis-normalizes probabilities (note the book's own prose/Keras convention expects softmax!). (2) **Dataset count quirk (printed p. 510)**: Chollet states `unsup/` adds 25,000 reviews for 50,000 total; in the standard Stanford `aclImdb_v1.tar.gz` archive, `train/unsup/` actually contains 50,000 files (making 75,000 total with `pos`+`neg`). Also note: original Word2Vec papers used negative sampling/hierarchical softmax for speed on huge vocabularies rather than full 30k softmax.

*Worked example reproduces Listings 14.28–14.32 with `activation='softmax'` fixed (noting the MEAP V03 `sigmoid` typo in comments).*

### Worked Example (Created): CBOW Unsupervised Pretraining & Embedding Transfer into Bi-LSTM (`84.44% -> 89.14%`, Listings 14.28–14.34)
- **Scenario:** Leverage unlabeled IMDb movie reviews (`train/unsup/`) to learn a 64-D semantic word embedding table before supervised sentiment fine-tuning.
- **Implementation:** Create 9-token sliding windows (`context_size=4`), split into 8 context words predicting the center word, cache batches of 1024, train CBOW for 4 epochs, then assign `cbow_embedding.embeddings` into the Bi-LSTM's `Embedding` layer.

```text
context_size = 4
window_size = 2 * context_size + 1  # 9 tokens -> 8 context + 1 center target

def window_data(token_ids):
    num_windows = tf.maximum(tf.size(token_ids) - window_size + 1, 0)
    windows = tf.range(window_size)[None, :] + tf.range(num_windows)[:, None]
    return tf.gather(token_ids, windows)

def split_label(window):
    left, label, right = tf.split(window, (context_size, 1, context_size))
    return tf.concat((left, right), axis=0), tf.squeeze(label)

cbow_ds = (
    unlabeled_int_ds.unbatch()
    .flat_map(lambda x: tf.data.Dataset.from_tensor_slices(window_data(x)))
    .map(split_label, num_parallel_calls=8)
    .batch(1024)
    .cache()  # >3x faster on epochs 2-4!
)

inputs = keras.Input(shape=(2 * context_size,))
cbow_embedding = layers.Embedding(input_dim=30_000, output_dim=64)
x = layers.GlobalAveragePooling1D()(cbow_embedding(inputs))
# Note: MEAP V03 Listing 14.29 prints activation="sigmoid"; use "softmax" for 30k-way CE!
outputs = layers.Dense(30_000, activation="softmax")(x)
cbow_model = keras.Model(inputs, outputs)
cbow_model.compile(optimizer="adam", loss="sparse_categorical_crossentropy", metrics=["sparse_categorical_accuracy"])
cbow_model.fit(cbow_ds, epochs=4)

# Transfer learned embeddings into the Bi-LSTM classifier (Listing 14.32):
lstm_embedding.embeddings.assign(cbow_embedding.embeddings)
# Fine-tuning Bi-LSTM now reaches 89.14% test accuracy (up from 84.44% scratch!)
```

- **Outcome:** CBOW trains in 4 epochs (~12% 30k-way accuracy) with >3× cached speedup; transferring its embedding weights lifts Bi-LSTM test accuracy from `84.44%` to **`89.14%`** (+4.70%), beating unigrams (`88.39%`).

### How to Apply
1. Disable fixed sequence padding (`output_sequence_length=None`) before building sliding CBOW context windows so `[PAD]` tokens never pollute training targets.
2. Use `tf.data` windowing + large batch size (`1024`) + `.cache()` (when RAM allows) to keep GPU utilization high across epochs.
3. Ensure the vocabulary (`TextVectorization` mapping) used for CBOW pretraining is IDENTICAL to the downstream classifier's vocabulary.
4. Copy weights via `target_embedding.embeddings.assign(pretrained_embedding.embeddings)` and fine-tune downstream—or better yet, adopt a full pretrained Transformer (Chapter 15) when available.
- **Where to use:** Teaching unsupervised representation learning, lightweight CPU/edge NLP models with domain-specific corpora, or item/entity embedding pretraining (e.g. clickstream/product2vec).
- **When NOT to use:** Modern general-domain English/multilingual NLP where a pretrained Transformer (RoBERTa, DeBERTa, Gemma—Ch. 15–16) provides far stronger contextual representations out of the box.
- **Verification:** Verify `cbow_embedding.embeddings.shape == lstm_embedding.embeddings.shape`, confirm nearest neighbors of sample words (e.g. `'great'`, `'terrible'`) are semantically coherent before transfer, and confirm downstream test accuracy beats the scratch embedding model.

### Trade-Offs & Common Mistakes
- **** 
- [Anti-pattern] Leaving `output_sequence_length=600` enabled during CBOW windowing—wasting compute training the model to predict `[PAD]` from `[PAD]`.
- [Anti-pattern] Using `activation='sigmoid'` with `sparse_categorical_crossentropy` (the MEAP V03 Listing 14.29 typo) instead of `'softmax'` or `from_logits=True`.
- [Anti-pattern] Re-adapting a new `TextVectorization` layer for the downstream task instead of reusing the exact CBOW vocabulary—scrambling every pretrained row index!

### Links
- [undefined] **undefined/undefined**: Directly motivates Chapter 15's pretrained RoBERTa Transformer, which overcomes CBOW's static single-vector limitation with full-depth contextual pretraining.
- [undefined] **undefined/undefined**: Connects to Chip Huyen's foundational framing of self-supervised pretraining as the engine that converts abundant unlabeled web text into transferable representations.

- **Search terms:** CBOW, Continuous Bag of Words, Word2Vec, Mikolov 2013, unsupervised pretraining, self-supervised word embeddings, context_size 4 window_size 9, tf.data cache speedup, embeddings.assign, 89.14 percent IMDb, static vs contextual embeddings, pré-treino não supervisionado, transferência de embeddings

---

## All 6 Inspected Figures (Original Redraws)

### Figure 14.1 (p. 477, PDF 482) — The Three-Stage Text Preprocessing Pipeline & Tokenization Granularities
- **What it shows:** Raw string (`'The cat sat on the mat.'`) flowing through Standardization (`'the cat sat on the mat'`), Splitting (`'the', 'cat', ...`), and Vocabulary Indexing (`3, 26, 65, 9, 3, 133`), alongside the *Moby Dick* comparison of Character (64 vocab / 63 tokens), Word (2,000 vocab / 13 tokens + `[UNK]`), and Subword BPE (2,000 vocab / 16 tokens / 0 `[UNK]`).
- **How to read:** Follow the left column top-to-bottom for the three mandatory preprocessing stages, then compare the three granularity cards on the right to see why BPE wins the sequence-length vs. `[UNK]` trade-off.
- **Key insight:** Modern LLMs keep standardization minimal and rely on subword BPE to achieve short sequences with zero out-of-vocabulary blind spots.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-14-01.svg

```text
Raw Text -> Standardization -> Splitting -> Token IDs
'The cat sat.' -> 'the cat sat' -> ['the','cat','sat'] -> [3, 26, 65]
Granularities (Moby Dick): Char (63 toks, 0 UNK) | Word (13 toks, UNK!) | BPE (16 toks, 0 UNK)
```

### Figure 14.2 (p. 495, PDF 500) — IMDb Bag-of-Words Linear Classifier: Training vs. Validation Accuracy
- **What it shows:** 9-epoch learning curves for the 20,001-parameter unigram logistic regression (`EarlyStopping(patience=2)`), showing training accuracy rising smoothly to ~97.6% while validation accuracy plateaus cleanly around ~89.2% (`88.39%` test accuracy; `90.12%` with bigrams).
- **How to read:** Compare the dashed red training curve against the flat blue validation plateau—notice validation stops improving cleanly without crashing downward.
- **Key insight:** A simple linear model over multi-hot unigrams/bigrams has too little capacity to overfit catastrophically and already sets a formidable ~90% baseline on IMDb.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-14-02.svg

```text
Acc | 0.98                    --- Train (~97.6%)
    | 0.92          -------/
    | 0.88 ======================== Val plateau (~89.2% | Test: 88.39% / Bigram 90.12%)
    +---------------------------------> Epochs (1..9)
```

### Figure 14.3 (p. 504, PDF 509) — One-Hot Word Vectors vs. Learned Dense Word Embeddings
- **What it shows:** Side-by-side structural contrast between sparse, binary, 30,000-D orthogonal one-hot columns (`15.39M` Bi-LSTM params, `18M` floats/review) and compact, dense, 64–1,024-D learned floating-point embeddings (`1.99M` params, ~10× smaller and faster).
- **How to read:** Compare the single red spike inside each tall empty bar on the left against the fully colored dense float grid on the right.
- **Key insight:** Dense embeddings pack far more semantic information into ~500× fewer dimensions per token than one-hot encoding.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-14-03.svg

```text
One-Hot (30,000-D, 99.997% zeros, hardcoded): [0,0,...,1,...,0] -> 15.39M params
Embedding (64-D, dense floats, learned):      [-0.21, 0.84, 0.12, ...] -> 1.99M params (~10x smaller)
```

### Figure 14.4 (p. 505, PDF 510) — Toy 2D Word-Embedding Space & Semantic Vector Arithmetic
- **What it shows:** Four animal embeddings (`Dog`, `Cat`, `Wolf`, `Tiger`) arranged as a parallelogram in 2D space where parallel vectors encode `+wild` (`Dog -> Wolf`, `Cat -> Tiger`) and `+feline` (`Dog -> Cat`, `Wolf -> Tiger`), alongside real-world analogies (`king -> queen`, `king -> kings`).
- **How to read:** Follow the green vertical arrows (`+wild`) and amber horizontal arrows (`+feline`) to see how consistent vector offsets express grammatical and conceptual relationships.
- **Key insight:** In a good embedding space, both distances (similarity) and directions (relational transformations) carry structured meaning—and the optimal geometry is task-dependent.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-14-04.svg

```text
  Wolf ----(+feline)----> Tiger
   ^                        ^
(+wild)                  (+wild)
   |                        |
  Dog  ----(+feline)---->  Cat
```

### Figure 14.5 (p. 506, PDF 511) — Keras `Embedding` Layer: Differentiable Dictionary Lookup & `mask_zero=True`
- **What it shows:** Words (`'who'`, `'rabbit'`, `'arrow'`, `'lodge'`) mapped by the tokenizer to integer row indices (highlighting `'arrow'` -> row `3` -> `[-0.21, 0.84, 0.12, …]`) inside the `(input_dim, output_dim)` weight matrix, plus a callout showing how `mask_zero=True` skips row `0 [PAD]` in downstream LSTMs.
- **How to read:** Trace `'arrow'` through the Tokenizer into highlighted row 3 of the matrix, then read the right-hand green box explaining how `NotEqual(0)` masking protects short reviews from 596 trailing `[PAD]` zeros.
- **Key insight:** An `Embedding` layer is simply a trainable lookup table indexed by integers; enabling `mask_zero=True` is mandatory whenever padded sequences feed recurrent layers.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-14-05.svg

```text
"arrow" -> Tokenizer -> ID 3 -> Matrix[3] = [-0.21, 0.84, 0.12, ...]
ID 0 ([PAD]) -> mask_zero=True -> NotEqual(0) mask -> LSTM skips trailing pads!
```

### Figure 14.6 (p. 511, PDF 516) — Continuous Bag of Words (CBOW) Unsupervised Pretraining & IMDb Transfer
- **What it shows:** A sliding window (`'the quick [?] fox jumped'`) embedding 4 left + 4 right context words, averaging them via `GlobalAveragePooling1D`, and predicting the center word (`'brown'`) via `Dense(30,000)`, paired with the IMDb transfer results (`84.44% -> 89.14%`).
- **How to read:** Read top-to-bottom on the left for the shallow CBOW forward pass, then read the right-hand card for the exact IMDb hyperparameters (`context_size=4`, `batch=1024 + .cache()`, `3.87M` params, 4 epochs) and `+4.7%` transfer lift.
- **Key insight:** Predicting missing words from unlabeled context turns abundant raw text into a powerful pretrained embedding table that breaks small-dataset sequence overfitting.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/deep-learning-python-3e/fig-14-06.svg

```text
["the", "quick", ..., "fox", "jumped"] (8 context tokens)
   -> Embedding(30k, 64) -> GlobalAveragePooling1D -> Dense(30k) -> Target: "brown"
Transfer via embeddings.assign() -> Bi-LSTM IMDb test acc: 84.44% -> 89.14%!
```
