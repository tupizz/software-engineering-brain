# Reference Chapters for `foundation-model-selection-sampling`

## Ch. 2: Understanding Foundation Models

- **Book:** AI Engineering: Building Applications with Foundation Models (AIE)
- **Part:** I · Foundations & Evaluation
- **Pages:** pp. 49–112 (PDF pp. 73–136)
- **Focus:** Model Internals & Sampling
- **URL:** https://software-engineering-brain.vercel.app/books/ai-engineering#understanding-foundation-models

> **Core idea:** Downstream application behavior is governed by four foundational design pillars—training data coverage, model architecture and scaling laws, post-training alignment (SFT and RLHF/DPO), and token sampling—and mastering sampling, test-time compute, and constrained decoding is often the cheapest high-leverage way to tame inconsistency and hallucinations.

### Section-by-Section Map

- **2.1 · Training Data (Multilingual & Domain-Specific):** Explains why models only excel on languages and domains represented in their training recipes. Common Crawl is ~45.88% English (Portuguese ~1.15%), leaving low-resource languages with worse accuracy, weaker safety filters, and up to 10× higher token counts (e.g., Burmese median 72 tokens vs. English 7 on MASSIVE)—multiplying both latency and API cost. Specialized domains like biomedicine (AlphaFold, Med-PaLM 2) require curated non-web datasets.
  - Non-English languages suffer a triple tax: lower benchmark accuracy, uneven safety alignment, and inflated tokenization that raises both latency and token billing.
  - High-quality curated data can beat massive noisy web scrapes (e.g., Phi-style 1.3B coding models trained on 7B high-quality tokens outperforming much larger models).
  - Check domain representation before adopting a general model for specialized modalities (X-rays, proteins, legal/CAD artifacts).
- **2.2 · Modeling: Transformer Architecture, Alternatives & Scaling Laws:** Contrasts seq2seq RNN bottlenecks against the Transformer's parallelizable multi-head attention (Q, K, V matrices) and MLP blocks, distinguishing parallel Prefill from sequential Decode. Surveys emerging alternatives for long contexts (RWKV, State Space Models like S4/Mamba with linear sequence scaling, hybrid Jamba) and explains model scale via parameters (including sparse MoE like Mixtral 8x7B: 46.7B total, 12.9B active), training tokens, FLOPs, Chinchilla compute-optimal scaling (~20 tokens per parameter), inference-optimal over-training (Llama 3's 15T tokens), and physical scaling bottlenecks (exhausting public internet text + data-center electricity).
  - Three numbers define model scale: parameters (capacity), training tokens (what it learned), and FLOPs (training compute cost; distinct from hardware peak FLOP/s).
  - Chinchilla computes training-optimal ratios (~20 tokens/param), but production models like Llama intentionally over-train smaller models to minimize inference cost.
  - Sparse Mixture-of-Experts (MoE) decouples total memory footprint (all experts) from per-token compute (active experts only).
- **2.3 · Post-Training: SFT and Preference Finetuning (RLHF & DPO):** Explains why pre-training optimizes token-level text completion rather than helpful, safe conversation ('Shoggoth with a smiley face'). Details the two post-training phases (~2% of compute in InstructGPT): Supervised Finetuning (SFT) using high-quality (prompt, response) demonstration pairs, and Preference Finetuning using comparison data (prompt, winning, losing) via either RLHF (train a pairwise reward model + optimize with PPO) or simpler DPO (used in Llama 3). Notes that reward models alone can also drive Best-of-N reranking without RL.
  - Pre-training acquires knowledge at the token level; post-training unlocks conversational, instruction-following, and safety behaviors at the response level.
  - Pairwise human comparison is cheaper and more reliable than pointwise scoring ($3.50 vs. $25 per sample in Llama 2), though human preferences still diverge (~73% inter-labeler agreement in InstructGPT).
  - DPO simplifies alignment by removing the separate reward model and PPO loop, while RLHF retains more flexibility for complex reward shaping.
