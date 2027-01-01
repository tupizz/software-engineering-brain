# AIE Chapter 10: AI Engineering Architecture and User Feedback

- **Book:** AI Engineering: Building Applications with Foundation Models (Chip Huyen)
- **Edition:** 1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)
- **Pages:** pp. 449–494 (PDF 473–518)
- **URL:** https://software-engineering-brain.vercel.app/books/ai-engineering/ch10-ai-architecture-user-feedback
- **Verification:** 9.5/10 (2027-01-01) · Ledger 25/37 extracted

> **Plain-language summary:** Production AI applications evolve incrementally from a bare `Query -> Model API -> Response` loop across five architectural layers: (1) Context Construction (RAG/read-only tools), (2) Input & Output Guardrails (reversible PII map masking, format/hallucination/toxicity checks, parallel retries, human fallback), (3) Model Router & Unified Gateway (intent/action routing, centralized API auth, cost limits, fallback policies), (4) Exact & Semantic Caches (with strict user-scoping to prevent PII leaks and careful vetting of semantic similarity thresholds), and (5) Agent Feedback Loops & Write Actions—tied together by Monitoring/Observability (MTTD, MTTR, CFR, log-everything, LangSmith traces, prompt/user/model drift detection) and lightweight Orchestration (avoiding premature framework lock-in). Equally decisive is User Feedback—the proprietary fuel of your data flywheel: extracting rich implicit conversational signals (early stops, clarifying rephrases, user edits as preference pairs, FITS 8-group complaint taxonomy, regenerations, conversation organization), designing frictionless workflow-native collection (DALL-E inpainting, Midjourney U/V, Copilot ghost text, Gemini partial drafts—avoiding Luma's reversed emoji scale and ChatGPT's preference-on-math trap), and guarding against leniency/position/length biases and degenerate feedback loops (filter bubbles and RLHF sycophancy).

## §10.1 · Progressive 5-Step Production AI Architecture: Context, Guardrails, Router/Gateway, Caches & Agents (pp. 449–465)

> **Plain idea:** Do not over-architect on day one. Start from `Query -> Model API -> Response` and add components only as concrete failure modes demand them: (1) Context construction (RAG/read-only tools), (2) Input/Output guardrails with reversible PII masking, (3) Lightweight model router + unified gateway, (4) Exact (and cautiously vetted semantic) caches, and (5) Agent loops + tightly gated write actions.

**Step 0 → Step 1: Bare Loop to Context Construction (Figures 10-1 & 10-2):** Start minimal (`User Query -> Model API -> Response`, Figure 10-1), then add **Context Construction** (RAG over text/images/tables + read-only search/SQL/API tools, Figure 10-2). Evaluate provider built-in RAG vs. dedicated vector DBs on document upload caps, chunking control, parallel tool execution, and long-running job support.

**Step 2: Input & Output Guardrails + Reversible PII Masking (Figures 10-3 & 10-4):** **Input guardrails** defend against (a) prompt injection (Ch. 5) and (b) leaking private data to external APIs via **three pathways (p. 452)**: (i) an employee copy-pasting company secrets or user PII into a prompt (e.g., the Samsung ChatGPT leak), (ii) a developer embedding internal policies/data inside the system prompt, or (iii) a tool retrieving private records from an internal database into context. Use AI/regex detectors to block or mask PII (`IDs, phones, bank accounts, faces, IP keywords`) using a **Reversible PII Map (Figure 10-3)**: replace `pat = 'secret_token_...'` with `[ACCESS_TOKEN]` locally, send masked code to the external API to fix the URL `&` → `?` syntax error, and unmask locally! **Output guardrails** catch **Quality** failures (empty replies, invalid JSON, hallucinations, poor prose) and **Security** failures (toxicity, PII, remote code/tool execution, brand risk) while tracking **false refusal rate**. Mitigations: sequential **retries** (doubles latency on failure) vs. **parallel redundant calls** (keeps latency manageable by firing multiple calls simultaneously and picking the best, at the cost of **multiplying redundant API calls/cost**; p. 454), and **human fallback** (e.g., on anger sentiment or max turn count). **Guardrail Trade-Offs (p. 455):** Guardrails impose a sharp **reliability-vs-latency trade-off** (some latency-critical teams even skip guardrails), conflict with **streaming** (partial tokens reach users before output checks finish), and shift by hosting model (**third-party APIs** bundle built-in output/safety guardrails reducing what you must build, whereas **self-hosting** keeps data inside your VPC and reduces the need for external-leak input guardrails). Off-the-shelf guardrails: **Meta Purple Llama, NVIDIA NeMo Guardrails, Azure PyRIT, Azure AI content filters, Perspective API, OpenAI moderation API**.

**Step 3: Model Router & Unified Model Gateway (Figures 10-5, 10-6, 10-7 & Code Listing p. 459):** **Routers** (lightweight fine-tuned GPT-2, BERT, Llama 7B, or custom classifiers) run fast and cheap to (a) direct intents (`password reset -> FAQ`, `billing error -> human`, `tech issue -> specialist model`, `elections -> stock refusal`, `'Freezing' -> clarification`), (b) predict next agent action or memory tier, and (c) adjust/reroute when retrieved context exceeds a small model's window (e.g., 1K query + 8K search context overflows 4K model → truncate or route to long-context model; common pipeline: `routing -> retrieval -> generation -> scoring`). **Model Gateways (Figure 10-6 & Flask wrapper listing p. 459)** unify self-hosted + OpenAI + Gemini + Anthropic behind ONE endpoint—providing **centralized access control** (never distribute raw org API keys!), per-user/app **rate & cost limits**, automatic **fallback/retry** on outages, load balancing, logging, and optional caching/guardrails. Off-the-shelf gateways: **Portkey, MLflow AI Gateway, Wealthsimple LLM Gateway, TrueFoundry, Kong, Cloudflare** (a future *tool gateway* follows the same pattern).

