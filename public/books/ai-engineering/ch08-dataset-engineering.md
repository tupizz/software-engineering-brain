# AIE Chapter 8: Dataset Engineering

- **Book:** AI Engineering: Building Applications with Foundation Models (Chip Huyen)
- **Edition:** 1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)
- **Pages:** pp. 363–404 (PDF 387–428)
- **URL:** https://software-engineering-brain.vercel.app/books/ai-engineering/ch08-dataset-engineering
- **Verification:** 9.5/10 (2027-01-01) · Ledger 14/28 extracted

> **Plain-language summary:** A model's quality is bounded by its training data—which is why data effort exploded from 2 credited contributors on GPT-3 to 80+ on GPT-4 (11 senior researchers on ChatML alone). Dataset engineering revolves around three pillars: Quality (relevant, aligned, consistent, correctly formatted, sufficiently unique, compliant—where 1,000 curated LIMA examples rival GPT-4 43% of the time and 10K Yi examples beat hundreds of thousands of noisy ones), Coverage/Diversity (Llama 3's phase-specific mixes; Filtered Stack Exchange 3.83 beating wikiHow 3.49 and Unfiltered SE 3.33; Flan-PaLM's steep gains up to 282 tasks), and Quantity (PEFT on strong base models for small data vs. full FT on smaller models for large data, checking diminishing returns on 25%/50%/100% subsets). When human annotation bottlenecks scale or fails for AI-native workflows like API tool use, teams turn to procedural/simulation/AI-powered synthesis (Alpaca 52K, UltraChat, Reverse Instruction, Llama 3.1's 2.7M verified coding pairs, and Distillation)—bounded by four risks (quality control, superficial imitation, model collapse, obscure lineage)—followed by rigorous processing: manual inspection (15-minute rule), deduplication (0.1% repeated 100x degrades 800M to 400M!), cleaning (+20% accuracy, -60% tokens at Databricks), and exact train/serve format matching.

## §8.1 · Data-Centric AI & Data Curation: Quality, Coverage, Quantity, Acquisition & Annotation (pp. 363–380)

> **Plain idea:** Data-centric AI treats the dataset—not just the model architecture—as the primary performance lever. Effective curation balances three criteria like cooking ingredients: Quality (6 strict attributes—where 1,000 clean LIMA examples rival GPT-4), Coverage/Diversity (matching real user usage and scaling tasks up to 282+), and Quantity (proving lift on 50–100 examples and plotting 25%/50%/100% learning curves before spending big on annotation).

