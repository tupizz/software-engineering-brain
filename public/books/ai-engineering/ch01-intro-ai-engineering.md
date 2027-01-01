# AIE Chapter 1: Introduction to Building AI Applications with Foundation Models

- **Book:** AI Engineering: Building Applications with Foundation Models (Chip Huyen)
- **Edition:** 1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)
- **Pages:** pp. 1–48 (PDF 25–72)
- **URL:** https://software-engineering-brain.vercel.app/books/ai-engineering/ch01-intro-ai-engineering
- **Ledger Coverage:** 27 extracted, 21 merged, 0 skipped (48/48 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Post-2020 AI is defined by scale: self-supervised next-token prediction and multimodal pre-training turned specialized, task-specific ML into general-purpose foundation models delivered as model-as-a-service APIs. This collapsed the barrier to entry and inverted the engineering workflow from Data → Model → Product to Product → Data → Model, shifting real engineering differentiation to the Application Development layer (prompting, context construction, interfaces, and rigorous open-ended evaluation) and the grueling 'last mile' between an 80% weekend demo and a 95%+ production product.

## §1.1 · Language Models, Tokenization, Autoregressive vs. Masked Modeling, and Self-Supervision (pp. 1–8)

> **Plain idea:** A language model predicts tokens using learned statistical patterns of language—turning any text sequence into its own training labels via self-supervision. Removing the manual human labeling bottleneck allowed language models to scale from millions to hundreds of billions of parameters, creating open-ended generative 'completion machines'.

Language modeling encodes statistical distributions over one or more languages—rooted historically in statistical letter frequency analysis (Arthur Conan Doyle's 1905 Sherlock Holmes story 'The Adventure of the Dancing Men', deducing the most common stick figure represents 'E') and Claude Shannon's WWII cryptanalysis and landmark 1951 paper 'Prediction and Entropy of Printed English'. The atomic unit is the token (a character, word, or subword such as '-tion'). GPT-4 splits 'I can't wait to build awesome AI applications' into 9 tokens ('can't' becomes 'can' and ''t'), averages ~3/4 of a word per token (100 tokens ≈ 75 words), and uses a vocabulary of 100,256 tokens (versus Mixtral 8x7B's 32,000; non-English Unicode characters can even consume multiple tokens). Tokenization uses subwords for three reasons: (1) meaningful morphological pieces ('cooking' → 'cook' + 'ing'), (2) smaller, more efficient vocabularies than whole-word tables, and (3) graceful handling of unseen/coined words ('chatgpting' → 'chatgpt' + 'ing').

Language models split into two architectural paradigms. Masked language models (e.g., BERT, Devlin et al. 2018) predict missing blanks using bidirectional surrounding context (both before and after the blank), excelling at non-generative classification, sentiment analysis, and code debugging. Autoregressive (causal) language models predict only the next token conditioned strictly on preceding tokens, enabling continual open-ended generation from a finite vocabulary—hence 'generative AI' and the book's default meaning of 'language model'. Framed as a probabilistic completion machine ('To be or not to be' → ', that is the question.'), autoregressive models unify translation, summarization, spam classification, coding, and math as text completion, though raw completion is not conversation (asking a question can prompt another question until post-training aligns the model).

Language models became the epicenter of AI scaling because self-supervision breaks the supervised labeling bottleneck. Traditional supervised models like AlexNet (Krizhevsky et al., 2012) trained on 1M ImageNet images across 1,000 classes; at $0.05/image for one annotator (Amazon SageMaker Ground Truth charged $0.08/image under 50k and $0.02/image over 1M as of Sept 2024), 1M labels cost $50,000 ($100,000 with dual cross-checking) and scaling to 1M categories would cost $50M—before even touching expert domains like Latin translation or cancer CT scans. In self-supervision (distinct from unsupervised learning, which uses no labels at all), labels are inferred directly from the input sequence: 'I love street food.' yields 6 autoregressive training pairs framed by special <BOS> (beginning-of-sequence) and <EOS> (end-of-sequence, teaching the model when to stop) tokens (Table 1-1). Because raw text is abundant, 'large' shifted rapidly from GPT-1's 117M parameters (June 2018) to GPT-2's 1.5B (Feb 2019) to 100B+ today—and larger models require more data not to match small models, but to saturate their higher parameter capacity without wasting compute.

### Principle: Self-Supervision Unlocks Scale; Autoregressive Completion Unifies Tasks
- **Rule:** Treat autoregressive foundation models as probabilistic next-token completion engines governed by subword tokenization and sequence boundaries (<BOS>/<EOS>), rather than deterministic rule databases.
- **Rationale:** Understanding tokenization ratios, unidirectional context, and probabilistic completion immediately explains token billing, non-English cost inflation, stopping behavior, and why raw base models continue prompts instead of answering them.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Cites Sherlock Holmes ('The Adventure of the Dancing Men', 1905) and Claude Shannon ('Prediction and Entropy of Printed English', 1951) as historical foundations of statistical language modeling (p. 3).
- Gives GPT-4's tokenization stats (~3/4 word/token, 100 tokens ≈ 75 words, vocabulary = 100,256 vs. Mixtral 8x7B's 32,000) and three reasons tokens beat characters or words (pp. 3–4).
- Distinguishes Masked LMs (BERT, bidirectional) from Autoregressive/Causal LMs (unidirectional, open-ended generative), setting autoregressive as the book's default (pp. 4–5).
- Contrasts supervised ImageNet labeling economics ($0.05/img → $50k for 1M images, $50M for 1M categories; SageMaker Ground Truth $0.08 vs. $0.02/img) against self-supervised next-token prediction ('I love street food.' → 6 samples with <BOS>/<EOS>, Table 1-1) and clarifies self-supervision ≠ unsupervision (pp. 6–8).
- Traces LLM parameter scale: GPT-1 117M (June 2018) → GPT-2 1.5B (Feb 2019) → 100B+ today, noting larger models require more data to maximize capacity without wasting compute (p. 8).

**What we infer:**
- Because non-English Unicode text and specialized domain strings split into more subword tokens per word, multilingual and code-heavy applications must benchmark actual token counts rather than relying on the English 100 tokens ≈ 75 words heuristic.
- Choosing an encoder-only masked model (e.g., BERT-family) can still be dramatically cheaper and faster than an autoregressive LLM when the task is strictly closed-set classification or embedding extraction.

*The token-budget audit blueprint below is an original created example applying Chip Huyen's tokenization ratio and masked-vs-autoregressive distinction to a multilingual support pipeline.*

### Worked Example (Created): Right-Sizing Model Type and Token Budgets for a Support Pipeline
- **Scenario:** A SaaS platform processes 500,000 multilingual customer tickets/month needing (a) spam/urgency routing and (b) draft reply generation.
- **Implementation:** Use a lightweight bidirectional masked encoder (BERT-class) for closed-set spam/urgency triage, reserve an autoregressive LLM strictly for open-ended reply drafting, and benchmark real tokenizer expansion across EN, PT-BR, and Japanese before estimating API spend.

```text
Step 1 (Triage - Closed Set):  BERT/RoBERTa Masked Encoder -> {spam, billing, bug, urgent} (<5ms, zero generation cost)
Step 2 (Reply - Open-Ended):   Autoregressive LLM conditioned on <BOS> + policy + ticket -> stops at <EOS>
Step 3 (Tokenizer Audit):      EN 100 words ~ 133 tokens | PT-BR 100 words ~ 165 tokens | JA 100 chars ~ 140+ tokens
```

- **Outcome:** Cuts LLM token volume by filtering spam before generation and avoids a 25–40% budget surprise from non-English subword fragmentation.