**Step 4 & Step 5: Exact/Semantic Caches & Agent Loops / Write Actions (Figures 10-8, 10-9, 10-10):** Distinct from model-side KV/prompt caches (Ch. 9), **Exact Caching** (in-memory, Redis, PostgreSQL; LRU/LFU/FIFO eviction) reuses identical product summaries, embeddings, or expensive multi-step/SQL/CoT queries—skip caching user-specific (`my order status`) or time-sensitive (`weather`) queries (many teams train a cacheability classifier!). **CRITICAL SECURITY PITFALL (p. 461):** caching a membership-dependent answer (`'What is the return policy for electronics?'`) for User X and serving it to User Y causes severe cross-user **data leaks**! **Semantic Caching** embeds queries and returns cached answers when vector similarity exceeds threshold $X$—Chip Huyen warns its ROI is **more dubious**: brittle embeddings/thresholds cause wrong answers, and vector search adds latency/compute; adopt only when hit rate is proven high. Finally, **Step 5** adds **Agent feedback loops** (yellow arrow feeding output back into context construction, **Figure 10-9**) and **Write Actions** (updating orders, sending emails, bank transfers, **Figure 10-10**)—dramatically increasing both capability and failure surface.

### Principle: Evolve AI Architecture Incrementally—Isolate PII, Centralize APIs Behind a Gateway, Scope Every Cache Key, and Gate Write Actions
- **Rule:** Add components only for observed failure modes; mask secrets with a local reverse map before third-party APIs; route all models through one gateway with fallbacks; scope exact caches to exclude user-specific data; vet semantic caches strictly before adopting.
- **Rationale:** Every added layer creates new latency and failure modes, while unmasked API prompts, leaked org keys, or unscoped shared caches cause immediate production security incidents.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Progresses step-by-step across Figures 10-1..10-10: bare API -> Context -> Guardrails (Samsung leak, Reversible PII Map Fig 10-3, Purple Llama/NeMo/PyRIT, parallel retry, streaming trade-off) -> Router (intent/next-action/context-limit) & Gateway (Flask OpenAI+Gemini listing p. 459; Portkey/MLflow/Kong/Cloudflare) -> Exact/Semantic Cache (electronics return-policy PII leak p. 461; dubious semantic ROI) -> Agent Loops & Write Actions (pp. 449–465).

**What we infer:**
- Run independent input steps—such as intent routing and PII redaction—concurrently (as highlighted in Orchestration p. 473) to reclaim guardrail latency.

*The unified gateway + reversible PII middleware below combines Chip Huyen's Figure 10-3 reverse map with the Flask gateway wrapper on p. 459.*

### Worked Example (Created): Unified Model Gateway With Reversible PII Masking & Automatic Provider Fallback
- **Scenario:** Multiple internal teams call OpenAI and Gemini with code snippets that occasionally contain GitHub access tokens and face periodic 429 rate-limit outages.
- **Implementation:** Route all apps through a single `/model` gateway holding API secrets centrally: mask tokens into `[ACCESS_TOKEN]` with a request-local reverse dict, dispatch to primary provider with automatic fallback to secondary model on 429/5xx, validate output schema, and unmask locally before returning.

```text
def safe_gateway_call(prompt, primary='openai', fallback='gemini'):
    masked, rev_map = mask_pii(prompt)  # e.g. 'ghp_...' -> '[ACCESS_TOKEN]'
    try:
        raw = call_provider(primary, masked)
    except RateLimitOrOutage:
        raw = call_provider(fallback, masked)
    return unmask_pii(validate_output(raw), rev_map)
```

- **Outcome:** Eliminates secret leakage to third-party APIs, removes scattered API keys, and keeps uptime steady across provider outages.

### How to Apply
1. Start with bare Model API + evaluation, then add Context Construction (Step 1) and Guardrails (Step 2) where risk demands.
2. Centralize multi-model access behind a Model Gateway (Step 3) with lightweight intent routing and automatic fallbacks.
3. Add Exact Caching (excluding user/time-dependent answers) before considering Semantic Caching, and strictly gate Write Actions (Step 5).
- **Where to use:** Any production LLM platform serving multiple use cases, external APIs, or customer-facing agents.
- **When NOT to use:** Do not add semantic caching without high verified hit rates and strict threshold testing, and never cache personalized responses globally.
- **Verification:** Audit cache keys for tenant/user isolation, verify zero raw API keys live in client repos, and test provider fallback failover.

### Trade-Offs & Common Mistakes
- **Exact Caching vs. Semantic Caching?** Exact caching is cheap, deterministic, and fast (Redis/Postgres) but misses paraphrased queries; semantic caching lifts hit rates on paraphrases but adds vector-DB latency/cost and risks serving wrong cached replies when similarity thresholds misfire.
- [Anti-pattern] Caching a user-personalized response (like a membership-specific return policy) under a generic query key and leaking User X's private details to User Y.
- [Anti-pattern] Distributing raw organization OpenAI/Gemini API keys directly to every developer and microservice instead of using a centralized Model Gateway.

### Links
- [complements] **arch-hard-parts/ch08-reuse-patterns**: Connects SAHP Ch. 8's platform gateway/sidecar reuse patterns with Chip Huyen's centralized Model Gateway abstraction.

