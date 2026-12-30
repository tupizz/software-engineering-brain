# Reference Chapters for `ai-dataset-curation-synthesis`

## Ch. 8: Dataset Engineering

- **Book:** AI Engineering: Building Applications with Foundation Models (AIE)
- **Part:** II · Context, Adaptation & Data
- **Pages:** pp. 363–404 (PDF pp. 387–428)
- **Focus:** Curation, Synthesis & Cleaning
- **URL:** https://software-engineering-brain.vercel.app/books/ai-engineering#dataset-engineering

> **Core idea:** Data quality and task diversity beat raw training volume: build high-leverage finetuning and distillation datasets by curating clean, compliant, representative slices, scaling them through verified AI-powered synthesis (execution checks, back-translation, reverse instructions), and rigorously inspecting, deduplicating (MinHash/Bloom), cleaning, and formatting before training.

### Section-by-Section Map

- **8.1 · Data Curation: Quality, Coverage, Quantity & Annotation:** Frames data-centric AI around the golden trio—Quality (relevant, aligned with task requirements, consistent, correctly formatted, sufficiently unique, compliant), Coverage/Diversity (task, topic, length, turn, and domain mix—e.g., Llama 3's ~42% math+code mix in pre-training vs. ~13% in preference finetuning; Zhou et al. showing high-quality + diverse 2,000-sample Filtered Stack Exchange [3.83] beats both high-quality narrow wikiHow [3.49] and noisy diverse Stack Exchange [3.33]), and Quantity (PEFT needs hundreds to thousands vs. full FT needing tens of thousands+; bigger base models need fewer finetuning examples; start with 50–100 clean examples and plot 25%/50%/100% learning curves to check diminishing returns). Emphasizes proprietary user-application data flywheels and shared eval/annotation guidelines.
  - Small clean datasets routinely beat giant noisy corpora: LIMA (1,000 curated examples) matched or beat GPT-4 on 43% of prompts, and Yi's 10K curated instructions beat hundreds of thousands of noisy ones.
  - Start finetuning experiments with 50–100 high-quality samples and plot performance across 25%/50%/100% subsets before spending $10K+ on annotation.
  - Reuse your evaluation guidelines directly as annotation guidelines—and remember that data curation also means removing bad examples to unlearn unwanted habits.
- **8.2 · Data Augmentation, AI-Powered Synthesis & Model Distillation:** Contrasts traditional synthesis (rule/template generators like Faker, bias-mitigating counterfactual swaps, perturbation, virtual simulations like CARLA/self-play) with AI-powered data synthesis: paraphrasing (MetaMath 15K→400K), translation/back-translation, seed-driven instruction synthesis (Alpaca 175→52K, UltraChat), reverse instructions (generating prompts for real human long-form text to avoid response hallucinations), long-context needle-Q&A synthesis, and Llama 3's 2.7M verified coding pipeline (generate problem → solution → unit tests → linter/execution self-correction loop). Details Model Distillation (DistilBERT 40% smaller/97% quality; BuzzFeed -80% inference cost; Nemotron-4-340B beating its Mixtral teacher via verified synthesis) and four key synthetic-data risks: quality control, superficial style imitation, recursive model collapse (prevented by mixing real + synthetic data), and obscured data lineage/licensing.
  - Synthesize data you can programmatically verify—execution tests (code/SQL), linters, back-translation, or position-debiased AI verifiers—never train blindly on unverified synthetic dumps.
  - Use Reverse Instructions (real human document → AI-generated prompt) for long-form tasks so responses stay grounded and hallucination-free.
  - Prevent recursive model collapse by anchoring synthetic pipelines with real human data, and always check teacher model license clauses before distilling.
- **8.3 · Data Processing: Inspect, Deduplicate, Clean, Filter & Format:** Walks through a disciplined four-stage processing pipeline (ordered to minimize compute and never mutating raw source data in place): (1) Inspect—compute token/length/topic/annotator distributions and spend at least 15 minutes manually staring at real samples ('highest value-to-prestige ratio in ML'); (2) Deduplicate—eliminate document/paragraph/near-duplicates via MinHash, Bloom filters, or embedding search because repeating 0.1% of data 100× halves effective model scale (800M→400M per Anthropic) and causes train/test leakage; (3) Clean & Filter—strip HTML/Markdown noise (Databricks: +20% accuracy, -60% token length), scrub PII/toxic/copyrighted text, watch for late-session annotator fatigue, and prune low-value samples; (4) Format—align exact chat templates and match finetuned inference prompt strings down to whitespace/delimiters.
  - Always manually inspect raw and processed examples—15 minutes of eyeballing data routinely catches broken HTML, whitespace mismatches, and annotator bias that automated stats miss.
  - Deduplicate BEFORE splitting train/val/test sets to prevent hidden data leakage and artificial benchmark inflation.
  - Match inference prompt formatting strictly to finetuning data formatting (even trailing spaces or missing arrows like `burger -->` vs `burger` degrade finetuned outputs).

### Theoretical Foundation

Data-centric AI reframes performance improvement around information density rather than raw scale. Because foundation models already possess broad parametric priors, finetuning on noisy, repetitive, or narrow datasets actively harms them: duplicates over-weight arbitrary correlations and collapse effective parameter capacity (as Anthropic's 0.1%-repeated-100× study proved), extraneous HTML/Markdown tokens burn context budget and obscure signal, and narrow datasets cause overfitting.

Synthetic data unlocks scalable curation only when paired with asymmetric verification—tasks where verifying correctness is far cheaper and more accurate than generating from scratch (code unit tests, SQL execution, back-translation, rule validators, or debiased preference judges). Without verification, synthetic generation amplifies teacher biases, produces superficial style mimicry without true reasoning (Gudibande et al.), and risks recursive model collapse when tails of the real distribution vanish across generations.

Crucially, dataset engineering is inseparable from evaluation and serving: evaluation rubrics directly become annotation guidelines, production logs and user edits become the highest-signal proprietary training examples, and exact formatting/template alignment between training and inference prevents subtle silent failures.

### Principles & Heuristics

- **Quality + Diversity Beat Volume Every Time:** Curate a small, diverse, strictly cleaned dataset (starting at 50–100 examples) and validate diminishing returns via 25%/50%/100% learning curves before scaling acquisition. *(Empirically, a few thousand diverse, high-quality demonstrations consistently outperform hundreds of thousands of noisy or narrow examples at a fraction of the compute and annotation cost.)*
- **Verify Every Synthetic Sample Before Training:** Gate synthetic data through programmatic execution/linting checks, back-translation, or position-debiased judges, and always blend with real human data to prevent model collapse. *(Unverified synthetic pipelines amplify hallucinations, style-only mimicry, and rare-event erasure; execution-verified loops (like Llama 3's 20% self-correction recovery) turn synthesis into genuine capability gains.)*
- **Manually Inspect and Immutably Process Every Dataset:** Never mutate raw datasets in place; manually inspect samples, strip markup/PII, deduplicate before train/test splitting, and unit-test exact chat-template formatting. *(Preserves reproducibility and prevents silent bugs like train/test leakage, HTML noise inflation, and training-serving prompt format skew.)*

### Inspected Diagrams & Visual Models

#### Figure 8-1 (p. 396) — Data Quality & Diversity Impact on 7B Model Finetuning

- **What it shows:** Bar chart from Zhou et al. (2023) comparing generation quality of a 7B model finetuned on three equal-sized 2,000-example datasets: wikiHow (High-quality, not diverse) scores 3.49; Unfiltered Stack Exchange (Low-quality, diverse) scores 3.33; Filtered Stack Exchange (High-quality AND diverse) jumps dramatically to 3.83.
- **Key insight:** Holding dataset size constant at just 2,000 samples, combining BOTH high quality AND high diversity yields a massive quality jump over optimizing either dimension alone.

```text
Generation Quality (7B model, N = 2,000 examples each)
4.0 |
3.8 |                                         [##### 3.83 #####]  High-quality + Diverse
3.6 |                                         [################]  (Filtered Stack Exchange)
3.5 |  [##### 3.49 #####]                     [################]
3.4 |  [################]  [##### 3.33 #####] [################]
3.2 +------------------------------------------------------------
          wikiHow            Unfiltered SE       Filtered SE
      (Clean, narrow)       (Noisy, diverse)   (Clean + diverse)
```

### Worked Practical Examples

#### Verification-Gated Synthetic Data & MinHash Deduplication Pipeline

- **Scenario:** A fintech team wants to distill a 70B SQL-generation prompt into a fast 8B LoRA model using 200 real seed queries, while avoiding hallucinated SQL, PII leaks, and near-duplicate leakage into the test set.
- **Implementation:** Synthesize variations from anonymized schemas, execute every generated SQL candidate against a sandboxed schema with auto-repair retry on linter/runtime error (Llama 3 pattern), deduplicate near-identical prompts via MinHash LSH BEFORE train/test splitting, strip extraneous formatting, and export into the target model's exact chat template.

```text
from datasketch import MinHash, MinHashLSH

def synthesize_and_curate_sql(seeds, teacher_llm, sandbox_db):
    verified = []
    for seed in seeds:
        for synth_q in teacher_llm.generate_variations(seed, n=10):
            sql = teacher_llm.generate_sql(synth_q)
            ok, err = sandbox_db.validate_explain(sql)
            if not ok:
                sql = teacher_llm.repair_sql(synth_q, sql, err)   # Self-correction
                ok, _ = sandbox_db.validate_explain(sql)
            if ok and not contains_pii(synth_q):
                verified.append({'prompt': clean(synth_q), 'completion': sql.strip()})
    # Near-dedup via MinHash LSH BEFORE train/test split
    lsh, unique = MinHashLSH(threshold=0.85, num_perm=128), []
    for idx, row in enumerate(verified):
        mh = MinHash(num_perm=128)
        for tok in row['prompt'].lower().split(): mh.update(tok.encode())
        if not lsh.query(mh):
            lsh.insert(str(idx), mh); unique.append(row)
    return format_exact_chat_template(unique)  # Preserve immutable raw copy separately
```

- **Outcome:** Produces a clean, execution-verified, near-duplicate-free distillation dataset that prevents test leakage and trains a small 8B model matching teacher SQL accuracy at ~5× lower inference cost.

### How to Apply

1. Define the exact target behaviors and reuse your evaluation rubrics as written annotation guidelines covering all 6 quality axes (relevant, aligned, consistent, formatted, unique, compliant).
2. Check internal application logs and licensed public datasets first; start with a 50–100 example gold slice to confirm finetuning lifts metrics before scaling.
3. Plot performance across 25%/50%/100% dataset slices to decide whether more examples or more task diversity will yield higher ROI.
4. Scale scarce slices with verified synthesis (execution tests, back-translation, reverse instructions, or swapped-order AI judges), verifying teacher licenses and blending with real data.
5. Process immutably: inspect manually (>=15 min), deduplicate with MinHash/Bloom BEFORE train/test split, strip HTML/PII/low-quality noise, and lock exact chat-template formatting between training and serving.

- **Where to use:** Building SFT/DPO/LoRA finetuning datasets, distilling expensive frontier prompts into smaller production models, curating private evaluation benchmarks, and cleaning RAG corpora.
- **When to avoid:** Avoid synthesizing from commercial APIs whose Terms of Service forbid training derivative models, and avoid training recursively on 100% synthetic data across multiple model generations.
- **Verification check:** Dataset audit report documents license compliance, PII scrubbing, duplicate rate (<1% exact/near across train/test), annotator agreement, and verified chat-template round-trip parsing.

### Engineering Trade-Offs

- **Human-Annotated Data vs. AI-Synthesized Data?** Human data captures authentic domain nuance, protects against model collapse, and has clear lineage, but is slow, costly, and suffers from annotator inconsistency and fatigue. AI synthesis scales cheaply and excels at tool traces, paraphrases, and rare/privacy-safe scenarios, but requires rigorous verification and carries imitation/lineage risks. Mixing real human anchors with verified synthetic expansion delivers the best ROI.
- **Deduplicate First vs. Clean/Filter First in Large Pipelines?** Order pipeline steps by relative compute cost: if cleaning/LLM-judging each sample is far slower than hashing, deduplicate first so you don't waste compute cleaning duplicates; if cheap regex/length filtering drops 60% of junk instantly, filter before running expensive MinHash/embedding deduplication.

### Data Acquisition & Synthesis Strategies Compared

| Strategy | Best Use Case | Verification Mechanism | Main Risk |
| --- | --- | --- | --- |
| Production User Logs & Edits | Real-world distribution match & preference pairs | Implicit acceptance + human spot-audit | PII/privacy compliance & selection bias |
| Rule/Template & Simulation | Structured docs (invoices/SQL), rare defects, agent tool trajectories | Deterministic grammar / simulator reward | Sim2Real gap; narrow lexical diversity |
| AI Instruction Synthesis (Alpaca / Self-Instruct) | Scaling scarce tasks from 50–200 seeds | Heuristic filters + AI verifier + execution check | Template homogeneity & hallucinated responses |
| Reverse Instructions | Long-form writing/summarization without response hallucinations | Human source text guarantees answer quality | Requires high-quality licensed source documents |
| Model Distillation (Teacher → Student) | Cutting inference cost/latency (e.g., 70B → 8B LoRA) | Eval suite comparing student vs. teacher | Teacher license restrictions & superficial style mimicry |

### Anti-Patterns & AI-Era Traps

- Splitting train and test sets BEFORE deduplicating, causing near-duplicate leakage that fakes 95%+ offline accuracy.
- Training on raw web/Markdown scrapes without stripping HTML noise or checking annotator fatigue/disagreement.
- Mutating source datasets in place without versioned raw backups, losing the ability to recover from buggy cleaning scripts.
- LLM-Coding Trap: generating 50,000 synthetic SFT pairs with an LLM script and feeding them straight into LoRA training without execution verification, manual 15-minute inspection, or teacher-license review.

### Big-Picture Connections

- **pragmatic-programmer** (Automate Pipelines & Keep Immutable Raw Artifacts): Treating raw datasets as immutable sources of truth and running trial dry-runs before full-scale processing pipelines embodies pragmatic reproducibility and reversibility.
- **legacy-code** (Safe Incremental Verification): Validating finetuning gains on 50–100 clean examples and plotting 25%/50%/100% learning curves mirrors taking small, verifiable steps before committing to expensive large-scale changes.