### How to Apply
1. Decide whether your task needs open-ended generation (autoregressive LM) or bidirectional understanding/classification (masked LM or encoder).
2. Measure real token counts on representative samples in every target language using the exact model tokenizer rather than word counts.
3. Verify stop sequences (<EOS> or custom stop tokens) so autoregressive completions terminate cleanly instead of rambling.
- **Where to use:** Initial architecture selection, API cost estimation, and diagnosing unexpected continuation or truncation behavior.
- **When NOT to use:** Avoid paying autoregressive LLM latency/cost for pure high-volume binary classification when a small masked encoder or classical ML classifier achieves equal accuracy.
- **Verification:** Tokenization budgets are validated on actual production-language text and stop conditions prevent runaway completions.

### Trade-Offs & Common Mistakes
- **Autoregressive LM vs. Masked LM?** Autoregressive models enable general open-ended text generation and zero-shot task flexibility, whereas masked models see both left and right context simultaneously and remain faster and cheaper for non-generative classification, tagging, and embeddings.
- **Larger vocabulary vs. smaller vocabulary in tokenization?** Larger vocabularies (e.g., GPT-4's 100,256 vs. Mixtral's 32,000) compress text into fewer tokens per sentence (reducing sequence length and inference steps), at the expense of larger embedding/output projection matrices.
- [Anti-pattern] Confusing self-supervised learning (inferring labels from raw inputs) with unsupervised learning (using no labels at all).
- [Anti-pattern] Estimating multilingual or code token costs with the English-only 100 tokens ≈ 75 words shortcut.

### Links
- [extends] **deep-learning-python-3e/ch15-language-models-and-the-transformer**: Connects Chip Huyen's engineering view of tokenization and autoregressive next-token prediction directly to Chollet's Keras implementation of subword tokenizers and causal transformers.
- [prerequisite] **ai-engineering/understanding-foundation-models**: Chapter 2 deepens every mechanic introduced here—multilingual tokenization bias, transformer internals, scaling laws, post-training alignment, and probabilistic sampling.

- **Search terms:** language model tokenization subword GPT-4 100256 Mixtral 32000 Shannon entropy masked BERT autoregressive causal self-supervision BOS EOS ImageNet labeling cost GPT-1 117M GPT-2 1.5B

---

## §1.2 · Multimodal Foundation Models, Adaptation Levers, and the Three Drivers of AI Engineering (pp. 8–16)

> **Plain idea:** Extending self-supervised LLMs across images, audio, and video turned narrow, modality-siloed AI into general-purpose foundation models. Combined with surging enterprise investment and model-as-a-service APIs, this created AI engineering: adapting pre-trained foundation models via prompts, RAG, and finetuning instead of building from scratch.

Traditionally, AI research was siloed by data modality: NLP handled text (translation, spam), computer vision handled images (object detection, classification), and audio handled speech-to-text (STT) and text-to-speech (TTS). Foundation models break those silos by conditioning next-token generation jointly on text, image, video, 3D, or even protein tokens (Figure 1-3). Models capable of multiple modalities are multimodal models, and generative ones are Large Multimodal Models (LMMs)—the book uses 'foundation models' to cover both LLMs and LMMs. Self-supervision extends beyond text via natural language supervision: OpenAI trained CLIP (2021) on 400M web (image, text) pairs—400× larger than ImageNet with zero manual labeling—yielding a non-generative joint embedding backbone powering generative LMMs like Flamingo, LLaVA, and Gemini.