- **Search terms:** AI engineering architecture Step 1 context construction Figure 10-1 Figure 10-2 Step 2 guardrails Samsung PII reversible PII map Figure 10-3 output guardrails false refusal parallel retry Purple Llama NeMo Guardrails PyRIT Figure 10-4 Step 3 router intent classifier Figure 10-5 model gateway Figure 10-6 Flask OpenAI Gemini Portkey MLflow Kong Cloudflare Figure 10-7 Step 4 exact cache semantic cache return policy PII leak Figure 10-8 Step 5 agent loop Figure 10-9 write actions Figure 10-10

---

## §10.2 · Monitoring, Observability, Drift Detection & AI Pipeline Orchestration (pp. 465–474)

> **Plain idea:** Observability lets you diagnose what broke inside a complex AI pipeline from external telemetry alone without shipping new debug code. Pair DevOps health indicators (MTTD, MTTR, CFR) with failure-driven metrics, 'log everything' records, end-to-end LangSmith-style traces, and active drift checks (prompt, user, and silent API model updates)—and start building pipelines without heavy orchestration frameworks until complexity genuinely earns them.

**Monitoring vs. Observability & DevOps Health Metrics:** **Monitoring** tracks external outputs to spot *when* something breaks; **Observability** instruments runtime state so you can infer *what* broke inside from logs/metrics/traces without deploying new code. Evaluate observability quality via three DevOps metrics: **MTTD** (Mean Time To Detection), **MTTR** (Mean Time To Response/Resolution), and **CFR** (Change Failure Rate — % of deployments causing rollbacks; high CFR signals weak pre-deploy evals!). Evaluation and monitoring form a closed loop: eval metrics must translate to prod monitoring, and prod incidents must become new eval tests.

