---
name: llm-judge-consensus-curation
description: "Use when fine-tuning a domain-specific LLM skill on production logs that lack refusal/edge-case coverage, or when merging newly annotated behavioral data into a large legacy corpus. Designs a high-leverage human seed, mutually exclusive taxonomy, few-shot calibrated multi-judge unanimous consensus gate, 3-stage annotation pipeline, controlled ablation checks, and a closed production flywheel."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Teaching Sidekick to say no: automated data curation with LLM judge consensus (Shuang Xie · Shopify, 2026-06-15)"
  source_sections: "Sec. 2: Why Naive Dataset Merging Fails: Contradictory Labels vs. High-Leverage Seeds; Sec. 3: Calibrated 4-Judge Unanimous Consensus and Mutually Exclusive Taxonomy; Sec. 4: Closing the Production Data Flywheel and Controlled Empirical Outcomes; Sec. 5: Refusals as Product Features and Reusable Multi-Skill Curation Infrastructure"
  domain: "applied-ai-evals"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/llm-judge-consensus-curation"
  raw_url: "https://software-engineering-brain.vercel.app/skills/llm-judge-consensus-curation/SKILL.md"
---

# LLM Judge Consensus Data Curation & Refusal Flywheel

> Source: **Teaching Sidekick to say no: automated data curation with LLM judge consensus (Shuang Xie · Shopify, 2026-06-15)** — Sec. 2: Why Naive Dataset Merging Fails: Contradictory Labels vs. High-Leverage Seeds; Sec. 3: Calibrated 4-Judge Unanimous Consensus and Mutually Exclusive Taxonomy; Sec. 4: Closing the Production Data Flywheel and Controlled Empirical Outcomes; Sec. 5: Refusals as Product Features and Reusable Multi-Skill Curation Infrastructure.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never naively merge a small refusal dataset into production logs; calibrate a heterogeneous panel of frontier LLM judges on a high-precision human seed over a mutually exclusive taxonomy and gate all automated label changes on unanimous verdict-plus-reasoning consensus.

## Workflow checklist

Progress:
- [ ] Step 1: Audit existing production SFT logs for success-only survivorship bias and measure explicit refusal / impossible-request coverage before training.
- [ ] Step 2: Curate a small, balanced, expert-verified human seed dataset (~1,000–1,500 examples, ~50/50 standard vs. refusal) and eliminate seed ambiguities before scaling.
- [ ] Step 3: Define a strictly mutually exclusive taxonomy (e.g., solvable-with-more-context, missing-capability, wrong-skill, ambiguous) ordered into a sequential decision tree (Ambiguous? -> Solvable? -> Original Label Correct?).
- [ ] Step 4: Calibrate 3–4 heterogeneous frontier LLM judges with few-shot seed examples and verify each judge individually reaches >=85% accuracy and Cohen's kappa > 0.75 on held-out seed data.
- [ ] Step 5: Enforce 100% unanimous consensus on BOTH verdict and consistent reasoning before accepting any automated label change; drop split votes into a human review queue to protect precision over recall.
- [ ] Step 6: Validate every flywheel retraining cycle with a same-baseline ablation against naive merging plus a manual behavioral audit checking refusal accuracy and false positive refusal rate (target FPR <= 5%).

## Structural blueprint

```text
Human Gold Seed (~1,200 balanced, zero-ambiguity examples)
  ├──> Few-Shot Calibrate 4 Heterogeneous Frontier Judges (validate kappa > 0.75)
  └──> Sweep Full Production Corpus + New Live Traffic Samples
         └──> Unanimous Gate (4/4 agree on Verdict + Consistent Reasoning)
                ├── Split vote -> Drop & Escalate to Human Queue (refresh seed)
                └── Unanimous  -> Sequential 3-Gate Router:
                      [1] Ambiguous?  --Yes--> Ask for clarification
                      [2] Solvable?   --No---> Opt Out (structured refusal + alternative)
                      [3] Correct?    --Yes--> Keep Original | --No--> Annotated Data
  └──> Fine-Tune Skill -> Gate on Same-Baseline Ablation + Manual FPR <= 5% -> Deploy -> Repeat
```

## Gotchas & LLM anti-patterns

- Naively appending a small human refusal set to tens of thousands of production logs injects opposite labels for semantically identical queries, degrading stability.
- Skipping few-shot calibration lets frontier judges rely on generic world assumptions instead of your product's actual schema and capabilities.
- Checking only verdict agreement without verifying consistent reasoning allows judges to agree accidentally for conflicting causes.
- Allowing overlapping taxonomy definitions (e.g., blurred line between 'wrong skill' and 'missing capability') spikes judge disagreement and corrupts downstream labels.
- Trusting single-judge self-reported confidence scores instead of multi-judge unanimous consensus in early-stage pipelines introduces silent false refusals.
- Celebrating a headline score lift over a zero-refusal baseline without a controlled same-baseline ablation against naive merging masks whether curation actually helped.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Verify every judge achieves Cohen's kappa > 0.75 on a held-out seed slice, confirm zero high-similarity (>0.90) opposite-label collisions remain in the curated training corpus, and require the curated checkpoint to beat a same-baseline naive-merge control while holding manual false-positive refusal rate <= 5%.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Design structured refusals and recovery suggestions before your first fine-tuning run: in planner-plus-skill architectures, an honest typed refusal (wrong_skill, missing_capability, solvable_with_more_context, ambiguous) is far more valuable than a hallucinated zero-result query.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/shopify-sidekick-llm-judge-curation#naive-merge-label-conflicts-and-seed-dataset
- Interactive section: https://software-engineering-brain.vercel.app/articles/shopify-sidekick-llm-judge-curation#calibrated-llm-judge-consensus-and-taxonomy
- Interactive section: https://software-engineering-brain.vercel.app/articles/shopify-sidekick-llm-judge-curation#closed-loop-data-flywheel-and-empirical-outcomes
- Interactive section: https://software-engineering-brain.vercel.app/articles/shopify-sidekick-llm-judge-curation#refusals-as-product-features-and-reusable-curation-infrastructure
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/shopify-sidekick-llm-judge-curation.md
- Original primary source: https://shopify.engineering/sidekick-curation