- **2.4 · Sampling, Test-Time Compute, Structured Outputs & Probabilistic Behavior:** Demystifies logits, softmax, logprobs, and sampling controls (temperature, top-k, top-p/nucleus, min-p, stopping conditions). Explains how test-time compute (Best-of-N, beam search, self-consistency/majority voting, verifier scoring yielding up to 30× effective parameter gains) trades inference cost for higher accuracy. Compares five layers for enforcing structured outputs (prompting, defensive post-processing, test-time retries, grammar-constrained logit masking, finetuning/classifier head) and analyzes the two root hypotheses of hallucinations (self-delusion/snowballing vs. mismatched internal knowledge during SFT).
  - Temperature divides logits before softmax (T→0 approximates argmax for consistency; T≈0.7 balances creativity); top-p dynamically adapts candidate set size to context entropy.
  - Even with T=0 and a fixed seed, floating-point hardware nondeterminism across GPU clusters can still produce slight output variations.
  - Two complementary causes of hallucination: self-delusion (the model treats its own wrong generated tokens as ground-truth context and snowballs) and SFT knowledge mismatch (training labelers write facts the base model doesn't know).

### Theoretical Foundation

Understanding what happens inside a foundation model turns mysterious production failures into diagnosable engineering problems. Because transformer attention computes dot products between the current query vector (Q) and every prior token's key (K) and value (V) vectors, input prompt tokens can be processed in parallel (Prefill), whereas output tokens must be generated one by one sequentially (Decode), accumulating a growing KV cache that drives long-context memory costs.

Post-training does not primarily inject vast new factual knowledge; rather, it reshapes the base model's output distribution so it responds conversationally and aligns with human expectations. Yet alignment introduces subtle tensions: InstructGPT's RLHF stage improved overall human preference while initially worsening hallucination metrics compared to SFT alone, and preference datasets exhibit only ~73% inter-annotator agreement because 'human preference' is inherently pluralistic.

At inference time, every generated token is sampled from a probability distribution over the vocabulary (often 32K–128K+ tokens). Anything with non-zero probability can eventually be sampled at scale. Consequently, inconsistency and hallucination are structural properties of autoregressive sampling rather than temporary bugs—requiring layered mitigations across sampling parameters, constrained decoding, defensive parsers, verification, and grounded context.

### Principles & Heuristics

- **Match Sampling Parameters to Task Determinism:** Use low temperature (T = 0.0–0.2) for extraction, classification, and tool calls, and moderate temperature (T ≈ 0.7 with top-p 0.9–0.95) for brainstorming and creative generation. *(High temperature flattens the softmax distribution, surfacing rare tokens that boost creativity but increase formatting errors and factual drift.)*
- **Layer Structured Output Controls by Reliability Needs:** Start with clear prompting plus a lightweight defensive parser (which raised LinkedIn's YAML validity from 90% to 99.99%), and escalate to grammar-constrained sampling or finetuning when strict schema guarantees are mandatory. *(JSON mode alone does not guarantee schema compliance or prevent truncation at max_tokens; defensive post-processing and constrained decoding eliminate most downstream parsing crashes cheaply.)*
- **Trade Test-Time Compute for Capability on Hard Queries:** For high-value or brittle tasks (math, SQL, code, OCR extraction), sample multiple candidates and select via verifier, execution check, or majority vote (self-consistency) instead of immediately upgrading to a 10× larger model. *(Empirical studies (OpenAI verifiers, DeepMind Snell et al.) show Best-of-N with verification can rival a 30× parameter increase while parallel sampling can also reduce tail latency via first-valid-response.)*

### Inspected Diagrams & Visual Models

#### Figure 2-6 (p. 88) — Weight Composition of a Transformer Model

- **What it shows:** Diagrams the end-to-end parameter blocks of a transformer: Input -> Token Embedding (V × d_model) + Positional Embedding (C × d_model) -> N stacked Transformer Blocks each containing Attention (Q, K, V, O matrices of d_model × d_model) and MLP (FF1: d_model × d_ff, FF2: d_ff × d_model) -> Output unembedding layer (d_model × V).
- **Key insight:** Total parameter count scales with N, d_model, d_ff, and V (e.g., Llama 3-70B has 80 blocks, d_model=8,192, d_ff=28,672, V=128K), whereas longer context length expands runtime KV-cache memory without increasing parameter count.

```text
Input --> [ Token Emb (V x d_model) + Positional Emb (C x d_model) ]
                    |
                    v
          +-------------------------------------------+
          |  N x Transformer Block                    |
          |   +----------------+   +---------------+  |
          |   | Attention      |-->| MLP           |  |
          |   | Q,K,V,O        |   | FF1(d->d_ff)  |  |
          |   | (d_model^2)    |   | FF2(d_ff->d)  |  |
          |   +----------------+   +---------------+  |
          +-------------------------------------------+
                    |
                    v
          [ Output / Unembedding Layer (d_model x V) ] --> Logits
```

#### Figure 2-10 (p. 103) — Overall Training Workflow: Pre-Training, SFT, and RLHF

- **What it shows:** Three-stage pipeline from left to right: (1) Low-quality internet data -> Self-supervised pre-training (completion) -> Pretrained model; (2) High-quality demonstration data -> Supervised fine-tuning (dialogue) -> SFT model; (3) Human comparison data -> Classification -> Reward model, combined with Prompts in Reinforcement Learning (PPO) to produce the Final aligned model.
- **Key insight:** Pre-training consumes ~98% of compute to build raw capability, while SFT and RLHF/DPO consume ~2% to steer that capability into safe, instruction-following dialogue.

```text
[Internet Data]      [Demo Data]          [Comparison Data]     [Prompts]
       |                  |                       |                 |
       v                  v                       v                 v
[Self-Supervised] --> [  SFT   ] ---------> [Reward Model] --> [ RL (PPO) ]
  Pre-training        (Dialogue)             (Scalar Score)    (Maximize RM)
       |                  |                       |                 |
       v                  v                       +-----------------+--> [Final Model]
 [Pretrained]        [SFT Model]
```

#### Figure 2-16 (p. 116) — Softmax Probabilities at Different Temperatures

- **What it shows:** Line chart plotting softmax probabilities for two tokens A (logit=1) and B (logit=2) as Temperature rises from 0 to 5: near T=0, P(B) approaches 1.0 and P(A) approaches 0.0; at T=1, P(B)=0.73 and P(A)=0.27; as T increases toward 5, both curves converge toward uniform 0.5.
- **Key insight:** Temperature does not change the rank order of logits—it sharpens (T<1) or flattens (T>1) the probability distribution before sampling, directly governing the consistency-vs-creativity trade-off.

```text
Prob
1.0 |**** B (logit=2)
0.8 |    ****
0.7 |--------*---- (T=1: B=0.73, A=0.27)
0.6 |         *********
0.5 |------------------*************--> uniform (T -> inf)
0.4 |         ........*
0.2 |    ....*
0.0 |....* A (logit=1)
    +----+----+----+----+----+-----> Temperature (T)
    0    1    2    3    4    5
```

#### Figure 2-21 (p. 127) — Constrained Sampling via Logit Masking

- **What it shows:** Flow diagram showing Input -> Model -> Logits of entire vocabulary -> Filter (enforcing grammar/constraints such as output in [red, green, blue]) -> Logits of valid tokens only -> Softmax -> Probabilities over valid tokens.
- **Key insight:** Constrained sampling guarantees syntactic validity by zeroing out invalid tokens before softmax, at the cost of maintaining a formal grammar (JSON/YAML/regex) and paying slight per-token grammar verification overhead.

```text
                      [Constraints: e.g. JSON grammar / enum]
                                        |
                                        v
[Input] --> [Model] --> [Full Vocab Logits] --> [Mask/Filter] --> [Valid Logits] --> [Softmax] --> [Valid Token]
```

### Worked Practical Examples

#### Self-Consistency + Defensive Parsing for Reliable Text-to-SQL

- **Scenario:** An analytics copilot translates user questions into PostgreSQL queries, but single-shot generation fails syntax or schema validation on 14% of complex multi-join queries.
- **Implementation:** Combine low-temperature constrained/structured prompting with a lightweight test-time compute verifier: sample N=3 candidates in parallel, clean markdown wrappers with a defensive parser, run EXPLAIN against a read-only replica to verify syntax/schema, and return the first valid (or majority-consistent) SQL.

```text
async function generateVerifiedSQL(question, schema, dbReadReplica) {
  // Test-time compute: generate 3 diverse candidates in parallel
  const temps = [0.0, 0.2, 0.4];
  const candidates = await Promise.all(
    temps.map(t => llm.generate({ prompt: buildSqlPrompt(question, schema), temperature: t, max_tokens: 400 }))
  );
  for (const raw of candidates) {
    // Defensive post-processing: strip fences & trailing prose
    const sql = raw.replace(/```sql|```/g, '').trim().split(';')[0] + ';';
    if (!/^SELECT\s/i.test(sql)) continue; // Read-only safety check
    try {
      await dbReadReplica.query(`EXPLAIN ${sql}`); // Execution verifier
      return { sql, verified: true };
    } catch { /* try next candidate */ }
  }
  return { sql: null, verified: false, fallback: 'ask_clarification' };
}
```

- **Outcome:** Cuts invalid SQL rate from 14% to <1% without finetuning a larger model, while parallel candidate generation keeps tail latency close to a single request.

### How to Apply

1. Audit your target language(s) and domain against candidate models' tokenizer fertility (tokens per word) and domain benchmarks to avoid hidden 3×–10× non-English latency/cost taxes.
2. Configure explicit sampling defaults per endpoint: temperature (0.0–0.2 for factual/structured, ~0.7 for creative), top-p (0.9–0.95), stop sequences, and safe max_tokens that won't truncate JSON.
3. For downstream-consumed outputs, layer clear format instructions + defensive parser + schema validation (or constrained decoding / tool-calling schemas).
4. For high-stakes reasoning or flaky extraction tasks, evaluate Best-of-N with a cheap verifier or majority voting before scaling up to a far more expensive model.
5. Mitigate hallucinations by separating provided observations from model generations, keeping responses concise, and grounding facts via retrieval rather than relying on parametric memory.

- **Where to use:** When selecting base models for multilingual/specialized products, configuring inference API parameters, designing structured output parsers, or debugging inconsistency and hallucinations.
- **When to avoid:** Avoid cranking Best-of-N to large N in latency-sensitive or low-margin real-time chat (generating N outputs scales token cost roughly N×), and avoid setting temperature=0 for creative brainstorming where diversity is the goal.
- **Verification check:** Every production model call specifies explicit temperature/top_p/max_tokens, schema compliance is verified automatically (>=99.5% parse rate on eval set), and token-cost tests cover all supported user languages.

### Engineering Trade-Offs

- **RLHF (Reward Model + PPO) vs. DPO vs. Best-of-N at inference?** RLHF offers maximal flexibility to shape complex behaviors but is notoriously complex and unstable to train. DPO eliminates the separate reward model and RL loop for much simpler training (adopted by Llama 3). Best-of-N avoids RL training completely and boosts quality at inference time, at the cost of higher runtime compute per query.
- **JSON vs. YAML vs. Constrained Sampling for structured outputs?** JSON has universal parser support and native API modes, while YAML is less verbose and uses fewer output tokens (cutting cost and latency, as LinkedIn demonstrated). Constrained sampling guarantees syntactic adherence but requires maintaining format-specific grammars and adds slight decoding latency.
- **Dense Model vs. Sparse Mixture-of-Experts (MoE)?** MoE delivers faster, cheaper per-token inference by activating only a subset of experts (e.g., 12.9B active out of 46.7B in Mixtral 8x7B), but all experts still must reside in VRAM—increasing GPU memory requirements compared to an equivalent active-parameter dense model.

### Five Approaches to Enforcing Structured Outputs

| Approach | Reliability | Cost / Latency Impact | Best Use Case |
| --- | --- | --- | --- |
| Prompting only | Low–Medium (0%–98% depending on model) | Minimal (a few extra prompt tokens) | Rapid prototyping with strong instruction-following models |
| Defensive Post-Processing | High when base model makes repeatable syntax slips | Negligible (deterministic CPU regex/parser) | Fixing missing brackets, markdown fences, minor YAML/JSON slips |
| Test-Time Compute (Retry / Best-of-N) | High (retries until validator passes) | High (N× token cost; parallel helps latency) | High-value semantic parsing (SQL, code) with automatic validators |
| Constrained Sampling (Logit Masking) | Guaranteed syntactic validity (subject to max_tokens) | Low–Medium (grammar verification overhead) | Strict JSON Schema, regex, enums, and tool-calling payloads |
| Finetuning / Classifier Head | Very High (100% class set with classifier head) | Upfront training cost; lower prompt tokens at runtime | Custom domain formats, fixed-class classifiers, high-volume pipelines |

### Anti-Patterns & AI-Era Traps

- Assuming temperature=0 guarantees 100% bitwise determinism across cloud API providers and heterogeneous GPU hardware.
- Setting max_tokens too low on JSON/tool-call outputs, silently truncating closing braces and crashing downstream JSON parsers.
- Estimating multilingual API costs from English word counts without measuring tokenizer expansion for non-English scripts.
- LLM-Coding Trap: letting a coding agent chain unverified model outputs straight into database queries or production configs without constrained schemas or execution validation, triggering snowballing hallucinations.

### Big-Picture Connections

- **pragmatic-programmer** (Design by Contract & Crash Early): Constrained sampling, schema validation, and defensive parsers act as executable contracts around a probabilistic component so malformed outputs never corrupt downstream state.
- **arch-hard-parts** (Contracts & Trade-Off Analysis): Choosing between strict constrained schemas and tolerant defensive parsers mirrors strict vs. loose service contracts in distributed architectures.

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