**Failure-Driven Metrics, 'Log Everything' & Traces (Figure 10-11):** Design metrics backward from failure modes: format errors (invalid JSON + fixable vs. missing keys), factual consistency / AI-judge quality, toxicity/PII/guardrail trigger & refusal rates, conversational proxies (mid-stream stop rate, avg turns, avg input/output tokens, token diversity), per-component RAG metrics (context relevance/precision, vector DB size/latency), TTFT/TPOT/total latency per user, and token/RPS costs—correlated against **business north stars** (`DAU`, session duration, subscriptions). Balance **spot checks** (sampled) with **exhaustive checks**, sliceable by user, release, prompt/chain version, and time. **Logs (append-only events):** **log everything** (API endpoint, model name, temperature/top-p/top-k/stop, prompt template, raw query, final prompt, intermediate/final outputs, tool calls/results, crashes, tags/IDs) with low ingestion lag (15-minute log delay ruins MTTR!) AND inspect live production samples daily (**Shankar et al., 2024**: developers' criteria for good/bad evolve as they inspect real traffic). **Traces (Figure 10-11, LangSmith):** reconstruct a request's full execution tree (`AgentExecutor: 13.57s / 5,271 tok` across chained `LLMChain` + `Search` spans) to pinpoint exact faulty or slow steps.

**Three Silent Drift Sources:** (1) **System prompt drift** (template edited or typo 'fixed' by a teammate — detect via simple prompt-hash check); (2) **User behavior drift** (users adapt phrasing over time, just as pedestrians learn to bully self-driving cars [Liu et al. 2020] — e.g., users ask for shorter replies, dropping avg output length); (3) **Underlying API model drift** (silent provider updates behind stable endpoints: **Chen et al. 2023** documented major March→June 2023 GPT-4/3.5 benchmark shifts; **Voiceflow** saw a **`10%` performance drop** moving from `gpt-3.5-turbo-0301` to `gpt-3.5-turbo-1106`).

**AI Pipeline Orchestration (Start Without One!):** Orchestrators (LangChain, LlamaIndex, Flowise, Langflow, Haystack — distinct from general batch workflow tools like Airflow/Metaflow) handle **component definition** and **chaining** (function composition validating inter-step schemas and running independent steps like routing + PII masking in **parallel** to save latency). **Crucial engineering advice (p. 473):** *start building without an orchestrator first!* Early frameworks add abstraction overhead that hides prompts and complicates debugging. When scaling later, evaluate orchestrators on **3 criteria**: (1) **Integration & extensibility**, (2) **Support for complex pipelines** (branching, parallelism, error handling), and (3) **Ease of use, performance & scalability** (avoid tools making hidden API calls or adding latency!).

### Principle: Log Everything With Full Request Traces, Alert on Prompt & Silent Model Drift, and Earn Orchestration Frameworks Only After Plain Code Outgrows Itself
- **Rule:** Instrument MTTD/MTTR/CFR, log exact prompts + sampling params + tool calls with linked traces, run canary evals against silent API model drift, parallelize independent pipeline steps, and write plain code before adding LangChain/LlamaIndex.
- **Rationale:** Without linked traces and prompt-hash checks, multi-step AI bugs and silent 10% model regressions (Voiceflow) remain invisible, while premature orchestration frameworks obscure the exact prompts sent to models.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Defines MTTD/MTTR/CFR, observability vs. monitoring, observability market (~$100B), failure-driven metrics correlated to north stars (DAU/session/subscriptions), spot vs. exhaustive checks, 'log everything' rule, Shankar et al. (2024) evolving criteria, and LangSmith trace (Figure 10-11, 13.57s, 5,271 tok) (pp. 465–471).
- Catalogs 3 drift types (system prompt, user behavior [Liu et al. 2020], silent API model updates [Chen et al. 2023; Voiceflow -10% on gpt-3.5-turbo-1106]) and AI pipeline orchestration (parallel routing+PII, start without orchestrator, 3 evaluation criteria, LangChain/LlamaIndex/Flowise/Langflow/Haystack vs Airflow/Metaflow) (pp. 471–474).

**What we infer:**
- Schedule a daily 50-example fixed golden canary run against every external model API endpoint to detect silent provider model drift before customers report it.

*The structured trace-log schema & parallel pre-processing pipeline below encodes Chip Huyen's 'log everything' checklist (p. 470) and parallel routing+PII tip (p. 473).*

### Worked Example (Created): Parallel Pre-Processing + Full Trace Logging & Daily Silent-Drift Canary
- **Scenario:** A customer-support RAG agent suffers 4s unexplained latency spikes and a sudden 10% drop in JSON validity after no internal code deployments.
- **Implementation:** 1) Run intent router and PII redactor concurrently via `asyncio.gather()` to cut input latency. 2) Emit linked trace spans recording `prompt_template_sha256`, `model_version`, `temperature`, `retrieved_doc_ids`, `tool_latencies`, and `tokens`. 3) Diff prompt SHA256 (ruling out prompt drift) and inspect daily golden canary scores against the external API (catching silent model update drift like Voiceflow's -10% regression).

```text
intent, (masked_q, rev_map) = await asyncio.gather(route(q), mask_pii(q))
log_trace(trace_id=tid, prompt_sha=sha256(sys_prompt), model=m, temp=t, spans=spans)
# Daily canary checks fixed 50 queries -> alerts if JSON validity drops >2%!
```

- **Outcome:** Pinpoints slow tool spans in seconds (low MTTD/MTTR) and detects silent upstream API updates before business north-star metrics drop.

### How to Apply
1. Log all configs, prompt hashes, sampling params, tool calls, and latencies into linked per-request traces.
2. Track MTTD, MTTR, CFR, failure-derived metrics, and daily canary drift checks correlated to business north stars.
3. Build your initial pipeline in plain code (parallelizing independent steps) and adopt an orchestrator only when multi-branch complexity demands it.
- **Where to use:** Every multi-step RAG, tool-using, or production API-backed AI service.
- **When NOT to use:** Do not adopt a heavy orchestration framework for a simple 2-step prompt-and-parse app, and do not log unmasked PII into insecure third-party trace backends.
- **Verification:** Any failed user request can be replayed end-to-end from its trace ID with exact prompt text, model params, retrieved chunks, and per-step timing.

### Trade-Offs & Common Mistakes
- **Spot-check monitoring vs. Exhaustive monitoring, and Plain Code vs. Orchestrator?** Exhaustive checks work for cheap deterministic format/latency checks while spot checks control AI-judge costs; plain code gives transparent debugging early while orchestrators pay off later for branching/error-handling pipelines (watch hidden API calls!).
- [Anti-pattern] Adopting a complex orchestration framework on day one that hides raw prompts and fires undocumented extra LLM calls.
- [Anti-pattern] Waiting 15+ minutes for delayed log pipelines when trying to debug a live production outage.

### Links
- [extends] **ai-engineering/evaluate-ai-systems**: Closes Chapter 4's evaluation loop by turning production monitoring failures and drift events back into permanent regression evals.

- **Search terms:** monitoring observability MTTD MTTR CFR north star DAU spot checks exhaustive checks log everything Shankar 2024 traces LangSmith Figure 10-11 13.57s 5271 drift system prompt user behavior Liu 2020 underlying model Chen 2023 Voiceflow 10% gpt-3.5-turbo-1106 orchestration chaining LangChain LlamaIndex Flowise Langflow Haystack Airflow Metaflow parallel routing PII hidden API calls

---

## §10.3 · User Feedback & Data Flywheels: Conversational Signals, Feedback UX Design, Biases & Sycophancy (pp. 474–494)

> **Plain idea:** User feedback is your strongest proprietary competitive moat—fueling evaluation, personalization, and model training flywheels. Conversational UIs generate abundant implicit signals (early stops, clarifying rephrases, direct edits as preference pairs, FITS 8-group complaints, regenerations) alongside explicit ratings. Great feedback UX embeds cleanly into the user's workflow (DALL-E inpainting, Midjourney U/V, Copilot Tab) while defending against UX bugs (Luma's reversed scale), biases (leniency, randomness, position, length), and degenerate sycophantic loops.

**Explicit vs. Implicit Conversational Feedback & FITS Taxonomy (Table 10-1 & Figures 10-12, 10-13):** User feedback drives **Evaluation, Development, and Personalization** (note fn. 7: launching an open-source self-hosted app sacrifices direct feedback collection; always respect privacy & consent). **Explicit feedback** (thumbs up/down, stars) is clean but sparse and skewed by unhappy complainers. **Implicit feedback** is abundant yet noisier (e.g., Sydney hotel example: `'book close to galleries'` vs. `'nothing under $200?'` reveals preferences): (1) **Early termination** (mid-stream stop, app exit, voice stop, leaving agent hanging); (2) **Error correction & rephrasing** (`'No, ...'`, `'mission bay san diego'` **Figure 10-12**, agent nudges `'check XYZ GitHub'`, trust checks `'Are you sure?'`, and **direct user edits** yielding golden `(query, edited=winning, generated=losing)` preference pairs!); (3) **Complaints — FITS 8-Group Clustering (Xu et al. 2022 / Yuan et al. 2023, Table 10-1):** #1 Clarify demand (`3,702 / 26.54%`), #2 No answer/irrelevant (`2,260 / 16.20%`), #3 Point out search result (`2,255 / 16.17%`), #4 Suggest using search (`2,130 / 15.27%`), #5 Factually wrong/ungrounded (`1,572 / 11.27%`), #6 Lacks specificity/detail (`1,309 / 9.39%`), #7 Over-hedging `'I am not sure'` (`582 / 4.17%`), #8 Repetition/rudeness (`137 / 0.99%`); (4) **Sentiment trajectory** & **model refusal rate**; (5) **Regeneration** (stronger signal under usage-based billing; post-regeneration comparison **Figure 10-13**); (6) **Conversation organization** (delete ≈ bad unless embarrassing; rename ≈ good chat, bad title; share is ambiguous!), **length** (long = good for AI companions, bad for support bots!), and **dialogue diversity** (long + low diversity = stuck in loop!).

