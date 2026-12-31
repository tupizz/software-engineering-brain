---
name: llm-surrogate-ab-calibration
description: "Use when evaluating, calibrating, or governing LLM predictions as proxies in A/B testing pipelines. Enforces Surrogacy and Comparability causal gates, blocks human-test substitution on novel UI/pricing/algorithmic interventions, averages multi-draw LLM predictions against temperature measurement error, fits nonlinear tree calibrators (RF/GBT) verified by held-out experiment falsification tests, pins calibration TTLs (<=6 months) against model drift, and routes LLM outputs safely into idea screening and variance-reduction covariates."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "When Can LLMs Replace Humans in A/B Tests? (Sebastian Ankargren, Joel Persson, and Mårten Schultzberg · Spotify, 2026-08-13)"
  source_sections: "Sec. 2: The Two Formal Conditions: Surrogacy and Comparability; Sec. 3: Nonlinear ML Calibration, Held-Out Falsification & Measurement-Error Averaging; Sec. 5: The Historical-Data Paradox, Model Drift & Temporal Bias; Sec. 6: Constructive Roles: Pre-Experiment Idea Filtering & Variance Reduction"
  domain: "applied-ai-evals"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/llm-surrogate-ab-calibration"
  raw_url: "https://software-engineering-brain.vercel.app/skills/llm-surrogate-ab-calibration/SKILL.md"
---

# LLM Surrogate A/B Calibration & Hybrid Experimentation Protocol

> Source: **When Can LLMs Replace Humans in A/B Tests? (Sebastian Ankargren, Joel Persson, and Mårten Schultzberg · Spotify, 2026-08-13)** — Sec. 2: The Two Formal Conditions: Surrogacy and Comparability; Sec. 3: Nonlinear ML Calibration, Held-Out Falsification & Measurement-Error Averaging; Sec. 5: The Historical-Data Paradox, Model Drift & Temporal Bias; Sec. 6: Constructive Roles: Pre-Experiment Idea Filtering & Variance Reduction.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never substitute uncalibrated or linearly calibrated LLM predictions for randomized human A/B outcomes; restrict surrogates to homogeneous in-distribution screening or pre-treatment variance-reduction covariates while keeping causal identification by design.

## Workflow checklist

Progress:
- [ ] Step 1: Run the Novelty & Causal Gate first: list every treatment channel (copy, layout, latency, pricing, ranking) and HARD-REJECT LLM replacement for novel UI paradigms, pricing models, algorithms, or any channel invisible to the LLM prompt (Surrogacy breach).
- [ ] Step 2: Audit historical homogeneity before fitting any calibrator: require hundreds of completed human A/B tests from the exact same surface and logging schema (never pool heterogeneous product surfaces).
- [ ] Step 3: Mitigate sampling-temperature measurement error by drawing K >= 5–10 repeated LLM predictions per experimental unit and averaging them before calibration.
- [ ] Step 4: Split historical archives strictly by `experiment_id` (preferably chronologically) and fit flexible nonlinear calibrators (Random Forest or Gradient-Boosted Trees) rather than linear OLS.
- [ ] Step 5: Execute an experiment-level held-out falsification test comparing calibrated LLM ATEs against observed human ATEs; reject the calibrator if the null of zero difference is rejected (e.g., `|z| >= 1.96`).
- [ ] Step 6: Pin calibration artifacts to exact immutable model snapshot, prompt hash, and logging schema with a <=180-day TTL, backed by a standing sentinel allocation of fresh human A/B tests to detect drift and avoid temporal bias.
- [ ] Step 7: Default production usage to the two bias-safe constructive roles: (1) upstream idea filtering (with wild-card pass-through) and (2) strictly pre-treatment CUPED/regression covariates for variance reduction inside randomized human A/B tests.

## Structural blueprint

```text
Candidate Experiment Proposal
  ├── [Gate 1: Novelty & Surrogacy DAG Check]
  │     ├── Novel UI / Pricing / Algorithm / Hidden Channel? --> MANDATORY Live Human A/B
  │     └── Incremental In-Distribution Copy on Homogeneous Archive? --> Continue
  ├── [Stage 2: Measurement-Error Control]
  │     └── Draw K repeated LLM predictions per unit -> compute mean(S_i)
  ├── [Stage 3: Nonlinear Calibration & Held-Out Falsification]
  │     ├── Split by experiment_id (temporal hold-out)
  │     ├── Fit RF / GBT on (mean(S_i), pre-treatment X) -> human Y (NOT OLS)
  │     └── Falsification test on held-out ATEs (|z| < 1.96 required; else REJECT)
  ├── [Stage 4: Drift Governance]
  │     └── Pin (model_snapshot, prompt_hash, schema_hash) | TTL <= 180d | Sentinel human tests
  └── [Stage 5: Safe Production Deployment]
        ├── Role A: Pre-filter weak drafts before consuming traffic slots (+ wild-card %)
        └── Role B: Strictly pre-treatment LLM covariate for CUPED variance reduction in human A/B
```

## Gotchas & LLM anti-patterns

- Using raw LLM predictions directly in A/B analyses: causes severe systematic attenuation toward zero (recovering only 39% of human ATEs on Upworthy) and kills winning features.
- Fitting linear OLS calibration instead of nonlinear tree ensembles: OLS failed Spotify's held-out falsification test at 3.8 standard errors from the human benchmark.
- Splitting calibration train/validation sets by row instead of by `experiment_id`, leaking experiment-level context and letting broken calibrators falsely pass validation.
- Querying a single stochastic LLM draw per unit, injecting sampling-temperature measurement error that attenuates effects and inflates variance.
- Pinning a calibrator to a rolling provider alias (e.g., `gpt-4o-mini` without date snapshot) or reusing stale >6-month calibrations across silent model updates and seasonal drift.
- Inserting treatment-dependent (post-treatment) LLM predictions into naive CUPED variance reduction, which breaks unbiasedness by design.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Verify that (1) experiment-grouped held-out falsification passes (`|z| < 1.96`), (2) K-draw averaging measurably reduces prediction variance, (3) any CUPED LLM covariate passes an A/A balance test with zero treatment correlation, and (4) calibration serving hard-fails on model-snapshot drift or age >180 days.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When a stakeholder asks 'can an LLM replace our A/B tests?', reframe immediately from replacement to acceleration: pair LLM pre-screening + pre-treatment variance-reduction covariates with live randomized user tests so you capture speed gains without ever trading causal identification by design for untestable assumptions.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/spotify-llms-replace-humans-ab-tests#surrogacy-and-comparability-conditions
- Interactive section: https://software-engineering-brain.vercel.app/articles/spotify-llms-replace-humans-ab-tests#nonlinear-calibration-and-measurement-error
- Interactive section: https://software-engineering-brain.vercel.app/articles/spotify-llms-replace-humans-ab-tests#data-paradox-and-calibration-drift
- Interactive section: https://software-engineering-brain.vercel.app/articles/spotify-llms-replace-humans-ab-tests#llms-as-experiment-accelerators-not-replacements
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/spotify-llms-replace-humans-ab-tests.md
- Original primary source: https://engineering.atspotify.com/2026/8/when-can-llms-replace-humans-in-a-b-tests