**Data-Centric AI & Task-Matched Formats:** Moving from **model-centric AI** (fixed dataset like ImageNet, vary model) to **data-centric AI** (fixed model, optimize dataset — Andrew Ng's 2021 competition, **DataComp** 2023 CLIP across 38 tasks & 2024 LM 412M–7B, **DataPerf**, **dcbench**) transformed team staffing: GPT-3 credited **2 people** for data; GPT-4 credited **80 people** (11 senior researchers on ChatML alone!). Match format to training phase: raw sequences (continued pre-training), `(instruction, response)` (SFT), `(instruction, winning, losing)` (preference FT), or `((instruction, response), score)` (reward modeling). Complex behaviors require specialized curation: **Chain-of-Thought** data nearly doubles accuracy on reasoning tasks (Chun et al., 2024) yet is tedious to author; **Tool-use** data often breaks with pure human demos because humans click web browsers while AI agents call APIs directly (Llama 3 added a **multi-message chat format** with source/destination headers + termination tokens so one AI turn can message both a code interpreter and the user). Curating also means *removing* unwanted behaviors (e.g., pruning arrogant unsolicited rewrites from chatbot training data) and choosing single-turn vs. multi-turn dialogues.

**Data Quality (Six Core Criteria):** Small high-quality data beats massive noisy data: **Yi (Young et al., 2024)** proved **10K** clean instructions beat hundreds of thousands of noisy ones; **LIMA (Zhou et al., 2023)** finetuned Llama-65B on just **1,000** curated examples and tied or beat GPT-4 **43%** of the time (though less robust than production models). High-quality finetuning data must satisfy **6 criteria**: (1) **Relevant** to the target task/era; (2) **Aligned with task requirements** (intentionally broader than merely *'accurate/correct'* because open-ended tasks may demand creativity, conciseness, or score+justification rather than single factual correctness — factual if factuality matters, creative if creativity matters, concise if conciseness matters; p. 368); (3) **Consistent** across examples and annotators (requires clear annotation guidelines); (4) **Correctly formatted** (no stray HTML, trailing spaces, float-stored-as-int bugs); (5) **Sufficiently unique** (avoiding bias and train/test leakage); (6) **Compliant** with laws/policies (no disallowed PII).

**Data Coverage / Diversity & Llama 3 Phase Mixes (Table 8-1 & Figure 8-1):** Data must reflect real-world diversity (long & short prompts, typos, languages, formats, topics; Nemotron emphasized task + topic + instruction diversity, while *The Data Addition Dilemma* Shen et al. 2024 warns heterogeneous data can sometimes hurt). **Llama 3's domain mix shifts dramatically across phases (Table 8-1):** Pre-training (`50%` General English, `25%` Math/reasoning, `17%` Coding, `8%` Multilingual — 42% math+code!), SFT (`52.66%` General, `21.19%` Math, `14.89%` Coding, `8.14%` Exam-like, `3.01%` Multilingual, `0.11%` Long context), Preference FT (`81.99%` General, `5.89%` Math, `6.93%` Coding, `5.19%` Multilingual — reflecting real user prompts; Meta also used **annealing** on small high-quality code+math slices with decaying LR, and scaling-law small-model pilots to choose mixes). **Zhou et al. (2023, Figure 8-1)** trained a 7B model on 2,000 examples across 3 conditions: **Filtered Stack Exchange (high quality + diverse) scored `3.83`**, crushing **wikiHow (high quality, low diversity: `3.49`)** and **Unfiltered Stack Exchange (low quality, diverse: `3.33`)**.

**Data Quantity, Ossification, Scaling Curves & Acquisition (Figures 8-2, 8-3, 8-4):** Required volume depends on **technique** (PEFT: hundreds–thousands; Full FT: tens of thousands–millions), **task complexity**, and **base model strength** (stronger bases need *fewer* finetuning examples — opposite of pre-training!). Beware **ossification (Hernandez et al., 2021)**: with millions of examples, pre-trained weights (especially in *smaller* models) can resist adaptation so training from scratch may beat finetuning. On **SNLI (Figure 8-2)**, at **100 examples (`n_epochs=16`)** stronger models dominate (`text-davinci-002 ~88%` vs. `ada ~57%`), whereas at **550K examples (`n_epochs=1`)** all 5 models converge (`~89%–93%`) → **Rule: small data → PEFT on strong base; large data → full FT on smaller base**. Always pilot with **50–100 clean examples** first (if zero lift, debug LR/data/prompts before scaling), plot **25%/50%/100% performance curves (Figure 8-3)** to check steep slope vs. diminishing-return plateau, and maximize **task diversity** (**Flan-PaLM, Chung et al. 2022, Figure 8-4**: sharp jumps from `9 → 282` tasks, gradual gains up to `1,836`). Also leverage staged warm-starts (`self-supervised → supervised`, `less-relevant tweets → product reviews`, `synthetic → real`). For acquisition, prioritize **your own application's data flywheel** (exact distribution match!), inspect 10 public repositories (Hugging Face, Kaggle, Google Dataset Search, Data.gov, ICPSR, UCI/OpenML, Open Data Network, AWS Open Data, TFDS, EleutherAI `lm-evaluation-harness` 400+ datasets, SNAP — always auditing sub-source licenses!), and invest heavily in **annotation guidelines** (LinkedIn cited guidelines as one of the hardest parts of their AI pipeline — shared directly with Ch. 4 eval guidelines).

### Principle: Optimize Quality and Diversity Before Volume—Pilot With 50–100 Examples and Plot Scaling Curves
- **Rule:** Start with 50–100 strictly audited examples across diverse real user patterns, match PEFT+strong-base for small datasets vs. full-FT+small-model for huge datasets, and measure 25%/50%/100% subset lift before funding more annotations.
- **Rationale:** Empirical scaling curves (LIMA, SNLI, Flan-PaLM) prove clean diverse data beats 10x noisy volume, and subset slope checks prevent paying for annotations past the diminishing-returns knee.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Notes GPT-3 (2 data contributors) -> GPT-4 (80 contributors, 11 on ChatML), defines Data-Centric AI (Andrew Ng, DataComp 38 tasks / 412M–7B, DataPerf, dcbench), CoT doubling accuracy (Chun et al. 2024), and Llama 3 multi-message tool chat format (pp. 363–367).
- Defines 6 quality criteria, cites Yi 10K and LIMA 1,000 (43% vs GPT-4), Llama 3 phase domain mixes (Table 8-1) + annealing, and Zhou et al. (2023) 7B experiment (3.83 vs 3.49 vs 3.33, Figure 8-1) (pp. 368–372).
- Explains ossification (Hernandez et al. 2021), SNLI 100 vs 550K (Figure 8-2), 50–100 pilot rule, staged warm-starts, 25%/50%/100% gain curves (Figure 8-3), Flan-PaLM 9→282→1,836 tasks (Figure 8-4), 10 public dataset portals, and LinkedIn annotation-guideline challenge (pp. 372–380).

**What we infer:**
- Sharing the exact same annotation rubric between your evaluation set (Ch. 4) and your SFT dataset prevents metric-training misalignment.

*The 50-example pilot and 25%/50%/100% learning-curve workflow operationalizes Chip Huyen's Data Quantity & Coverage framework (Figures 8-1..8-4).*

### Worked Example (Created): Budget-Constrained Dataset Pilot & Subset Scaling Slope Check ($10K Annotation Cap)
- **Scenario:** You have a $10,000 annotation budget ($2/example = max 5,000 examples) for domain QA and need to know whether to buy all 5,000 labels or stop early.
- **Implementation:** Annotate 100 diverse examples first with strict 6-criteria guidelines -> confirm clear LoRA lift -> scale to 1,000 -> train on 250 (25%), 500 (50%), 1,000 (100%) subsets and plot accuracy (Figure 8-3). Only spend the remaining $8,000 if slope stays steep (e.g., +8–10 pts/doubling) rather than plateauing (+0.5 pts).

```text
for frac in [0.25, 0.50, 1.00]:
    score = eval_lora(dataset.sample(frac=frac))
# Steep slope (e.g. 64% -> 74% -> 82%): double data!
# Plateau     (e.g. 81% -> 82% -> 82.4%): stop buying labels; improve diversity/model!
```

- **Outcome:** Prevents wasting 80% of annotation spend past diminishing returns while maximizing quality × task diversity.

### How to Apply
1. Audit existing internal application logs (data flywheel) and public datasets (checking sub-source licenses) first.
2. Write crisp annotation guidelines shared with Ch. 4 evals enforcing all 6 quality criteria.
3. Pilot on 50–100 examples, match PEFT+strong-base (small data) vs. full-FT+small-model (large data), and check 25%/50%/100% scaling curves.
- **Where to use:** Planning any SFT, preference-tuning, or reward-model dataset budget before hiring annotators.
- **When NOT to use:** Do not blindly trust commercial licenses on aggregated public datasets without auditing upstream sub-sources for restricted content. Do not purchase 50,000 manual annotations before validating positive lift on a 50–100 example pilot.
- **Verification:** Audit every new dataset against all 6 quality criteria (relevant, aligned, consistent, formatted, unique, compliant). Plot 25%/50%/100% learning curve slopes before committing budget to the next annotation wave.

### Trade-Offs & Common Mistakes
- **Small dataset + strong base model (PEFT) vs. Large dataset + smaller model (Full FT)?** SNLI experiments (Figure 8-2) show strong bases dominate at 100 examples (88% vs. 57%), while at 550K examples small models converge (~89–93%) and run far cheaper in production—though watch for ossification on very large datasets.
- [Anti-pattern] Using raw human web-browsing trajectories directly as API-calling agent training data without adapting them to efficient AI tool calls.
- [Anti-pattern] Assuming bigger datasets always beat smaller datasets—unfiltered diverse data (3.33) underperformed smaller filtered data (3.83).

### Links
- [complements] **ai-engineering/evaluation-methodology**: Reuses Chapter 4's annotation rubrics and evaluation criteria directly to define 'aligned' and 'consistent' training data.

- **Search terms:** data-centric AI GPT-3 2 people GPT-4 80 people ChatML DataComp DataPerf dcbench CoT tool use multi-message Llama 3 LIMA 1000 Yi 10K 6 quality criteria Table 8-1 annealing Zhou 2023 3.83 3.49 3.33 Figure 8-1 ossification SNLI Figure 8-2 50 examples Figure 8-3 Flan-PaLM 282 1836 Figure 8-4 data flywheel LinkedIn annotation guidelines

---

## §8.2 · Data Augmentation, AI-Powered Synthesis, Verification, Model Collapse & Distillation (pp. 380–396)

> **Plain idea:** Augmentation transforms real data; synthesis generates artificial data—boosting quantity, rare-case coverage, quality (e.g., AI tool calls or complex math), privacy (healthcare/finance), and model distillation. Modern AI synthesis (Self-Instruct/Alpaca, UltraChat, Reverse Instruction, Llama 3.1's 2.7M verified code pairs) shines wherever outputs are programmatically verifiable, yet faces four limits: quality control, superficial imitation, model collapse, and obscure data lineage.

**Augmentation vs. Synthesis & Five Motivations:** **Augmentation** derives new samples from *real* data (e.g., flipping a cat photo); **synthesis** generates artificial data mimicking real properties (historically `Faker`/`Chance` for testing). Five core motivations: (1) **Quantity** (rare weather, self-driving accidents); (2) **Coverage** (adversarial/toxic/rare classes — **TrueTeacher** Gekhman et al. 2022 synthesized factually inconsistent summaries; **Anthropic** Perez et al. 2022 generated evals for **154 AI behaviors** rivaling human quality); (3) **Quality** (API tool calls, hard math, more consistent preference ratings); (4) **Privacy** (synthetic patient records/insurance claims); (5) **Model Distillation**.

**Traditional Synthesis (Rule/Template, Perturbation, Simulation; Table 8-2):** (1) **Templates & procedural generation**: credit-card transaction templates, regex/math grammars — DeepMind's **AlphaGeometry (Trinh et al., 2024)** trained on **100M synthetic geometry examples**. (2) **Transformations & bias-mitigating swaps (Table 8-2)**: AlexNet image crops/flips; text synonym/counterfactual gender & name swaps (`She's a fantastic nurse` → `He's a fantastic nurse` / `She's a fantastic doctor`; `Mr. Alex Wang` → `Ms. Alexa Wang`; `Emily` → `Mohammed`); **Snap (2022)** synthesized diverse character skin tones/body types/expressions. (3) **Perturbation / noise**: *One Pixel Attack* (Su et al., 2017) fooled **67.97%** of CIFAR-10 and **16.04%** of ImageNet by flipping 1 pixel; training on corruptions (**ImageNet-C / ImageNet-P** 15 corruptions, Hendrycks & Dietterich 2019; **BERT** replacing **1.5%** tokens with random words) improves robustness. (4) **Simulation**: **CARLA**, Waymo **SimulationCity**, Tesla SF simulation, robotics coffee-pouring, **Sim2Real** gap, and API/agent action-sequence simulation.

**AI-Powered Synthesis & Landmark Pipelines (Figure 8-5):** Includes **API simulation** (**StableToolBench** Guo et al. 2024), **self-play** (OpenAI Dota 2 playing **180 years/day**, AlphaGo, simulated customer-vs-support agent negotiation), **paraphrasing** (**MetaMath** Yu et al. 2023 expanded 15K MATH/GSM-8K to **~400K**), **translation + back-translation verification** (low-resource languages like Quechua/Lao and code↔docs in Llama 3), **synthetic pre-training vs. post-training (p. 388):** synthetic data is intentionally used **far more in post-training than pre-training** for two reasons—(1) pre-training aims to expand factual world knowledge, which AI struggles to invent accurately (whereas AI excels at reformatting/aligning existing knowledge; though exceptions like **Cosmopedia** [25B tokens by Mixtral-8x7B] exist), and (2) post-training instruction/preference data demands the most manual human effort to annotate, and **position-swapped AI preference judging** (NVIDIA 2024 asks the AI judge twice with swapped order and keeps only unanimous winners). **Instruction synthesis patterns:** (a) **Topic-tree expansion** (**UltraChat** Ding et al. 2023: 30 topics × 30–50 subtopics); (b) **Self-Instruct / Alpaca (Figure 8-5)**: 175 human seeds → **52,000** GPT-3 pairs; (c) **Reverse Instruction** (Köksal/Li/Chen 2023): take high-quality human long-form text (books/Wikipedia) and synthesize prompts that elicit it—avoiding long-output hallucination and enabling iterative weak-model bootstrapping; (d) **Synthetic Long-Context QA**: chunk long docs (<8K), generate QA per chunk, then pair with full 128K doc; (e) **Llama 3.1's 2.7M Verified Coding Pipeline (Dubey et al., 2024)**: AI generates problem descriptions → CoT code solutions → AI unit tests → parser/linter/test feedback self-correction (**~20%** of initially buggy solutions self-corrected!) → cross-language code translation filtered by tests → code explanation/docs filtered by back-translation.

**Data Verification, Four Limits of Synthetic Data & Model Distillation:** People synthesize what they can verify: **functional execution** (code/tests/back-translation), **AI verifiers** (1–5 rubric judges, factual-consistency detectors, real-vs-synthetic classifiers, NeurIPS-acceptance predictors, topic/outlier filters), and **Self-Instruct heuristics** (drop repetitive examples, too-short/too-long, same-instruction-different-responses, output-repeats-input). **Four critical limits:** (1) **Quality control** ('garbage in, garbage out'); (2) **Superficial imitation** (*The False Promise of Imitating Proprietary LLMs*, Gudibande et al. 2023 — student copies teacher's style while hallucinating reasoning); (3) **Model Collapse** (Shumailov et al. 2023 / *Nature* July 2024 — recursive training on synthetic outputs over-represents probable modes and erases rare tails; **Gerstgrasser et al. 2024** prove mixing synthetic + real data prevents collapse, while **Nemotron-4 340B** used **98%** synthetic post-training in 1 iteration and **Taori & Hashimoto 2023** showed feedback loops amplify dataset biases); (4) **Obscure data lineage** (hidden copyright or benchmark contamination inherited from the generator model). **Model Distillation (Hinton et al., 2015):** trains smaller/faster student on teacher outputs (**DistilBERT**: `-40%` size, `97%` comprehension, `60%` faster; **Alpaca**: Llama-7B = `4%` size of 175B `text-davinci-003`; **BuzzFeed**: LoRA Flan-T5 cut inference cost **`80%`**; check model licenses prohibiting distillation!). Notably, synthetic training can also make a student *stronger* than its teacher (e.g., **Nemotron-4-340B-Instruct** finetuned on data from smaller **Mixtral-8x7B** [56B MoE]; Llama 3 proved self-generated data improves a model *only when rigorously verified*).

### Principle: Synthesize What You Can Programmatically Verify, Mix With Real Data to Prevent Collapse, and Audit Generator Lineage
- **Rule:** Pair every AI synthesis pipeline with automated verification (tests, parsers, back-translation, or position-swapped AI verifiers), anchor with real human data to avoid model collapse, and verify teacher-model license & benchmark contamination.
- **Rationale:** Unverified synthetic data amplifies biases, triggers superficial style mimicry, and risks copyright/eval contamination, whereas execution-verified pipelines (like Llama 3.1's 2.7M coding pairs) reliably scale high-signal training data.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Defines augmentation vs. synthesis, 5 motivations (TrueTeacher, Anthropic 154 behaviors), traditional rules/AlphaGeometry 100M, counterfactual bias swaps (Table 8-2), One Pixel Attack (67.97% CIFAR-10 / 16.04% ImageNet), ImageNet-C/P, BERT 1.5%, Snap 2022, and CARLA/SimulationCity/Sim2Real (pp. 380–386).
- Details StableToolBench, Dota 2 (180 yrs/day), MetaMath (15K->400K), back-translation, Cosmopedia 25B, NVIDIA position-swapped preference judging, UltraChat, Alpaca 175->52K (Figure 8-5), Reverse Instruction, long-context synthesis, and Llama 3.1's 2.7M coding pipeline (20% self-corrected) (pp. 386–391).
- Covers verification heuristics (Self-Instruct 4 rules), 4 synthetic limits (Gudibande superficial imitation, Shumailov model collapse vs. Gerstgrasser mixing real+synthetic, Nemotron-4 98% synthetic, Taori & Hashimoto bias loops, obscure lineage), and Model Distillation (DistilBERT, Alpaca 4%, BuzzFeed -80% cost, Nemotron-4-340B > Mixtral-8x7B) (pp. 391–396).

**What we infer:**
- When generating long-form outputs (reports, essays, code docs), prefer Reverse Instruction over forward synthesis to drastically reduce hallucination rates.

*The synthetic code & preference verification gate below combines Llama 3.1's execution-feedback self-correction loop (p. 391) with NVIDIA's dual-order judging (p. 388).*

### Worked Example (Created): Execution-Verified Synthesis & Position-Swapped AI Preference Filtering
- **Scenario:** Generate 20,000 synthetic coding/reasoning SFT pairs and preference triplets without suffering superficial imitation, position bias, or model collapse.
- **Implementation:** Generate problems -> CoT solutions -> AI unit tests -> run parser/linter/tests; feed failures back for self-correction (recovering ~20% like Llama 3.1) and drop anything failing tests. For preference triplets, judge (A, B) AND (B, A) and keep only unanimous winners (NVIDIA 2024). Mix with curated real human examples (Gerstgrasser et al. 2024) to prevent collapse.

```text
def verify_preference(prompt, a, b, judge):
    w1 = judge(prompt, first=a, second=b)
    w2 = judge(prompt, first=b, second=a)
    return w1 if w1 == w2 else None  # cancels first-position bias!
```

- **Outcome:** Yields verifiable, bias-resistant training data that scales far faster than pure manual annotation while protecting against collapse.

### How to Apply
1. Verify generator model license allows synthetic training / distillation before generating any tokens.
2. Prefer verifiable domains (parsers, unit tests, back-translation) or Reverse Instruction on real human long-form text.
3. Anchor synthetic data with real human data, swap judge order on preference data, and apply Self-Instruct heuristic filters.
- **Where to use:** Scaling code/math/tool-use datasets, privacy-restricted healthcare/finance synthetic records, counterfactual bias balancing, and cost-cutting distillation.
- **When NOT to use:** Do not distill outputs from a proprietary API model whose Terms of Service forbid training competing or downstream models. Do not recursively train generation after generation solely on unmixed synthetic data without anchoring to fresh real-world distributions.
- **Verification:** Check generator model license terms before launching any synthetic dataset or distillation run. Measure exact filter pass rate and sample 50 synthetic examples manually to inspect for superficial mimicry or hallucinated reasoning.

### Trade-Offs & Common Mistakes
- **Forward synthesis vs. Reverse Instruction for long-form tasks?** Forward AI synthesis hallucinates more as response length grows; Reverse Instruction takes verified human long-form documents and synthesizes short prompts, slashing hallucination while keeping rich outputs.
- [Anti-pattern] Accepting single-pass AI preference judgments without swapping response order to cancel first-position bias.
- [Anti-pattern] Using an LLM to evaluate a distilled student model on a benchmark the teacher model may already have seen (silent contamination).

### Links
- [extends] **ai-engineering/finetuning**: Provides the exact data-generation and distillation machinery (Alpaca, BuzzFeed -80% cost, Nemotron-4) behind Chapter 7's Distillation Path.

- **Search terms:** data augmentation data synthesis TrueTeacher Anthropic 154 behaviors AlphaGeometry 100M Table 8-2 One Pixel Attack 67.97% ImageNet-C BERT 1.5% Snap CARLA Sim2Real StableToolBench self-play Dota 2 180 years MetaMath back-translation Cosmopedia UltraChat Self-Instruct Alpaca 52000 Figure 8-5 reverse instruction Llama 3.1 2.7M 20% self-corrected Gudibande superficial imitation model collapse Shumailov Gerstgrasser Nemotron-4 98% obscure lineage distillation DistilBERT BuzzFeed 80%

---

## §8.3 · Data Processing Pipeline: Inspect, Deduplicate, Clean & Filter, and Exact Chat Formatting (pp. 396–404)

> **Plain idea:** Raw curated or synthetic data must pass four disciplined processing stages—ordered to save compute, smoke-tested on small slices, and NEVER mutated in place: (1) Inspect distributions and stare at raw examples for 15 minutes; (2) Deduplicate aggressively (repeating just 0.1% of data 100x degrades an 800M model to 400M!); (3) Clean HTML/PII/toxicity and filter low-quality or fatigue-degraded rows; (4) Format to the exact model chat template and freeze train/inference prompt parity.

**Three Golden Pipeline Engineering Rules:** Because large-scale processing takes hours or days: (1) **Order stages to save compute** (deduplicate before cleaning if cleaning is slower; filter low quality before deduplicating if deduplication is slower); (2) **Always run trial scripts on a small slice** before full execution; (3) **Never modify data in place**—preserve raw immutable copies for other teams and bug recovery.

**Stage 1 — Inspect Data (Figures 8-6 & 8-7):** Audit provenance, token/input/output length distributions, special tokens, topics, languages, and annotator score distributions (checking inter-annotator disagreement and outliers). **Peng et al. (2023, Figures 8-6 & 8-7)** compared GPT-4 vs. GPT-3 on identical prompts using **`(verb, direct object noun)` pair frequencies** (`5,229` vs. `6,133` unique pairs) and **log-scale output length histograms** (revealing GPT-4's broader lexical distribution and longer outputs). Above all, automate nothing before **manual inspection**: Chip Huyen notes staring at raw data for **15 minutes** saves hours of debugging—quoting OpenAI co-founder **Greg Brockman**: *'Manual inspection of data has probably the highest value-to-prestige ratio of any activity in machine learning.'* Annotate a few rows yourself to verify trustworthiness.

**Stage 2 — Deduplicate Data (Table 8-3):** Duplicates skew label priors (in **Table 8-3**, triplicating `{item: pencil, color: red} -> $20` teaches the model that red items are expensive) and cause **train/test leakage** when split randomly. Shocking empirical proof: **Anthropic (Hernandez et al., 2022)** showed repeating just **`0.1%` of training data `100` times** degraded an **800M** model down to the performance of a **400M** model—even though **90%** of training tokens remained unique! Deduplication operates at multiple granularities (**whole-document, intra-document paragraphs, cross-document quotes**; exact vs. 80% overlap) using three algorithmic families: (1) **Pairwise comparison** (exact, n-gram, fuzzy, semantic — expensive at scale); (2) **Hashing** (**MinHash**, **Bloom filter** — bucketed fast checks; e.g., `datasketch`, Chip Huyen's `lazyNLP`); (3) **Dimensionality reduction + ANN vector search** (Ch. 6). Tools: `dupeGuru`, `Dedupe`, `datasketch`, `TextDistance`, `TheFuzz`, `deduplicate-text-datasets`, `lazyNLP`.

**Stage 3 & 4 — Clean/Filter & Format Data (Table 8-4):** **Cleaning** strips scraped formatting junk: **Databricks** improved model accuracy by **`+20%`** while cutting input token lengths by **`-60%`** simply by removing extraneous Markdown and HTML tokens! Scrub PII/copyright/toxicity and disallow restricted fields (`zip code`, `name`, `gender`). Watch subtle quality heuristics—**Kern et al. (2024)** discovered annotations produced in the **second half of an annotation session** have lower quality due to annotator fatigue/boredom! When compute-bound, apply **active learning**, **importance sampling**, or **data pruning** (Sorscher et al., 2022). **Formatting:** Every model expects its exact tokenizer and **chat template** (Ch. 5). When graduating from few-shot prompting to SFT, strip verbose instructions and examples into concise training pairs (**Table 8-4**: `burger -->` / `edible`, `car -->` / `inedible`, `mushroom -->` / `edible`), slashing inference prompt tokens. **Critical production rule — exact train/serve format parity:** if trained on `'burger -->'`, serving `'burger'` (missing arrow), `'Item: burger -->'` (extra prefix), or even `'burger --> '` (trailing space!) will silently degrade model predictions!

### Principle: Inspect Manually for 15 Minutes, Deduplicate Before Splitting, Strip Formatting Noise, and Lock Exact Train-Serve Prompt Parity
- **Rule:** Never mutate raw datasets in place; deduplicate (MinHash/Bloom/semantic) BEFORE creating train/val/test splits, scrub HTML/PII/fatigue-degraded annotations, and assert byte-for-byte chat-template and delimiter parity between training and inference.
- **Rationale:** 0.1% repeated 100x halves effective model scale (800M→400M), stray Markdown/HTML costs 20% accuracy and 60% tokens, and a single trailing space mismatch breaks finetuned formatting.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- States 3 pipeline tips (order for compute, trial runs, never edit in place), cites Peng et al. (2023) verb-noun & length distributions (Figures 8-6 & 8-7), 15-minute manual inspection rule, and Greg Brockman quote (pp. 397–399).
- Presents toy duplicate bias table (Table 8-3), Anthropic 0.1% × 100 -> 800M degraded to 400M (Hernandez et al. 2022), 3 duplication granularities, 3 methods (pairwise, MinHash/Bloom filter, dim-reduction), and 7 libraries including lazyNLP (pp. 399–400).
- Cites Databricks HTML/Markdown cleanup (+20% accuracy, -60% tokens), Kern et al. (2024) second-half annotator fatigue, Sorscher et al. (2022) data pruning, food classification SFT table (Table 8-4), and exact delimiter/trailing-space mismatch bugs (pp. 401–403).

**What we infer:**
- Share one single versioned formatting function between your training data builder and production inference service so trailing-space or prefix drift becomes structurally impossible.

*The immutable processing pipeline & parity test below encodes Chip Huyen's processing rules, Anthropic's deduplication finding, and the trailing-space trap (pp. 397–403).*

### Worked Example (Created): Leak-Free Deduplication & Shared Train/Serve Chat-Template Parity Test
- **Scenario:** A scraped 200K-row customer-review dataset contains HTML tags, 12% near-duplicate reviews, and a subtle trailing space added by the production API wrapper.
- **Implementation:** Keep raw file read-only -> strip HTML/Markdown & PII first (Databricks +20% accuracy, -60% tokens) -> deduplicate via MinHash BEFORE train/test split (blocking 0.1%×100 degradation & leakage) -> inspect 50 rows manually (15-min rule) -> route both SFT builder and inference server through one shared `format_prompt()` function tested for zero trailing spaces.

```text
def format_food_prompt(item: str) -> str:
    return f'{item.strip()} -->'  # shared by BOTH SFT dataset builder & prod inference!
assert format_food_prompt('burger') == 'burger -->'
assert not format_food_prompt('burger').endswith(' ')
```

- **Outcome:** Eliminates train/test contamination, boosts accuracy +20% while cutting tokens 60%, and prevents silent format-drift failures in production.

### How to Apply
1. Preserve raw immutable data, order stages to minimize compute, and trial-run scripts on small slices first.
2. Plot distributions (lengths, verb-noun pairs, annotator scores) AND inspect raw rows manually for 15 minutes.
3. Deduplicate (MinHash/Bloom/semantic) BEFORE splitting, scrub HTML/PII/fatigue-degraded rows, and share one exact chat-template formatter between train and serve.
- **Where to use:** Every raw, scraped, annotated, or synthetic corpus prior to pre-training, SFT, or preference finetuning.
- **When NOT to use:** Do not strip HTML or Markdown tags if your target task is specifically generating or parsing HTML/Markdown code. Do not run O(N^2) pairwise fuzzy deduplication on multi-million-row datasets when MinHash/Bloom filters scale linearly.
- **Verification:** Compute exact & near-duplicate overlap between train and validation/test sets—must be 0%. Run a unit test asserting that the tokenized prompt at inference matches the training prompt tokens byte-for-byte.

### Trade-Offs & Common Mistakes
- **Pairwise semantic deduplication vs. MinHash / Bloom filter hashing?** Pairwise comparison catches subtle paraphrases but explodes quadratically O(N^2); MinHash and Bloom filters scale linearly to millions of documents by bucketizing near-duplicates.
- [Anti-pattern] Splitting train/test BEFORE deduplicating—silently leaking exact or near-exact duplicates into the test set and inflating eval scores.
- [Anti-pattern] Sending a trailing space (`'burger --> '`) or extra prefix (`'Item: burger -->'`) at inference when training rows used `'burger -->'`.

### Links
- [extends] **ai-engineering/prompt-engineering**: Connects directly to Chapter 5's chat templates and model-specific special tokens that must match identically between SFT and inference.

- **Search terms:** data processing inspect data Figure 8-6 Figure 8-7 Peng 2023 verb noun response length 15 minutes Greg Brockman deduplicate Table 8-3 Anthropic 0.1% 100 times 800M 400M Hernandez 2022 MinHash Bloom filter lazyNLP datasketch clean filter Databricks HTML 20% 60% Kern 2024 annotator fatigue data pruning Sorscher format data chat template Table 8-4 trailing space

---

## All 7 Inspected Figures (Original Redraws)

### Figure 8-1 (p. 372, PDF 396) — Quality + Diversity Outperforms Either Alone (Zhou et al., 2023)
- **What it shows:** 7B model finetuned on 2,000 examples: Filtered Stack Exchange (3.83) beats wikiHow (3.49) and Unfiltered Stack Exchange (3.33).
- **How to read:** Compare the three 2,000-example bar heights and red error bars from left (wikiHow) to right (Filtered Stack Exchange).
- **Key insight:** Neither quality alone (3.49) nor diversity alone (3.33) matches quality + diversity combined (3.83).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-8-1.svg

```text
wikiHow(Qual,LowDiv): 3.49 | Unfiltered SE(LowQual,Div): 3.33 | Filtered SE(Qual+Div): 3.83 [WINNER]
```

### Figure 8-2 (p. 374, PDF 398) — Base Model Strength vs. Dataset Size on SNLI
- **What it shows:** At 100 examples (16 epochs), advanced bases win decisively (88% vs. 57%); at 550K examples (1 epoch), all five models converge (~89–93%).
- **How to read:** Compare the top/left 100-example spread (57%–88%) against the bottom/right 550K-example convergence (~89%–93%).
- **Key insight:** Small data rewards PEFT on stronger bases; huge data lets cheap small models match flagship accuracy.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-8-2.svg

```text
100 ex: ada 57% -> text-davinci-002 88%  |  550K ex: ada 89% .. text-davinci-002 93% (all converge)
```

### Figure 8-3 (p. 376, PDF 400) — Performance Gain Curve vs. Dataset Size (Diminishing Returns)
- **What it shows:** Finetuning on 25%, 50%, and 100% subsets reveals whether you are on the steep ROI slope or past the plateau knee.
- **How to read:** Follow the curve slope across 25%, 50%, and 100% dataset slices to spot the steep ROI zone vs. plateau.
- **Key insight:** Diminishing returns mean doubling dataset size yields large gains early and tiny marginal lift past the knee.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-8-3.svg

```text
Perf vs Examples: [Steep ROI (+10 pts/1K)] ---> [Knee] ---> [Plateau (+0.5 pts/doubling)]
```

### Figure 8-4 (p. 377, PDF 401) — Task Diversity Scaling on Held-Out Tasks (Flan-PaLM, Chung et al., 2022)
- **What it shows:** Across 8B, 62B, and 540B models, performance rises sharply from 9 to 282 finetuning tasks and continues gradually to 1,836.
- **How to read:** Track all three model curves (8B, 62B, 540B) across task counts 0, 9, 89, 282, 682, and 1,836.
- **Key insight:** Task diversity drives steep held-out gains up to 282 tasks across every model scale, continuing modestly to 1,836.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-8-4.svg

```text
Tasks 0->9->89->282->1836: 540B(49->58.6%), 62B(29->39.2%), 8B(7->22%) — steep knee at 282
```

### Figure 8-5 (p. 389, PDF 413) — Alpaca Instruction Synthesis: Seed Task to Generated Task
- **What it shows:** 175 human Self-Instruct seeds prompted text-davinci-003 to synthesize 52,000 instruction pairs to distill Llama-7B (Alpaca).
- **How to read:** Read left human seed task -> middle GPT-3 generator (52K) -> right generated Alpaca task.
- **Key insight:** A small set of 175 diverse human seeds can bootstrap 52,000 instruction pairs via Self-Instruct.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-8-5.svg

```text
175 Self-Instruct Seeds -> text-davinci-003 -> 52,000 Alpaca (Instruction, Output) Pairs
```

### Figure 8-6 (p. 398, PDF 422) — Data Inspection: Top (Verb, Direct-Object Noun) Pairs (Peng et al., 2023)
- **What it shows:** Comparing verb-noun frequencies across GPT-4 (5,229 unique) and GPT-3 (6,133 unique) diagnoses lexical richness in datasets and models.
- **How to read:** Compare amber (GPT-4) vs. blue (GPT-3) bar lengths across top verb-noun pairs and check unique counts on the right.
- **Key insight:** Quantitative lexical inspection surfaces verbosity, repetitiveness, and style signatures across datasets and models.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-8-6.svg

```text
Top Verb-Noun Pairs: (have,impact), (follow,step)... | Unique Pairs: GPT-4=5,229 vs GPT-3=6,133
```

### Figure 8-7 (p. 398, PDF 422) — Output Sequence Length Distribution: GPT-4 vs. GPT-3 (Peng et al., 2023)
- **What it shows:** Log-scale response length histogram exposing GPT-4's consistently longer outputs and highlighting how length plots surface outliers.
- **How to read:** Compare amber (GPT-4) vs. blue (GPT-3) log-frequency bars across 0–500 output tokens.
- **Key insight:** Plotting length histograms exposes model verbosity shifts and dataset truncation/outlier anomalies immediately.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-8-7.svg

```text
Log Freq vs Output Tokens (0..500): GPT-4 sustains long tail to 450 tok; GPT-3 drops sharply >150 tok
```