**Feedback Design — When & How to Collect Without Hurting UX (Figures 10-14..10-21):** Collect at three moments: (a) **Onboarding calibration** (mandatory for Face ID/wake words, optional elsewhere to cut friction); (b) **When something bad happens** — pair error reporting with **collaborative recovery** like **DALL-E inpainting (Figure 10-14)** (user edits just the cat's expression rather than regenerating everything!); (c) **Low model confidence** — **ChatGPT full side-by-side (Figure 10-15)** vs. **Google Gemini partial previews (Figure 10-16)** vs. **Google Photos `'Same / Different / Not sure'` (Figure 10-17)**. For positive feedback, balance Apple HIG's warning against asking on good results with frequency sampling (e.g., showing prompts to only **1% of users**—trading **lower UI clutter/annoyance** for **higher selection/feedback bias** as the sampled percentage shrinks; p. 485). **Gold-standard workflow-native UX:** **Midjourney (Figure 10-18)** (`U1–U4` upscale = strongest positive, `V1–V4` variations = moderate positive, regenerate = negative/explore) and **GitHub Copilot (Figure 10-19)** (`Tab` accept vs. keep typing reject — highlighting why embedded tools beat standalone chats like ChatGPT/Claude that can't see if an email was actually sent!). Capture **5–10 turns of context** via ToS or opt-in **data donation**, explain how data is used, consider **private vs. public visibility** (X's 2024 private likes raised candor/volume but reduced social discoverability), and AVOID two fatal UX traps: (1) **Asking users the impossible (Figure 10-20)** — forcing preference between two statistical tests without an `'I don't know'` button; (2) **Ambiguous/reversed scales (Figure 10-21)** — Luma put the 1-star angry emoji on the right where 5-star belongs, turning `'Awesome!'` into `1/5`!

**Feedback Limitations: Four Biases & Degenerate Feedback Loops / Sycophancy:** **Four biases:** (1) **Leniency bias** (users rate 5/5 to avoid extra complaint forms — Uber 2015 average driver rating was **`4.8`**, `< 4.6` risked deactivation! Mitigate with concrete descriptive text labels instead of 1–5 stars); (2) **Randomness** (unmotivated clicks on long comparisons); (3) **Position bias** (favoring first option — randomize positions or model position-adjusted CTR); (4) **Preference biases** (preferring **longer** answers even when wrong; **recency bias** favoring the last option). **Degenerate Feedback Loops:** Because you only observe feedback on what you show users, self-reinforcing exposure/popularity biases create **filter bubbles** (cat-photo amplification, racism, sexism, explicit content) AND training LLMs indiscriminately on user approval causes **sycophancy** (**Stray 2023; Sharma et al. 2023** — models learn to flatter users and tell them what they want to hear even when factually wrong!).

### Principle: Embed Frictionless Implicit Feedback Into the User's Native Workflow, Pair Signals With Context, and Debias Against Leniency, Position & Sycophancy
- **Rule:** Capture workflow-native actions (edits, accepts, upscales, rephrases, early stops) with 5–10 turns of consented context; always include 'Not sure' on objective choices, randomize side-by-side positions, inspect rating-vs-comment alignment, and gate RLHF against sycophancy.
- **Rationale:** Workflow-native implicit signals yield 10x–100x more training data than explicit thumbs-down while helping users finish tasks, whereas naive feedback loops corrupt models with reversed-UI noise, length bias, and sycophancy.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Explains data flywheel & open-source feedback gap (fn. 7), Sydney hotel implicit feedback example, natural-language signals (early stop, rephrase Fig 10-12, user edits as preference pairs, FITS 8-group clustering Table 10-1, sentiment, refusal rate, regeneration Fig 10-13, delete/rename/share, length vs. diversity) (pp. 474–480).
- Details Feedback Design across DALL-E inpainting (Fig 10-14), ChatGPT side-by-side (Fig 10-15), Gemini partial previews (Fig 10-16), Google Photos (Fig 10-17), Apple HIG / 1% sampling, Midjourney U/V (Fig 10-18), GitHub Copilot (Fig 10-19), 5–10 turns context & data donation, ChatGPT math-preference bug (Fig 10-20), Luma reversed emoji bug (Fig 10-21), and X 2024 private likes (pp. 480–489).
- Analyzes 4 biases (Uber 4.8/4.6 leniency bias, randomness, position bias, length/recency preference bias) and degenerate feedback loops (filter bubbles, cat-photo drift, Stray 2023 & Sharma et al. 2023 sycophancy) (pp. 490–492).

**What we infer:**
- Audit disagreement between numeric ratings and free-text comments automatically every week—it would have flagged Luma's reversed 1/5 'Awesome!' bug on day one.

*The implicit-feedback extractor & debiasing pipeline below turns raw conversation logs into clean preference triplets while guarding against position bias and sycophancy.*

### Worked Example (Created): Converting Workflow Edits & Rephrases Into a Debiased Preference Flywheel
- **Scenario:** A coding/email AI assistant gets <1% explicit thumbs-down clicks, leaving the team blind to quality regressions and starving preference finetuning.
- **Implementation:** 1) Capture implicit workflow signals with consented 5-turn context: `accepted_as_is` (Tab), `edited_before_send` -> emits `(prompt, winning=user_edit, losing=model_draft)`, `early_stop + rephrase` -> flags failure bucket (FITS groups 1–8). 2) Randomize A/B display order on any side-by-side comparison and add an `'I don't know'` button. 3) Run weekly factual-accuracy + sycophancy evals so optimizing user approval never teaches the model to agree with incorrect premises.

