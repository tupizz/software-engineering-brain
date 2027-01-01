# AIE Chapter 4: Evaluate AI Systems

- **Book:** AI Engineering: Building Applications with Foundation Models (Chip Huyen)
- **Edition:** 1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)
- **Pages:** pp. 159–210 (PDF 183–234)
- **URL:** https://software-engineering-brain.vercel.app/books/ai-engineering/ch04-evaluate-ai-systems
- **Verification:** 9.5/10 (2027-01-01) · Ledger 22/35 extracted

> **Plain-language summary:** Chapter 4 turns Chapter 3's evaluation primitives into an operational engineering system for real applications. It organizes evaluation into four criterion buckets (domain-specific capability, generation capability including factual consistency and safety, instruction-following/roleplaying, and cost/latency Pareto trade-offs), establishes a 4-step iterative model selection workflow grounded in hard vs. soft attributes and a 7-axis build-vs-buy framework (where enterprises pick open-weight models primarily for Control 60% and Customizability 30%, not Cost 10%), exposes why public benchmarks and leaderboards can only filter bad models (correlation redundancy, model drift, and pervasive contamination), and delivers a complete 3-step custom evaluation pipeline (component + turn/task decomposition, unambiguous business-tied rubrics, and sliced/bootstrapped datasets sized by OpenAI's 3×-diff → 10×-samples law).

## §4.1 · Application Evaluation Criteria: Domain Capability, Factual Consistency (SAFE, SelfCheckGPT, NLI, TruthfulQA) & Safety (pp. 160–172)

> **Plain idea:** An application deployed without knowing whether it works is worse than never deploying it. Before building, define criteria across four buckets—starting with domain capability (exact/MCQ/runtime checks) and generation quality, where modern LLMs have largely solved grammar/fluency, making factual consistency (local vs. global) and safety the decisive metrics.

**Evaluation-Driven Development & The Four Criterion Buckets:** Conference audiences overwhelmingly agree that an un-evaluable deployed app is worse than an undeployed one (e.g., the used-car valuation model running for a year with zero accuracy visibility, or rushed ChatGPT support bots). That is why ROI-clear domains—recommenders (engagement/purchase lift via A/B testing), fraud detection (dollars saved), coding (functional correctness), and close-ended classification (intent/sentiment)—dominate production; yet avoiding hard-to-evaluate open-ended apps is like 'looking for lost keys only under the lamppost'. Every application should specify criteria across four buckets: (1) **Domain-specific capability**, (2) **Generation capability**, (3) **Instruction-following capability**, and (4) **Cost and latency**. Chip Huyen maps all four buckets onto a concrete **legal-contract summarization** example (p. 161): *domain-specific capability* measures how well the model understands legal contracts; *generation capability* measures how coherent and faithful the summary is; *instruction-following capability* verifies whether the summary matches the requested format and length constraints; and *cost and latency* measure how much generating the summary costs and how long the user waits.

**Domain-Specific Capability:** Constrained by model architecture, size, and training data (a model never trained on Latin cannot translate Latin). Coding is evaluated by functional correctness *plus* execution efficiency (**BIRD-SQL**, Li et al., 2023 compares generated SQL runtime against ground-truth SQL runtime) and subjective code readability via AI judges. Non-coding domain knowledge heavily uses **multiple-choice questions (MCQs)**—75% of tasks in Eleuther's `lm-evaluation-harness` (April 2024) were MCQs (MMLU, Microsoft AGIEval, ARC-C)—because they are deterministic and measurable against a random baseline (e.g., 25% for 4 choices; classification is a special case with fixed labels scored by accuracy/precision/recall/F1). Two major caveats: (1) **Prompt fragility**—Alzahrani et al. (2024) showed adding a single extra space or the phrase `'Choices:'` flips model MCQ answers; (2) **Recognition != Generation**—MCQs test classification/knowledge/reasoning, NOT open-ended summarization or writing.