Foundation models also shift AI from task-specific to general-purpose models capable of hundreds of diverse tasks out of the box (illustrated by Wang et al.'s 2022 Super-NaturalInstructions benchmark spanning translation, QA, program execution, sentiment, NER, and summarization, Figure 1-4). Yet out-of-the-box outputs often lack brand voice, domain grounding, or strict constraints (e.g., cliché-ridden e-commerce product descriptions). AI engineers adapt models via three primary levers: (1) prompt engineering (detailed instructions + examples), (2) retrieval-augmented generation / RAG (connecting external databases like customer reviews), and (3) finetuning (further training weights)—turning a 6-month, 1M-example build-from-scratch project into a 10-example weekend adaptation, while preserving a classic build-vs-buy trade-off because smaller task-specific models can still be faster and cheaper.

Three converging factors propelled AI engineering into arguably the fastest-growing engineering discipline: (1) General-purpose AI capabilities—automating communication, media creation, coding, and even synthetic training data; (2) Increased AI investments—Scribd's applied research lead reported a two-orders-of-magnitude cost drop from April 2022 to April 2023, Goldman Sachs projected $100B US / $200B global AI investment by 2025 (one-ninth of total $900B US public K-12 spending), FactSet showed S&P 500 earnings-call AI mentions tripled YoY to 177 companies (~1 in 3) in Q2 2023 (Figure 1-5), and WallStreetZen found mentioning firms averaged +4.6% stock gains vs. +2.4% for non-mentioning firms (causation vs. correlation unclear); and (3) Low entrance barrier—model-as-a-service APIs plus plain-English interaction and AI code generation let anyone ship apps. Within two years, four open-source AI tools (AutoGPT, Stable Diffusion WebUI, LangChain, Ollama) surpassed Bitcoin's GitHub stars and tracked steeply toward React and Vue (Figure 1-6), while LinkedIn profiles adding GenAI/prompt terms grew 75% monthly (Aug 2023). In the sidebar 'Why the Term AI Engineering?' (p. 15), Chip Huyen explains choosing 'AI engineering' over 'ML engineering' (too broad to capture foundation-model differences), over '*Ops' (the focus is engineering/tweaking models, not solely ops), and because a survey of 20 practitioners preferred 'AI engineering'.

### Principle: Adapt General-Purpose Foundation Models Before Building From Scratch
- **Rule:** Use off-the-shelf foundation models via APIs and climb the three adaptation levers (prompt engineering → RAG → finetuning) before committing months and millions of labels to custom training.
- **Rationale:** Foundation models collapse time-to-market from months to days while preserving optionality to switch to smaller task-specific models later once unit economics and product fit are proven.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Defines multimodal models and LMMs, explaining CLIP's natural language supervision on 400M (image, text) pairs (400× ImageNet) as a non-generative embedding backbone for Flamingo, LLaVA, and Gemini (pp. 9–10).
- Presents Super-NaturalInstructions (Wang et al., 2022) and the retailer product-description adaptation example introducing prompt engineering, RAG, and finetuning (pp. 10–12).
- Details three AI engineering catalysts with exact figures: Scribd 100× cost drop (Apr 2022–Apr 2023), Goldman Sachs $100B US / $200B global by 2025, FactSet Q2 2023 S&P 500 177 mentions (3× YoY), WallStreetZen +4.6% vs +2.4%, LinkedIn 75%/month, and 4 open-source tools surpassing Bitcoin in <2 years (pp. 12–15).
- Explains in the sidebar 'Why the Term AI Engineering?' why she chose AI engineering over ML engineering and MLOps/LLMOps after surveying 20 builders (p. 15).

**What we infer:**
- Because model-as-a-service APIs democratized access to the same frontier weights, competitive advantage shifts away from raw model ownership toward proprietary context, workflow integration, and evaluation discipline.
- Teams should monitor open-source ecosystem velocity (like Ollama and LangChain) cautiously: high GitHub star velocity signals community momentum, not production stability.

*The e-commerce catalog adaptation ladder below operationalizes Chip Huyen's retailer product-description scenario (pp. 10–11) into concrete staged deliverables.*

### Worked Example (Created): Staged Adaptation of a Retailer Product-Description Generator
- **Scenario:** An online retailer wants on-brand, factual product descriptions for 50,000 SKUs instead of generic cliché-filled copy.
- **Implementation:** Stage 1: Prompt engineering with brand voice rules + 5 gold examples. Stage 2: RAG retrieving verified SKU specs and top customer reviews to ground claims. Stage 3: Finetune a smaller model only if API costs or strict style adherence at 50k SKU scale require weight updates.

```text
Stage 1 (Weekend, 10 examples): Prompt Engineering -> brand tone + anti-cliche rules
Stage 2 (Week 2, DB hookup):    + RAG -> SKU specs + customer review snippets (factual grounding)
Stage 3 (Scale, 10k pairs):     + Finetuning -> distill into compact model for lower latency/cost
```

- **Outcome:** Ships verifiable value in days with zero labeling budget, deferring expensive dataset creation and finetuning until ROI is measured.

### How to Apply
1. Audit whether an existing multimodal or text foundation model API already solves >=60% of the task out of the box.
2. Layer adaptation in ascending cost order: prompt engineering first, RAG for external/dynamic knowledge second, finetuning last.
3. Separate embedding backbones (like CLIP-style retrievers) from generative LMMs when designing multimodal search or indexing.
- **Where to use:** Scoping any new NLP, vision-language, or cross-modal product feature before deciding between API adaptation and custom training.
- **When NOT to use:** Avoid large general-purpose foundation models when strict sub-10ms edge latency, deterministic tabular scoring, or extreme per-call cost ceilings favor a compact specialized model.
- **Verification:** Adaptation starts with prompt engineering and RAG benchmarks before any weight-training budget is approved.

### Trade-Offs & Common Mistakes
- **Adapt a general-purpose foundation model vs. train a task-specific model?** Adapting a foundation model slashes upfront data and time-to-market (10 examples and a weekend vs. 1M examples and 6 months), while a smaller task-specific model can deliver lower inference latency and unit cost at massive steady-state volume.
- [Anti-pattern] Equating CLIP-like multimodal embedding models with generative LMMs—CLIP produces joint vectors, not open-ended text completions.
- [Anti-pattern] Jumping straight to custom pre-training or finetuning before testing prompt engineering and RAG baselines.

### Links
- [prerequisite] **ai-engineering/rag-and-agents**: Chapter 6 develops the RAG context-construction lever introduced here into full hybrid retrieval, reranking, multimodal RAG, and tool-using agents.
- [prerequisite] **ai-engineering/finetuning**: Chapter 7 formalizes when weight-modifying finetuning outperforms or complements prompt engineering and RAG.

- **Search terms:** foundation models LMM multimodal CLIP 400M natural language supervision Super-NaturalInstructions prompt engineering RAG finetuning Scribd Goldman Sachs FactSet S&P 500 GitHub stars AutoGPT LangChain Ollama AI engineering term

---

## §1.3 · Eight Proven Foundation Model Use Cases, Occupational Exposure, and Enterprise Risk Patterns (pp. 16–28)

> **Plain idea:** Across 50 enterprise interviews, 100+ case studies, and 205 open-source GitHub repos, generative AI adoption clusters into 8 overlapping categories—led by coding, conversational bots, media, and information aggregation. Enterprises deploy internal-facing and close-ended tasks first because verification is easier and mistake costs are bounded.

Different industry surveys slice generative AI differently: AWS uses 3 buckets (customer experience, employee productivity, process optimization); O'Reilly 2024 uses 8 categories; Deloitte classifies by value capture (cost reduction, process efficiency, growth, innovation); and Gartner (2,500 executives, 2023) adds 'business continuity', cited by 7% who fear obsolescence without AI. On labor impact, Eloundou et al. (2023, 'GPTs are GPTs') defined a task as exposed if AI cuts completion time by >=50%—finding near-100% exposure for interpreters/translators, survey researchers, writers, mathematicians, tax preparers, quants, and web designers (15 occupations rated 100% exposed under Human ζ, Table 1-2), versus 0% for cooks, stonemasons, and athletes.

Synthesizing 50 company interviews, 100+ case studies, and 205 GitHub repos (>=500 stars; footnote notes theresanaiforthat.com listed 16,814 AIs for 14,688 tasks as of Sept 16, 2024), Chip Huyen groups applications into 8 overlapping categories (Table 1-3). Among the 205 open-source repos (Figure 1-7), Coding leads at 30.4%, followed by Conversational bots (26.5%), Image & video production (12.7%), Information aggregation (12.7%), Workflow automation (11.3%), Writing (3.4%), Data organization (1.5%), and Education (1.5%)—low open-source shares for writing/data/education reflect commercial enterprise preference rather than low demand. Crucially, a 2024 a16z Growth study (Figure 1-8) confirms enterprises deploy internal-facing apps far faster than external-facing ones: Text summarization (62%) and Enterprise knowledge management (60%) lead, followed by Customer service (59%), Marketing copy (53%), Software development (53%), and Contract review (45%), trailing to External chatbots (39%) and Recommendation algorithms (39%). Close-ended tasks like classification also dominate early production because they are easier to evaluate.

Key empirical evidence across all 8 categories: (1) Coding—GitHub Copilot hit $100M ARR in 2 years; startups Magic ($320M) and Anysphere ($60M) raised major rounds in Aug 2024; gpt-engineer and screenshot-to-code hit 50k GitHub stars in a year; specialized niches include web/PDF extraction (AgentGPT), NL-to-SQL/code (DB-GPT, SQL Chat, PandasAI), screenshot-to-UI (draw-a-ui), migration (GPT-Migrate), docs (Autodoc), tests (PentestGPT), and commits (AI Commits). McKinsey (Figure 1-9) measured 45–50% time reduction on documentation, 35–45% on code generation, 20–30% on refactoring, but <10% on high-complexity tasks (and practitioners note stronger frontend than backend results). (2) Image & Video—Midjourney reached $200M ARR in 1.5 years; half of top 10 free iOS Graphics & Design apps had 'AI' in their names (Dec 2023); marketing (~11% of enterprise budgets) uses AI for rapid seasonal ad variants. (3) Writing—high error tolerance makes drafts ideal; MIT's Noy & Zhang (2023, n=453 professionals) found ChatGPT cut writing time 40%, raised quality 18%, narrowed worker skill gaps, and increased adoption 2× at 2 weeks / 1.6× at 2 months; abuse risks include Amazon fake travel books and NewsGuard's June 2023 finding of ~400 ads from 141 major brands on junk AI content farms (one generating 1,200 articles/day). (4) Education—NYC/LA schools reversed early bans; Duolingo (Pajak & Bicknell, 2022, Figure 1-10) showed AI adds least leverage in Stage 1 Curriculum Design and maximum leverage in Stage 4 Lesson Personalization; Khan Academy deploys AI tutors/assistants; Chegg's stock fell from $28 (Nov 2022) to $2 (Sept 2024). (5) Conversational Bots—companions, social simulation (Park et al., 2023), customer support, product copilots, voice assistants, and 3D smart game NPCs (Inworld, Convai). (6) Information Aggregation—Salesforce 2023 found 74% of GenAI users summarize/distill info; Instacart's internal prompt marketplace's top template ('Fast Breakdown') converts meetings/Slack into facts, open questions, and tracked action items. (7) Data Organization—unstructured search (Google Photos), data visualization/outlier analysis, and Intelligent Document Processing (IDP projected to hit $12.81B by 2030 at 32.9% CAGR). (8) Workflow Automation—tool-using agents automating booking, invoicing, lead management, and synthetic data labeling (Chapter 6 & 8).

### Principle: Sequence Enterprise AI Rollouts From Low-Risk Internal & Verifiable Use Cases
- **Rule:** Start production AI programs with internal-facing, draft-assisted, or close-ended tasks where humans absorb mistakes cheaply, before exposing autonomous AI directly to external customers.
- **Rationale:** Internal deployments build organizational evaluation, privacy, and compliance muscle while capping reputational and legal blast radius—matching the empirical 62% vs. 39% internal-to-external enterprise gap.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Summarizes AWS, O'Reilly 2024, Deloitte, and Gartner (7% business continuity of 2,500 execs) taxonomies and reproduces Eloundou et al. (2023) occupational exposure Table 1-2 (pp. 16–17).
- Presents her 8-category consumer/enterprise matrix (Table 1-3), n=205 GitHub pie distribution (Figure 1-7), and a16z 2024 internal-vs-external deployment bars (Figure 1-8) (pp. 18–19).
- Reports empirical stats across all 8 domains: Copilot $100M ARR, McKinsey coding gains (Figure 1-9), Midjourney $200M ARR, MIT Noy & Zhang (-40% time, +18% quality), NewsGuard 1,200 articles/day, Duolingo 4 stages (Figure 1-10), Chegg $28→$2, Salesforce 74%, Instacart Fast Breakdown, and IDP $12.81B by 2030 at 32.9% CAGR (pp. 20–28).

**What we infer:**
- Coding and writing outperform complex backend architecture because automated verification (compilers/tests) or human draft review catches errors quickly at low cost.
- Teams evaluating a portfolio of AI ideas should score both exposure (potential time reduction) and verification cost before funding development.

*The enterprise AI portfolio prioritization scorecard below is an original created example translating Chip Huyen's internal-vs-external risk and task-complexity findings into a concrete backlog triage.*

### Worked Example (Created): Prioritizing Three Enterprise AI Pilots by Risk and Verifiability
- **Scenario:** A mid-size insurer must pick its first production AI project among: (A) internal claims-adjuster summary assistant, (B) autonomous external policy-advice chatbot, and (C) legacy core underwriting rewrite.
- **Implementation:** Rank each candidate against Chip Huyen's empirical risk and complexity patterns: internal-facing summarization (62% enterprise deployment, human-in-the-loop) beats external chatbots (39%, high liability) and high-complexity backend rewrites (<10% McKinsey time gain).

```text
Pilot A (Internal Claims Summary):   Internal + Information Aggregation + Human Review -> SHIP FIRST (Phase 1)
Pilot B (External Policy Bot):       External + High Compliance Risk -> DEFER until evals + guardrails mature
Pilot C (Core Underwriting Rewrite): High-Complexity Backend (<10% gain) -> ASSIST ONLY (docs/tests first)
```

- **Outcome:** Pilot A reaches production in 6 weeks, creates an internal evaluation harness and usage dataset, and de-risks future external automation.

### How to Apply
1. Map candidate use cases into Chip Huyen's 8 categories and identify whether errors are easily caught by humans or tests.
2. Favor internal-facing or close-ended tasks for your organization's first production deployment.
3. Decompose multi-stage workflows (as Duolingo did across Stages 1–4) so AI owns high-leverage stages (personalization, drafts, summaries) while humans retain high-judgment stages (curriculum, architecture).
- **Where to use:** Enterprise AI roadmap planning, quarterly use-case triage, and executive ROI alignment.
- **When NOT to use:** Do not treat low open-source repository share (e.g., 1.5% in Data Organization or Education) as proof of low business value—enterprise software is frequently proprietary.
- **Verification:** Every funded use case specifies its risk surface (internal vs. external), error tolerance, and human verification step.

### Trade-Offs & Common Mistakes
- **Internal-facing productivity apps vs. external-facing customer automation?** Internal apps deploy faster (60–62% vs. 39%) and safely build team capability with bounded compliance risk, whereas external apps unlock larger revenue/cost leverage at the price of much stricter reliability and safety bars.
- [Anti-pattern] Launching an unguarded external chatbot as the company's very first AI project before establishing internal evaluation and compliance workflows.
- [Anti-pattern] Expecting uniform 50% coding speedups across complex distributed backend systems where McKinsey measured <10% time reduction.

### Links
- [extends] **ai-engineering/evaluate-ai-systems**: Chapter 4 turns the error tolerance and risk surface of each use case into concrete domain, factual, latency, and cost evaluation criteria.
- [complements] **fundamentos-arq/thinking-architecturally**: Mirrors FSA2's principle of matching technical complexity to real business drivers rather than chasing industry hype.

- **Search terms:** Eloundou GPTs are GPTs occupational exposure alpha beta zeta 8 use cases coding Copilot McKinsey Midjourney MIT writing Noy Zhang NewsGuard Duolingo Chegg Salesforce 74% Instacart Fast Breakdown IDP a16z internal external

---

## §1.4 · Planning AI Applications: Risk Tiers, Product Roles, Crawl-Walk-Run, Moats, Last Mile & Maintenance (pp. 28–35)

> **Plain idea:** Building a cool foundation-model demo takes a weekend; shipping and maintaining a profitable product takes months. Sound planning evaluates strategic urgency, defines AI's exact UX role and human-in-the-loop stage (Crawl-Walk-Run), protects defensibility via data flywheels, sets hard usefulness thresholds, budgets for the 'last mile' cliff, and prepares for falling prices and shifting regulations.

Use case evaluation starts with strategic motivation ordered from highest to lowest risk: (1) Existential threat (competitors with AI make you obsolete—7% in Gartner's 2023 survey, especially document/financial/insurance/creative businesses; build in-house rather than outsourcing core survival); (2) Profit/productivity opportunity (cheaper acquisition, better retention, support, research—often strong 'buy' options exist); and (3) Exploratory R&D (avoiding Kodak/Blockbuster/BlackBerry inertia when affordable, though tiny startups must protect focus). Next, classify AI's role along Apple's three UX axes (p. 30): Critical vs. Complementary (Face ID cannot work without AI; Gmail works without Smart Compose—critical features need much higher accuracy), Reactive vs. Proactive (chatbots react to prompts and need low latency; Google Maps traffic alerts fire proactively, can be precomputed, yet face a higher quality bar because unrequested mistakes feel intrusive), and Dynamic vs. Static (continually personalized via feedback/memory vs. updated only on model releases).

Human-in-the-loop progression follows Microsoft's (2023) Crawl-Walk-Run ladder: (1) Crawl—mandatory human involvement (e.g., AI drafts suggestions for human support agents); (2) Walk—AI interacts directly with internal employees; (3) Run—increased automation including direct external user interaction once metrics justify it (e.g., 95% verbatim acceptance by human agents on simple tickets). For standalone products, evaluate defensibility against 'wrapper' obsolescence—where model upgrades swallow thin layers like basic PDF parsers. Among the three classic AI moats—Technology (commoditized by shared foundation models), Distribution (favors incumbents like Google/Microsoft), and Data—startups win by getting to market first to capture usage data flywheels (even when user data cannot be trained on directly, behavioral telemetry reveals failure modes), just as Calendly, Mailchimp, and Photoroom outgrew features incumbents overlooked.

Setting expectations requires linking business metrics (automation %, volume, response speed, labor saved, customer satisfaction) to explicit usefulness thresholds across four technical groups: quality metrics, latency metrics (TTFT—time to first token, TPOT—time per output token, and total latency calibrated against human baselines like a 1-hour ticket SLA), cost per inference request, and interpretability/fairness. Milestone planning must budget for the 'last mile' cliff: UltraChat (Ding et al., 2023) noted '0 to 60 is easy, 60 to 100 is exceedingly challenging,' and LinkedIn (2024) reached 80% of target experience in 1 month but needed 4 additional months to surpass 95% fixing hallucinations and product edge cases. Finally, Maintenance means riding a 'bullet train': inference costs per million tokens on MMLU plunged orders of magnitude from 2022 to 2024 (Figure 1-11, Katrina Nguyen 2024), so an in-house build that looks cheaper today can become costlier in 3 months when API prices halve; swapping converged APIs still requires versioning and eval pipelines because each model has distinct quirks; and regulatory/IP shifts (GDPR's $9B compliance cost, the US October 2023 Executive Order on compute, and unresolved AI training-data IP risk for studios) can disrupt or halt products overnight.

### Principle: Plan for the 80%→95% Last Mile and Rapid Model/Price Churn
- **Rule:** Set objective usefulness thresholds before coding, stage autonomy via Crawl-Walk-Run, budget 4× more time for the 80%→95% last mile than the initial prototype, and keep model integrations swappable behind eval pipelines.
- **Rationale:** Impressive base-model demos mislead teams into underestimating hallucination cleanup, while rapidly dropping API prices and shifting regulations punish premature lock-in or unmeasured rollouts.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Defines 3 risk tiers (existential threat, productivity opportunity, exploratory R&D) and Apple's 3 UX dimensions: Critical vs. Complementary, Reactive vs. Proactive, Dynamic vs. Static (pp. 29–30).
- Presents Microsoft's Crawl-Walk-Run human-in-the-loop framework with the 95% verbatim acceptance gate (p. 31).
- Analyzes the 3 competitive moats (Technology, Data flywheel, Distribution), wrapper risk, and Calendly/Mailchimp/Photoroom precedents (pp. 31–32).
- Defines usefulness thresholds across quality, latency (TTFT, TPOT, total latency), cost, and interpretability/fairness (p. 33).
- Cites UltraChat (0→60 easy vs. 60→100 hard) and LinkedIn (2024: 1 month to 80%, 4 more months to >95%) for the last mile challenge (pp. 33–34).
- Shows rapid inference cost drop on MMLU 2022–2024 (Figure 1-11, Katrina Nguyen 2024) and flags API/provider risk, GDPR ($9B), US Oct 2023 Executive Order on compute, and IP uncertainty (pp. 34–35).

**What we infer:**
- Never project linear delivery timelines from a weekend prototype—executive roadmaps should explicitly split Milestone 1 (baseline & eval harness) from Milestone 2 (last-mile reliability).
- Because API inference costs fall rapidly (Figure 1-11), teams should re-run build-vs-buy cost-benefit analyses quarterly rather than treating self-hosting ROI as permanent.

*The Crawl-Walk-Run rollout contract below is an original created example translating Chip Huyen's usefulness threshold and LinkedIn last-mile findings into release gates.*

### Worked Example (Created): Crawl-Walk-Run Release Gates for a Customer Support Copilot
- **Scenario:** An e-commerce company wants AI to automate 60% of support tickets (current human median SLA = 52 minutes).
- **Implementation:** Classify the feature as Reactive + Complementary initially, set explicit usefulness thresholds (TTFT < 2s, cost < $0.03/ticket, hallucination rate < 1%), and gate autonomy through Crawl → Walk → Run while logging every human edit into a proprietary data flywheel.

```text
Phase 1 (Crawl, Weeks 1-4):  AI drafts replies for human agents only | Log edit distance & rejection reasons
Gate 1 -> 2:                 >=95% verbatim/minor-edit acceptance on top-5 simple intents + <1% policy error
Phase 2 (Walk, Weeks 5-10):  Internal employees query bot directly; simple external intents shadow-tested
Phase 3 (Run, Weeks 11-20):  Direct external replies for verified simple intents; complex tickets escalate to humans
```

- **Outcome:** Captures immediate agent speedup in Month 1, budgets honestly for the 4-month last-mile tail, and accumulates unique resolution traces competitors cannot copy.

### How to Apply
1. Classify strategic motivation (existential vs. productivity vs. R&D) and UX axes (critical/complementary, reactive/proactive, dynamic/static).
2. Write down measurable business metrics and technical usefulness thresholds (quality, TTFT/TPOT/total latency, cost/request, fairness).
3. Benchmark an off-the-shelf model first to see how far it already gets toward your threshold—cancel or descope if ROI fails.
4. Plan Crawl-Walk-Run gates and maintain prompt/eval versioning so model swaps take days instead of quarters.
- **Where to use:** Product discovery, PRDs, AI project kickoffs, and quarterly build-vs-buy maintenance reviews.
- **When NOT to use:** Skip heavy business-case governance for throwaway learning spikes or 1-day hackathons meant purely to explore capabilities.
- **Verification:** PRD explicitly states usefulness thresholds (quality, latency, cost), Crawl-Walk-Run gates, and a defensibility hypothesis beyond a thin model wrapper.

### Trade-Offs & Common Mistakes
- **Reactive vs. Proactive AI UX?** Reactive features tolerate moderate quality if fast and user-controlled, whereas proactive features relax real-time latency (can precompute) but demand a much higher precision bar to avoid annoying users.
- **Build in-house now vs. ride falling third-party API prices?** Building in-house protects core IP and existential differentiation, but third-party API prices fell orders of magnitude between 2022 and 2024—making premature custom infrastructure vulnerable to rapid economic obsolescence.
- [Anti-pattern] Assuming that because 80% quality took 1 month, 95% will take one more week (ignoring the LinkedIn 1-month vs. 4-month last-mile curve).
- [Anti-pattern] Building a standalone product whose entire moat collapses the day foundation models add native support (the thin wrapper trap).

### Links
- [extends] **ai-engineering/ai-architecture-user-feedback**: Chapter 10 turns the data-flywheel concept introduced here into concrete conversational feedback extraction and UX design.
- [complements] **arch-hard-parts/no-best-practices**: Reinforces SAHP's principle that shifting economic and ecosystem constraints require continuous trade-off re-evaluation rather than static assumptions.

- **Search terms:** planning AI applications critical complementary reactive proactive dynamic static Apple Crawl Walk Run Microsoft defensibility wrapper data flywheel usefulness threshold TTFT TPOT last mile UltraChat LinkedIn 80% 95% MMLU cost drop Katrina Nguyen GDPR Executive Order

---

## §1.5 · The 3-Layer AI Stack, Training Terminology, and AI vs. ML vs. Full-Stack Engineering (pp. 35–48)

> **Plain idea:** Every AI stack has three layers—Application Development, Model Development, and Infrastructure—and modern teams start at the top and descend only when forced. Compared to traditional ML, AI engineering emphasizes model adaptation, compute-heavy autoregressive serving, and open-ended evaluation—inverting Data → Model → Product into Product → Data → Model.

Organizations split on role titles—some fold AI engineering under existing ML titles (Figure 1-12: Robinhood, Meta, TikTok, Gusto, Scale AI), while others open standalone AI Engineer tracks (Figure 1-13: Notion, NVIDIA, Duolingo, St. Jude, WilmerHale, Dec 17, 2023 LinkedIn snapshots)—yet the work maps cleanly onto three stack layers (Figure 1-14): (1) Application Development (top—where teams start: AI interface, prompt engineering, context construction, evaluation), (2) Model Development (middle: inference optimization, dataset engineering, modeling & training/finetuning, evaluation), and (3) Infrastructure (bottom—most stable: compute management, data management, serving, monitoring). Chip Huyen's March 2024 GitHub audit of 920 AI repos (>=500 stars, Figure 1-15) confirms that post-Stable Diffusion (Aug 2022) and post-ChatGPT (Nov 2022) growth exploded in Applications and AI Engineering tooling while Infrastructure grew steadily because core serving, compute, and monitoring needs endure.

Enduring ML engineering principles still apply: mapping business metrics to technical metrics, running systematic experiments (now across models, prompts, retrieval algorithms, and sampling parameters), optimizing speed/cost, and closing production feedback loops. However, AI engineering diverges from traditional ML engineering in three major ways (pp. 39–40): (1) adapting pre-trained models rather than training from scratch (split into prompt-based weight-free adaptation vs. weight-updating finetuning), (2) operating far larger, compute-heavy models with high autoregressive latency (10 ms/token = 1 second for 100 tokens vs. the 100 ms web latency norm, plus managing 1,000-GPU clusters instead of 10), and (3) evaluating open-ended outputs with no single ground truth—compounded by extreme prompt sensitivity, illustrated by Google's Dec 2023 Gemini technical report (Table 1-5) where Gemini Ultra jumped from 83.7% (5-shot) to 90.04% (CoT@32), whereas at matched 5-shot GPT-4 scored 86.4% (and 87.29% CoT@32).

A crucial terminology sidebar (pp. 41–42) clarifies weight modification: training always changes weights, but not every weight change is training (e.g., quantization changes weight values without training). Pre-training initializes weights randomly from scratch and consumes ~98% of total compute/data (as in InstructGPT); Finetuning continues training existing weights (typically by application developers); Post-training is conceptually identical to finetuning but usually denotes alignment done by model creators before release; and feeding examples into a prompt is prompt engineering—never 'training' or 'finetuning'. Across Model Development (Table 1-4), ML theory becomes a valuable nice-to-have rather than a strict prerequisite, dataset engineering shifts from tabular feature engineering toward deduplication, tokenization, context retrieval, and quality control, and inference optimization grows even more critical. Across Application Development (Table 1-6), AI interfaces (standalone web/Streamlit/Gradio/Dash apps, browser extensions, Slack/Discord/WhatsApp bots, VSCode/Shopify/M365 plug-ins, voice/AR/VR), prompt engineering, and evaluation all rise in importance—pulling AI engineering closer to full-stack engineering with JavaScript/TypeScript SDKs (LangChain.js, Transformers.js, OpenAI Node, Vercel AI SDK) and inverting the workflow from Traditional ML (Data → Model → Product) to AI Engineering (Product → Data → Model, Figure 1-16, Shawn Wang 2023).

### Principle: Start at Application Development (Product → Data → Model) and Descend Only on Evidence
- **Rule:** Build and validate the product experience at the Application Development layer first (interface, prompts, context, evaluation); descend into Model Development (finetuning, custom inference) and Infrastructure only when measured quality, latency, or cost bottlenecks require it.
- **Rationale:** Because shared foundation models commoditize baseline intelligence, application-layer iteration yields faster product learning while avoiding premature GPU, dataset, and serving overhead.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Illustrates unified ML+AI job titles vs. dedicated AI Engineer titles from LinkedIn (Dec 17, 2023; Figures 1-12 & 1-13, pp. 36–37).
- Defines the 3 layers of the AI engineering stack (Figure 1-14) and plots 920 GitHub AI repos (>=500 stars, March 2024; Figure 1-15, pp. 37–39).
- Lists the 3 core differences between AI engineering and traditional ML engineering, plus the 10 ms/token → 1 s for 100 tokens vs. 100 ms internet latency calculation (pp. 39–43).
- Clarifies pre-training (~98% compute/data in InstructGPT), finetuning, post-training, quantization (non-training weight change), and why context prompting is NOT training (pp. 41–42).
- Summarizes Model Development shifts (Table 1-4), prompt-sensitive Gemini vs. GPT-4 MMLU results (Table 1-5), App Development shifts (Table 1-6), JS/TS ecosystem growth, and the Product → Data → Model workflow inversion (Figure 1-16, Shawn Wang 2023; pp. 43–47).

**What we infer:**
- Always compare competing models under matched prompting protocols (e.g., both 5-shot or both CoT@32) before citing benchmark winners—otherwise you are measuring prompt engineering, not model capability.
- Cross-functional AI teams need both full-stack product velocity (interfaces, streaming UX, rapid demos) and ML rigor (eval slices, data quality, latency math).

*The top-down stack descent checklist below is an original created example showing how a full-stack team climbs down Chip Huyen's 3 layers only when eval metrics demand it.*

### Worked Example (Created): Descending the 3-Layer AI Stack Only on Measured Bottlenecks
- **Scenario:** A full-stack team builds an in-IDE legal clause checker using TypeScript and a commercial LLM API.
- **Implementation:** Month 1 operates strictly in Layer 1 (Application Development: VSCode/Docs extension UX, explicit prompts, clause-library RAG, matched-protocol eval suite). Month 4 descends into Layer 2 (Model Development: curate deduplicated clause dataset + distill/finetune smaller model) only after usage proves 2.4s latency and $18k/mo API spend hurt retention. Month 7 optimizes Layer 3 (Infrastructure: dedicated GPU autoscaling + serving monitoring).

```text
Layer 1 [Month 1 - Product First]: Extension UI + Prompts + Clause RAG + Eval Suite (JS/TS SDK, zero GPUs)
Layer 2 [Month 4 - Data & Model]:  Deduplicated Clause Dataset + Finetuned 8B Model (cuts latency 3x & API spend 70%)
Layer 3 [Month 7 - Infra Scale]:   vLLM Serving Cluster + TTFT/TPOT Telemetry + Cost/Drift Alerts
```

- **Outcome:** Validates customer willingness to pay before buying GPUs and avoids 6 months of wasted pre-product infrastructure engineering.

### How to Apply
1. Start every new AI feature in Layer 1 (Application Development): ship a thin UI/interface, prompt + context pipeline, and matched-protocol evaluation harness.
2. Keep terminology precise across stakeholders: call context instructions 'prompt engineering', weight updates by you 'finetuning', and provider alignment 'post-training'.
3. Descend to Layer 2 (dataset engineering, finetuning, inference optimization) and Layer 3 (custom serving/GPU ops) strictly when Layer 1 metrics plateau on quality, latency, or unit cost.
- **Where to use:** Org design (hiring ML vs. full-stack AI engineers), technical architecture reviews, and budget phasing.
- **When NOT to use:** Do not stay purely in Layer 1 when strict data residency, sub-100ms throughput, or proprietary domain reasoning already require self-hosted Layer 2/3 capabilities from day one.
- **Verification:** Architecture docs explicitly place each component in Application, Model, or Infrastructure layers and justify any Layer 2/3 spend with Layer 1 eval gaps.

### Trade-Offs & Common Mistakes
- **Hiring full-stack engineers vs. traditional ML engineers for an AI team?** Full-stack engineers excel at turning ideas into rapid product interfaces and feedback loops (Product → Data → Model), whereas traditional ML engineers bring deeper mastery of evaluation statistics, data quality, finetuning, and GPU/inference optimization—strong teams blend both.
- [Anti-pattern] Saying 'we trained/finetuned ChatGPT' when you only put examples or documents into the prompt context.
- [Anti-pattern] Comparing two models on a benchmark using mismatched prompting setups (like 5-shot vs. CoT@32 in Table 1-5) and claiming model superiority.
- [Anti-pattern] Building custom GPU serving clusters and annotation pipelines before validating user demand with an API prototype.

### Links
- [prerequisite] **ai-engineering/inference-optimization**: Chapter 9 dives deep into solving the 10 ms/token autoregressive latency gap against 100 ms web expectations introduced here.
- [complements] **pragmatic-programmer/tracer-bullets**: The Product → Data → Model workflow mirrors Pragmatic Programmer's Tracer Bullets: ship an end-to-end thin slice quickly to get real user feedback before heavy investment.

- **Search terms:** AI engineering stack three layers application development model development infrastructure 920 GitHub repos pre-training 98% InstructGPT finetuning post-training quantization Gemini Ultra CoT@32 90.04% GPT-4 86.4% 10ms token 100ms latency full-stack LangChain.js Vercel AI SDK Product Data Model Shawn Wang

---

## All 16 Inspected Figures (Original Redraws)

### Figure 1-1 (p. 3, PDF 27) — GPT-4 Subword Tokenization Example
- **What it shows:** Visualizes how GPT-4 splits the phrase 'I can't wait to build awesome AI applications' into 9 color-coded subword tokens—specifically breaking 'can't' into two tokens (' can' and ''t')—alongside GPT-4's 100,256 vocabulary size (~0.75 words/token) vs. Mixtral 8x7B's 32,000.
- **How to read:** Read left to right across the 9 numbered token boxes to see leading spaces and subword splits ('can' + ''t'), then check the summary bar for vocabulary size and word-to-token conversion ratios.
- **Key insight:** Tokens are subword units rather than words—balancing meaningful components, compact vocabulary size, and out-of-vocabulary generalization.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-1.svg

```text
[#1 I] [#2  can] [#3 't] [#4  wait] [#5  to] [#6  build] [#7  awesome] [#8  AI] [#9  applications]
9 tokens total · GPT-4 vocab = 100,256 (100 tokens ≈ 75 words) · Mixtral 8x7B = 32,000
```

### Figure 1-2 (p. 5, PDF 29) — Autoregressive vs. Masked Language Models
- **What it shows:** Contrasts an Autoregressive (Causal) LM predicting the trailing '[prediction]' in 'Why does the chicken cross the [prediction]' using only previous tokens against a Masked LM (e.g., BERT) predicting the interior '[prediction]' in 'Why does the [prediction] cross the road' using both left and right surrounding tokens.
- **How to read:** Compare the context arrows: the top autoregressive panel feeds strictly from preceding left tokens into the next token, while the bottom masked panel converges arrows from both preceding and following tokens into the blank.
- **Key insight:** Left-only conditioning enables open-ended sequential generation (the default in modern LLMs), while bidirectional conditioning remains strong for non-generative classification and code understanding.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-2.svg

```text
Autoregressive LM: [Why does the chicken cross the] --(previous only)--> [prediction]
Masked LM (BERT):  [Why does the] --+--> [prediction] <--+-- [cross the road] (surrounding context)
```

### Figure 1-3 (p. 9, PDF 33) — Multimodal Next-Token Generation (LMM)
- **What it shows:** Shows a multimodal foundation model (LMM) receiving both Text tokens ('This is a') and Visual tokens (image patches of a puppy) as joint context to predict the next token ('Puppy').
- **How to read:** Trace both input streams from left to right into the central Multimodal Model block, then follow the emerald output arrow to the predicted next token.
- **Key insight:** Foundation models collapse traditional NLP/vision/audio silos by converting multiple modalities into unified token streams for next-token prediction.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-3.svg

```text
[Text tokens: "This is a"] ----+--> [ Multimodal Model (LMM) ] --> [Next token: "Puppy"]
[Visual tokens: puppy image] --+
```

### Figure 1-4 (p. 11, PDF 35) — Super-NaturalInstructions Task Taxonomy (Wang et al., 2022)
- **What it shows:** Organizes the vast range of NLP tasks evaluated in the Super-NaturalInstructions benchmark into six coherent clusters—Translation & Language, QA & Generation, Reasoning & Code (including Program Execution and Math), Classification & Safety, Extraction & Structure (NER, Coreference), and Verification & Editing.
- **How to read:** Scan the six task-family cards to see how tasks that once required dozens of separate specialized ML pipelines are now addressed by a single general-purpose foundation model.
- **Key insight:** Foundation models mark the transition from single-task models to general-purpose models adaptable across hundreds of distinct tasks.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-4.svg

```text
[Translation & Language] | [QA & Generation]   | [Reasoning & Code (Program Exec, Math)]
[Classification/Safety]  | [Extraction/NER]    | [Fact/Answer Verification & Editing]
-> Single general-purpose foundation model replaces dozens of isolated task models
```

### Figure 1-5 (p. 13, PDF 37) — S&P 500 Companies Citing 'AI' on Earnings Calls (Q3/2018–Q2/2023)
- **What it shows:** Plots quarterly FactSet counts of S&P 500 companies citing 'AI' on earnings calls from Q3/2018 (46) through Q3/2022 (53), followed by the sharp post-ChatGPT surge across Q4/2022 (78), Q1/2023 (117), and Q2/2023 (177—more than 1 in 3 S&P 500 companies, 3× the year prior).
- **How to read:** Follow the blue baseline oscillating between 40 and 70 from 2018 to Q3/2022, then inspect the amber inflection points shooting vertically to 177 in Q2/2023.
- **Key insight:** ChatGPT triggered an immediate executive-level capital and strategic inflection across mainstream enterprises, fueling massive demand for AI engineering.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-5.svg

```text
Mentions | 2018-Q3..2022-Q3: 40–70 (flat) --> Q4/22: 78 --> Q1/23: 117 --> Q2/23: 177 (3x YoY)
```

### Figure 1-6 (p. 15, PDF 39) — GitHub Star Growth: Open Source AI Tools vs. Classic Frameworks
- **What it shows:** Compares GitHub star trajectories (2012–2024) of four open-source AI engineering projects (AutoGPT, Stable Diffusion WebUI, LangChain, Ollama) against established software icons (React, Vue, Bitcoin).
- **How to read:** Compare the decade-long steady slopes of React, Vue, and Bitcoin on the left with the near-vertical 2022–2024 curves of the four AI repositories surpassing Bitcoin in under two years.
- **Key insight:** Low entry barriers via model-as-a-service APIs and open weights made AI engineering tooling adopt faster than any prior software engineering wave.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-6.svg

```text
2012..2022: React/Vue climb steadily to ~200K; Bitcoin to ~75K
2022..2024: AutoGPT (~166K), SD-WebUI (~139K), LangChain (~92K), Ollama (~87K) shoot past Bitcoin in <2 yrs
```

### Figure 1-7 (p. 19, PDF 43) — Use-Case Distribution Across 205 Open Source AI Repositories
- **What it shows:** Displays the exact percentage breakdown across 205 GitHub AI applications (>=500 stars): Coding (30.4%), Conversational bots (26.5%), Image & video production (12.7%), Information aggregation (12.7%), Workflow automation (11.3%), Writing (3.4%), Data organization (1.5%), and Education (1.5%).
- **How to read:** Read top-to-bottom sorted by share: Coding and Conversational bots together represent 56.9% of open-source AI apps, while enterprise-heavy categories (Writing, Data organization, Education) appear smaller because they are mostly closed-source.
- **Key insight:** Open-source AI adoption is skewed toward developer-centric coding and chat tools; low open-source counts in enterprise domains do not imply low commercial demand.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-7.svg

```text
Coding 30.4% | Conv. bots 26.5% | Image/Video 12.7% | Info agg. 12.7% | Workflow 11.3% | Writing 3.4% | Data org 1.5% | Education 1.5%
```

### Figure 1-8 (p. 19, PDF 43) — Enterprise Production Deployment: Internal vs. External Use Cases (a16z 2024)
- **What it shows:** Shows the percentage of experimenting enterprises that deployed each LLM use case to production: Text summarization (62%) and Enterprise KM (60%) on the internal-facing left; Customer service (59%), Marketing copy (53%), Software dev (53%), and Contract review (45%) in the middle; External chatbot (39%) and Recommendation algorithm (39%) on the external-facing right.
- **How to read:** Scan left-to-right across the three color-coded zones (Internal-facing blue → Assisted emerald → External-facing purple) and note the steady monotonic drop in production willingness as external risk rises.
- **Key insight:** Enterprises purposefully start with internal-facing applications to build AI engineering competency while containing privacy, compliance, and reputational failure risks.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-8.svg

```text
INTERNAL: Summarization 62%, Enterprise KM 60% > MIDDLE: Support 59%, Marketing 53%, Dev 53%, Contracts 45% > EXTERNAL: Chatbot 39%, Recs 39%
```

### Figure 1-9 (p. 21, PDF 45) — Average Time Reduction in Coding Tasks with Generative AI (McKinsey)
- **What it shows:** Bar chart of McKinsey's measured developer time reductions across four software engineering task categories: Code documentation (45–50%), Code generation (35–45%), Code refactoring (20–30%), and High-complexity tasks (<10%).
- **How to read:** Compare the tall blue bars on routine/boilerplate work at left against the red <10% bar for high-complexity tasks on the far right.
- **Key insight:** Generative AI acts as a massive force multiplier on well-scoped, verifiable tasks like docs and standard code, but delivers diminishing returns as architectural complexity increases.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-9.svg

```text
Code documentation: 45-50% | Code generation: 35-45% | Code refactoring: 20-30% | High-complexity: <10%
```

### Figure 1-10 (p. 25, PDF 49) — Human vs. AI Effort Across Duolingo's Four Course-Creation Stages
- **What it shows:** Diverging bar chart (Pajak & Bicknell, Duolingo 2022) showing the mirror-image shift between human effort (left, green) and AI effort (right, purple) across Stage 1: Curriculum design (mostly human), Stage 2: Raw content creation, Stage 3: Exercise creation, and Stage 4: Lesson personalization (mostly AI).
- **How to read:** Read top-to-bottom down the central stage box: human bars shrink progressively while AI bars expand symmetrically, peaking at personalization.
- **Key insight:** Effective AI product design splits workflows into stages—keeping humans in charge of strategic design while delegating high-scale personalization to AI.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-10.svg

```text
Human [##########] Stage 1: Curriculum design   [#         ] AI
Human [#######   ] Stage 2: Raw content         [####      ] AI
Human [####      ] Stage 3: Exercise creation   [#######   ] AI
Human [#         ] Stage 4: Personalization     [##########] AI
```

### Figure 1-11 (p. 34, PDF 58) — MMLU Performance vs. Inference Cost Over Time (2022–2024)
- **What it shows:** Log-scale scatter plot (Katrina Nguyen, 2024) of cost per million tokens ($0.1 to $100) vs. MMLU accuracy (30%–90%) across 2022 (gray: GPT-3 Curie/Davinci), 2023 (red: Llama 2, Mistral 7B, GPT-3.5 Turbo, Claude 2, GPT-4), and 2024 (purple: Gemini 1.0 Pro, Claude 3 Haiku/Sonnet/Opus, Mistral Large).
- **How to read:** Follow the dashed emerald frontier arrow moving down and to the right: models in 2023–2024 achieve far higher MMLU accuracy (70–79%) at $0.75–$10/M tokens compared to 2022's GPT-3 Davinci (~44% at $20–$60/M tokens).
- **Key insight:** Because inference cost drops orders of magnitude per unit of intelligence every 12–18 months, build-vs-buy decisions must be revisited continuously and architectures must stay model-swappable.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-11.svg

```text
Cost/1M (log): $60 (2022 Davinci, ~44% MMLU) --> $1.8 (2023 GPT-3.5, 70%) --> $0.75 (2024 Haiku, 75%) | Frontier: Opus/GPT-4 ~86-87%
```

### Figure 1-12 (p. 36, PDF 60) — AI Engineering Folded Under the ML Engineering Umbrella
- **What it shows:** Synthesizes real LinkedIn job listings (Dec 17, 2023) from Robinhood, Meta, TikTok, Gusto, Handshake, Apptio, Scale AI, and GoFundMe showing how many enterprises assign generative AI and LLM responsibilities directly to existing ML Engineering and AI/ML Software Engineering teams.
- **How to read:** Inspect the four role-cluster cards and the bottom skill-signal bar noting explicit requests for OpenAI API, Hugging Face, LangChain, and Llama-2 alongside traditional ML skills.
- **Key insight:** AI engineering evolved organically out of ML engineering, creating major role overlap where existing ML engineers expand their skill set into foundation-model adaptation.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-12.svg

```text
[Existing ML Team Umbrella] -> Senior ML Eng (GenAI) | ML Eng (LLM) | SWE AI Systems | ML/AI Ops
```

### Figure 1-13 (p. 37, PDF 61) — Dedicated Standalone AI Engineering Job Descriptions
- **What it shows:** Synthesizes LinkedIn job listings (Dec 17, 2023) from Figure, Notion, NVIDIA, Duolingo, Booz Allen, WilmerHale, St. Jude, Storm6, and Western Asset demonstrating organizations carving out distinct 'AI Engineer' and 'Generative AI Engineer' roles separate from classical ML teams.
- **How to read:** Scan the four role cards across tech, law (WilmerHale), healthcare (St. Jude), and finance (Western Asset) to see how broadly standalone AI Engineering has spread beyond Silicon Valley.
- **Key insight:** Because foundation models decouple application building from training from scratch, engineers without traditional ML backgrounds can now enter and lead dedicated AI Engineering tracks.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-13.svg

```text
[Dedicated AI Engineer Track] -> Principal AI Eng | AI Engineer | Sr GenAI SWE | Lead AI Eng (Tech, Legal, Health, Finance)
```

### Figure 1-14 (p. 38, PDF 62) — Three Layers of the AI Engineering Stack
- **What it shows:** Stacks the three architectural layers of any AI system with their exact responsibilities: Application Development (AI interface, prompt engineering, context construction, evaluation), Model Development (inference optimization, dataset engineering, modeling & training, evaluation), and Infrastructure (compute management, data management, serving, monitoring).
- **How to read:** Read top-to-bottom in the order teams actually build: start at Application Development (red), notice Evaluation spans both Application and Model layers, and descend to Model Development (amber) and Infrastructure (blue) only as needed.
- **Key insight:** Evaluation is the cross-cutting spine across application and model development, while Infrastructure remains the most stable layer across eras.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-14.svg

```text
[1. Application Development] -> AI interface | Prompt eng | Context construction | Evaluation
[2. Model Development]       -> Inference opt | Dataset eng | Modeling & training | Evaluation
[3. Infrastructure]          -> Compute mgmt | Data mgmt | Serving | Monitoring
```

### Figure 1-15 (p. 38, PDF 62) — Cumulative Open Source AI Repositories by Category Over Time (n = 920)
- **What it shows:** Stacked area chart of 920 AI GitHub repositories (>=500 stars, March 2024) from 2015 to 2024 segmented into Infrastructure, Model development, Model repo, AI engineering, and Applications—annotated with TensorFlow (2015-11), Transformers paper (2017-06), hf/transformers (2018-10), GPT-3 (2020-06), Stable Diffusion (2022-08), and ChatGPT (2022-11).
- **How to read:** Trace the horizontal timeline left-to-right and notice the massive vertical expansion in purple (Applications) and red (AI engineering) right after Stable Diffusion and ChatGPT, while the bottom blue Infrastructure band stays comparatively flat.
- **Key insight:** Foundation models ignited an explosion of application-layer and adaptation tooling while leaving core infrastructure primitives largely consistent with prior ML systems.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-15.svg

```text
2015-2022: Steady growth in Infra + Model Dev
2022-11 (ChatGPT) -> 2024: Vertical surge in Applications + AI Engineering + Model Repos (920 total)
```

### Figure 1-16 (p. 47, PDF 71) — Traditional ML Engineering vs. Modern AI Engineering Workflow
- **What it shows:** Contrasts the sequential workflow of Traditional ML Engineering (Data → Model → Product) against Modern AI Engineering (Product → Data → Model), recreated from Shawn Wang's 'The Rise of the AI Engineer' (2023).
- **How to read:** Compare the top row (investing in data collection and training before users ever see a product) with the highlighted bottom row (shipping a product prototype first via ready-made models, then investing in proprietary data and custom models once traction is proven).
- **Key insight:** The modern AI workflow rewards fast full-stack product iteration and pulls AI engineers directly into product decisions rather than isolating them behind offline training pipelines.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-1-16.svg

```text
Traditional ML Engineering: [1. Data]    --> [2. Model] --> [3. Product]
Modern AI Engineering:      [1. Product] --> [2. Data]  --> [3. Model]
```
