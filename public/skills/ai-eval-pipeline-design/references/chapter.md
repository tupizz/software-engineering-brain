# Reference Chapters for `ai-eval-pipeline-design`

## Ch. 1: Introduction to Building AI Applications with Foundation Models

- **Book:** AI Engineering: Building Applications with Foundation Models (AIE)
- **Part:** I · Foundations & Evaluation
- **Pages:** pp. 1–48 (PDF pp. 25–72)
- **Focus:** AI Stack & Use Cases
- **URL:** https://software-engineering-brain.vercel.app/books/ai-engineering#intro-ai-engineering

> **Core idea:** Self-supervision and model-as-a-service APIs shifted AI from training task-specific models from scratch to adapting general-purpose foundation models—inverting the engineering workflow from Data→Model→Product to Product→Data→Model while making evaluation and the last-mile reliability gap the central challenges.

### Section-by-Section Map

- **1.1 · The Rise of AI Engineering:** Traces how tokenization and self-supervised next-token prediction removed the manual labeling bottleneck, scaling language models into large language models (LLMs) and multimodal foundation models (e.g., CLIP, GPT-4V, Gemini). Shows why three forces—general-purpose capabilities, massive enterprise investment, and low entry barriers via model-as-a-service APIs—forged AI engineering as a distinct discipline focused on model adaptation.
  - Autoregressive (causal) models predict the next token from preceding context for generation; masked models (like BERT) use bidirectional context for classification and understanding.
  - Self-supervision infers labels directly from raw sequences (e.g., 'I love street food.' yields 6 next-token training samples), enabling trillion-token scale.
  - Three core adaptation levers exist: prompt engineering (instructions), RAG (external context), and finetuning (updating weights).
- **1.2 · Foundation Model Use Cases:** Organizes consumer and enterprise generative AI adoption into eight major categories based on 50 enterprise interviews, 100+ case studies, and 205 open-source GitHub apps: coding, image/video production, writing, education, conversational bots, information aggregation, data organization, and workflow automation. Highlights why enterprises deploy internal-facing and close-ended use cases first to contain risk.
  - Coding leads adoption because outputs can be verified objectively via execution, though productivity gains are largest on documentation and simple tasks and smallest on high-complexity architecture.
  - Writing and creative generation succeed because users have high error tolerance and iterate on drafts, whereas external-facing factual automation carries high liability.
  - Workflow automation via tool-using agents represents the highest economic upside but requires reliable planning and safety controls.
- **1.3 · Planning AI Applications:** Provides a business-first framework for evaluating whether to build an AI application: classify strategic urgency (existential threat vs. productivity opportunity vs. exploration), define AI's product role (critical vs. complementary, reactive vs. proactive, dynamic vs. static) and human-in-the-loop maturity (Microsoft's Crawl-Walk-Run), evaluate defensibility moats (technology, data flywheel, distribution), set measurable usefulness thresholds, plan for the 'last mile' cliff, and account for rapid model/price/regulatory churn.
  - Proactive features require higher quality bars than reactive ones because unrequested low-quality suggestions annoy users, while reactive features demand lower latency.
  - The 'last mile' problem: reaching 60–80% quality takes a weekend or a month (LinkedIn reached 80% in 1 month), whereas pushing past 95% takes 4× longer due to edge cases and hallucinations.
  - Avoid building thin wrappers whose core assumption will be subsumed by the next foundation model release; invest in proprietary usage data flywheels and distribution.
- **1.4 · The AI Engineering Stack:** Decomposes any AI system into three layers—Application Development (AI interface, prompt engineering, context construction, evaluation), Model Development (inference optimization, dataset engineering, modeling/training, evaluation), and Infrastructure (compute, data management, serving, monitoring)—and contrasts AI engineering against traditional ML engineering and full-stack software engineering.
  - AI engineering differs from traditional ML engineering in three major ways: adapting pre-trained models rather than training from scratch, serving much larger compute-intensive models, and evaluating open-ended outputs.
  - Start at the Application Development layer (prompts, context, evaluation) and only descend to Model Development (finetuning, custom serving) when requirements force it.
  - Clarify training terminology: pre-training initializes random weights (~98% of compute in InstructGPT); post-training aligns a base model by its creator; finetuning adapts weights by application teams; prompt engineering never updates weights.

### Theoretical Foundation

The shift from traditional machine learning to AI engineering is fundamentally an economic and architectural shift triggered by self-supervised scaling. Because next-token prediction turns raw internet text—and co-occurring multimodal pairs like image-caption datasets in CLIP—into self-labeled training sequences, model scale exploded beyond what any single product team could train. The resulting general-purpose foundation models are exposed as APIs, collapsing the cost of initial experimentation by orders of magnitude while relocating engineering differentiation upward into the application layer.

At the same time, foundation models preserve enduring ML systems principles: business metrics must still map to technical metrics, experimentation must remain systematic (now across models, prompts, retrieval algorithms, and sampling parameters rather than only training hyperparameters), and production feedback loops remain mandatory. What becomes dramatically harder is open-ended evaluation and inference cost/latency management, because autoregressive models generate tokens sequentially while producing virtually infinite valid output phrasings.

Consequently, AI product planning must explicitly manage the illusion of early demo velocity. Because base foundation models already carry vast general capability, teams routinely build impressive 70–80% prototypes in days, only to stall during the last mile (80%→95%+) fighting hallucinations, prompt sensitivity, latency budgets, and compliance. Adopting phased human-in-the-loop rollouts (Crawl→Walk→Run) and designing for rapid model/price evolution prevents premature over-engineering.

### Principles & Heuristics