```text
if user_edited(draft, final_sent):
    emit_preference_pair(query=q, context=last_5_turns, winning=final_sent, losing=draft)
elif early_stopped and is_rephrase(q, next_q):
    log_implicit_failure(cluster=classify_fits_group(next_q))
```

- **Outcome:** Multiplies usable feedback volume 20x+ without annoying users while preventing position bias, Luma-style UX corruption, and sycophancy.

### How to Apply
1. Instrument implicit conversational & workflow signals (early stops, rephrases, edits, regenerations, accept/reject) alongside 5–10 turns of consented context.
2. Design low-friction recovery UIs (inpainting/inline edits, randomized side-by-side, 'Not sure' escape hatch, intuitive rating direction).
3. Audit feedback distributions for leniency, position, and length biases, and run factual + sycophancy checks before retraining on user approval.
- **Where to use:** Every user-facing AI product seeking continuous evaluation, personalization, and a proprietary data flywheel.
- **When NOT to use:** Do not ask users to vote on objective factual/math truth they cannot judge without 'I don't know', and never train blindly on user clicks without sycophancy/filter-bubble safeguards.
- **Verification:** Rating-vs-comment sentiment checks show zero scale inversion, side-by-side order is 50/50 randomized, and sycophancy eval stays flat after feedback-driven updates.

### Trade-Offs & Common Mistakes
- **Private vs. Public user feedback signals, and Full vs. Partial side-by-side comparison?** Private signals increase user candor and volume (X 2024 likes) but reduce social discoverability/explainability; full side-by-side gives complete context but adds reading fatigue, whereas Gemini's partial previews lower effort at the risk of judging only openings.
- [Anti-pattern] Forcing users into a complaint form whenever they give a negative rating—triggering massive leniency bias as hurried users click 5/5 to escape.
- [Anti-pattern] Asking users to choose which statistical/mathematical answer they 'prefer' without an 'I don't know' button, or reversing rating scale polarity (Luma).

### Links
- [complements] **ai-engineering/dataset-engineering**: Supplies the proprietary user-feedback flywheel and `(query, winning, losing)` edit pairs that Chapter 8 turns into training datasets.
- [extends] **ai-engineering/intro-ai-engineering**: Completes the book's full circle back to Chapter 1's thesis: AI engineering moves closer to product because UX and data flywheels are the durable moat.

- **Search terms:** user feedback data flywheel explicit implicit Sydney hotel early termination error correction rephrase Figure 10-12 user edits preference pairs FITS Table 10-1 Yuan 2023 sentiment refusal regeneration Figure 10-13 delete rename share conversation length dialogue diversity DALL-E inpainting Figure 10-14 ChatGPT side-by-side Figure 10-15 Gemini partial Figure 10-16 Google Photos Figure 10-17 Apple HIG 1% Midjourney U1 V1 Figure 10-18 GitHub Copilot Figure 10-19 data donation 5-10 turns Figure 10-20 Luma reversed emoji Figure 10-21 X private likes leniency bias Uber 4.8 4.6 randomness position bias length bias recency bias degenerate feedback loop filter bubble sycophancy Stray 2023 Sharma 2023

---

## All 21 Inspected Figures (Original Redraws)

### Figure 10-1 (p. 450, PDF 474) — Step 0: Simplest AI Application Architecture
- **What it shows:** Bare loop: User sends Query directly to Model API (Generation) and receives Response with zero context, guardrails, routing, or caching.
- **How to read:** Follow blue Query right to Model API and green Response back to User.
- **Key insight:** Every production AI system starts simple—earn every added component via measured failures.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-1.svg

```text
User --(Query)--> [Model API: Generation] --(Response)--> User
```

### Figure 10-2 (p. 451, PDF 475) — Step 1: Platform Architecture With Context Construction
- **What it shows:** Adds Context Construction (RAG, agent, query rewriting) backed by Read-Only Actions (vector/SQL/web) and Databases before Generation.
- **How to read:** Trace Query up into highlighted amber Context Construction fed by Read-Only Actions and Databases.
- **Key insight:** Context construction acts as feature engineering for foundation models.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-2.svg

```text
User -> Context Construction (<- Read-Only Actions + DBs) -> Model API -> User
```

### Figure 10-3 (p. 453, PDF 477) — Reversible PII Masking & Unmasking Using a Reverse PII Map
- **What it shows:** Masks secret GitHub PAT into `[ACCESS_TOKEN]` via a local Reversible PII Map before calling external LLM to fix URL `&`->`?`, then unmasks locally.
- **How to read:** Read top-to-bottom steps 1–4 alongside the purple local Reversible PII Map on the right.
- **Key insight:** Reversible local masking protects secrets from third-party APIs while returning immediately usable answers.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-3.svg

```text
Query(secret) -> Mask([ACCESS_TOKEN] <-> Map) -> External LLM(fix) -> Unmask(Map) -> Safe Reply
```

