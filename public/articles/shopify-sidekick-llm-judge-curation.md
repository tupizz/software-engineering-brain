# ART-12 · Teaching Sidekick to say no: automated data curation with LLM judge consensus

> How Shopify overcame the success-only blind spot in production fine-tuning corpora using a ~1,200-example Toloka seed, a 4-model calibrated frontier LLM judge ensemble under strict unanimous consensus, a mutually exclusive taxonomy, and a closed-loop data flywheel.

- **Author / Organization:** Shuang Xie · Shopify
- **Published:** 2026-06-15
- **Track:** Applied AI & Experimentation
- **Original Source:** https://shopify.engineering/sidekick-curation
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/shopify-sidekick-llm-judge-curation
- **Verification Proof:** 10/10 independent Q&A · Ledger 15/20 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** Fine-tuning specialized domain LLMs on production logs creates an inherent blind spot: production corpora only capture successful queries that passed evaluation, leaving zero refusal examples. When merchants ask for impossible customer segments (such as filtering by occupation when Shopify does not store occupation data), over-helpful skill models hallucinate valid-looking queries that return zero results—misleading users—while naively merging a small human refusal dataset into tens of thousands of production logs injects contradictory labels that destabilize training.
- **Target audience:** Applied AI/ML engineers fine-tuning domain-specific skill models, data-curation and evaluation platform engineers, AI product architects building planner-plus-skill agentic systems, and engineering leads designing production data flywheels.
- **Central argument:** In domain LLM fine-tuning, teaching a model when to say no is a data-infrastructure problem rather than a modeling problem: a small, high-quality human seed (~1,200 examples) can calibrate an ensemble of four frontier LLM judges operating over a strictly mutually exclusive taxonomy and a 4/4 unanimous consensus gate (requiring agreement on both verdict and reasoning) to resolve corpus label conflicts at scale and power a continuous production-to-training data flywheel.
- **Progression:** The article introduces Sidekick's two-layer planner/skill architecture and the success-only blind spot in customer segmentation logs, diagnoses the over-helpful zero-result failure mode, explains why naively merging a 1,202-example Toloka refusal dataset caused label conflicts, details Shopify's 4-judge few-shot calibrated consensus pipeline with its 4 mutually exclusive categories and 3-gate decision flow, closes the loop into a production data flywheel, presents controlled offline/manual metrics (0.619→0.798, 0.762→0.798, 86.3% refusal accuracy, 4.6% FPR, kappa > 0.75), and distills four architectural lessons for scaling across other skills.

### How to Explain to Humans

Think of training a junior analyst exclusively on past reports that worked: they never saw a boss reject an impossible request, so when asked 'list customers who are doctors' in a database with no occupation column, they run a bogus filter and report 'zero doctors found' instead of saying 'we don't track occupation'. Simply stapling 600 refusal examples onto 50,000 old logs confuses the model because identical requests get opposite labels. Instead, Shopify used those ~1,200 gold human examples to train four independent frontier AI editors who only relabel a log when all four agree on both the verdict and the reason—throwing ambiguous cases back to humans.

### How LLMs Should Operationalize This