- **Product-First Iteration (Start at the Top of the Stack):** Validate product value using off-the-shelf models, prompts, and context before investing in custom datasets, finetuning, or self-hosted GPU clusters. *(Foundation models invert the traditional ML sequence; rapid product iteration generates real user usage data that later informs whether finetuning or custom infrastructure is even justified.)*
- **Crawl-Walk-Run Automation:** Roll out AI capabilities progressively: human-in-the-loop drafts first (Crawl), internal employee tools second (Walk), and direct external customer automation only after thresholds are proven (Run). *(Limits blast radius from hallucinations and compliance failures while building organizational evaluation muscle and collecting high-signal human acceptance data.)*
- **Budget for the Last-Mile Cliff:** Never extrapolate production delivery timelines linearly from an initial 80% demo; allocate the majority of schedule to evaluation, edge-case mitigation, latency tuning, and hallucination control. *(Empirical production rollouts (such as LinkedIn's 1 month to 80% vs. 4+ additional months to pass 95%) show diminishing returns per percentage point as reliability approaches production thresholds.)*

### Inspected Diagrams & Visual Models

#### Figure 1-14 (p. 62) — Three Layers of the AI Engineering Stack

- **What it shows:** A three-tier horizontal stack showing Application Development on top (AI interface, prompt engineering, context construction, evaluation), Model Development in the middle (inference optimization, dataset engineering, modeling & training, evaluation), and Infrastructure at the bottom (compute management, data management, serving, monitoring).
- **Key insight:** Evaluation spans both Application and Model Development layers, while core infrastructure changes the least—so teams should start top-down and only invest in lower layers when scaling or quality demands it.

```text
+------------------------------------------------------------------+
| APPLICATION DEVELOPMENT (Start here!)                            |
|   AI Interface | Prompt Engineering | Context Construction | Eval|
+------------------------------------------------------------------+
                                 |
                                 v
+------------------------------------------------------------------+
| MODEL DEVELOPMENT (Descend when prompting/RAG hits ceiling)      |
|   Inference Opt | Dataset Engineering | Modeling/Finetune | Eval |
+------------------------------------------------------------------+
                                 |
                                 v
+------------------------------------------------------------------+
| INFRASTRUCTURE (Enduring core across traditional ML & AI)        |
|   Compute Mgmt  | Data Management     | Model Serving | Monitor  |
+------------------------------------------------------------------+
```

#### Figure 1-16 (p. 71) — Traditional ML Workflow vs. Modern AI Engineering Workflow

- **What it shows:** Contrasts the traditional ML pipeline (Collect Data -> Train Model -> Build Product) with the foundation-model-enabled AI engineering pipeline (Build Product first with off-the-shelf models -> Collect Usage Data -> Adapt/Train Model only after product validation).
- **Key insight:** Because powerful models already exist as APIs, full-stack iteration speed and user feedback loops become the fastest path to proving product-market fit before committing heavy ML/data investments.

```text
Traditional ML Engineering:
  [1. Gather & Label Data] --> [2. Train Custom Model] --> [3. Ship Product]

Modern AI Engineering:
  [1. Ship Product w/ FM API] --> [2. Gather Usage & Eval Data] --> [3. Fine-tune / Optimize Model]
         ^                                                                    |
         +------------------------ Continuous Flywheel -----------------------+
```

### Worked Practical Examples

#### Usefulness Threshold & Crawl-Walk-Run Charter for Support Automation

- **Scenario:** A SaaS company wants to launch an AI customer support assistant to reduce ticket backlog without risking hallucinated refund policies like the Air Canada chatbot incident.
- **Implementation:** Define explicit business metrics, usefulness thresholds (quality, TTFT/total latency, cost/request), and stage gates before writing code. Start in Crawl mode (AI drafts replies for human agents and tracks verbatim acceptance rate), promote only verified simple intents to Walk/Run.

```text
ai_product_charter:
  use_case: customer_support_assistant
  ai_role:
    criticality: complementary   # Support works without AI; lower initial blast radius
    interaction: reactive        # Triggered by incoming ticket -> latency matters
    adaptation: dynamic          # Updated via weekly agent edit logs & policy RAG
  usefulness_thresholds:
    policy_factual_consistency: '>= 0.98'  # Hard gate for billing/refund intents
    ttft_p95_ms: '<= 800'
    total_latency_p95_s: '<= 6.0'
    cost_per_ticket_usd: '<= 0.03'
  rollout_stages:
    crawl: 'AI drafts reply for human agent; target >= 85% edit-free acceptance'
    walk:  'AI auto-resolves internal Tier-1 IT tickets; human audit 10% sample'
    run:   'AI directly answers external Tier-1 FAQ/status tickets; billing stays human-gated'
```

- **Outcome:** Prevents premature external exposure, links technical eval thresholds directly to ticket deflection ROI, and captures labeled human-edited replies that form a proprietary data flywheel.

### How to Apply

1. Classify the business driver (existential risk, productivity/profit gain, or exploratory R&D) and check whether a buy option already beats building in-house.
2. Characterize AI's role along three axes—critical vs. complementary, reactive vs. proactive, dynamic vs. static—to derive latency, quality, and freshness requirements.
3. Establish measurable usefulness thresholds (quality, TTFT/TPOT/latency, cost per request, safety) tied to business KPIs before building.
4. Start at the top of the AI stack (prompting + context + eval) in Crawl mode (human-in-the-loop), planning schedule explicitly for the 80%→95%+ last mile.
5. Design modular model interfaces and versioning so you can rapidly swap models as capabilities rise and API costs fall.

- **Where to use:** At project kickoff, product roadmap planning, architecture reviews, and executive build-vs-buy scoping for any generative AI initiative.
- **When to avoid:** Do not force foundation models onto deterministic rules, simple tabular classification/regression where classical ML (XGBoost/linear models) is cheaper, faster, and more accurate, or tasks lacking a defensible ROI.
- **Verification check:** A written one-page AI charter exists with explicit usefulness thresholds, Crawl-Walk-Run rollout gates, a baseline off-the-shelf model eval score, and a defensibility/maintenance plan.

### Engineering Trade-Offs

- **Build custom AI application vs. Buy existing AI SaaS?** If AI is core to your competitive differentiation or addresses an existential threat, build in-house to retain IP and data flywheels. For horizontal productivity gains (support macros, SEO copy, meeting summaries), buying off-the-shelf avoids maintenance overhead and fast-moving model churn.
- **Reactive vs. Proactive AI UX?** Reactive UX (chat, on-demand commands) demands tight real-time latency (low TTFT) but tolerates slightly more imperfect drafts; proactive UX (unsolicited alerts, background suggestions) can precompute asynchronously to hide latency, but requires a much higher precision/quality bar to avoid annoying users.
- **Start with prompt-based adaptation vs. immediate finetuning?** Prompting requires minimal data, lets you test multiple foundation models in days, and validates product demand cheaply; finetuning unlocks superior task-specific latency, cost, and formatting compliance later, but slows early iteration and risks sunk cost if the product pivots or newer base models catch up.

### Traditional ML Engineering vs. Modern AI Engineering

| Dimension | Traditional ML Engineering | AI Engineering (Foundation Models) |
| --- | --- | --- |
| Model Strategy | Train task-specific models from scratch | Adapt pre-trained general-purpose models via prompts, RAG, or PEFT |
| Workflow Order | Data → Model → Product | Product → Usage Data → Model Adaptation |
| Output Space | Mostly close-ended (classes, scalars, rankings) | Open-ended text, code, multimodal artifacts |
| Dataset Focus | Tabular feature engineering and manual label collection | Unstructured text/multimodal curation, deduplication, tokenization, context retrieval |
| Primary Bottlenecks | Feature pipelines, labeled data volume, model architecture | Open-ended evaluation, hallucination control, high inference cost & latency |
| Typical Stack & Skills | Python-centric ML libraries, deep math/training expertise | Python + JS/TS SDKs, prompt/context design, eval harnesses, product & full-stack craft |

### Anti-Patterns & AI-Era Traps

- Demo-Driven Roadmap Fallacy: extrapolating a 2-day prototype into a 2-week production launch while ignoring the 80%→95%+ last-mile reliability cliff.
- Confusing prompt engineering with 'training' or 'finetuning', causing teams to misestimate costs, governance, and capability ceilings.
- Building thin single-feature wrappers over proprietary APIs with no proprietary data flywheel, workflow integration, or defensible moat.
- LLM-Coding Trap: shipping unreviewed AI-generated code or prompts directly into external-facing workflows without Crawl-Walk-Run gates or functional correctness checks.

### Big-Picture Connections

- **pragmatic-programmer** (Tracer Bullets & Reversible Decisions): Huyen's Product→Data→Model workflow mirrors Tracer Bullets: ship a thin end-to-end AI slice early to gather real feedback while keeping model providers behind swappable abstractions.
- **fundamentos-arq** (Architecture Characteristics & Fitness Functions): Usefulness thresholds (quality, TTFT, TPOT, cost per request, safety) serve as concrete AI architecture characteristics that should be enforced continuously via automated evaluation fitness functions.

---

## Ch. 3: Evaluation Methodology

- **Book:** AI Engineering: Building Applications with Foundation Models (AIE)
- **Part:** I · Foundations & Evaluation
- **Pages:** pp. 113–158 (PDF pp. 137–182)
- **Focus:** Metrics, AI Judges & Ranking
- **URL:** https://software-engineering-brain.vercel.app/books/ai-engineering#evaluation-methodology

> **Core idea:** Evaluating open-ended foundation models requires combining exact methods (functional correctness, lexical/semantic similarity, language-modeling metrics), calibrated subjective methods (AI-as-a-Judge with explicit rubrics and bias mitigation), and comparative pairwise rankings (Bradley-Terry/Elo)—never relying on vibe checks or uncalibrated judges alone.

### Section-by-Section Map

- **3.1 · Challenges of Evaluating Foundation Models:** Identifies five root causes that make foundation-model evaluation the top bottleneck in AI engineering: smarter models are harder for humans to grade, open-ended outputs break single ground-truth matching, black-box models hide internals, public benchmarks saturate rapidly (GLUE→SuperGLUE, MMLU→MMLU-Pro), and general-purpose models require discovering unknown capabilities rather than only testing known ones—yet open-source investment in eval tooling lags far behind orchestration and modeling.
  - Relying on word-of-mouth or ad hoc 'vibe checks' creates catastrophic production risk and stalls safe iteration.
  - Evaluation must be designed in the context of the whole system to expose where failures happen, not bolted on in isolation.
- **3.2 · Understanding Language Modeling Metrics:** Explains the mathematical and practical relationships among Entropy H(P), Cross-Entropy H(P,Q) = H(P) + D_KL(P||Q), tokenizer-independent Bits-per-Character (BPC) and Bits-per-Byte (BPB), and Perplexity (PPL = 2^H or e^H). Shows how lower perplexity correlates with pre-trained capability and can be repurposed to detect data contamination, deduplicate training sets, and flag abnormal text—while warning that post-training (SFT/RLHF) and quantization distort perplexity.
  - Perplexity measures next-token uncertainty (effective branching factor); structured data (HTML), smaller vocabularies, and longer contexts naturally yield lower perplexity.
  - Post-training (SFT/RLHF) often increases perplexity ('entropy collapse') even as task quality improves, so never use perplexity alone to judge aligned chat models.
  - Unusually low perplexity on a benchmark suggests data contamination (memorization); unusually high perplexity signals gibberish or novel/out-of-distribution text.
- **3.3 · Exact Evaluation: Functional Correctness, Similarity & Embeddings:** Covers unambiguous automatic evaluation methods: (1) Functional Correctness (execution accuracy via unit tests and pass@k on HumanEval, MBPP, Spider, BIRD-SQL); (2) Reference-based similarity via Exact Match, Lexical Similarity (edit distance/fuzzy matching, n-gram metrics like BLEU, ROUGE, METEOR++, CIDEr), and Semantic Similarity (cosine similarity over dense embeddings, BERTScore, MoverScore). Introduces embeddings and multimodal joint embedding spaces like CLIP and ImageBind.
  - Functional correctness (pass@k) is the gold standard whenever outputs can be executed or objectively verified (code, SQL, game bots, optimization tasks).
  - Lexical similarity (BLEU/ROUGE) breaks when valid answers use different phrasing (e.g., Fuyu captioning) or when high n-gram overlap hides broken code logic.
  - Semantic similarity via embeddings captures meaning beyond word overlap and also powers retrieval, clustering, anomaly detection, and deduplication.
- **3.4 · AI as a Judge: Design, Biases & Specialized Scorers:** Details how to use LLMs as fast, reference-free evaluators in three modes: pointwise scoring, reference comparison, and pairwise preference. Explains why an AI judge is a versioned system (model + prompt + sampling config) rather than just a model, why classification and compact discrete scales (1–5) beat continuous scales, and dissects key limitations: probabilistic inconsistency, non-standardized tool criteria (MLflow vs. Ragas vs. LlamaIndex 'faithfulness'), cost/latency overhead, and systematic biases (self-bias, first-position bias, verbosity bias). Contrasts stronger, same-model (self-critique), and smaller specialized judges (reward models like Cappy, reference judges like BLEURT/Prometheus, preference models like PandaLM/JudgeLM).
  - Never trust an AI judge whose underlying model, prompt template, and sampling parameters are hidden or unversioned.
  - Mitigate judge biases systematically: swap A/B order to counter first-position bias, penalize fluff in rubrics to counter verbosity bias, and avoid using a model to benchmark itself against competitors (self-bias: +10% GPT-4, +25% Claude-v1).
  - Small specialized judges (e.g., 360M Cappy, Prometheus, PandaLM) can beat large general judges on narrow criteria at a fraction of the cost and latency.
- **3.5 · Ranking Models with Comparative Evaluation:** Explains pairwise comparative evaluation (as in LMSYS Chatbot Arena) and rating algorithms—Elo, Bradley-Terry (preferred over Elo because it is order-independent), and TrueSkill. Analyzes key limitations: quadratic pair scaling O(N²), fragile transitivity assumptions, noisy crowdsourced prompts (e.g., trivial 'hello' queries and non-expert voters preferring confident hallucinations), and the critical gap between relative win rates and absolute production usefulness (a 51% win rate doesn't tell you if either model is good enough or worth 2× the cost).
  - Use Bradley-Terry over Elo for static pairwise datasets because Elo scores fluctuate depending on match ordering.
  - Comparative voting works only when evaluators can judge quality (e.g., style or expert review), never for factual questions where users don't know the right answer.
  - Comparative leaderboards never saturate and are hard to game, making them valuable complements—never replacements—for absolute task-specific evaluations.

### Theoretical Foundation

Evaluation methodology in AI engineering rests on a fundamental divide between exact (deterministic) scoring and subjective (probabilistic) scoring. Exact methods—execution accuracy (pass@k), exact match, n-gram overlap, and vector cosine similarity—offer reproducibility and zero judge drift, yet only functional correctness genuinely captures real-world utility for complex open-ended outputs. Lexical metrics like BLEU and ROUGE penalize valid paraphrases and fail to distinguish compiling from broken code.

AI-as-a-Judge bridges the gap for open-ended, reference-free evaluation and achieves high human agreement (up to 85% on MT-Bench, exceeding 81% human-human agreement) when anchored by crisp rubrics and few-shot examples. However, because an AI judge is itself a probabilistic AI system, treating its score as an immutable absolute number is a severe methodological error: changing a single sentence in the judge prompt, switching judge models, or ignoring position/verbosity/self biases invalidates historical trendlines.

Comparative evaluation exploits a well-known psychophysical insight—humans and models are far better at deciding whether A beats B than assigning calibrated absolute scores—and resists benchmark saturation. Yet relative rankings compress multi-dimensional model behavior into a single scalar and cannot answer the core business question: does Model B cross our absolute usefulness threshold enough to justify its latency and cost?

### Principles & Heuristics

- **Prefer Exact Functional Verification Wherever Possible:** Use deterministic tests, schema parsers, and execution checks (pass@k) before introducing subjective AI judges. *(Exact verification is cheap, fast, reproducible, and immune to prompt drift and judge biases.)*
- **Treat Every AI Judge as a Versioned System:** Pin and log the exact judge model ID, prompt template, rubric examples, and temperature=0; never compare scores across different judge versions or tools. *(Tools like MLflow, Ragas, and LlamaIndex define the same label ('faithfulness') with completely different prompts and scales (1–5 vs. 0/1 vs. YES/NO), making unversioned scores meaningless.)*
- **Debias Pairwise Judges Explicitly:** Run pairwise AI judgments twice with swapped A/B ordering (marking inconsistent splits as ties), use a different model family than the candidates being compared, and require concise justification before the final verdict. *(Neutralizes first-position bias, prevents self-bias inflation, and provides an auditable trail for human spot-checks.)*

### Inspected Diagrams & Visual Models

#### Figure 3-8 (p. 165) — Anatomy of an AI Judge System

- **What it shows:** Block diagram framing an AI Judge as a composite system: Object to be evaluated (Question, Answer) feeds into a Prompt template for criteria (task, rubric, 1–5 scale, placeholders) producing a Final prompt -> Judge Model (e.g., GPT-4 at T=0) -> Score (plus optional explanation).
- **Key insight:** Changing any internal component—prompt wording, rubric examples, model version, or sampling settings—creates a brand-new judge whose scores cannot be compared directly to prior runs.

```text
                      +----------------------------------------------------+
                      |                 AI JUDGE (Versioned)               |
[Object to Eval]      |  +-----------------------------+     +----------+  |
(Question, Answer) -->|  | Prompt Template + Rubric    |---->|  Model   |-----> [Score + Rationale]
  (or Context, A/B)   |  | (Criteria, Scale, Examples) |     |  (T = 0) |  |
                      |  +-----------------------------+     +----------+  |
                      +----------------------------------------------------+
```

### Worked Practical Examples

#### Position-Debiased Pairwise AI Judge with Versioned Rubric

- **Scenario:** A team wants to compare Prompt v1 vs. Prompt v2 on 200 real customer support tickets using an AI judge without letting first-position bias or verbosity skew the winner.
- **Implementation:** Pin the judge model (distinct from candidate generator) at temperature=0, use a discrete classification verdict (A / B / TIE) with explicit conciseness and accuracy rubric, evaluate both (A, B) and (B, A) orderings, and validate agreement against a 30-sample human gold set.

```text
JUDGE_VERSION = 'support-pairwise-v1.2'

def judge_pair_debiased(query, context, resp_a, resp_b, judge_llm):
    prompt_ab = render_rubric(JUDGE_VERSION, query, context, first=resp_a, second=resp_b)
    prompt_ba = render_rubric(JUDGE_VERSION, query, context, first=resp_b, second=resp_a)
    # Temperature 0 for reproducibility; ask for reasoning BEFORE verdict
    v1 = judge_llm.call(prompt_ab, temperature=0.0, schema=PairVerdict) # 'FIRST'|'SECOND'|'TIE'
    v2 = judge_llm.call(prompt_ba, temperature=0.0, schema=PairVerdict)
    # Only declare a winner when both orderings agree
    if v1.winner == 'FIRST' and v2.winner == 'SECOND':
        return {'winner': 'A', 'judge_version': JUDGE_VERSION, 'reasons': [v1.reason, v2.reason]}
    if v1.winner == 'SECOND' and v2.winner == 'FIRST':
        return {'winner': 'B', 'judge_version': JUDGE_VERSION, 'reasons': [v1.reason, v2.reason]}
    return {'winner': 'TIE', 'judge_version': JUDGE_VERSION, 'position_flip': True}
```

- **Outcome:** Eliminates position-induced false wins, exposes ambiguous cases via position_flip rate, and produces reproducible win-rate metrics ready for Bradley-Terry aggregation.

### How to Apply

1. Audit which outputs admit exact functional correctness (unit tests, SQL execution, schema checks) and automate those first.
2. For open-ended criteria (relevance, tone, faithfulness), design a discrete classification or 1–5 AI-judge rubric with explicit anchor examples for each score.
3. Pin judge model, prompt version, and temperature=0; log all judge metadata alongside every experiment run.
4. Calibrate your AI judge against a human-annotated gold subset (measuring agreement/Cohen's kappa) and debias pairwise comparisons via A/B order swapping.
5. If ranking multiple models comparatively, use Bradley-Terry over Elo and pair relative win rates with at least one absolute usefulness metric.

- **Where to use:** Offline regression suites, prompt/model A/B comparisons, RAG faithfulness scoring, synthetic preference dataset generation, and sampled production quality auditing.
- **When to avoid:** Avoid synchronous large-LLM judges in the hot path of ultra-low-latency consumer requests (they double latency and cost), and avoid lexical metrics (BLEU/ROUGE) as primary KPIs for code or open-ended reasoning.
- **Verification check:** AI judge agreement with human expert labels exceeds your calibration bar (e.g., >=80%), position-flip rate is tracked, and every eval score links to an immutable judge config hash.

### Engineering Trade-Offs

- **Exact Evaluation vs. AI-as-a-Judge?** Exact metrics (functional tests, exact match, cosine similarity) are cheap, deterministic, and drift-free, but fail on nuanced open-ended qualities like helpfulness or tone. AI judges scale flexibly without reference answers, at the cost of extra tokens, latency, variance, and calibration overhead.
- **Strong General-Purpose Judge vs. Small Specialized Judge?** Frontier models (GPT-4/Claude) work immediately with zero training and explain their reasoning well, making them ideal for prototyping and spot-checking 1–5% of traffic. Small specialized judges (e.g., Cappy, DeBERTa NLI, Prometheus) run 10×–100× faster and cheaper for high-volume production scoring on fixed criteria.
- **Pointwise Scoring vs. Pairwise Comparative Evaluation?** Pointwise scoring yields absolute progress tracking over time and scales linearly O(N) with models, but suffers from poorly calibrated numerical scales. Pairwise evaluation produces cleaner preference signals and resists saturation, but scales quadratically O(N²) and cannot establish absolute readiness on its own.

### Comparison of Open-Ended Evaluation Methods

| Method | Type | Reference Needed? | Key Strength | Main Limitation |
| --- | --- | --- | --- | --- |
| Perplexity / Cross-Entropy / BPB | Exact (LM intrinsic) | Corpus text | Measures pre-trained modeling & detects contamination | Distorted by SFT/RLHF; requires logprobs |
| Functional Correctness (pass@k) | Exact | Unit tests / oracle | Directly measures real task success | Only feasible for executable/verifiable tasks |
| Lexical Similarity (BLEU, ROUGE) | Exact | Yes (multiple ideal) | Fast, deterministic, zero inference cost | Penalizes valid paraphrases; blind to logic bugs |
| Semantic Similarity (Embeddings / BERTScore) | Exact (given encoder) | Yes | Captures meaning across paraphrases & modalities | Bounded by embedding quality; misses subtle contradictions |
| AI-as-a-Judge (General or Specialized) | Subjective | Optional | Flexible, scalable, works in production with rationales | Probabilistic variance, self/position/verbosity biases, cost |
| Comparative Ranking (Bradley-Terry / Elo) | Subjective (Relative) | No | Easy human/AI preference signal; never saturates | O(N²) scaling; gives relative rank, not absolute readiness |

### Anti-Patterns & AI-Era Traps

- Comparing 'faithfulness' or 'relevance' scores across different evaluation libraries (e.g., MLflow vs. Ragas vs. LlamaIndex) as if they shared a standardized definition.
- Using GPT-4 to judge GPT-4 vs. Claude outputs in a single fixed A/B order, compounding self-bias and first-position bias.
- Asking AI judges for continuous 0.00–1.00 floats or 1–100 scores instead of crisp classification labels or anchored 1–5 rubrics.
- LLM-Coding Trap: letting a coding agent rewrite both the application prompt and the eval judge prompt simultaneously, making regressions look like improvements.

### Big-Picture Connections

- **legacy-code** (Characterization Tests): Versioned evaluation datasets and pinned AI/exact judges act as probabilistic characterization tests that lock in current behavior before you refactor prompts, models, or retrieval pipelines.
- **fundamentos-arq** (Automated Fitness Functions): Exact evals (pass@k, schema checks) and calibrated AI judges operationalize architectural fitness functions in CI/CD for non-deterministic AI components.

---

## Ch. 4: Evaluate AI Systems

- **Book:** AI Engineering: Building Applications with Foundation Models (AIE)
- **Part:** I · Foundations & Evaluation
- **Pages:** pp. 159–210 (PDF pp. 183–234)
- **Focus:** Model Selection & Eval Pipelines
- **URL:** https://software-engineering-brain.vercel.app/books/ai-engineering#evaluate-ai-systems

> **Core idea:** Practice Evaluation-Driven Development by defining four criterion buckets (domain capability, generation quality/factuality/safety, instruction-following, cost/latency), running a four-step model selection funnel (hard attributes → public benchmarks → private task eval → production monitoring), and building a component-level, statistically sized evaluation pipeline.

### Section-by-Section Map

- **4.1 · Evaluation Criteria (Domain, Generation, Instruction-Following, Cost & Latency):** Organizes system evaluation into four buckets: (1) Domain-specific capability (execution accuracy + efficiency like BIRD-SQL, MCQs like MMLU/ARC-C while noting prompt fragility); (2) Generation capability emphasizing factual consistency (local vs. global, SelfCheckGPT, DeepMind SAFE search-augmented fact verification, Textual Entailment/NLI classifiers like DeBERTa, TruthfulQA) and safety (toxicity, hate speech, stereotypes, political bias, Llama Guard/Perspective API); (3) Instruction-following (verifiable constraints in IFEval, rubric decomposition in INFOBench, persona fidelity + negative knowledge in roleplaying); and (4) Cost & Latency Pareto optimization.
  - Local factual consistency (faithful to provided RAG context) is vastly easier and cheaper to verify than global factual consistency (open-world truth).
  - Frame local factual consistency as Textual Entailment (Entailment / Contradiction / Neutral) to replace expensive LLM judges with fast 184M-parameter NLI classifiers like DeBERTa.
  - Instruction-following must be tested on your own custom constraints (e.g., YAML format, forbidden phrases, negative persona knowledge), not just public IFEval.
- **4.2 · Model Selection: Workflow, Build vs. Buy & Navigating Public Benchmarks:** Defines a 4-stage model selection workflow: filter by hard attributes (privacy, license, hosting), narrow via public benchmarks/leaderboards, run task-specific private evaluations, and monitor online. Evaluates commercial APIs vs. self-hosting across 7 axes (data privacy, data lineage/copyright, performance, functionality/logprobs, API vs. engineering cost, control/freezing, on-device deployment). Exposes public leaderboard pitfalls—correlated benchmarks inflating biases (Table 4-5), equal-weight averaging distortion, model version drift, and widespread benchmark data contamination (detected via 13-gram overlap or perplexity).
  - Public benchmarks weed out weak models but never pick the best model for your specific product—treat model selection as building your own private leaderboard.
  - Build vs. Buy is dynamic: APIs charge roughly flat per token (great early on), whereas self-hosted GPU clusters become dramatically cheaper per token at high utilization—offset by engineering and ops cost.
  - Never combine highly correlated benchmarks with equal weights; verify contamination and evaluate clean hold-out slices.
- **4.3 · Designing a 3-Step Evaluation Pipeline:** Synthesizes a concrete 3-step pipeline design: (Step 1) Evaluate every component independently as well as end-to-end, both per turn and per task; (Step 2) Create unambiguous evaluation guidelines defining what the app must and must not do, anchored scoring rubrics validated by humans, and explicit mappings to business metrics; (Step 3) Mix cheap 100%-coverage scorers with expensive 1%-sampled judges + daily human audits (e.g., LinkedIn's 500 daily chats), slice datasets to avoid Simpson's paradox (production distribution, known failures, typos, out-of-scope), size test sets via bootstrapping or OpenAI's 3×-diff/10×-samples rule (~10 for 30%, ~100 for 10%, ~1,000 for 3%, ~10,000 for 1% at 95% confidence), and continuously evaluate the eval pipeline itself.
  - Always slice evaluation metrics (paying vs. free, mobile vs. web, hard queries, typos, out-of-scope) to avoid Simpson's paradox hiding regressions in critical segments.
  - Sample-size rule of thumb (95% confidence): every 3× smaller score difference requires 10× more evaluation samples (~100 for 10% delta, ~1,000 for 3% delta).
  - Evaluate your evaluation pipeline itself: verify signal alignment with business outcomes, reproducibility via bootstrapping, metric non-redundancy, and cost/latency overhead.

### Theoretical Foundation

Evaluation-Driven Development (EDD) adapts Test-Driven Development to probabilistic AI systems: before investing months into prompting, RAG, or finetuning, teams must codify what 'good' and 'bad' mean and tie those scores to concrete business outcomes (e.g., 90% factual consistency unlocks 50% ticket automation; 98% unlocks 90%). Deploying an AI feature whose quality cannot be measured incurs ongoing maintenance cost and reputational liability that is often harder to remove than never shipping.

Evaluating a system is fundamentally multi-layered and statistical. A multi-step application (such as PDF extraction → entity extraction, or RAG retrieval → generation) cannot be diagnosed by an end-to-end score alone—each intermediate step needs its own metric. Similarly, aggregate averages across mixed user traffic can invert real segment performance via Simpson's paradox, and tiny ad hoc test suites of 15–20 prompts cannot statistically distinguish a 3% prompt improvement from random noise.

Finally, model selection is a Pareto optimization problem across quality, latency, cost, privacy, and operational control—never a single-axis chase for the highest public leaderboard rank. Because public benchmarks suffer from rapid saturation, correlation distortion, and unavoidable web-scrape contamination, teams must use public data only as a coarse filter before running private, domain-representative evaluations.

### Principles & Heuristics

- **Decompose Evaluation by Component, Turn, and Task:** Measure intermediate outputs (extraction, retrieval, tool call) separately from final answers, and evaluate multi-turn conversations on overall task completion and turn count. *(Without component-level telemetry you cannot tell whether a wrong answer came from broken PDF parsing, missed retrieval chunks, or bad generation.)*
- **Tiered Evaluation Coverage (100% Fast + 1% Deep + Human Audits):** Run cheap deterministic checks and lightweight classifiers (NLI, toxicity, schema) on 100% of traffic, expensive LLM judges on a stratified 1–5% sample, and regular human expert reviews as the North Star. *(Balances production risk coverage against inference budget and latency SLOs while keeping automated scorers calibrated to real human judgment.)*
- **Size and Slice Evaluation Sets Statistically:** Maintain sliced eval sets (prod distribution, hard edge cases, typos, out-of-scope), verify stability with bootstrapping, and scale sample counts to match the smallest improvement delta you need to detect. *(Prevents Simpson's paradox and stops teams from shipping noisy prompt changes based on underpowered 20-sample tests.)*

### Inspected Diagrams & Visual Models

#### Figure 4-1 (p. 192) — SAFE: Search-Augmented Factuality Evaluator

- **What it shows:** Four-step automated fact-checking pipeline (Wei et al., 2024): given Prompt + Response ('The Eiffel Tower is a tower in Paris. It opened in the 20th century. The Nile River is in Egypt.'), SAFE (1) splits into atomic facts, (2) revises pronouns into self-contained statements ('It opened...' -> 'The Eiffel Tower opened...'), (3) filters relevance to the prompt (drops Nile River), and (4) verifies each relevant fact via Google Search -> Output counts: Supported: 2, Not supported: 1, Irrelevant: 1.
- **Key insight:** Long-form global factuality cannot be judged as a single binary blob—decomposing outputs into self-contained atomic claims makes external verification precise, auditable, and actionable.

```text
[Prompt + Long Response]
           |
           v
+----------------------------------------------------------------------+
| SAFE Pipeline                                                        |
|  1. Split atomic facts -> 2. Make self-contained -> 3. Relevance chk |
|                                                            |         |
|                                         [Irrelevant: X] <--+--> [OK] |
|                                                                   |  |
|                                              4. Search & Verify <-+  |
+----------------------------------------------------------------------+
           |
           v
[Report: Supported: 2 | Not Supported: 1 | Irrelevant: 1]
```

#### Figure 4-5 (p. 204) — Four-Step Model Selection Evaluation Workflow

- **What it shows:** A narrowing funnel from left to right balancing (1) Model quality, (2) Cost & latency, and (3) Ease of use across four stages: [Filter out models by hard attributes (Build vs. Buy)] -> [Public model evaluation (Public benchmarks & leaderboards)] -> [Task-specific evaluation (Private prompts & metrics)] -> [Online evaluation (Monitoring in production)].
- **Key insight:** Model selection is progressive narrowing: hard constraints eliminate ineligible models cheaply first, public benchmarks shortlist ~3–5 candidates, private evals pick the launch winner, and production monitoring keeps selection continuously updated.

```text
Hard Attributes        Public Benchmarks      Private Prompts        Monitoring
(Build vs Buy)         & Leaderboards         & Metrics              (Live Traffic)
\             /         \           /          \        /            +------------+
 | Filter by |  ----->   | Public  |  ----->    | Task |   ----->    |   Online   |
 | Hard Reqs |           |  Evals  |            | Eval |             | Evaluation |
/             \         /           \          /        \            +------------+
        \_______________________ _______________________/
                                v
            Balance: 1. Quality | 2. Cost & Latency | 3. Ease of Use
```

### Worked Practical Examples

#### Multi-Slice Evaluation Pipeline with Bootstrap Confidence Check

- **Scenario:** An enterprise RAG assistant averages 89% faithfulness overall after a prompt update, but paid financial-tier customers complain of subtle policy errors.
- **Implementation:** Split the 500-example private eval dataset into explicit slices (general_prod, financial_tier, typos_noisy, out_of_scope), run a fast NLI entailment scorer on 100% + calibrated LLM judge on critical slices, and compute 200 bootstrap resamples to verify whether a +3% delta is real or noise.

```text
import numpy as np

def evaluate_sliced_with_bootstrap(eval_records, score_fn, n_boot=200):
    slices = ['general_prod', 'financial_tier', 'typos_noisy', 'out_of_scope']
    report = {}
    for sl in slices:
        subset = [r for r in eval_records if r['slice'] == sl]
        scores = np.array([score_fn(r) for r in subset])
        # Bootstrap 95% CI to detect underpowered eval sets
        boot_means = [
            np.mean(np.random.choice(scores, size=len(scores), replace=True))
            for _ in range(n_boot)
        ]
        ci_low, ci_high = np.percentile(boot_means, [2.5, 97.5])
        report[sl] = {
            'n': len(subset),
            'mean': round(float(scores.mean()), 4),
            'ci95': (round(ci_low, 4), round(ci_high, 4))
        }
    return report
```

- **Outcome:** Exposes a Simpson's paradox regression where general_prod rose +4% while financial_tier dropped -6%, and reveals when a slice needs more samples (e.g., expanding to ~1,000 samples to detect 3% gains reliably).

### How to Apply

1. List hard requirements first (data residency/privacy, license, max latency, logprobs/finetuning support, on-device needs) to eliminate ineligible models immediately.
2. Shortlist 3–5 candidate models using relevant, low-correlation public benchmarks—ignoring contaminated or saturated scores.
3. Define component-level and end-to-end evaluation guidelines: criteria, anchored rubrics, out-of-scope refusal rules, and explicit mapping to business KPIs.
4. Build sliced private evaluation sets sized for your target detection delta (~100 samples for 10% deltas, ~1,000 for 3% deltas) and validate stability via bootstrapping.
5. Combine fast 100%-coverage checks (schema, NLI entailment, toxicity) with sampled deep AI judges and recurring human audits, logging every eval config for reproducibility.

- **Where to use:** Before choosing a foundation model provider, migrating model versions (e.g., GPT-4o → Claude/Llama), launching a RAG/agent pipeline, or reviewing CI/CD quality gates.
- **When to avoid:** Avoid building a massive 10,000-sample eval suite on day 1 before product discovery validates the core use case—start with ~100 high-signal samples to detect large 10%+ improvements and expand as you enter the last mile.
- **Verification check:** A CI-runnable private eval pipeline scores each system component across >=3 explicit data slices with logged bootstrap confidence intervals and documented usefulness thresholds.

### Engineering Trade-Offs

- **Commercial Model API vs. Self-Hosted Open-Source Model?** Commercial APIs minimize upfront engineering, offer frontier quality, managed scaling, function calling, and potential copyright indemnification, but incur recurring per-token costs, data-egress constraints, rate limits, and silent model updates. Self-hosting gives full privacy, version freezing, logprobs, custom finetuning/quantization, and lower unit cost at massive scale, at the price of dedicated GPU/MLOps engineering.
- **Evaluation-Driven Development vs. 'Under-the-Lamppost' Bias?** Requiring crisp measurable metrics prevents wasteful hype projects, yet exclusively picking easy-to-measure close-ended tasks risks missing transformative open-ended products. Pair measurable proxy metrics and human audits to safely explore harder open-ended use cases.

### Commercial Model APIs vs. Self-Hosting Open Models (7 Decision Axes)

| Axis | Commercial Model APIs | Self-Hosted Open Models |
| --- | --- | --- |
| Data Privacy | Data leaves org boundary; risk of leaks or ToS changes | Data stays strictly in-house / VPC / on-prem |
| Data Lineage & IP | Opaque training data, but vendor contracts may offer indemnification | Some open-data models exist, but legal copyright liability falls on you |
| Peak Performance | Usually leads the frontier (best models stay behind APIs) | Closing gap quickly, but often slightly behind frontier |
| Functionality & Internals | Strong scaling, structured outputs, tool calling; limited/no logprobs | Full access to logprobs, logits, intermediate layers; build tooling yourself |
| Cost Curve | Pay-per-token; cheap to start, linear cost at high scale | High upfront GPU + engineering cost; much cheaper per token at high utilization |
| Control & Versioning | Rate limits, over-censorship, silent model updates/deprecation risk | Freeze exact weights permanently; full customizability and safety tuning |
| On-Device / Edge | Impossible without internet connectivity | Supported (quantized small models on laptop/mobile/edge) |

### Anti-Patterns & AI-Era Traps

- Picking a production model purely from a public leaderboard average (e.g., Hugging Face Open LLM Leaderboard) without checking benchmark correlation, task fit, or data contamination.
- Evaluating only end-to-end scores on an unsliced dataset, letting Simpson's paradox hide severe regressions on high-value customer tiers or out-of-scope inputs.
- Running A/B prompt experiments on 15 examples and declaring victory on a +5% shift well inside statistical noise.
- LLM-Coding Trap: shipping model provider upgrades (e.g., swapping model snapshot IDs) without re-running private instruction-following and factual consistency suites, causing silent production breakage.

### Big-Picture Connections

- **arch-hard-parts** (Trade-Off Analysis & Build vs. Buy Matrices): Huyen's 7-axis API vs. self-hosting analysis and Pareto quality-cost-latency framing apply the same multi-dimensional trade-off discipline advocated in Software Architecture: The Hard Parts.
- **pragmatic-programmer** (Good-Enough Software & Pragmatic Testing): Usefulness thresholds operationalize 'good-enough' engineering by specifying exact quality/latency/cost bars where an AI system delivers net business value instead of chasing 100% perfection.