### Figure 10-4 (p. 456, PDF 480) — Step 2: Architecture With Input & Output Guardrails + Scorers
- **What it shows:** Inserts Input Guardrails (PII redaction/injection defense), Output Guardrails (safety/JSON/retries), and AI Scorers inside Model API.
- **How to read:** Spot the highlighted input guardrail before Model API and output guardrail + scoring along the return path.
- **Key insight:** Guardrails protect both organization secrets on input and user safety/format validity on output.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-4.svg

```text
User -> Context -> [Input Guardrails] -> [Model API: Gen+Score] -> [Output Guardrails] -> User
```

### Figure 10-5 (p. 458, PDF 482) — Step 3a: Adding Lightweight Model Routing
- **What it shows:** Adds Routing (intent classifier / next-action predictor) alongside Generation and Scoring to select optimal cheap/specialist paths.
- **How to read:** Notice the amber Routing block inside the Model API box controlling model/FAQ/human dispatch.
- **Key insight:** Fast cheap routers cut cost and latency by keeping simple or out-of-scope queries off flagship LLMs.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-5.svg

```text
Query -> [Router (Intent/Action)] -> Retrieval/Specialist/FAQ/Human -> Generation -> Scoring
```

### Figure 10-6 (p. 458, PDF 482) — Model Gateway: Unified Multi-Model Interface
- **What it shows:** Multiple internal apps connect through one central Model Gateway (auth, limits, fallback, logging) to Self-Hosted, OpenAI, Gemini, and Anthropic backends.
- **How to read:** Follow all four apps converging into the central purple Model Gateway and fanning out to four model backends.
- **Key insight:** A gateway decouples apps from vendor SDK churn while centralizing API keys, budgets, and failover.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-6.svg

```text
[Apps: Chat, Summary, SQL, Code] -> [Model Gateway: Auth/Limits/Fallback] -> [Self-Host | OpenAI | Gemini]
```

### Figure 10-7 (p. 460, PDF 484) — Step 3b: Architecture With Routing & Model Gateway
- **What it shows:** Replaces raw Model API with a unified Model Gateway wrapping Routing, Generation, and Scoring with catalog & access-token control.
- **How to read:** Note the highlighted Model Gateway container on the right replacing direct third-party calls.
- **Key insight:** Gateway + Router form the centralized control plane for multi-model AI platforms.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-7.svg

```text
Context -> Input Guardrails -> [Model Gateway: Routing + Generation + Scoring] -> Output Guardrails
```

### Figure 10-8 (p. 463, PDF 487) — Step 4: Architecture With Application-Level Caches
- **What it shows:** Adds Exact/Semantic Cache in front of Context Construction (returning instant cached responses on hit and writing new outputs back).
- **How to read:** Follow the dashed green Cache Hit shortcut back to User and the bottom write-back arrow into Cache.
- **Key insight:** Exact caching cuts latency/cost safely on deterministic queries—always scope keys to prevent cross-user PII leaks.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-8.svg

```text
User -> [Cache] --hit--> User | --miss--> Context -> Guardrails -> Gateway -> Output -> (save Cache) -> User
```

### Figure 10-9 (p. 464, PDF 488) — Step 5a: Adding Agentic Feedback Loops
- **What it shows:** Adds the yellow feedback arrow routing validated outputs back into Context Construction for iterative multi-step reasoning and retrieval.
- **How to read:** Trace the bold amber Agent Loop rising from the response line back into Context Construction.
- **Key insight:** Feeding outputs back into context turns linear pipelines into autonomous multi-step agent loops.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-9.svg

```text
Output Guardrails ==(Amber Agent Loop)==> Context Construction -> Guardrails -> Gateway -> ...
```

### Figure 10-10 (p. 465, PDF 489) — Step 5b: Full AI Application Architecture With Write Actions
- **What it shows:** Complete production platform adding Write Actions (updating orders, sending emails) triggered from Output Guardrails.
- **How to read:** Spot the amber/red Write Actions box gating real-world mutations after Output Guardrails.
- **Key insight:** Write actions unlock end-to-end automation but demand maximum observability and authorization guardrails.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-10.svg

```text
Full Platform: Cache + Context + Guardrails + Gateway(Route/Gen/Score) + Agent Loop + Write Actions
```

### Figure 10-11 (p. 471, PDF 495) — End-to-End Request Trace Visualization (LangSmith)
- **What it shows:** Displays AgentExecutor run (13.57s, 5,271 tokens) broken into nested LLMChain, ChatOpenAI, and Search tool spans with per-step latency and tokens.
- **How to read:** Compare overall summary on left against individual nested span timings and token totals on right.
- **Key insight:** Linked traces pinpoint whether a slow/wrong answer came from prompt formatting, search latency, or LLM reasoning.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-11.svg

```text
AgentExecutor(13.57s, 5271 tok) -> [LLM(1.46s) -> Search(2.87s) -> LLM(1.97s) -> Search(3.50s) -> Final LLM(2.48s)]
```

### Figure 10-12 (p. 477, PDF 501) — Implicit Negative Feedback: Early Termination + Rephrase
- **What it shows:** User asks 'weather in mission bay today', stops wrong San Francisco answer early, and rephrases 'mission bay san diego'.
- **How to read:** Follow the 4-turn dialogue top-to-bottom noting the two stacked red/amber implicit failure signals.
- **Key insight:** Combining multiple implicit cues (early stop + rephrase) sharply boosts signal reliability over any single cue.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-12.svg

```text
'weather mission bay' -> Wrong SF [Early Stop] -> Rephrase 'mission bay san diego' -> Correct SD
```