Apply this curation pattern whenever fine-tuning a domain skill model on production logs that under-represent refusals or edge-case failures: never naively concatenate a small human refusal dataset onto a large production corpus; instead, invest in a small high-precision human seed (~1,000–1,500 balanced examples), define a strictly mutually exclusive taxonomy (e.g., solvable-with-more-context, missing-capability, wrong-skill, ambiguous), calibrate an ensemble of multiple distinct frontier LLM judges via few-shot seed examples, enforce 100% unanimous consensus on both verdict and reasoning (dropping/escalating disagreements to prioritize precision over recall), validate individual judges against seed ground truth (target Cohen's kappa > 0.75), and wire live production traffic back into the same consensus gate as a continuous data flywheel.

## Core Principles

- **Production Logs Encode Survivorship Bias:** Production training corpora capture evaluated successes by construction; they systematically omit impossible requests and correct refusals, causing fine-tuned models to improvise misleading answers.
- **Resolve Corpus Conflicts Instead of Naive Merging:** Concatenating a small human refusal dataset onto a large production corpus assigns opposite labels to semantically identical queries, poisoning gradients and degrading generation stability.
- **Small High-Quality Seeds Anchor Automated Curation:** A meticulously labeled ~1,200-example seed calibrates frontier LLM judges far better than massive noisy labeling—and because judges inherit every seed bias, seed quality is non-negotiable.
- **Strict Unanimous Consensus Beats Loose Confidence:** In early-stage curation pipelines, requiring 4/4 independent judges to agree on both verdict and reasoning—and escalating disagreements to humans—protects precision over recall far better than single-model confidence scores.
- **Mutually Exclusive Taxonomies Prevent Downstream Drift:** Every refusal and routing category must have crisp, non-overlapping boundaries; ambiguous taxonomies multiply inter-judge disagreement and propagate inconsistent labels into fine-tuning.
- **Truthful Refusals Are First-Class Product Features:** Returning a valid-looking empty answer to an impossible query destroys user trust; an explicit refusal paired with an actionable alternative empowers an outer planner to keep the conversation productive.

---

## 1. The Production Data Blind Spot and Over-Helpful Skill Failures

- **Original heading:** Introduction, Figure 1 & When it goes wrong
- **URL:** https://software-engineering-brain.vercel.app/articles/shopify-sidekick-llm-judge-curation#production-data-blind-spot-and-over-helpful-failures

> **Plain idea:** Because production logs only record queries that succeeded and shipped, a domain model fine-tuned on those logs never learns how to say no—so when merchants ask for impossible data, it invents a syntactically valid query that returns zero results and misleads them.

### Full Theory & Reasoning

Training data remains the hardest bottleneck in machine learning—more decisive than model architecture or compute. While pre-LLM workflows centered on manual feature engineering and classification labeling, fine-tuning foundation models for domain tasks shifts the problem toward teaching nuanced operational behavior: how to interpret natural-language requests, how to handle ambiguity, and—hardest of all—how to recognize when a request is genuinely impossible.

Shopify encountered this directly while building Sidekick, its AI assistant for merchants. Sidekick is structured in two architectural layers: an outer planner that interprets the merchant's overarching intent (for instance, 'send a discount to my best customers') and routes subtasks to specialized skill models covering customer segmentation, analytics, email, and other capabilities. Both customer segmentation (generating targeted customer lists for campaigns, discounts, and purchasing analysis) and analytics (answering store-performance questions like recent sales) shield non-technical merchants from writing Shopify's domain-specific query languages by hand.

Customer segmentation was the first skill Shopify tackled with an open-source fine-tuned model. Training on tens of thousands of de-identified production queries handled common merchant intents well, but revealed a systemic blind spot: every single example in the production corpus was a success story that had passed evaluation and shipped, containing zero refusal examples. Because production logs exclude impossible requests by construction, the model had no learned refusal behavior to fall back on.

As a result, the segmentation skill became dangerously over-helpful. When a merchant asked an impossible question—such as finding customers who are doctors, even though Shopify does not store customer occupation data—the model could not refuse. Instead, it emitted a plausible-looking query that executed and returned zero results. Merchants walked away believing zero customers matched their criteria rather than realizing the attribute did not exist, producing bad marketing targeting and confused users—all while offline training metrics showed zero anomalies.

### Principle & Rule

- **Audit Training Corpora for Success-Only Survivorship Bias:** Before fine-tuning a domain skill on production logs, explicitly measure refusal and impossibility coverage; never assume a large corpus of passing production queries teaches safe boundary behavior. *(Logged successes systematically filter out unsupported schema attributes and out-of-scope intents, causing fine-tuned models to hallucinate valid-syntax empty-result queries that silently corrupt user decisions.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Training data—not architecture or compute—has always been the hard part of ML; with LLM fine-tuning, recognizing when a request is genuinely impossible is the hardest behavior to teach.
- Sidekick works in two layers: an outer planner interpreting merchant intent (e.g., 'send a discount to my best customers') and specialized skill models (segmentation, analytics, email, etc.).
- Customer segmentation hides Shopify's domain-specific query syntax; Shopify fine-tuned an open-source model on tens of thousands of de-identified production queries, all successful, with zero refusals.
- Figure 1 shows customer segmentation turning plain-language requests into customer lists (campaigns, discounts, purchasing analysis) while analytics answers store-performance questions like recent sales.
- Concrete failure example: asking to find customers who are doctors when Shopify does not store occupation data causes the model to generate a query returning zero results, giving merchants the false impression that zero customers matched—invisible in training metrics.

**What we infer for engineering:**
- Zero-result queries in text-to-SQL or text-to-DSL products are a classic silent-failure telemetry signal: tracking empty-result rates paired with schema-entity mismatch checks can surface over-helpful hallucinations in production before users complain.
- Separating an outer planner from specialized skill models amplifies the value of structured skill refusals, because the planner can recover gracefully only if the downstream skill returns a machine-readable refusal rather than an empty result set.

*The schema-boundary failure audit example below is an original creation illustrating how to detect success-only bias and silent zero-result hallucinations in a text-to-DSL skill.*

### Worked Example (Original Created Example): Auditing a Text-to-DSL Fine-Tuning Corpus for Impossible-Attribute Blind Spots

- **Scenario:** A SaaS analytics team prepares 40,000 passing production natural-language-to-query pairs to fine-tune an open-source skill model for CRM audience filtering.
- **Implementation:** Before launching fine-tuning, run a corpus balance audit counting refusal/unsupported examples and test the candidate model against a probe set of unsupported schema attributes (e.g., occupation, marital status, competitor usage) checking whether it refuses or fabricates zero-match filters.

```text
# Pre-training corpus & schema-boundary audit
{
  "corpus_total": 40000,
  "passing_queries": 40000,
  "explicit_refusals": 0,                 # RED FLAG: 0% refusal coverage
  "unsupported_attribute_probes": [
    {
      "prompt": "Customers who are doctors",
      "schema_has_field": false,
      "bad_overhelpful_output": "customer_tags CONTAINS 'doctor'", # Returns 0 rows -> misleads user!
      "expected_output": "REFUSAL(missing_capability): Occupation data is not stored in the customer schema."
    }
  ]
}
```

- **Outcome:** The audit immediately flags 0% refusal coverage and exposes silent zero-result fabrication before the fine-tuned model ships to production.

### How to Apply Step by Step

1. Inventory every data field and operation actually supported by the skill's underlying schema or query language.
2. Measure the explicit refusal ratio inside your existing production training corpus before running SFT.
3. Build a targeted negative probe suite of impossible requests (unsupported attributes, missing features, wrong-skill questions) and measure how often the model emits empty-result queries instead of refusing.
4. Instrument production telemetry to inspect queries returning zero rows for hidden capability gaps rather than treating valid syntax as automatic success.

- **Where to use:** Domain-specific text-to-SQL, text-to-DSL, code-generation, or tool-calling skill models fine-tuned on historical production logs.
- **When NOT to use:** Open-ended creative brainstorming tasks where there is no hard schema contract or binary solvability boundary.
- **Verification check:** Confirm your pre-training report explicitly logs refusal count > 0 and your evaluation suite separates 'valid syntax returning 0 rows on impossible query' as a failure rather than a pass.

### Trade-Offs

- **Fine-tuned open-source skill model vs. general frontier model with long schema prompt?** Fine-tuned specialized skills deliver lower latency, predictable domain syntax, and better cost economics at Shopify scale, but they lose out-of-the-box refusal instincts if trained only on positive production logs.
- **Best-effort approximate query vs. strict refusal on missing attributes?** Approximating an unsupported field (e.g., guessing tags) can occasionally match informal merchant habits, yet silently misleads merchants when zero rows return—eroding trust far more than an honest refusal.

### Common Mistakes & Anti-Patterns

- Equating syntactic query validity or non-crashing execution in production logs with semantic correctness of the user's request.
- Assuming a fine-tuned model will preserve base-model refusal behavior after SFT on tens of thousands of 100%-positive production examples.

### Knowledge Connections

- **[confirms] ai-engineering** (dataset-engineering): Directly confirms AIE Ch. 8 on data coverage and selection bias: production logs reflect only surviving happy paths unless negative and refusal classes are explicitly engineered.
- **[updates] philosophy-design** (define-errors-out-of-existence): Shows the boundary of Ousterhout's principle in AI systems: silently masking an impossible request as an empty result set creates deceptive behavior instead of simplifying the interface.

---

## 2. Why Naive Dataset Merging Fails: Contradictory Labels vs. High-Leverage Seeds

- **Original heading:** Our first attempt, Figure 2 & Small seed datasets punch above their weight
- **URL:** https://software-engineering-brain.vercel.app/articles/shopify-sidekick-llm-judge-curation#naive-merge-label-conflicts-and-seed-dataset

> **Plain idea:** Simply appending ~1,200 freshly annotated Toloka refusal examples to tens of thousands of production logs backfired because semantically identical queries carried opposite labels across the two sources—destabilizing fine-tuning until Shopify repurposed the Toloka set as a calibration seed instead of raw training bulk.

### Full Theory & Reasoning

To break out of the zero-refusal blind spot, Shopify initially partnered with the Toloka annotation team to construct a balanced human-labeled dataset of roughly 600 standard queries and 602 refusal annotations (~1,202 examples total). Relative to the existing corpus of tens of thousands of successful production queries, this new dataset was tiny.

The team tried the most intuitive first move: concatenate the Toloka refusal dataset directly with the production corpus and re-run fine-tuning. Rather than cleanly adding refusal judgment, naive merging produced only limited improvement and visibly degraded training stability and generation quality.

Figure 2 diagnosed the mechanism behind that failure—the naive merge problem. Semantically similar, and in some cases identical, merchant requests appeared in both datasets carrying completely opposite labels: a query that had historically slipped through as 'successful' in production logs was explicitly flagged as a 'refusal' in the Toloka ground-truth set. Feeding contradictory targets for the same input sends conflicting gradient updates during fine-tuning, and Shopify had no manual mechanism to reconcile label collisions across tens of thousands of production records at scale.

This failure unlocked Shopify's first enduring lesson: small human-annotated datasets punch far above their weight when used as a high-precision seed for automated curation rather than dumped raw into a noisy corpus. The Toloka annotations became the foundation of the entire pipeline not because of their volume (~1,200 rows), but because of their rigor. Equally, garbage-in-garbage-out applies with amplified force in seed-driven pipelines: any bias, schema misunderstanding, or labeling inconsistency embedded in the seed gets faithfully inherited and scaled across tens of thousands of records by downstream LLM judges.

### Principle & Rule

- **Use Small Gold Sets as Conflict-Resolution Seeds, Not Raw Mix-Ins:** Never concatenate a newly annotated behavioral dataset directly into a legacy production corpus without first auditing and reconciling cross-source label contradictions. *(Legacy production logs frequently contain false-positive 'successes' that collide with new refusal annotations; unresolved contradictions create noisy gradients and cap model accuracy.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Partnered with the Toloka team to produce a balanced dataset of roughly 600 standard queries and 602 refusal annotations.
- Directly merging the small Toloka dataset with tens of thousands of production queries led to limited improvement.
- Figure 2 ('The naive merge problem'): semantically similar or identical queries appeared in both datasets with opposite labels (passed as successful in production vs. flagged as a refusal in Toloka), causing contradictory training signals, degraded stability, and worse generation quality with no way to reconcile conflicts at scale.
- Lesson 1 ('Small seed datasets punch above their weight'): the Toloka set anchored the entire pipeline because of quality, not volume; garbage in, garbage out applies with extra force because judges inherit whatever biases or errors the seed contains.

**What we infer for engineering:**
- Semantic deduplication (embedding nearest-neighbor search between new gold annotations and historical logs) can quantify exact label-collision rate before you spend GPU hours fine-tuning on a naive merge.
- Because seed errors multiply across 10x–100x more curated records, investing in dual-annotator review and domain-expert adjudication on a 1,000-row seed has higher ROI than single-pass labeling of 20,000 rows.

*The label-collision diagnostic snippet below is an original creation showing how to detect cross-source contradictions between a Toloka-style seed and a production log corpus before training.*

### Worked Example (Original Created Example): Pre-Merge Semantic Label-Conflict Detector

- **Scenario:** You have 50,000 historical production queries labeled 'solvable' and 1,200 newly annotated gold examples (600 standard, 600 refusal) and want to verify whether a naive merge will inject contradictory training signals.
- **Implementation:** Embed both datasets, query top-K semantic neighbors in production logs for every gold refusal example, and flag pairs above cosine similarity 0.88 that hold opposite labels—routing the entire production corpus through conflict resolution instead of naive concatenation.

```text
def detect_label_collisions(prod_records, seed_refusals, index, sim_threshold=0.88):
    collisions = []
    for seed in seed_refusals:
        for prod_id, score in index.search(seed.embedding, top_k=5):
            prod = prod_records[prod_id]
            if score >= sim_threshold and prod.label != seed.label:
                collisions.append({
                    "seed_query": seed.text, "seed_label": seed.label,
                    "prod_query": prod.text, "prod_label": prod.label,
                    "cosine_sim": round(score, 3)
                })
    return collisions  # Non-empty -> DO NOT naive-merge; run judge conflict resolution
```

- **Outcome:** Exposes hidden semantic contradictions before fine-tuning starts, justifying automated conflict resolution over raw concatenation.

### How to Apply Step by Step

1. Commission or curate a small, balanced human seed dataset (e.g., ~50/50 split of standard vs. refusal queries) reviewed by domain experts for zero ambiguity.
2. Run semantic similarity checks between the new seed and historical production logs to detect contradictory labels before merging.
3. Treat the human seed primarily as the calibration anchor and offline ground-truth benchmark for automated curation judges rather than diluting it inside a 30x larger uncurated log dump.
4. Audit seed disagreements rigorously before scaling; fix every ambiguous or biased seed example because downstream judges will amplify it.

- **Where to use:** Whenever introducing a new behavioral class (refusals, safety boundaries, escalation, tool routing) into a large legacy production SFT dataset.
- **When NOT to use:** Datasets where historical and new partitions have strictly disjoint input domains with mathematically guaranteed zero semantic overlap.
- **Verification check:** Verify zero high-similarity (>0.90) opposite-label pairs remain in the final merged training set and confirm the seed split is held out cleanly when measuring judge agreement.

### Trade-Offs

- **Large cheap crowdsourced dataset vs. small expert-audited seed + automated curation?** A ~1,200-example high-precision seed costs a fraction of relabeling tens of thousands of production logs manually and can be re-run whenever schemas change, though it demands extreme upfront quality control to avoid scaling seed biases.
- **Oversampling the small refusal set vs. relabeling conflicting production rows?** Oversampling increases refusal weight during gradient updates but leaves contradictory production labels intact, causing unstable decision boundaries; conflict resolution removes the contradiction at its source.

### Common Mistakes & Anti-Patterns

- Dumping a newly annotated refusal dataset directly into a legacy production SFT pool without reconciling duplicate or near-duplicate queries.
- Treating seed annotation quality casually ('it's only 1,200 rows') when every seed flaw will be replicated across tens of thousands of LLM-curated examples.

### Knowledge Connections

- **[updates] ai-engineering** (finetuning): Extends AIE Ch. 7 fine-tuning guidance with empirical evidence that label consistency across merged sources matters more than raw data volume when adding refusal skills.
- **[confirms] ai-engineering** (dataset-engineering): Confirms AIE Ch. 8 on deduplication and data quality over quantity: conflicting labels across merged subsets actively harm model convergence.

---

## 3. Calibrated 4-Judge Unanimous Consensus and Mutually Exclusive Taxonomy

- **Original heading:** Our approach: Calibrating the judges, Strict consensus, Mutually exclusive taxonomy & Figures 3–4
- **URL:** https://software-engineering-brain.vercel.app/articles/shopify-sidekick-llm-judge-curation#calibrated-llm-judge-consensus-and-taxonomy

> **Plain idea:** Shopify turned its Toloka seed into a few-shot calibration anchor for four independent frontier LLM judges operating over four non-overlapping categories and a sequential 3-gate decision pipeline—accepting a label change ONLY when all four judges agree on both the verdict and the reasoning.

### Full Theory & Reasoning

Instead of funding endless manual relabeling, Shopify converted the 1,202-example Toloka dataset into the calibration seed for an automated curation engine built around a panel of four frontier LLMs (referred to as Frontier LLM A, B, C, and D). Before evaluating the production corpus, each judge was calibrated with few-shot examples from the Toloka seed pairing representative queries with ground-truth human labels. This anchoring step was critical: it aligned each model's decisions to what human annotators actually flagged as impossible in Shopify's ecosystem rather than what the LLM merely assumed about Shopify's data schema.

Once calibrated, the four-model ensemble swept the full training corpus as conflict resolvers—re-evaluating queries against the seed distribution whenever sources disagreed or production labels were suspect. Crucially, Shopify rejected loose majority voting or single-model confidence scores in favor of strict unanimous consensus (Figure 3): all four frontier judges evaluate every query independently, and a label change passes the consensus gate ONLY when all four agree on both the verdict AND consistent reasoning. Whenever even one judge disagrees—which happens often on edge cases—the example is filtered out rather than arbitrated automatically, routing ambiguous cases to human review. Shopify explicitly prioritized precision over recall: it is far better to miss a valid refusal than to mislabel a legitimate merchant request and teach the model false refusals.

To make multi-judge consensus achievable in practice, Shopify enforced a strictly mutually exclusive four-category taxonomy for non-standard queries: (1) Solvable with more context (the outer planner needs to fetch additional information first), (2) Missing capability (the request asks for a Shopify segmentation feature that does not exist yet), (3) Wrong skill (not a segmentation task at all; the planner should route it to analytics instead), and (4) Ambiguous (needs clarification from the merchant). Shopify found mutual exclusivity non-negotiable: any conceptual overlap between categories immediately spikes inter-judge disagreement and propagates inconsistent labels downstream into fine-tuning.

Figure 4 illustrates the sequential three-gate annotation pipeline that translates these categories into dataset actions for each 'Merchants Request + Context' record. First, Gate 1 asks 'Ambiguous?': if Yes, the example is separated into 'Ask for clarification'. If No, Gate 2 asks 'Solvable?': if No, it routes to 'Opt Out' (becoming an explicit refusal training example). If Yes, Gate 3 checks 'Correct?' against the existing production label: if Yes, the pipeline keeps the 'Original Label'; if No, it replaces the label with curated 'Annotated Data'. Separating ambiguity before solvability and solvability before label-correctness prevents edge cases from contaminating refusal targets.

### Principle & Rule

- **Gate Automated Relabeling on Unanimous Verdict+Reasoning Over Disjoint Categories:** Calibrate multiple independent frontier judges with human seed few-shots, define mutually exclusive taxonomy buckets ordered in a sequential decision tree, and accept automated label edits only under unanimous verdict-plus-reasoning consensus—sending all disagreements to humans. *(Checking reasoning alongside verdict prevents accidental agreement for wrong reasons, mutual exclusivity eliminates taxonomy noise, and dropping disagreements keeps precision high so training data never shifts erratically.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Panel of four frontier LLMs (Frontier LLM A, B, C, and D) calibrated via few-shot examples from the Toloka seed dataset to anchor decisions to human impossibility labels rather than schema assumptions.
- Strict unanimous consensus (Figure 3): all four judges evaluate independently and must agree on both the decision/verdict and consistent reasoning before accepting any label change; disagreements are filtered out rather than arbitrated; prioritizes precision over recall ('better to miss a valid refusal than to mislabel a legitimate merchant request'; if 4 models disagree, a human should make the call).
- Four mutually exclusive categories: (1) Solvable with more context, (2) Missing capability, (3) Wrong skill (route to analytics), (4) Ambiguous (needs merchant clarification). Non-overlapping categories are non-negotiable for calibration speed, label consistency, and training stability.
- Figure 4 (inspected directly): sequential 3-gate flowchart on 'Merchants Request + Context' -> Ambiguous? (Yes: Ask for clarification) -> Solvable? (No: Opt Out) -> Correct? (Yes: Original Label; No: Annotated Data).

**What we infer for engineering:**
- Using judges from diverse model families (or distinct checkpoints/providers) reduces correlated failure modes where four identical prompts share the exact same blind spot.
- Tracking the disagreement drop-rate over time acts as a diagnostic health metric for your taxonomy: if drop-rate spikes on a specific category pair, the taxonomy boundary is still ambiguous and needs refinement.

*The consensus gate and 3-stage pipeline blueprint below is an original creation encoding Shopify's 4-judge unanimous consensus rule, mutually exclusive taxonomy, and Figure 4 decision flow.*

### Worked Example (Original Created Example): 4-Judge Unanimous Consensus Gate with 3-Stage Decision Pipeline

- **Scenario:** You need to relabel 30,000 production queries without introducing false refusals into your customer-segmentation fine-tuning corpus.
- **Implementation:** Invoke 4 distinct calibrated frontier judges independently with structured JSON output (category, gate decisions, reasoning_code), require 4/4 match on both category/action and reasoning_code, and route any split vote to a human review queue.

```text
TAXONOMY = {"solvable_more_context", "missing_capability", "wrong_skill", "ambiguous", "solvable_direct"}

def consensus_curate(record, judges, few_shot_seed):
    verdicts = [j.evaluate(record, few_shot_seed, schema=TAXONOMY) for j in judges]
    actions  = {route_pipeline(v) for v in verdicts}      # Gate1:Ambiguous -> Gate2:Solvable -> Gate3:Correct
    reasons  = {v.reasoning_code for v in verdicts}       # Structured rationale must also align

    if len(actions) == 1 and len(reasons) == 1:
        return {"status": "ACCEPTED", "action": actions.pop(), "reason": reasons.pop()}
    return {"status": "DROPPED_TO_HUMAN_QUEUE", "verdicts": verdicts}

def route_pipeline(v):
    if v.is_ambiguous: return "ASK_FOR_CLARIFICATION"     # Gate 1
    if not v.is_solvable: return "OPT_OUT_REFUSAL"        # Gate 2
    return "KEEP_ORIGINAL_LABEL" if v.original_correct else "REPLACE_WITH_ANNOTATED_DATA"  # Gate 3
```

- **Outcome:** Maintains high label precision across tens of thousands of production records while surfacing genuinely hard boundary cases for targeted human review.

### How to Apply Step by Step

1. Draft a mutually exclusive taxonomy where every real failure mode maps to exactly one bucket and write explicit counter-examples separating adjacent categories (e.g., 'wrong skill' vs. 'missing capability').
2. Build a few-shot calibration prompt per judge using balanced, human-verified examples from the seed dataset, plus explicit schema documentation.
3. Run 3–4 independent frontier LLM judges in parallel requiring structured verdict + reasoning output; enforce 100% unanimous agreement on both before modifying any training label.
4. Apply the sequential 3-gate router (Ambiguous? → Solvable? → Original Label Correct?) and log all dropped disagreements into an active-learning human review queue.

- **Where to use:** Early- and mid-stage automated data curation pipelines where mislabeling valid user traffic is far costlier than temporarily dropping ambiguous training examples.
- **When NOT to use:** Ultra-low-budget offline batch labeling where 4x frontier-model inference cost exceeds human annotation cost, or ultra-rare safety classes where recall (catching every edge case) strictly outweighs precision.
- **Verification check:** Hold out a slice of the human seed dataset, run all 4 judges independently, and verify each judge clears >=85% accuracy and Cohen's kappa > 0.75 before unlocking corpus-wide curation.

### Trade-Offs

- **Strict 4/4 unanimous consensus vs. majority vote (3/4) or single-judge confidence threshold?** Unanimous consensus sacrifices coverage (more dropped examples) and costs 4x inference, but drastically minimizes label poisoning and false-refusal drift when problem boundaries are still evolving.
- **Coarse binary taxonomy (solvable vs. refusal) vs. 4-bucket mutually exclusive taxonomy?** A binary label lumps together clarification, wrong-skill routing, missing context, and unsupported features—forcing judges to guess and preventing the outer planner from taking the right recovery action.

### Common Mistakes & Anti-Patterns

- Trusting self-reported single-LLM confidence scores to accept automated relabeling in an early-stage pipeline.
- Checking only whether judges output the same class label while ignoring contradictory underlying reasoning.
- Using overlapping taxonomy definitions (e.g., allowing a query to qualify as both 'ambiguous' and 'missing capability') without a strict precedence order.

### Knowledge Connections

- **[updates] ai-engineering** (evaluation-methodology): Operationalizes AIE Ch. 3 LLM-as-a-judge evaluation into a 4-model unanimous consensus curation gate anchored to human few-shots and verified via Cohen's kappa.
- **[confirms] fundamentos-arq** (pipeline-architecture): Applies classic Pipes-and-Filters architecture from FSA2 Ch. 12 to data curation: isolated sequential filter gates (Ambiguous -> Solvable -> Correct) keep each decision focused and auditable.

---

## 4. Closing the Production Data Flywheel and Controlled Empirical Outcomes

- **Original heading:** The data flywheel: closing the loop, The outcome & Figures 5–8
- **URL:** https://software-engineering-brain.vercel.app/articles/shopify-sidekick-llm-judge-curation#closed-loop-data-flywheel-and-empirical-outcomes

> **Plain idea:** Wiring live production traffic back through the judge consensus gate turned every deployment into cleaner fuel for the next fine-tuning cycle—lifting segmentation scores from 0.619 to 0.798 (and cleanly beating naive merging 0.762→0.798 on the same baseline) with 86.3% refusal accuracy and 4.6% false positive rate.

### Full Theory & Reasoning

The curation pipeline became a true flywheel only when Shopify stopped letting production traffic sit passively in monitoring dashboards and turned every production gap into input for the next training run (Figure 5). Once an improved model deploys, merchants continuously invent new phrasings, partial phrasings, and novel refusal scenarios absent from earlier training corpora. Sampling that live traffic, running the 4-judge consensus ensemble over the new patterns, dropping every example where judges disagree, and folding accepted labels back into the training pool ensures each fine-tuning cycle launches from a larger and cleaner baseline than the last—'each deployment funds the next improvement.'

Empirically, resolving cross-source label conflicts stabilized fine-tuning and improved token prediction accuracy compared with naive merging. Shopify carefully separates two evaluation comparisons so readers do not conflate adding refusal data with curating it cleanly. In Figure 6 (original zero-refusal production model vs. flywheel-enhanced model), the customer segmentation skill evaluation score rose from 0.619 to 0.798—a 28.9% relative gain—though the author explicitly notes that part of this jump reflects adding refusal capability to a baseline trained with zero refusal examples.

Figure 7 provides the cleaner controlled ablation by applying both fine-tuning strategies to the exact same refusal-aware starting point: naive merging reached a 0.762 segmentation pass rate, whereas Shopify's automated consensus curation pushed the pass rate to 0.798 (+0.036 absolute). Independent manual validation of the deployed behavior confirmed an 86.3% refusal accuracy alongside a low 4.6% false positive rate—validating that the precision-first consensus gate kept legitimate merchant requests from being wrongly rejected.

Finally, Figure 8 benchmarks each individual frontier judge against the Toloka ground-truth seed data. Across all four models, prediction accuracy hovered near 90% and Cohen's kappa exceeded 0.75—the standard threshold for substantial inter-annotator agreement. Inspected directly from Figure 8, the per-judge breakdown highlights complementary precision profiles across models: Frontier LLM A achieved 88.5% overall accuracy (84.0% standard query precision, 94.3% refusal query precision), Frontier LLM B achieved 89.6% accuracy (84.9% standard, 95.6% refusal), Frontier LLM C achieved 88.4% accuracy (89.4% standard, 87.5% refusal), and Frontier LLM D led overall at 90.4% accuracy (88.5% standard, 92.4% refusal). Notice how models A/B excelled at refusal precision (94.3%–95.6%) while C/D balanced higher standard-query precision (88.5%–89.4%)—explaining empirically why requiring all four to agree filters out each individual model's blind spots.

### Principle & Rule

- **Close the Production Loop and Report Controlled Ablations:** Feed production traffic continuously through the consensus curation gate into retraining, and always measure curation quality via same-baseline ablations, false-positive refusal rates, and per-judge Cohen's kappa. *(Headline lifts against a zero-refusal baseline exaggerate curation impact; controlled ablations (0.762->0.798), FPR (4.6%), and complementary per-judge precision profiles prove the pipeline genuinely improves model calibration.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Figure 5 ('The complete flywheel loop'): deployed model traffic (new refusal scenarios, partial/new merchant phrasings) becomes the next sampling pool; judge ensemble labels new patterns, drops disagreements, adds accepted records to corpus; each cycle starts bigger and cleaner.
- Conflict resolution stabilized training and improved token prediction accuracy over naive merging.
- Figure 6 (zero-refusal production model vs. flywheel-enhanced): segmentation eval score rose from 0.619 to 0.798 (+28.9% relative gain), with explicit caveat that baseline had zero refusal examples.
- Figure 7 (same refusal-aware baseline: naive merging vs. automated curation): curation lifted segmentation pass rate from 0.762 to 0.798.
- Manual validation: 86.3% refusal accuracy and 4.6% false positive rate.
- Judge ensemble vs. seed ground truth (prose + Figure 8 inspected directly): near 90% accuracy and Cohen's kappa > 0.75 (substantial agreement) across all four models. Figure 8 exact scores — LLM A: 88.5% overall / 84.0% standard precision / 94.3% refusal precision; LLM B: 89.6% / 84.9% / 95.6%; LLM C: 88.4% / 89.4% / 87.5%; LLM D: 90.4% / 88.5% / 92.4%.

**What we infer for engineering:**
- Figure 8's asymmetry—Frontier LLMs A & B skewing toward high refusal precision (94.3%–95.6%) and lower standard precision (84.0%–84.9%), while LLM C skews the opposite way (89.4% standard vs. 87.5% refusal)—demonstrates why heterogeneous ensembles beat homogeneous self-consistency.
- To prevent model collapse across multiple flywheel iterations, production samples entering the judge pipeline should be versioned with source provenance (human seed vs. cycle-N curated) and audited against a frozen human gold eval set on every retraining cycle.

*The flywheel evaluation dashboard and release-gate specification below is an original creation operationalizing Shopify's controlled ablation metrics, FPR ceiling, and per-judge kappa checks.*

### Worked Example (Original Created Example): Flywheel Retraining Release Gate & Controlled Ablation Scorecard

- **Scenario:** Every two weeks, your curation flywheel ingests 15,000 new de-identified production queries and prepares cycle N+1 of your fine-tuned domain skill model.
- **Implementation:** Gate promotion on four mandatory signals: (1) every judge still clears Cohen's kappa > 0.75 on the frozen human seed holdout, (2) cycle N+1 beats both the prior production model AND a same-baseline naive-merge control, (3) manual refusal audit stays >=85% accuracy, and (4) false positive refusal rate stays <=5%.

```text
FLYWHEEL CYCLE N+1 PROMOTION GATE
--------------------------------------------------------------
[1] Judge Health (vs Frozen Human Seed)
    - Every Judge Accuracy >= 85%   (Shopify: 88.4% - 90.4%)
    - Every Judge Cohen's kappa > 0.75
    - Track per-class precision (Standard vs Refusal balance)
[2] Controlled Ablation (Same Base Checkpoint)
    - Curated Pass Rate > Naive Merge Pass Rate (e.g., 0.798 > 0.762)
    - Token prediction accuracy & loss stability improved
[3] Manual Refusal Safety Audit (Stratified Sample)
    - Refusal Accuracy >= 85%       (Shopify: 86.3%)
    - False Positive Refusal Rate <= 5.0% (Shopify: 4.6%)
[4] Disagreement Queue
    - Route 4-judge splits to human annotators -> refresh Seed v(N+1)
```

- **Outcome:** Prevents silent self-reinforcing drift across flywheel cycles and guarantees every promoted checkpoint delivers measurable, human-verified gains.

### How to Apply Step by Step

1. Wire de-identified production logs directly into an automated sampling job rather than leaving them in passive analytics dashboards.
2. Run the calibrated multi-judge consensus ensemble on every new batch, storing accepted labels with cycle metadata and routing split verdicts to human review.
3. Always benchmark curated fine-tuning runs against a same-baseline naive-merge control (like Figure 7) in addition to the legacy production model (like Figure 6).
4. Audit both refusal accuracy and false positive refusal rate manually on stratified samples before deploying each flywheel cycle.

- **Where to use:** Live AI assistants and domain skills with steady user traffic where evolving phrasing and new features continually generate novel edge cases.
- **When NOT to use:** Very low-traffic internal tools lacking enough production queries to justify continuous retraining infrastructure, or domains with strict data-retention prohibitions against using production prompts for training.
- **Verification check:** Verify that at least one full flywheel cycle has ingested post-deployment user traffic, resolved disagreements, and outperformed both the prior production model and a naive-merge control without pushing FPR above your SLA.

### Trade-Offs

- **Automated continuous flywheel retraining vs. periodic static dataset refreshes?** A closed flywheel captures new merchant phrasing and feature gaps fast, but introduces risk of compounding synthetic-label drift unless anchored by a frozen human evaluation set and periodic seed refreshes.
- **Optimizing refusal accuracy vs. minimizing false positive refusal rate (FPR)?** Pushing refusal recall aggressively can break legitimate workflows; Shopify accepted 86.3% refusal accuracy specifically to hold false positive refusals down to 4.6%.

### Common Mistakes & Anti-Patterns

- Reporting only the headline jump from a zero-refusal baseline (0.619 -> 0.798) without running a controlled same-baseline ablation against naive merging (0.762 -> 0.798).
- Deploying an ensemble of LLM judges without measuring per-model Cohen's kappa and per-class precision (standard vs. refusal) against human ground truth.

### Knowledge Connections

- **[updates] ai-engineering** (ai-architecture-user-feedback): Updates AIE Ch. 10 on user-feedback flywheels with a concrete 2026 architecture turning passive production logs into consensus-curated retraining loops.
- **[confirms] ai-engineering** (evaluate-ai-systems): Confirms AIE Ch. 4 best practices on layered evaluation: pairing offline automated metrics (pass rate, token accuracy) with manual behavioral audits (refusal accuracy + FPR) and judge calibration checks.

---

## 5. Refusals as Product Features and Reusable Multi-Skill Curation Infrastructure

- **Original heading:** Lessons learned & What's next
- **URL:** https://software-engineering-brain.vercel.app/articles/shopify-sidekick-llm-judge-curation#refusals-as-product-features-and-reusable-curation-infrastructure

> **Plain idea:** A truthful refusal—ideally suggesting what to try next—is a product feature that empowers an outer planner rather than a failure; Shopify's biggest takeaway is that the hardest work isn't ML modeling, it's building reusable curation infrastructure that scales across every skill model.

### Full Theory & Reasoning

Synthesizing the project, Shopify highlights four hard-won operational lessons. First, small seed datasets punch above their weight—quality beats volume, and garbage-in-garbage-out strikes harder when LLM judges amplify seed biases. Second, mutual exclusivity in taxonomy is non-negotiable for calibration speed, label consistency, and fine-tuning stability. Third, unanimous multi-judge consensus beats loose single-model confidence scores in early-stage pipelines while edge cases are still being mapped, cleanly routing unresolved 4-model splits to human judgment.

Fourth—and most strategic for product design—refusals are product features, not failures. When an AI skill cannot fulfill a request, a hallucinated or misleading empty answer is the worst possible user experience. By contrast, a truthful refusal—ideally paired with a helpful suggestion of what to try instead—gives Sidekick's outer planner concrete signal to reroute the request (e.g., to analytics), ask a clarifying question, or guide the merchant toward a supported workflow. As Shuang Xie summarizes candidly: 'We spent a lot of time teaching the model when to say yes. We should have started with when to say no.'

Looking ahead, Shopify treats the segmentation flywheel not as a one-off patch, but as shared platform infrastructure. The exact same pattern applies whenever production traffic structurally fails to capture the failure modes a team needs to fix. Shopify is rolling this framework out across other Sidekick skill models and broader data quality problems.

While concrete details adapt per domain—different judge models, thresholds, and mutually exclusive taxonomies—the architectural skeleton remains invariant: (1) small high-quality human seed, (2) judges calibrated against that seed, (3) strict unanimous consensus gate, and (4) closed feedback loop from production back into training. The closing thesis reframes applied AI engineering: the hardest part of the project was not the machine learning itself, but building the surrounding data-curation infrastructure well enough that the model could keep improving over time.

### Principle & Rule

- **Design Refusals First and Standardize the Curation Skeleton Across Skills:** Treat structured, helpful refusals as Day-1 product requirements for every AI skill, and package seed-calibration + multi-judge consensus + flywheel ingestion as reusable platform infrastructure parameterized by domain taxonomy and thresholds. *(Every specialized skill in a planner-based assistant suffers from production survivorship bias; standardizing the 4-stage curation skeleton prevents teams from rebuilding brittle ad-hoc relabeling scripts per skill.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Four explicit lessons learned: (1) Small seed datasets punch above their weight (quality > volume; GIGO amplified), (2) Mutual exclusivity in taxonomy is non-negotiable, (3) Consensus beats confidence in early-stage pipelines (4-model splits go to humans), (4) Refusals are product features, not failures (truthful refusal + suggestion lets outer planner keep conversation productive; 'We should have started with when to say no').
- What's next: flywheel is reusable infrastructure, not a one-time fix; rolling out across other Sidekick skill models and other data quality problems.
- Per-domain parameters vary (models, thresholds, taxonomies), while the invariant shape stays the same: small high-quality seed -> calibrated judges -> unanimous consensus gate -> feedback loop back to production.
- Closing thesis: 'The hardest part of this project wasn't the ML. It was building the infrastructure around the model well enough that the model could keep improving. That's the actual work of a data flywheel.'

**What we infer for engineering:**
- Defining a shared refusal response contract across all skills (structured refusal_type from the taxonomy + human explanation + suggested_next_action) allows the outer planner to implement deterministic recovery flows without brittle string parsing.
- Standardizing curation pipelines as configuration-driven jobs (`skill_curation.yaml` specifying seed path, taxonomy schema, judge models, consensus rule, and FPR gate) turns data quality from heroics into repeatable platform engineering.

*The reusable multi-skill curation config and structured refusal contract below are original creations illustrating how to parameterize Shopify's invariant 4-stage flywheel across multiple assistant skills.*

### Worked Example (Original Created Example): Parameterized Multi-Skill Curation Pipeline Config & Planner Refusal Contract

- **Scenario:** After succeeding on customer segmentation, your platform team onboards the analytics and email-campaign skills onto the same automated curation flywheel without duplicating pipeline code.
- **Implementation:** Keep the 4-stage curation engine generic and inject per-skill declarative configs (seed URI, mutually exclusive taxonomy, judge ensemble, consensus threshold) alongside a typed refusal payload that tells the outer planner how to recover.

```text
# skill_curation.yaml (Domain-Parameterized Flywheel Config)
skill: analytics_query_gen
seed_dataset: s3://curation-seeds/analytics/v1_gold_1200.jsonl
taxonomy_mutually_exclusive:
  - solvable_with_more_context   # Planner fetches missing store/date context
  - missing_capability           # Metric not tracked in Shopify analytics schema
  - wrong_skill                  # Route to segmentation or email skill
  - ambiguous                    # Ask merchant clarifying question
judges: [frontier-a, frontier-b, frontier-c, frontier-d]
consensus_policy: unanimous_verdict_and_reasoning
gates: { min_judge_kappa: 0.75, max_refusal_fpr: 0.05 }

# Structured Refusal Contract returned to Outer Planner:
# {"status":"refusal","category":"missing_capability",
#  "reason":"Customer occupation is not stored.",
#  "suggested_alternative":"Segment by customer tags or purchase history instead."}
```

- **Outcome:** New assistant skills adopt refusal-aware data curation in days instead of months, while the outer planner turns every truthful refusal into a productive next turn.

### How to Apply Step by Step

1. Write refusal specifications and recovery suggestions into the product spec BEFORE fine-tuning your first skill checkpoint ('start with when to say no').
2. Define a uniform structured refusal contract between specialized skill models and the outer planner (category, user-safe explanation, suggested alternative).
3. Extract the 4-stage curation skeleton (seed loader, few-shot calibrator, multi-judge unanimous consensus gate, human disagreement queue) into a shared platform service.
4. Onboard each additional skill via declarative domain config (custom taxonomy, seed dataset, judge panel, and FPR/kappa promotion gates).

- **Where to use:** Multi-skill AI assistants, agentic platforms, and enterprise ML teams operating multiple fine-tuned models that share recurring data-quality blind spots.
- **When NOT to use:** Single-purpose, one-off prototypes where building a generalized platform engine before validating product-market fit would be premature over-engineering.
- **Verification check:** Verify that onboarding a second skill requires only new domain config + human seed (zero core pipeline rewrites) and that the outer planner cleanly handles every refusal category in end-to-end tests.

### Trade-Offs

- **Build shared curation infrastructure early vs. custom scripts per skill?** Validate the 4-stage shape on one high-impact skill first (as Shopify did with customer segmentation), then extract shared infrastructure once the taxonomy/consensus pattern proves lift—avoiding both premature abstraction and per-skill fragmentation.
- **Terse refusal ('Cannot do that') vs. actionable refusal with alternative suggestion?** Actionable refusals require slightly richer annotation guidelines and planner coordination, but prevent conversation dead-ends and convert unsupported asks into successful adjacent workflows.

### Common Mistakes & Anti-Patterns

- Treating refusal training as a late post-launch patch after users already lose trust from silent zero-result hallucinations.
- Over-investing in model-architecture tweaks while leaving production logs disconnected from retraining in static dashboards.

### Knowledge Connections

- **[updates] ai-engineering** (rag-and-agents): Demonstrates how structured skill refusals (wrong skill, missing context, missing capability, ambiguous) act as essential control signals inside two-layer planner-plus-skill agentic systems.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirms PRAG Ch. 4 ('Dead Programs Tell No Lies'): failing honestly and explicitly early is vastly safer than emitting plausible-looking corrupted results.

---

## Diagrams & Visual Models

### Figures 3 & 4 (Combined & Inspected) — 4-Judge Unanimous Consensus Gate & 3-Stage Annotation Pipeline

- **What it shows:** How a merchant request + context is evaluated independently by Frontier LLMs A, B, C, and D (few-shot calibrated on the Toloka seed), gated by strict 4/4 unanimous verdict-and-reasoning consensus, and routed through the sequential 3-gate annotation pipeline (Ambiguous? -> Solvable? -> Correct?) to keep, replace, clarify, or opt out.
- **How to read:** Read top to bottom: first the Toloka seed calibrates all 4 judges independently; next, any split verdict or reasoning mismatch exits to the right (dropped / human review); only 4/4 unanimous judgments proceed down the 3 sequential diamond gates into one of four terminal dataset actions.
- **Key insight:** Separating ambiguity before solvability, and gating every automated label edit on 4/4 unanimous verdict+reasoning consensus, keeps precision high and prevents conflicting labels from polluting fine-tuning.

```text
        [ Toloka Gold Seed: ~600 Standard + 602 Refusals ]
                         | (few-shot calibration)
                         v
            [ Merchant Request + Context ]
                         |
         +---------------+---------------+---------------+
         v               v               v               v
   [Frontier A]    [Frontier B]    [Frontier C]    [Frontier D]
         +---------------+---------------+---------------+
                         |
                         v
        /================================================\
        |  4/4 UNANIMOUS VERDICT + CONSISTENT REASONING? |
        \================================================/
                | NO                              | YES
                v                                 v
     [ DROP / ESCALATE TO HUMAN ]           < Ambiguous? >
     (Precision > Recall)                  / YES        \ NO
                                          v              v
                               [Ask for clarification]  < Solvable? >
                                                       / NO       \ YES
                                                      v            v
                                                  [Opt Out]   < Correct? >
                                                  (Refusal)   / YES     \ NO
                                                             v           v
                                                    [Original Label] [Annotated Data]
```

### Figures 5 & 8 (Combined & Inspected) — Closed-Loop Production Flywheel & Inspected Per-Judge Ground-Truth Benchmarks

- **What it shows:** Left/top shows the continuous deployment-to-curation flywheel (deploy -> live traffic & novel edge cases -> 4-judge consensus curation -> cleaner corpus -> retrain). Bottom reproduces the exact inspected Figure 8 performance bars for Frontier LLMs A, B, C, and D across Overall Accuracy, Standard Query Precision, and Refusal Query Precision (all clearing Cohen's kappa > 0.75).
- **How to read:** Follow the clockwise loop to see how each deployment funds a bigger, cleaner corpus, then inspect the bottom table comparing each judge's strengths (A/B highest on Refusal Precision at 94.3%–95.6%; C/D strongest on Standard Query Precision at 88.5%–89.4%).
- **Key insight:** Heterogeneous frontier judges exhibit complementary precision strengths across standard vs. refusal queries—explaining why unanimous 4-model consensus beats any single judge and lifts controlled pass rate from 0.762 to 0.798.

```text
                   +-------------------------------+
      +----------->|  1. Deploy Fine-Tuned Skill   |-----------+
      |            |  (0.619 -> 0.798 | 4.6% FPR)  |           |
      |            +-------------------------------+           v
+-----+-------------------------+              +-------------------------------+
| 4. Bigger, Cleaner Corpus     |              | 2. Sample Production Traffic  |
|    -> Next Fine-Tuning Cycle  |              | (new phrasings & edge cases)  |
+-------------------------------+              +---------------+---------------+
      ^                                                        |
      |            +-------------------------------+           |
      +------------| 3. 4-Judge Unanimous Curation |<----------+
                   | (accept 4/4 | drop splits)    |
                   +-------------------------------+

FIGURE 8 — INSPECTED JUDGE PERFORMANCE VS. TOLOKA GROUND TRUTH (All kappa > 0.75):
Model          | Overall Acc | Standard Query Prec | Refusal Query Prec
---------------+-------------+---------------------+-------------------
Frontier LLM A |    88.5%    |        84.0%        |       94.3%
Frontier LLM B |    89.6%    |        84.9%        |       95.6%
Frontier LLM C |    88.4%    |        89.4%        |       87.5%
Frontier LLM D |    90.4%    |        88.5%        |       92.4%
```

## Production-Only Training vs. Naive Merge vs. 4-Judge Consensus Flywheel

| Dimension | Production-Only SFT | Naive Merge (Prod + Toloka) | Shopify 4-Judge Consensus Flywheel |
| --- | --- | --- | --- |
| Refusal coverage | 0% (success-only survivorship bias) | ~602 refusals diluted in tens of thousands of logs | Continuous refusal + clarification coverage across full corpus |
| Cross-source label conflicts | Hidden (impossible queries logged as valid) | Severe: identical queries carry opposite labels | Resolved via few-shot calibrated 4/4 unanimous consensus |
| Training & generation stability | Stable on common queries; hallucinates zero-result queries | Degraded stability and worse generation quality | Stabilized training and higher token prediction accuracy |
| Segmentation evaluation score | 0.619 (zero-refusal baseline) | 0.762 (same refusal-aware starting point) | 0.798 (+28.9% vs. prod; +0.036 vs. naive merge); 86.3% ref. acc / 4.6% FPR |
| Handling ambiguous edge cases | Improvises badly with silent empty results | Contradictory gradients with no escalation | Disagreements dropped & escalated to humans; 4 mutually exclusive buckets |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] ai-engineering#dataset-engineering** (2026-06-15): Updates AIE Ch. 8 with 2026 production evidence showing why success-only logs blind fine-tuned domain skills to refusals, why naive merging (~1,202 human labels into tens of thousands of logs) destabilizes training via label collisions, and how a small seed + 4-judge consensus curation lifts controlled pass rate from 0.762 to 0.798.
- **[CONFIRMS] ai-engineering#evaluation-methodology** (2026-06-15): Confirms AIE Ch. 3's guidance on calibrating AI judges against human ground truth: few-shot seed calibration delivered 88.4%–90.4% accuracy and Cohen's kappa > 0.75 across four frontier LLMs, while strict unanimous verdict+reasoning consensus outperformed single-judge confidence scores.
- **[UPDATES] ai-engineering#ai-architecture-user-feedback** (2026-06-15): Extends AIE Ch. 10 on production data flywheels by demonstrating how live merchant interactions—including partial phrasings and novel impossible queries—move from passive monitoring dashboards into a consensus-gated retraining pipeline where refusals empower an outer planner.
- **[UPDATES] philosophy-design#define-errors-out-of-existence** (2026-06-15): Adds a crucial AI-UX nuance to Ousterhout's principle: silently swallowing an impossible user query into a valid-syntax zero-result response ('0 customers matched') misleads users, making explicit, categorized refusals a first-class product feature rather than an error to hide.