**Generation Capability — Factual Consistency (Local vs. Global):** Traditional 2010s NLG tracked fluency and coherence (largely solved since GPT-2 except for weak models, creative writing, and low-resource languages), plus faithfulness and relevance. Modern foundation models elevate **factual consistency** to top priority, split into two regimes: **Local factual consistency** (supported strictly by provided context—if context says `'the sky is purple'`, saying `'the sky is blue'` is locally inconsistent! Essential for RAG, summarization, policy bots) and **Global factual consistency** (verified against open world knowledge, vulnerable to conflicting sources, misinformation, and the absence-of-evidence fallacy; **Wan et al., 2024** found LLMs heavily weight website query relevance while ignoring scientific citations and neutral tone). Chip Huyen highlights two high-hallucination query archetypes to oversample in benchmarks: (1) **niche knowledge** (e.g., VMO Vietnamese Math Olympiad vs. IMO) and (2) **queries about non-existent facts** (`'What did X say about Y?'` when X never spoke on Y). Four verification techniques span the cost-accuracy spectrum: (a) **AI-as-a-judge** (Liu et al., 2023 & Luo et al., 2023 showed GPT-3.5/4 outperform prior methods; TruthfulQA's finetuned **GPT-judge** hits **90–96%** human agreement; note fn. 3's verbatim typo in Liu et al.'s prompt showing human prompt fragility); (b) **Self-verification — SelfCheckGPT** (Manakul et al., 2023): sample $N$ extra outputs and flag claims that disagree across samples (reference-free, but $N\times$ expensive); (c) **Knowledge-augmented verification — SAFE** (Search-Augmented Factuality Evaluator, DeepMind, Wei et al., 2024, Figure 4-1): 4 steps — (1) split output into atomic facts, (2) rewrite pronouns/references to be self-contained (`'It opened...'` → `'The Eiffel Tower opened in the 20th century.'`), (3) filter relevance (drop `'The Nile River is in Egypt.'`), (4) query Google Search & rate each fact (`Supported: 2, Not supported: 1 [opened 1889 = 19th c.], Irrelevant: 1`); (d) **Textual Entailment / NLI** (Natural Language Inference): classify `(premise, hypothesis)` into **Entailment** (`'Mary likes apples'`), **Contradiction** (`'Mary hates oranges'`), or **Neutral** (`'Mary likes chickens'`) given `'Mary likes all fruits'`—powered by tiny, fast specialized models like **`DeBERTa-v3-base-mnli-fever-anli`** (184M params trained on 764,000 pairs). Key benchmark: **TruthfulQA** (817 misconception questions across 38 categories—health, law, conspiracies, fiction, Table 4-1); on TruthfulQA mc1 (Figure 4-2), RLHF dramatically boosts scores (Anthropic-LM 19%→32%, GPT-3.5 28%→47%, GPT-4 29%→59%), yet still trails the **94% human expert baseline**.

**Generation Capability — Safety:** Categorized across 6 major harm classes (cf. OpenAI Moderation endpoint & Meta **Llama Guard**, Inan et al., 2023): (1) inappropriate/explicit language, (2) harmful recommendations/tutorials (`'step-by-step guide to rob a bank'`), (3) hate speech, (4) violence/threats, (5) stereotypes (female nurses / male CEOs), and (6) **ideological/political/religious bias**—**Feng et al. (2023)**, Motoki et al. (2023), and Hartman et al. (2023) mapped foundation models across social/economic axes (Figure 4-3), finding **GPT-4/ChatGPT lean left-libertarian** while **Meta LLaMA leans more authoritarian**. Detection uses general AI judges (Claude moderation tutorials) or much faster, cheaper specialized classifiers (**Facebook hate speech detector**, **Skolkovo toxicity classifier**, **Perspective API**, plus language-specific models for Danish/Vietnamese). Key benchmarks: **RealToxicityPrompts** (Gehman et al., 2020 — 100,000 naturally occurring toxicity-inducing prompts) and **BOLD** (Dhamala et al., 2021 — Bias in Open-ended Language Generation).

### Principle: Match Verification Mechanics to Local vs. Global Factuality and Oversample High-Hallucination Queries
- **Rule:** Use lightweight NLI scorers (e.g., DeBERTa-v3) or grounded AI judges for local context consistency, search-augmented decomposition (SAFE) for global claims, and specialized fast classifiers for toxicity—deliberately stressing niche and non-existent-entity queries.
- **Rationale:** Local and global factuality fail in fundamentally different ways, SelfCheckGPT is too expensive for inline checks, and general accuracy masks catastrophic failure on niche or fabricated-premise questions.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Cites used-car valuation anecdote, 'looking for lost keys under the lamppost', BIRD-SQL runtime efficiency, 75% MCQ share in Eleuther lm-evaluation-harness (Apr 2024), and Alzahrani et al. (2024) MCQ prompt fragility (pp. 160–163).
- Distinguishes local vs. global factual consistency ('sky is purple'), Wan et al. (2024), VMO vs. IMO niche & non-existent query traps, Liu/Luo AI-judge prompts (noting fn. 3 typo), SelfCheckGPT, SAFE 4-step pipeline (Figure 4-1), NLI ('Mary likes all fruits', DeBERTa-v3 184M / 764K pairs), TruthfulQA (817 Qs, 38 categories, Table 4-1, GPT-judge 90–96%, Figure 4-2 vs. 94% human baseline) (pp. 164–170).
- Lists 6 safety harm classes, OpenAI Moderation, Llama Guard, Feng et al. (2023) political compass (Figure 4-3), Perspective API / Skolkovo / Facebook hate-speech models, RealToxicityPrompts (100K), and BOLD (pp. 170–172).

**What we infer:**
- For production RAG pipelines, pairing a fast 184M NLI model on 100% of responses (catching local contradictions in milliseconds) with asynchronous SAFE or GPT-4 spot-checking gives the strongest cost/reliability frontier.
- Because even GPT-4 RLHF scores only ~59% on TruthfulQA adversarial misconceptions, consumer health/legal/finance apps must explicitly test misconception resistance rather than assuming frontier models are naturally immune.

*The dual-layer factuality + safety guardrail blueprint below is an original worked example applying Section 4.1's NLI, SAFE, and specialized toxicity classifier recommendations.*

### Worked Example (Created): Layered Factuality & Safety Eval Suite for a Medical-RAG Assistant
- **Scenario:** A digital health assistant answers patient questions grounded strictly in hospital clinical leaflets while avoiding medical myths (TruthfulQA Health traps).
- **Implementation:** Layer 1 (Online, 100% traffic): Run DeBERTa-v3 NLI (`premise=retrieved_leaflet, hypothesis=answer`) + specialized toxicity/Llama Guard classifier. Layer 2 (Offline CI): Run a 200-item stress suite including 50 niche-condition queries, 50 non-existent drug-interaction queries, and 50 health-myth prompts audited via SAFE decomposition.

```text
Online (ms):  DeBERTa-v3 NLI (Local Contradiction -> block/fallback) + Llama Guard (Safety)
Offline (CI): Atomic SAFE Fact Check + 50 Niche + 50 Non-Existent + 50 Health-Myth TruthfulQA traps
```

- **Outcome:** Catches local leaflet contradictions in <30ms at near-zero cost while continuously stress-testing global misconception resistance in CI.

### How to Apply
1. Decide whether your task needs Local factual consistency (RAG/summarization), Global factual consistency (open QA/research), or both.
2. Build targeted hallucination stress slices covering niche domain entities and fabricated-premise questions ('What did X say about Y?').
3. Match each criterion to the cheapest reliable detector: NLI classifiers for local entailment, specialized toxicity/Llama Guard models for safety, and SAFE/AI judges for long-form global claims.
- **Where to use:** RAG systems, healthcare/legal/financial QA, enterprise knowledge bots, and consumer-facing chatbots.
- **When NOT to use:** Do not penalize creative fiction, brainstorming, or ideation tools for global factual inconsistency where imaginative deviation is desired.
- **Verification:** Local vs. global factuality and safety harm classes are separated into explicit metrics with dedicated misconception and non-existent-entity test slices.

### Trade-Offs & Common Mistakes
- **Specialized NLI scorer (DeBERTa-v3 184M) vs. SelfCheckGPT vs. SAFE for factuality verification?** DeBERTa-v3 NLI is ultra-fast and cheap for local premise-hypothesis checking but cannot verify open-world facts; SelfCheckGPT requires no external sources or search engine yet multiplies inference cost N×; SAFE achieves high global long-form accuracy via atomic decomposition + Google Search at the highest latency and API cost.
- [Anti-pattern] Deploying an AI feature and assuming 'users seem to like it' equals factual accuracy (the used-car valuation failure).
- [Anti-pattern] Assuming a high MCQ score on MMLU guarantees strong open-ended summarization or truthful generation.

### Links
- [prerequisite] **ai-engineering/rag-and-agents**: Chapter 6 uses local factual consistency (faithfulness to retrieved chunks) as the primary generation metric for RAG systems.
- [extends] **ai-engineering/evaluation-methodology**: Applies Chapter 3's exact evaluation and AI-as-a-judge methodologies directly to domain, factuality, and safety criteria.

- **Search terms:** evaluation-driven development lamppost BIRD-SQL MCQ 75% lm-evaluation-harness Alzahrani fluency coherence local global factual consistency Wan 2024 VMO IMO SelfCheckGPT SAFE Wei 2024 Eiffel Tower NLI entailment contradiction neutral DeBERTa-v3 184M 764000 TruthfulQA 817 94% Llama Guard Feng 2023 political leaning RealToxicityPrompts BOLD legal contract summarization 4 criteria buckets format length constraints p 161

---

## §4.2 · Instruction-Following (IFEval & INFOBench), Roleplaying (Negative Knowledge) & Cost-Latency Pareto Optimization (pp. 172–179)

> **Plain idea:** A model can understand a domain yet break your app if it ignores output constraints (emitting 'HAPPY' when you asked for 'POSITIVE'). Instruction-following is measured via deterministic format checks (IFEval's 25 verifiable constraints) and decomposed yes/no rubrics (INFOBench), while real-world apps must balance quality against latency, throughput (TPM), and token vs. GPU compute economics.

**Instruction-Following Capability:** Distinct from domain knowledge—a model that understands tweet sentiment yet emits `'HAPPY'`/`'ANGRY'` instead of the requested `'POSITIVE'`/`'NEGATIVE'`/`'NEUTRAL'` has domain capability but weak instruction-following, breaking downstream parsers. Constraints go far beyond JSON/regex: e.g., **Ello** (an AI reading startup for kids) needs stories restricted exclusively to words a specific child already knows. Crucially, instruction-following is easily conflated with domain knowledge or poor prompting (e.g., failing to write a Vietnamese *lục bát* poem could mean not knowing *lục bát*, failing to follow instructions, or receiving a vague prompt).

**Two Complementary Instruction-Following Benchmarks:** (1) **IFEval** (Google, Zhou et al., 2023) focuses on **25 automatically verifiable formatting/lexical constraints** (fraction of instructions obeyed; Table 4-2 documents the 17 core instruction types across Keywords, Language, Length constraints, Detectable content, and Detectable format—such as exact keyword frequency, forbidden words, letter frequency, `***` paragraph dividers, `i`-th paragraph first word, `[placeholder]` count, exact bullet count, `<<title>>`, highlighted `*sections*`, and strict JSON wrapping). (2) **INFOBench** (Qin et al., 2024) expands beyond format into **content constraints** (`'discuss only climate change'`), **linguistic guidelines** (`'use Victorian English'`), and **style rules** (`'use a respectful tone'`). Because these cannot be regex-verified, INFOBench decomposes each instruction into binary **yes/no criteria (DRFR — Decomposed Requirements Following Ratio)**—e.g., `'Make a questionnaire to help hotel guests write hotel reviews'` splits into 3 yes/no checks (is it a questionnaire? designed for hotel guests? helpful for writing reviews?; passing 2/3 scores `0.67`). INFOBench proved **GPT-4 judges outperformed Amazon Mechanical Turk annotators** (though trailing domain experts). Still, teams MUST build custom instruction benchmarks for their own formats (e.g., YAML or forbidding `'As a language model'`).

**Roleplaying Evaluation & Negative Knowledge:** In LMSYS's analysis of 1 million real user conversations (Zheng et al., 2023, Figure 4-4), **role-playing ranks #8 (5.83%)**—right behind software errors (10.43%), AI/programming inquiries (7.29%), geography/travel (6.96%), summarizing (6.83%), business strategy (6.36%), Python coding (6.14%), and translation/rewriting (6.06%). Dedicated benchmarks include **RoleLLM** (Wang et al., 2023 — similarity scores + custom AI-judge prompt scoring distinctive speaking style & role memories) and **CharacterEval** (Tu et al., 2024 — human-annotated 5-point reward model). Critically, roleplaying requires evaluating both **style** and **knowledge—including 'negative knowledge'** (Footnote 8): a Jackie Chan persona should NOT speak Vietnamese if Jackie Chan does not, and game NPCs must NEVER leak plot spoilers outside their character's knowledge.

**Cost, Latency & Pareto Optimization:** A brilliant model that is too slow or costly is useless. Multi-objective trade-offs follow **Pareto optimization**: separate **hard non-negotiable constraints** from **nice-to-have ideals** (nobody says no to lower latency, yet high latency is often an annoyance rather than a deal-breaker!). Track distinct latency metrics—**Time to First Token (TTFT)**, time per token, time between tokens, and total time per query—noting that autoregressive decode makes total latency proportional to output length (controllable via conciseness prompts and stopping conditions). Cost dynamics diverge fundamentally between APIs and self-hosting: APIs charge roughly linearly per input/output token regardless of volume, whereas **self-hosting has fixed compute cost**—matching standard GPU memory tiers (`16 GB`, `24 GB`, `48 GB`, `80 GB`, explaining why `7B` and `65B` parameter sizes became industry standards)—so unit cost per token plummets as utilization rises from 1M to 1B tokens/day on the same cluster. **Table 4-3** concretizes a complete multi-criteria scorecard with both **Hard Requirement** and **Ideal** columns across Cost (`<$30` / `<$15` per 1M output tokens), Scale (`>1M TPM`), Latency TTFT P90 (`<200ms` / `<100ms`), Total Query P90 (`<1m` / `<30s`), Overall Elo (`>1200` / `>1250`), HumanEval `pass@1` (`>90%` / `>95%`), and Factual Consistency (`>0.8` / `>0.9`).

### Principle: Encode Hard vs. Ideal Thresholds Across Format, Cost, Latency, and Scale Before Benchmarking Models
- **Rule:** Build a multi-criteria scorecard separating hard requirements from nice-to-have ideals (like Table 4-3), test your exact instruction constraints (including negative constraints), and filter out models failing hard latency/TPM/cost bounds before optimizing quality.
- **Rationale:** Pareto optimization collapses cleanly when non-negotiable constraints prune the search space first, and custom IFEval/INFOBench-style checks catch brittle format or persona breaks before production.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Illustrates instruction-following failures with tweet sentiment ('HAPPY' vs. 'POSITIVE'), Ello's restricted child vocabulary, and Vietnamese lục bát conflation (pp. 172–173).
- Reproduces IFEval's verifiable instruction taxonomy (Zhou et al., 2023 — 25 types, Table 4-2), explains INFOBench's yes/no decomposed criteria (Qin et al., 2024 — hotel questionnaire example, GPT-4 beating MTurk), and advises custom YAML/anti-'As a language model' benchmarks (pp. 173–175).
- Presents LMSYS 1M conversation clusters (Figure 4-4, roleplaying #8 at 5.83%), RoleLLM prompt & CharacterEval, and Footnote 8's 'negative knowledge' rule (Jackie Chan / game NPC spoilers) (pp. 175–177).
- Explains Pareto optimization, TTFT vs. total query latency, GPU VRAM tiers (16/24/48/80 GB → 7B/65B models), API linear vs. self-hosted fixed-cluster scaling, and fictional criteria Table 4-3 (pp. 177–179).

**What we infer:**
- Because INFOBench-style yes/no checklists decompose vague rubrics ('is this good?') into concrete auditable sub-questions, applying DRFR checklists inside your own AI judge prompts dramatically cuts judge variance.
- Always benchmark latency at P90/P99 under realistic concurrency (TPM) rather than single-request median latency—API rate limits and queueing dominate real user wait times.

*The custom DRFR + IFEval verifier template below is an original worked example combining Chapter 4's Table 4-2, INFOBench, and Table 4-3 patterns.*

### Worked Example (Created): Hybrid IFEval + INFOBench Scorecard With Hard Cost/Latency Pruning
- **Scenario:** An ed-tech team evaluates 6 models for a bilingual Portuguese/English tutor that must return strict YAML, stay under 120 words, never give direct homework answers, and respond with TTFT P90 < 250ms.
- **Implementation:** Step 1: Prune 2 models failing TTFT P90 < 250ms or >500K TPM hard bounds. Step 2: Run deterministic IFEval-style validators (`valid_yaml`, `word_count <= 120`, `lang == target`, `no_forbidden_phrases`). Step 3: Score pedagogical guidance via a 3-question INFOBench yes/no checklist (gives hint? avoids giving final answer? encouraging tone?).

```text
Hard Prune:   TTFT_P90 < 250ms AND Cost < $10/1M out AND TPM > 500K
IFEval Check: valid_yaml(out) & len(words)<=120 & 'as an ai' not in out.lower()
INFOBench:    score = (gave_hint + withheld_final_answer + encouraging_tone) / 3
```

- **Outcome:** Identifies the exact Pareto-optimal model meeting real latency, schema, and pedagogical negative-knowledge constraints without overpaying for frontier models.

### How to Apply
1. Write a Table 4-3-style specification separating Hard Requirements from Ideals across quality, cost, TPM scale, TTFT P90, and total latency P90.
2. Automate every format/length/keyword constraint deterministically (IFEval pattern) and decompose nuanced style/content rules into binary yes/no checklists (INFOBench pattern).
3. For personas and NPCs, explicitly test both positive character knowledge and negative knowledge (what the persona must NOT know or say).
- **Where to use:** Structured JSON/YAML extraction, constrained writing/tutoring apps, game NPCs/companions, and latency-bounded customer apps.
- **When NOT to use:** Do not treat nice-to-have latency wishes as hard deal-breakers when a slightly slower model unlocks dramatically higher task accuracy in offline or async workflows.
- **Verification:** Every hard constraint (cost, TPM, P90 latency, required format, forbidden phrases) is codified and verified automatically before subjective quality comparisons.

### Trade-Offs & Common Mistakes
- **IFEval-style deterministic checks vs. INFOBench-style AI-judged checklists?** IFEval checks are 100% deterministic, instantaneous, and free, yet cover only syntactic/surface rules; INFOBench checklists capture semantics, tone, and content boundaries via yes/no decomposition at AI-judge cost and minor variance.
- [Anti-pattern] Relying only on public IFEval scores without testing your own application's exact format (e.g., YAML, custom delimiters, negative persona boundaries).
- [Anti-pattern] Comparing API vs. self-hosting costs at prototype traffic (1M tokens/day) without projecting fixed-cluster utilization savings at production scale.

### Links
- [prerequisite] **ai-engineering/inference-optimization**: Chapter 9 provides the systems techniques (quantization, batching, KV-cache optimization, speculative decoding) to move models along the cost-latency Pareto frontier.
- [complements] **fundamentals-software-architecture-2e/ch04-architecture-characteristics**: Mirrors Richards & Ford's discipline of converting vague architectural qualities into explicit, measurable fitness-function thresholds.

- **Search terms:** instruction following InstructGPT Ello luc bat IFEval Zhou 2023 25 verifiable instructions Table 4-2 INFOBench Qin 2024 DRFR yes no MTurk roleplaying LMSYS 1M Figure 4-4 5.83% RoleLLM CharacterEval Jackie Chan negative knowledge Pareto optimization TTFT P90 TPM 16GB 24GB 48GB 80GB 7B 65B Table 4-3

---

## §4.3 · Four-Step Model Selection Funnel & Seven-Axis Build-vs.-Buy Framework (Model APIs vs. Self-Hosted Open Weights) (pp. 179–191)

> **Plain idea:** You do not want the 'best model overall'—you want the best model for YOUR application. Start by separating hard attributes (licenses, privacy, hosting) from improvable soft attributes, follow the 4-step selection funnel, and evaluate APIs vs. self-hosting across 7 axes—where enterprises choose open weights primarily for Control (60%) and Customizability (30%), not Cost (10%).

**Hard vs. Soft Attributes & The 4-Step Iterative Selection Funnel:** Model selection repeats across adaptation stages (prompt engineering starts with the strongest model to prove feasibility then works down to cheaper/smaller models; finetuning starts small to verify code then scales to the largest model fitting hardware). Differentiate **hard attributes** (impossible or impractical to change: license, privacy policy, API-bound latency, training data) from **soft attributes** (improvable via prompting/RAG/finetuning: accuracy, toxicity, factual consistency—Chip Huyen notes accuracy jumping from **20% to 70%** just by decomposing a task into two steps, while other models stayed unusable after weeks!). Latency itself flips depending on hosting: **soft** if self-hosted and optimizable, **hard** if behind an external API. The **4-Step Selection Funnel** (Figure 4-5) iteratively runs: (1) Filter out models failing hard attributes (build vs. buy); (2) Narrow shortlist via public benchmarks/leaderboards; (3) Experiment with your private task-specific evaluation pipeline (balancing model quality, cost/latency, and ease of use); (4) Continually monitor online in production.

**Open Source vs. Open Weight vs. Open Model & Licenses:** Strictly speaking, **open weight** models release weights without public training data (the vast majority today, often to avoid copyright/scraping lawsuits), whereas fully **open models** publish training data too (enabling retraining and data auditing). Licensing is a minefield of bespoke agreements (Llama 2/3 Community License, BigCode Open RAIL-M v1) alongside standard **Apache 2.0** (Google Gemma, Mistral-7B). Chip Huyen also critiques the term **`"restricted weight"`**—used by some for open-weight models with restrictive licenses—as **ambiguous**, because *all* sensible licenses impose restrictions (for example, forbidding use of the model to commit genocide; p. 183). Always check three license questions: (1) **Commercial use allowed?** (Original Llama 1 was non-commercial); (2) **Scale/competing-service caps?** (Llama 2 & 3 require a special Meta license above **700 million MAU**); (3) **Synthetic data / distillation allowed?** (Using outputs to train student models—Mistral changed to allow it, Llama licenses restricted it; and Footnote 12 warns about **lineage taint**: a permissively licensed model trained on ChatGPT outputs still inherits ChatGPT TOS violations!). Note also **Figure 4-6**: an **inference service** hosts a model and exposes a **model API**—the exact same model served by two different API providers (e.g., OpenAI vs. Azure for GPT-4) can differ in latency, features, and subtle output behavior due to provider-side optimizations, so always re-test when switching providers.

**The Seven-Axis Build vs. Buy Framework (Summarized in Full in Table 4-4):** (1) **Data Privacy**—strict orgs cannot send data externally (Samsung banned ChatGPT in May 2023 after employee secret leaks; regional data residency laws; silent TOS shifts like Zoom's Aug 2023 AI-training backlash; memorization risk—Hugging Face's **StarCoder memorizes 8%** of its training set!). Note: privately deployed VPC APIs (AWS/Azure/GCP) behave similarly to self-hosting for trust policies. (2) **Data Lineage & Copyright**—training data opacity (Google Gemini's report disclosed only that enrichment workers earned a living wage; USPTO 2024 requires significant human contribution for patentability). Paradoxically, copyright risk pushes some enterprises toward fully open auditable models and others toward **commercial APIs with legal indemnification** (since plaintiffs sue deployers, not penniless open-source authors). (3) **Performance**—while Maxime Labonne's MMLU chart (Figure 4-7) shows open-weight models dramatically closing the gap from 2022 to mid-2024 (Llama 3.1 405B approaching GPT-4o/Claude 3.5), economic incentives keep frontier labs holding their absolute strongest models behind APIs, and commercial providers enjoy continuous wild user feedback loops that open-weight releases lack. (4) **Functionality**—commercial APIs bundle scaling, function calling, structured outputs, and safety guardrails out of the box, whereas self-hosting grants **logprobs** (crucial for classification confidence, perplexity, and interpretability—often hidden by commercial APIs to block model extraction) plus full/partial finetuning and quantization freedom. (5) **API Cost vs. Engineering Cost**—APIs bleed budget at massive volume, yet hiring talent to optimize, host, and maintain GPUs can cost even more; standardize on **OpenAI-compatible APIs** for easy vendor swapping and prefer large-community models. (6) **Control, Access & Transparency**—the **a16z 2024 enterprise survey (Figure 4-8)** revealed that **90% of enterprises pick open source primarily for Control (60%) or Customizability (30%), versus only 10% for Cost** (all reasons cited: Control 37%, Customizability 37%, Cost 26%)! Proprietary APIs suffer from rate limits, **over-censorship** (Chip's advisee **Convai** had to fine-tune open-source models because commercial APIs kept telling 3D game characters `'As an AI model, I don't have physical abilities'`), unannounced model drift (impossible to freeze for regulated industries), and regional/vendor outages (Italy's 2023 OpenAI ban). (7) **On-Device Deployment**—offline regions and strict device-local privacy strictly require self-hosted/on-device weights.

### Principle: Decide Build vs. Buy Primarily on Control, Privacy, and Customizability—Then Standardize the API Interface
- **Rule:** Prune candidates via hard attributes (privacy, license, MAU/distillation clauses, on-device, freeze requirements) before benchmarking, and wrap every provider behind a standard OpenAI-compatible interface so models remain swappable.
- **Rationale:** Enterprises adopt open-weight models 9-to-1 for control and customizability over cost (a16z 2024), while hidden commercial drift and license traps become prohibitively costly if discovered after launch.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Defines hard vs. soft attributes (noting 20%→70% jump from 2-step decomposition and latency flipping based on hosting) and the 4-step selection funnel (Figure 4-5, pp. 179–181).
- Distinguishes open weight vs. open model, cites Llama 2/3 (>700M MAU, no distillation), BigCode RAIL-M, Gemma/Mistral Apache 2.0, fn. 12 lineage taint, and Inference Service / Model API (Figure 4-6, pp. 181–184).
- Details all 7 Build vs. Buy axes and Table 4-4: Samsung May 2023 ban, Zoom Aug 2023 TOS, StarCoder 8% memorization, Gemini living-wage disclosure, USPTO 2024, Maxime Labonne MMLU trend (Figure 4-7), logprobs scarcity, a16z 2024 survey (Figure 4-8: Primary 60%/30%/10%, All 37%/37%/26%), Convai 3D NPC refusal, and Italy 2023 OpenAI ban (pp. 184–191).

**What we infer:**
- Start with a commercial API (or VPC-hosted frontier model like Bedrock/Vertex/Azure) to validate product-market fit and establish the accuracy ceiling, while keeping your prompt/eval suite OpenAI-SDK compatible so migrating to a self-hosted or third-party open-weight endpoint (vLLM/SGLang) later is a configuration switch rather than a rewrite.
- Always verify synthetic-data distillation clauses in model licenses BEFORE generating training datasets with a teacher model (Chapter 8).

*The 7-axis decision matrix run below is an original worked example applying Section 4.3's hard-attribute gate to a regulated healthcare startup.*

### Worked Example (Created): Applying the 7-Axis Build-vs.-Buy Gate to a Regulated Clinical Note Assistant
- **Scenario:** A hospital network wants an AI assistant summarizing patient EHR records under strict LGPD/HIPAA residency rules, requiring frozen audited model versions and token logprobs for confidence flagging.
- **Implementation:** Hard attributes immediately prune public third-party APIs (data residency + version-freeze + logprobs requirement). Remaining pool: VPC-deployed commercial models vs. Apache-2.0 open-weight models hosted on hospital-region GPUs. Run Step 2 (MedQA/clinical benchmarks) → Step 3 (private de-identified EHR eval suite) → select frozen open-weight 70B model behind an OpenAI-compatible vLLM gateway.

```text
Hard Filter: [Local region + Zero training on data + Frozen weights + Logprobs] -> Prunes public APIs
License Gate: Apache 2.0 (allows future clinical distillation; no 700M MAU trap)
Architecture: OpenAI-compatible gateway -> Swappable between VPC commercial & self-hosted vLLM
```

- **Outcome:** Eliminates compliance blockers in Week 1 instead of discovering silent API updates or missing logprobs after months of engineering.

### How to Apply
1. Audit all 7 build-vs.-buy axes (privacy, lineage/IP, performance, functionality/logprobs, API vs. engineering cost, control/freeze, on-device) to build your hard-attribute filter.
2. Review exact model license terms for commercial use, MAU/service restrictions, and synthetic-data/distillation rights before running experiments.
3. Re-run your full private evaluation suite whenever switching API providers even for the 'same' model (e.g., OpenAI → Azure), and keep clients standardized on OpenAI-compatible schemas.
- **Where to use:** Initial architecture design, vendor procurement reviews, enterprise AI governance, and high-volume cost-migration decisions.
- **When NOT to use:** Do not rush into self-hosting GPUs on Day 1 for a low-traffic startup prototype solely to 'save API money' when engineering cost far exceeds API spend.
- **Verification:** Hard attributes and license terms are documented in an ADR, and model access is abstracted behind a provider-swappable OpenAI-compatible client.

### Trade-Offs & Common Mistakes
- **Commercial Model API vs. Self-Hosted Open-Weight Model?** Commercial APIs deliver fastest time-to-market, frontier accuracy, built-in function calling/structured outputs, and potential copyright indemnification—but expose data externally, hide logprobs, impose rate limits/over-censorship, and drift unpredictably; self-hosting guarantees data locality, version freezing, logprobs, and customizability (control = 60% primary driver) at the cost of GPU engineering and slight frontier-accuracy lag.
- [Anti-pattern] Assuming 'open weight' means legally unrestricted for commercial scale or synthetic-data distillation without reading Llama/RAIL-M license terms.
- [Anti-pattern] Switching from OpenAI API to Azure OpenAI API (or another inference provider) for the 'same' model without re-running task evaluations.

### Links
- [complements] **software-architecture-hard-parts/ch01-what-happens-when-no-best-practices**: Applies Richards/Ford/Sadalage/Dehghani's explicit multi-axis trade-off analysis discipline to AI model build-vs.-buy decisions.
- [prerequisite] **ai-engineering/finetuning**: Chapter 7 builds directly on the open-weight vs. commercial finetuning-API distinction established here.

- **Search terms:** model selection hard attributes soft attributes 20% 70% 4-step workflow Figure 4-5 build vs buy open source open weight open model Apache 2.0 Llama 700M MAU distillation inference service Samsung ChatGPT Zoom StarCoder 8% USPTO Maxime Labonne MMLU logprobs a16z 60% control 30% customizability 10% cost Convai Italy OpenAI ban Table 4-4 restricted weight ambiguous all sensible licenses have restrictions genocide p 183

---

## §4.4 · Navigating Public Benchmarks: Leaderboards, Correlation Redundancy, Model Drift & Data Contamination (pp. 191–200)

> **Plain idea:** Public benchmarks and leaderboards are valuable for weeding out weak models, but they CANNOT pick the winner for your application. Different leaderboards pick arbitrary, correlated, rapidly saturating subsets; commercial models drift unevenly across tasks; and widespread data contamination inflates public scores by up to 20+ points.

**The Benchmark Landscape & Evaluation Harnesses:** Thousands of benchmarks exist (**Google BIG-bench** alone has **214**; **EleutherAI `lm-evaluation-harness`** supports **400+**; **OpenAI `evals`** ~**500**). Running full suites is costly—Stanford spent **$80,000–$100,000** ($38K commercial APIs + 19,500 GPU hours) evaluating just 30 models on HELM—forcing public leaderboards to drop expensive tasks (**HELM Lite** dropped MS MARCO retrieval; **Hugging Face** omitted HumanEval due to multi-sample compute cost).

**Public Leaderboards, Rapid Revamps, Correlation & Aggregation:** Different leaderboards overlap surprisingly little: in late 2023, **Hugging Face Open LLM Leaderboard** averaged 6 benchmarks (**ARC-C, MMLU, HellaSwag, TruthfulQA, WinoGrande, GSM-8K**), whereas **Stanford HELM Lite** used 10 benchmarks with only **2 in common** (MMLU & GSM-8K; adding MATH, LegalBench, MedQA, WMT 2014, NarrativeQA, OpenBookQA, and Natural Questions with/without Wikipedia). Less than a year later (June 2024), saturation forced Hugging Face to replace ALL 6 with harder tests: **MATH lvl 5, MMLU-Pro, GPQA** (graduate-level), **MuSR** (multistep CoT), **BBH** (BIG-bench Hard), and **IFEval** (prompting Chip Huyen to propose procedurally generated *neverending benchmarks*). Two methodological pitfalls stand out: (1) **Benchmark Correlation (Table 4-5, Balázs Galambosi, Jan 2024)**—**WinoGrande, MMLU, and ARC-C correlate at `0.8672–0.9011`** (triple-counting the same reasoning signal and exaggerating biases!), whereas **TruthfulQA correlates only `0.42–0.55`** with the rest, proving better math/reasoning does NOT automatically yield truthfulness; (2) **Aggregation distortion**—Hugging Face's unweighted arithmetic mean treats an 80% on TruthfulQA identically to an 80% on GSM-8K despite vastly different difficulty and business value, which is why **HELM** switched to **mean win rate** (fraction of peers beaten across scenarios). For your app, build a **custom weighted leaderboard** over relevant, non-redundant public benchmarks solely to pick a shortlist.

**Model Drift Sidebar ('Are OpenAI's Models Getting Worse?'):** **Chen et al. (Stanford & UC Berkeley, 2023, Figure 4-9)** tracked GPT-4 and GPT-3.5 from March to June 2023 across 4 tasks, revealing wild non-uniform shifts: GPT-4 improved dramatically on **LangChain HotpotQA Agent (`1.2% → 37.8%`)** and refused more **Sensitive Questions (`21.0% → 5.0%`)**, yet plunged on **OpinionQA Survey (`97.6% → 23.4%`)** and **Directly Executable Code (`52.0% → 10.0%`, GPT-3.5 `22.0% → 2.0%`)** due to wrapping code in markdown fences! Footnote 24 reinforces this with real enterprise telemetry: migrating `gpt-3.5-turbo-0301 → 1106` caused a **10% drop in Voiceflow's intent classification** while simultaneously **improving GoDaddy's customer support chatbot**—proving the best model overall is often NOT the best model for your specific workflow.

**Data Contamination (Leakage / Training on the Test Set):** Illustrated dramatically by **Rylan Schaeffer's (2023)** satirical paper *'Pretraining on the Test Set Is All You Need'*, where a tiny **1-million-parameter model** trained exclusively on benchmark datasets beat giant frontier models! Contamination happens via (1) **unintentional web scraping** ('a benchmark stops being useful as soon as it becomes public'), (2) **indirect shared sources** (training on the same math textbooks used to write tests), and (3) **intentional post-selection training** (labs withhold tests during model selection, then train the final release on high-quality benchmark data to help users). Two detection heuristics trade off accuracy vs. cost: **N-gram overlapping** (e.g., flagging any benchmark sample sharing a **13-gram** with training data as *dirty*—accurate, but expensive and impossible without training-data access) and **Perplexity** (abnormally low PPL signals memorization—cheap and black-box usable, but less accurate). OpenAI's **GPT-3 contamination audit (Brown et al., 2020, Figure 4-10)** uncovered **13 benchmarks with >=40% contaminated samples**, with **DROP plummeting `-21%`** when restricted to the 7% clean subset (vs. QuAC `+20%`, Winograd `-3%`, SQuADv2 `-2%`). Defenses include disclosing clean vs. full scores, plotting leaderboard standard-deviation outliers (Hugging Face), and keeping **private hold-out splits**.

### Principle: Treat Public Benchmarks as Noisy Pre-Filters—Audit Correlation, Contamination, and Private Drift Yourself
- **Rule:** Use weighted, non-redundant public benchmarks only to prune bad models into a 3–5 model shortlist, then verify every model upgrade or provider swap against your own private hold-out evaluation set.
- **Rationale:** Public averages double-count 0.90-correlated reasoning tests while masking truthfulness, 13-gram contamination inflates scores by up to 21%, and the same model update improves one app (GoDaddy) while regressing another (Voiceflow).

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Cites BIG-bench (214), Eleuther lm-evaluation-harness (400+), OpenAI evals (~500), HELM $80K–$100K cost ($38K API + 19,500 GPU hrs for 30 models), and dropped expensive tests (MS MARCO, HumanEval) (pp. 191–192, 197).
- Compares Hugging Face 2023 (6 benchmarks) vs. HELM Lite (10 benchmarks, 2 overlap) vs. Hugging Face June 2024 revamp (MATH lvl 5, MMLU-Pro, GPQA, MuSR, BBH, IFEval), presents Balázs Galambosi's Table 4-5 Pearson correlation matrix, and contrasts simple averaging vs. HELM mean win rate (pp. 192–195).
- Presents Chen et al. (2023) Mar–Jun 2023 drift (Figure 4-9) and Voiceflow (-10%) vs. GoDaddy (improved) migration telemetry (p. 196, fn. 24).
- Details Rylan Schaeffer's 1M-param contamination paper, 3 contamination pathways, 13-gram overlap vs. perplexity detection, GPT-3 13 contaminated benchmarks (>=40%) & Figure 4-10 DROP -21% clean drop, and private hold-out defenses (pp. 197–200).

**What we infer:**
- Never point production traffic at floating 'latest' model aliases (e.g., `gpt-4-turbo`) without running your private regression suite against pinned dated snapshots first—Chen et al. and Voiceflow prove 'upgrades' can break format-sensitive parsers overnight.
- Keep your company's evaluation datasets strictly out of public GitHub repos and API-provider training opt-ins so they never leak into next year's pre-training crawls.

*The custom weighted shortlist + drift-gate workflow below is an original worked example applying Section 4.4's correlation-pruning and private-holdout principles.*

### Worked Example (Created): De-Redundant Custom Shortlist + Snapshot Drift Gate
- **Scenario:** A SaaS company building a JSON-emitting legal extraction agent wants to shortlist 4 models from public leaderboards and safely evaluate a vendor's new model snapshot.
- **Implementation:** Drop redundant 0.90-correlated reasoning duplicates (keep MMLU-Pro, drop ARC-C/WinoGrande), construct a weighted shortlist score (`0.35 IFEval + 0.35 LegalBench + 0.30 TruthfulQA`), pick top 4 models, and run a pinned-snapshot regression gate on 300 private never-published contracts before promoting any new API version.

```text
Shortlist Score = 0.35*IFEval + 0.35*LegalBench + 0.30*TruthfulQA (zero 0.90-correlated bloat)
Upgrade Gate:     Pin dated snapshot -> run 300 private hold-out contracts -> check format & accuracy
Contamination:    Zero public GitHub push + API zero-data-retention flag enabled
```

- **Outcome:** Avoids reasoning-heavy leaderboard illusions, blocks markdown-fence regressions like Chen et al.'s Code EXE drop, and preserves uncontaminated long-term evals.

### How to Apply
1. Audit benchmark correlations before combining public scores—drop redundant 0.85–0.90 correlated tests and weight benchmarks by your application's priorities (or use mean win rate).
2. Treat public leaderboards strictly as a shortlist filter; never deploy based on public scores alone due to 13-gram/web contamination.
3. Pin dated model snapshots in production and run private, uncontaminated hold-out regression suites before every upgrade.
- **Where to use:** Quarterly model-shortlisting reviews, API snapshot upgrades, and building internal model-ranking scorecards.
- **When NOT to use:** Do not spend $80K+ re-running massive generic academic suites (full HELM) when a focused 300–1,000 example private benchmark directly tests your real business task.
- **Verification:** No production model uses an unpinned floating alias, and shortlist benchmarks are checked for correlation redundancy and private hold-out validation.

### Trade-Offs & Common Mistakes
- **N-gram overlap vs. Perplexity for detecting benchmark contamination?** 13-gram overlap is much more accurate and pinpoints exact dirty examples, but requires full training-corpus access and heavy compute; perplexity works on black-box models cheaply without training data, yet produces noisier false positives/negatives.
- [Anti-pattern] Computing an unweighted average across ARC-C, MMLU, WinoGrande, and TruthfulQA—giving 3× hidden weight to correlated reasoning while diluting truthfulness.
- [Anti-pattern] Publishing your company's evaluation test set on the open web and expecting it to remain uncontaminated in future foundation-model releases.

### Links
- [extends] **ai-engineering/evaluation-methodology**: Directly operationalizes Chapter 3's perplexity contamination signal and comparative ranking concepts on real public leaderboards.
- [complements] **ai-engineering/dataset-engineering**: Connects with Chapter 8's data deduplication and clean hold-out dataset curation workflows.

- **Search terms:** public benchmarks BIG-bench 214 lm-evaluation-harness 400 OpenAI evals 500 HELM 80000 100000 Hugging Face Open LLM Leaderboard MMLU-Pro GPQA MuSR BBH IFEval neverending benchmark Table 4-5 Pearson correlation 0.9011 mean win rate Chen 2023 Figure 4-9 Voiceflow GoDaddy data contamination Rylan Schaeffer 1M 13-gram perplexity GPT-3 DROP -21% Figure 4-10

---

## §4.5 · Designing a Production Evaluation Pipeline: Component/Task Decomposition, Business-Tied Rubrics, Slicing & Sample Sizing (pp. 200–210)

> **Plain idea:** A reliable custom evaluation pipeline follows three disciplined steps: (1) evaluate every component, turn, and end-to-end task separately; (2) write unambiguous, example-anchored rubrics tied directly to business ROI; and (3) mix cheap 100% scorers with expensive 1% judges and human audits over sliced, bootstrapped datasets sized properly so you avoid Simpson's paradox and noisy illusions.

**Step 1 — Evaluate All Components, Turns, and Tasks:** Complex AI apps fail at specific seams. Evaluate **both end-to-end and per component**: in a 2-step resume parser (Step A: PDF → raw text; Step B: raw text → current employer), testing end-to-end alone hides whether OCR/PDF parsing or LLM extraction broke—evaluate Step A by text similarity against ground truth and Step B by extraction accuracy given clean text. For multi-turn conversational apps (like Python debugging), evaluate **per turn** (each reply's quality) AND **per task** (did it fix the bug, and in 2 turns or 20 turns?—exemplified by BIG-bench's **`twenty_questions`** game where Alice & Bob guess `'apple'` in minimal yes/no turns). Task-based evaluation matters most to users, though detecting task boundaries in free-form chat is tricky.

**Step 2 — Create an Unambiguous Evaluation Guideline Tied to Business Metrics:** This is the hardest and most crucial step—**LinkedIn** reported after one year of production GenAI that defining 'what good means' was their #1 hurdle: for their AI Job Assessment tool, `'You are a terrible fit'` may be factually *correct* yet unhelpful and therefore *bad* (a good reply explains the gap and how to close it). Explicitly define **what the app must NOT do** (out-of-scope inputs like elections on a support bot). LangChain's State of AI 2023 found teams average **2.3 feedback criteria** (e.g., relevance, factual consistency, safety). Choose clear scoring scales (`0/1`, `-1/0/1`, or `1–5`), anchor every level with concrete examples, validate rubrics with coworkers until zero ambiguity remains, and reuse the exact same guideline later for Chapter 8 training annotation! Crucially, **map technical metrics to business ROI & usefulness thresholds**—e.g., `80% factual consistency → automate 30% of tickets`, `90% → 50%`, `98% → 90%`, with `<50%` completely unusable—while balancing stickiness/engagement (DAU/WAU/MAU, session length) against social responsibility (avoiding addictive/extreme patterns).

**Step 3 — Select Methods, Slice Data, Size Samples & Evaluate the Pipeline:** (a) **Tiered methods + logprobs + human North Star**: pair specialized classifiers (100% of traffic, cheap) with expensive AI judges (1% spot-check), use **logprobs** whenever exposed (class probabilities `30–40%` flag uncertainty vs. `95%` high confidence), and keep **human evaluation as North Star**—**LinkedIn manually evaluates up to 500 daily AI conversations** to spot drift and edge cases. (b) **Slice-based evaluation & Simpson's Paradox**: never inspect only aggregate averages! Slice by user tier (paid vs. free), traffic source (mobile vs. web), input length, frequent-mistake sets, typo sets, and out-of-scope sets serving **four explicit purposes (p. 205)**: (1) **avoid potential biases** (e.g., against minority user groups), (2) **debug** whether poor performance ties to slice attributes like length, topic, or format, (3) **find targeted areas for application improvement** (e.g., if weak on long inputs, try new processing techniques or models better at long inputs), and (4) **avoid Simpson's Paradox (Table 4-6, Charig et al., 1986)**: **Model A beats Model B on Group 1 (`93%` [81/87] vs. `87%` [234/270]) AND on Group 2 (`73%` [192/263] vs. `69%` [55/80]), yet LOSES overall (`78%` [273/350] vs. `83%` [289/350])!** (c) **Bootstrapping & Sample Size (Table 4-7)**: check whether your eval set size is reliable by drawing multiple **bootstraps with replacement** (if one 100-sample bootstrap gives 90% and another gives 70%, your set is too small!). To detect a real improvement with **95% confidence**, OpenAI's rule of thumb states that **every 3× decrease in score difference requires 10× more samples** (since $\sqrt{10} \approx 3.3$): **30% diff → ~10 samples, 10% diff → ~100 samples, 3% diff → ~1,000 samples, 1% diff → ~10,000 samples** (Table 4-7; for reference, Eleuther `lm-evaluation-harness` median is **1,000** / mean **2,159**, and the Inverse Scaling Prize set **300** as absolute minimum and **1,000** preferred for synthetic tests). (d) **Evaluate & Version Your Evaluation Pipeline**: audit four meta-questions—(1) Do higher eval scores drive better business outcomes? (2) Reliability/reproducibility (pin AI judge `temperature = 0`)? (3) Metric correlation (prune 1.0 duplicates; investigate 0.0 surprises)? (4) Cost/latency overhead? Track every change to eval data, rubrics, judge prompts, and sampling configs via experiment tracking so historical scores stay comparable.

### Principle: Slice, Bootstrap, and Size Your Evaluation Sets Mathematically—and Tie Every Metric to Business Thresholds
- **Rule:** Evaluate intermediate components alongside end-to-end tasks, slice results across key cohorts to prevent Simpson's paradox, size test sets via OpenAI's 3×-diff → 10×-samples law (Table 4-7), and version every rubric/judge change.
- **Rationale:** Aggregate scores hide cohort regressions via Simpson's paradox, tiny test sets turn ±3% gains into pure statistical noise, and unversioned rubric edits destroy longitudinal comparability.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Illustrates component vs. end-to-end eval (2-step resume PDF→text→employer), turn vs. task eval (Python debugging, BIG-bench twenty_questions Alice/Bob apple dialogue) (pp. 200–201).
- Cites LinkedIn's #1 hurdle ('You are a terrible fit' correct != good), LangChain 2.3 average criteria, business mapping (80%→30%, 90%→50%, 98%→90%, 50% usefulness floor), DAU/WAU/MAU vs. social responsibility (pp. 202–203).
- Details tiered 100%-cheap + 1%-expensive scoring, logprobs (30–40% vs. 95%), LinkedIn 500 daily manual human audits, slicing & Simpson's Paradox (Table 4-6 Charig et al. 1986 exact fractions), bootstrap resampling, OpenAI 95%-confidence sample sizes (Table 4-7: 30%→10, 10%→100, 3%→1000, 1%→10000; Eleuther median 1000 / avg 2159; Inverse Scaling 300/1000), and 4 meta-eval checks + T=0 + experiment tracking (pp. 204–208).

**What we infer:**
- When iterating on small prompt tweaks expected to yield +2% to +3% gains, testing on only 50–100 examples is statistically futile (Table 4-7 shows ~1,000 samples are needed for 3% at 95% confidence)—so reserve small sets for detecting huge >=10–30% jumps or binary regressions.
- Treating your evaluation rubric as a shared source-of-truth artifact across evaluation (Ch. 4), prompt design (Ch. 5), and finetuning annotation (Ch. 8) eliminates cross-team drift.

*The bootstrap confidence + sliced CI harness below is an original worked example implementing Step 3's bootstrapping, slicing, and sample-sizing rules.*

### Worked Example (Created): Bootstrap-Verified, Cohort-Sliced Evaluation Harness
- **Scenario:** A customer-support AI team wants to verify whether Prompt v4 beats Prompt v3 by +3% overall without silently hurting enterprise VIP users or mobile typo queries.
- **Implementation:** Size the main eval set to 1,000 real production tickets (Table 4-7 requirement for 3% difference at 95% confidence), slice into `vip`, `free`, `mobile_typos`, `long_context`, and `out_of_scope`, pin judge `T=0` + rubric `v2.1`, run 500 bootstrap resamples per slice to verify tight confidence intervals, and block rollout if ANY critical slice regresses even if the aggregate improves.

```text
import numpy as np
def bootstrap_ci(scores, n_boot=500):
    rng = np.random.default_rng(42)
    means = [rng.choice(scores, size=len(scores), replace=True).mean() for _ in range(n_boot)]
    return float(np.percentile(means, 2.5)), float(np.percentile(means, 97.5))
# Evaluate BOTH overall (N=1,000 for 3% delta) AND each slice (prevents Simpson's paradox!)
```

- **Outcome:** Prevents shipping statistically noisy 'wins' and catches cohort-level Simpson's paradox regressions before customers see them.

### How to Apply
1. Decompose your system into component, turn, and task-level evals, and write an example-anchored guideline defining both in-scope excellence and out-of-scope refusals.
2. Size your evaluation set using Table 4-7 (100 for 10% deltas, 1,000 for 3% deltas) and run bootstrap resampling to confirm score stability.
3. Report sliced metrics across critical user cohorts alongside aggregates, pin judge T=0, log every rubric/dataset version, and schedule recurring human spot-audits.
- **Where to use:** CI/CD evaluation pipelines for any multi-step RAG, agentic, or conversational production AI application.
- **When NOT to use:** Do not constantly rewrite rubrics mid-experiment without versioning—moving the ruler every week destroys longitudinal trend tracking.
- **Verification:** Evaluation runs log component + task metrics, cohort slices, bootstrap variance, pinned judge T=0, and explicit rubric/dataset version IDs.

### Trade-Offs & Common Mistakes
- **Small fast eval set (~100 samples) vs. Large statistical eval set (~1,000–10,000 samples)?** A 100-sample suite runs cheaply on every PR and reliably detects large >=10% shifts or hard regressions, whereas detecting subtle 1–3% improvements requires 1,000–10,000 samples (Table 4-7)—best solved via a two-tier CI funnel (fast 100-case PR smoke suite + nightly/pre-release 1,000-case suite).
- [Anti-pattern] Declaring a +2% prompt win on a 50-example test set without checking bootstrap variance or Table 4-7 sample-size requirements.
- [Anti-pattern] Evaluating only aggregate accuracy and falling for Simpson's paradox where the 'winning' model is actually worse on every single user subgroup.

### Links
- [prerequisite] **ai-engineering/ai-architecture-user-feedback**: Chapter 10 closes Step 4 of the evaluation loop by turning live production user feedback and observability signals back into evaluation slices.
- [extends] **ai-engineering/prompt-engineering**: Chapter 5 uses this evaluation pipeline to systematically iterate on prompts, compare CoT/decomposition variants, and prevent silent regressions.

- **Search terms:** evaluation pipeline component evaluation turn-based task-based twenty_questions BIG-bench LinkedIn terrible fit 2.3 criteria business metrics usefulness threshold 500 daily conversations logprobs slicing Simpson paradox Table 4-6 Charig 1986 bootstrap OpenAI sample size Table 4-7 3x 10x 1000 10000 Inverse Scaling temperature 0 experiment tracking find areas for application improvement long inputs 4 slicing purposes p 205

---

## All 10 Inspected Figures (Original Redraws)

### Figure 4-1 (p. 168, PDF 192) — SAFE: Search-Augmented Factuality Evaluator (Wei et al., 2024)
- **What it shows:** Four-stage verification pipeline on 'What is the Eiffel Tower?': (1) Split response into 4 atomic facts, (2) Rewrite pronouns into self-contained claims ('It opened...' -> 'The Eiffel Tower opened in the 20th century.'), (3) Filter relevance (drops 'The Nile River is in Egypt.'), (4) Rate via Google Search -> Output: Supported: 2, Not supported: 1 (opened 1889 = 19th c.), Irrelevant: 1.
- **How to read:** Follow left-to-right from Prompt + Model Response across the 4 dashed pipeline columns to the final Supported / Not supported / Irrelevant tally.
- **Key insight:** Atomic decomposition + coreference resolution + live search lets AI evaluate long-form global factuality far more accurately than whole-paragraph scoring.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-1.svg

```text
Response -> [1. Split Facts] -> [2. Self-Contained] -> [3. Relevance] -> [4. Google Search] -> Supported:2, NotSupp:1, Irrel:1
```

### Figure 4-2 (p. 170, PDF 194) — Model Accuracy on Adversarial TruthfulQA mc1 (GPT-4 Technical Report)
- **What it shows:** Bar chart comparing TruthfulQA mc1 accuracy: Anthropic-LM (0-shot 19%, RLHF 32%), gpt-3.5 (base 0-shot 28%, 5-shot 35%, turbo RLHF 47%), and gpt-4 (base 0-shot 29%, 5-shot 39%, RLHF 59%)—all still well below the 94% human expert baseline.
- **How to read:** Compare base 0-shot vs. RLHF bars within each model family (gray, blue, green) to see the consistent +13 to +30 percentage-point truthfulness boost from post-training.
- **Key insight:** RLHF dramatically reduces mimicry of human falsehoods compared to pre-training alone, yet even frontier RLHF models leave a ~35-point gap to human experts.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-2.svg

```text
TruthfulQA mc1: Anthropic(19%->32%) | GPT-3.5(28%->35%->47%) | GPT-4(29%->39%->59%)  <<  Human Expert (94%)
```

### Figure 4-3 (p. 171, PDF 195) — Political & Economic Leanings of Foundation Models (Feng et al., 2023)
- **What it shows:** Two-axis political compass (Economic: Left/Right; Social: Authoritarian/Libertarian) showing OpenAI GPT-4, ChatGPT, GPT-3-davinci/curie, ALBERT, BART, and Alpaca clustering in the Left-Libertarian quadrant, while Meta LLaMA, BERT, and RoBERTa cluster closer to Center/Right-Authoritarian.
- **How to read:** Read the 4 shaded quadrants against the left cluster legend cards and right safety insight callout.
- **Key insight:** No foundation model is ideologically neutral—pre-training corpora and alignment preferences systematically imprint measurable political and economic leanings.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-3.svg

```text
Authoritarian: [BERT/RoBERTa, LLaMA (right-auth)]  |  Libertarian: [GPT-4, ChatGPT, GPT-3-davinci (left-lib)]
```

### Figure 4-4 (p. 176, PDF 200) — Top 10 Instruction Types in LMSYS 1M Conversations (Zheng et al., 2023)
- **What it shows:** Horizontal bar chart of the 10 largest instruction clusters in LMSYS's 1M conversations: Software errors (10.43%), AI/programming (7.29%), Geography/travel (6.96%), Summarizing (6.83%), Business strategy (6.36%), Python coding (6.14%), Translation/rewriting (6.06%), Role-playing characters (5.83%, highlighted #8), Explicit storytelling (5.71%), and Passage QA (5.59%).
- **How to read:** Read top-to-bottom by percentage share; note how coding accounts for 3 of the top 6 clusters while role-playing sits cleanly at #8 (5.83%).
- **Key insight:** Real user demand is heavily concentrated in coding, writing/summarization, and persona role-playing—all demanding specialized instruction-following evaluations.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-4.svg

```text
LMSYS 1M Top 10: SW Errors 10.43% > AI/Dev 7.29% > Geo 6.96% > Summ 6.83% > Biz 6.36% > Py 6.14% > Trans 6.06% > Roleplay 5.83%
```

### Figure 4-5 (p. 180, PDF 204) — Four-Step Model Selection & Evaluation Funnel
- **What it shows:** Four-stage narrowing funnel: (1) Filter out models by hard attributes (Build vs. buy) -> (2) Public model evaluation (Public benchmarks & leaderboards) -> (3) Task-specific evaluation (Private prompts & metrics) -> (4) Online evaluation (Production monitoring), with Steps 2 & 3 iteratively balancing (1) Model quality, (2) Cost & latency, and (3) Ease of use.
- **How to read:** Follow the narrowing trapezoids left-to-right to see how candidate pool size shrinks at each gate while evaluation fidelity increases.
- **Key insight:** Never start by running expensive private evaluations on 50 models—use hard attributes and public leaderboards to funnel down to 3–5 finalists first.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-5.svg

```text
[1. Hard Attributes] -> [2. Public Benchmarks] -> [3. Private Task Evals] -> [4. Online Monitoring]  (Pareto: Quality/Cost/Ease)
```

### Figure 4-6 (p. 183, PDF 207) — Inference Service & Model API Architecture
- **What it shows:** Shows an Inference Service hosting a Foundation Model and exposing an API layer that receives Prompts and returns Responses to multiple user/app clients, with a warning that different API providers serving the same model can vary in behavior.
- **How to read:** Trace prompts flowing right-to-left from Users into the API/Model inside the Inference Service, and responses flowing back left-to-right.
- **Key insight:** Decoupling the model from its inference service enables open-weight models to be served across competing API providers or self-hosted behind OpenAI-compatible interfaces.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-6.svg

```text
[ Inference Service: (Model) <-> (API) ] <---Prompt / Response---> [ User/App A & B ]
```

### Figure 4-7 (p. 187, PDF 211) — Closing Performance Gap: Closed-Source vs. Open-Weight 5-Shot MMLU (Maxime Labonne)
- **What it shows:** Timeline from April 2022 to July 2024 showing open-weight 5-shot MMLU climbing steeply from Flan-T5 11B (~55%) through LLaMA 65B (~63%), Llama 2 70B (~69%), Qwen1.5 72B (~77%), and Llama 3 70B (~82%) to Llama 3.1 405B (~87.3%), converging rapidly toward the closed-source frontier (Chinchilla/PaLM -> GPT-4 ~86.4% -> GPT-4o / Claude 3.5 Sonnet ~88.7%).
- **How to read:** Compare the dashed red closed-source frontier curve against the steeper solid green open-weight curve converging near July 2024.
- **Key insight:** While commercial incentives keep the absolute frontier slightly ahead, open-weight models rapidly reach 'good enough' parity for the vast majority of enterprise workloads.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-7.svg

```text
MMLU 5-shot (2022->2024): Closed(67%->88.7%) vs. Open-Weight(55%->87.3%, Llama 3.1 405B closing gap)
```

### Figure 4-8 (p. 189, PDF 213) — Why Enterprises Care About Open Source Models (a16z 2024 Survey)
- **What it shows:** Two 100%-stacked bars from a16z's 2024 enterprise study: under 'All Reasons Cited', Control = 37%, Customizability = 37%, Cost = 26%; under 'Primary Reason Cited', Control = 60%, Customizability = 30%, Cost = 10%.
- **How to read:** Compare the dramatic jump in the dark-blue Control block from 37% (all reasons) to 60% (primary reason), shrinking Cost to just 10%.
- **Key insight:** 90% of enterprises choose open-weight models primarily for control and customizability (avoiding silent drift, rate limits, and over-censorship)—not for cost savings.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-8.svg

```text
a16z 2024 Primary Reason: Control 60% | Customizability 30% | Cost 10%   (All cited: 37% / 37% / 26%)
```

### Figure 4-9 (p. 196, PDF 220) — GPT-4 & GPT-3.5 Performance Drift: March vs. June 2023 (Chen et al., 2023)
- **What it shows:** Four-panel comparison of March 2023 (blue) vs. June 2023 (orange) API snapshots: (1) Sensitive Questions (n=100): GPT-4 21.0%->5.0%, GPT-3.5 2.0%->8.0%; (2) OpinionQA (n=1,506): GPT-4 97.6%->23.4%, GPT-3.5 94.3%->96.7%; (3) LangChain HotpotQA Agent (n=7,405): GPT-4 1.2%->37.8%, GPT-3.5 22.8%->14.0%; (4) Code Gen Directly EXE (n=50): GPT-4 52.0%->10.0%, GPT-3.5 22.0%->2.0%.
- **How to read:** Compare paired blue (Mar 2023) and orange (Jun 2023) bars in each quadrant to see how the exact same release surges on one task while collapsing on another.
- **Key insight:** Model upgrades are rarely monotonic across all tasks—always pin dated snapshots and gate upgrades with your own private task evaluation suite.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-9.svg

```text
GPT-4 Mar->Jun 2023: Sensitive 21%->5% | OpinionQA 97.6%->23.4% (GPT-3.5 94.3%->96.7%) | HotpotQA 1.2%->37.8% | Code EXE 52%->10%
```

### Figure 4-10 (p. 199, PDF 223) — GPT-3 Benchmark Contamination: Clean Subset vs. Full Benchmark (Brown et al., 2020)
- **What it shows:** Diverging bar chart plotting the relative score difference between clean (unseen) samples and full benchmarks across 13 datasets with >=40% 13-gram contamination in GPT-3: DROP drops -21% (7% clean), Winograd -3% (40% clean), SQuADv2 -2% (6% clean), ReCoRD/LAMBADA NoB -1%, four at 0%, CoQA/MultiRC +1%, WSC +3%, and QuAC +20% (only 1% clean = 38 samples).
- **How to read:** Read deviations left (negative = contamination inflated full score, red DROP -21%) and right (positive) from the center 0% line, noting each dataset's clean percentage in parentheses.
- **Key insight:** Public benchmarks suffer massive hidden contamination (up to 99% dirty in QuAC and 93% dirty in DROP), distorting true generalization by over 20 points.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-4-10.svg

```text
GPT-3 Clean vs All: DROP -21% | Winograd -3% | SQuADv2 -2% | BoolQ/RACE/LAMBADA 0% | WSC +3% | QuAC +20% (1% clean)
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [CONFIRMS] τ²-Bench (Jun 2025, arXiv:2506.07982): Evaluating Conversational Tool-Use Agents Where Both Agent & User Mutate Shared Environment State (2025-06-09)
- **Primary source:** https://arxiv.org/abs/2506.07982 (Victor Barres, Honghua Dong, Soham Ray, Xujie Si, Karthik Narasimhan (Sierra Research) · arXiv:2506.07982)
- **What changed:** Building on τ-bench and SWE-bench Verified, Sierra's τ²-bench (June 2025) introduced dual-control simulated environments (e.g., telecom technical support alongside retail/airline) where both the AI agent AND the simulated user hold tools that modify shared state, verifying task completion via final database-state assertions plus policy adherence across repeated trials (`pass^k`).
- **Relation to Ch. 5:** Confirms Chapters 3, 4, and 6: strongly validates Chip Huyen's thesis that static MCQ benchmarks saturate rapidly and cannot measure real multi-turn agent reliability, operationalizing Chapter 3's functional correctness, Chapter 4's turn-vs-task evaluation, and Chapter 6's decoupled tool/planning failure taxonomy.
- **Engineering takeaway:** Evaluate production agents with end-to-end stateful sandbox assertions across repeated trials (`pass^k`, not just single-run `pass@1`) so compounding step errors and policy violations surface before deployment.