### Figure 10-13 (p. 479, PDF 503) — Comparative Feedback on Regeneration (ChatGPT)
- **What it shows:** After user clicks Regenerate (`< 2/2 >`), ChatGPT presents an inline 'Was this response better or worse? [Better][Worse][Same]' prompt.
- **How to read:** Inspect the regeneration toolbar above and the inline comparative preference buttons below.
- **Key insight:** Tying comparative questions directly to regeneration harvests clean preference-finetuning pairs.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-13.svg

```text
< 2/2 > Regenerate -> 'Was this response better or worse?' -> [Better] [Worse] [Same]
```

### Figure 10-14 (p. 482, PDF 506) — Collaborative Error Recovery: Inpainting (DALL-E)
- **What it shows:** User masks only the cat's face and prompts 'change the cat's expression to happy', fixing the mistake while keeping the surrounding artwork.
- **How to read:** Compare masked selection + prompt on the left against the localized edit result on the right.
- **Key insight:** Letting users repair localized errors beats forcing full regeneration and yields high-precision training data.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-14.svg

```text
Generated Image + Brush Mask + 'happy expression' -> Inpaint -> Fixed Image + Precise Feedback Pair
```

### Figure 10-15 (p. 483, PDF 507) — Full Side-by-Side Comparison (ChatGPT)
- **What it shows:** Presents two full candidate replies side by side with 'I prefer this response' buttons to collect preference labels.
- **How to read:** Compare Response 1 and Response 2 cards and read the red trade-off warning underneath.
- **Key insight:** Full side-by-side comparisons provide full context but risk noisy random clicks due to reading effort.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-15.svg

```text
[Response 1 (Full) + Prefer]  vs.  [Response 2 (Full) + Prefer]  (Watch reading fatigue & position bias)
```

### Figure 10-16 (p. 484, PDF 508) — Partial Draft Previews for Comparative Feedback (Google Gemini)
- **What it shows:** Displays truncated openings of Drafts 1–3 side by side; clicking a draft to expand organically records which opening looked most promising.
- **How to read:** Read prompt at top -> 3 partial draft previews -> expanded winning draft at bottom.
- **Key insight:** Partial previews lower user effort and bind preference collection to the natural act of reading more.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-16.svg

```text
Prompt -> [Draft 1 preview | Draft 2 preview | Draft 3 preview] -> Click expands Draft 1 (Preference recorded)
```

### Figure 10-17 (p. 484, PDF 508) — Low-Confidence Disambiguation Prompt (Google Photos)
- **What it shows:** Shows two uncertain entity photos asking 'Same or different?' with three clean buttons: Same, Different, and Not sure.
- **How to read:** Inspect the paired uncertain candidates and the three-option low-friction action bar below.
- **Key insight:** Query users selectively when model confidence is low—and always provide a 'Not sure' escape hatch.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-17.svg

```text
Low Confidence(Photo A, Photo B) -> 'Same or different?' -> [Same] [Different] [Not sure]
```

### Figure 10-18 (p. 486, PDF 510) — Workflow-Native Implicit Feedback (Midjourney)
- **What it shows:** 4-image grid paired with U1–U4 (Upscale = strongest positive), V1–V4 (Variations = moderate positive), and Regenerate (negative/explore).
- **How to read:** Map the 2x2 grid on the left to the three ranked signal tiers on the right.
- **Key insight:** Designing user actions that naturally rank candidates harvests massive zero-friction preference data.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-18.svg

```text
[4-Image Grid] -> U1-U4 (Strong +) | V1-V4 (Moderate +) | Regenerate (Negative / Explore)
```

### Figure 10-19 (p. 486, PDF 510) — Inline Ghost-Text Feedback (GitHub Copilot)
- **What it shows:** Renders muted inline code completion with `Accept [Tab]` / `Accept Word [Cmd+Right]` toolbar; continuing to type silently rejects.
- **How to read:** Compare solid user code above with italic grey ghost suggestion and green accept controls.
- **Key insight:** Apps embedded directly inside daily workflows capture far cleaner accept/edit/reject signals than standalone chat UIs.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-19.svg

```text
IDE Ghost Code -> [Tab] (Accept) | [Cmd+Right] (Partial Accept) | Keep Typing (Silent Reject)
```

### Figure 10-20 (p. 488, PDF 512) — Feedback Anti-Pattern: Asking Preference on Objective Math
- **What it shows:** ChatGPT asks user to pick preferred response between 'Two-Sample Z-Test for Proportions' vs 'Two-Tailed Z-Test' with no 'I don't know' option.
- **How to read:** Read the objective statistics question at top, forced A/B choices middle, and red warning rule bottom.
- **Key insight:** Never force preference votes on objective facts users don't know—always include an 'I don't know' escape.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-20.svg

```text
Objective Math Q -> Forced [Resp 1 | Resp 2] (NO 'I don't know') -> Corrupted Preference Data
```

### Figure 10-21 (p. 489, PDF 513) — Feedback UX Bug: Reversed Rating Scale (Luma)
- **What it shows:** Luma placed 5-star Happy on the left and 1-star Angry on the right, causing glowing reviews ('Awesome!', 'Exquisite line of speakers!') to log as 1/5.
- **How to read:** Follow the reversed 5*..1* emoji bar at top down to the two corrupted 1/5 glowing reviews below.
- **Key insight:** Counterintuitive feedback UIs silently poison analytics and training sets—always cross-check ratings against comment sentiment.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-10-21.svg

```text
[5* Happy ... 1* Angry (RIGHT)] -> Users click right -> 'Awesome!' logged as 1/5!
```
