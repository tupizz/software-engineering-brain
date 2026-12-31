---
name: rlvr-high-res-task-triage
description: "Use when designing difficulty filters, curricula, stopping criteria, or reward verifiers for GRPO/RLVR post-training runs, or when diagnosing why hard prompts appear stuck. Replaces noisy low-N filtering with high-resolution baseline profiling (256+ rollouts), differential strict-vs-lenient parser audits, early within-group density telemetry (>=2/8 hits), hard-band slope tracking, and staged re-probing of 0-solve prompts."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Unlearnability in RLVR: What More Samples Reveal About Hard Tasks (Chinmaya Andukuri and Guga Gogia · Collinear, 2026-10-27)"
  source_sections: "Sec. 1: High-Resolution RLVR Measurement and the Bimodal Learned-vs-Stuck Split; Sec. 2: Cross-Seed Reproducibility, Base-Difficulty AUC, and Rollout-Budget Asymmetry; Sec. 3: Slow Continued Learning on Hardest Tasks and 20% Recovery of 0/256 Prompts; Sec. 4: Within-Group Rollout Density: Why >=2/8 Early Hits Predict Learning; Sec. 5: Reward-Parser Artifacts vs. True Persistent Unlearnability"
  domain: "applied-ai-evals"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/rlvr-high-res-task-triage"
  raw_url: "https://software-engineering-brain.vercel.app/skills/rlvr-high-res-task-triage/SKILL.md"
---

# High-Resolution RLVR Task Triage & Verifier Auditing

> Source: **Unlearnability in RLVR: What More Samples Reveal About Hard Tasks (Chinmaya Andukuri and Guga Gogia · Collinear, 2026-10-27)** — Sec. 1: High-Resolution RLVR Measurement and the Bimodal Learned-vs-Stuck Split; Sec. 2: Cross-Seed Reproducibility, Base-Difficulty AUC, and Rollout-Budget Asymmetry; Sec. 3: Slow Continued Learning on Hardest Tasks and 20% Recovery of 0/256 Prompts; Sec. 4: Within-Group Rollout Density: Why >=2/8 Early Hits Predict Learning; Sec. 5: Reward-Parser Artifacts vs. True Persistent Unlearnability.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Profile base difficulty with hundreds of rollouts (e.g., N=256) and run a differential lenient-vs-strict reward-parser audit before filtering any hard or 0-solve RLVR prompts.

## Workflow checklist

Progress:
- [ ] Step 1: Size your baseline evaluation rollout budget `N` from binomial math around your target cutoff `tau` (e.g., `N >= 256` for `tau = 10%` so `P(0/N | p=tau) = 1e-12` instead of 43% at `N=8`).
- [ ] Step 2: Front-load your highest rollout budget onto the base policy checkpoint (where difficult tasks crowd into 0–10%) rather than spending equal N everywhere while starving baseline measurement.
- [ ] Step 3: Run a differential strict-vs-lenient verifier audit on base and stuck-bucket rollouts to catch formatting false negatives (percentages, units, LaTeX/matrix delimiters, whitespace) before they zero out GRPO rewards across every seed.
- [ ] Step 4: Retain 0/N base prompts in a mixed-difficulty or staged re-probe pool instead of deleting them permanently (~20% of 0/256 prompts wake up via mixed-pool training and cross-task transfer).
- [ ] Step 5: Log per-prompt peak positive count inside each training group during early steps (e.g., `>=2/8` in steps 1–20) conditioned inside narrow base-difficulty bands to separate thriving learners from signal-starved prompts.
- [ ] Step 6: Evaluate stopping criteria separately on the hardest base-difficulty band's recent slope (e.g., last 20 steps) so easy-task saturation never prematurely halts slow-climbing hard prompts.
- [ ] Step 7: Verify persistent stuckness across at least 2 independent data-ordering seeds (both before and after parser cleanup) before attributing failure to model capacity or launching rollout-amplification A/B interventions.

## Structural blueprint

```text
STEP 0 (Baseline Telescope, N=256 once)
  ├─> Differential Parser Audit (strict vs. lenient/symbolic) -> Fix format bugs BEFORE RL
  └─> Stratify Base Bands: 0/256 | (0,2%] | (2,5%] | (5,10%) | >=10%
        (Keep 0/256 in mixed/re-probe pool — DO NOT DELETE)

STEPS 1..20 (Early GRPO Telemetry, G=8)
  └─> Track per-prompt peak_correct_in_group:
        ├─ >=2/8 within matched band -> High-probability learner (~83% on 0/256)
        └─ <=1/8 persistently        -> Candidate for randomized rollout-amplification A/B

CHECKPOINTS (Every 20 steps, asymmetric N=64..256)
  ├─> Check hard-band delta vs. ceiling (256 - base): keep training if slope > 0
  └─> Post-Run 2-Seed Stuck Audit (<10%): re-run lenient parser -> isolate ~90% true stuck core
```

## Gotchas & LLM anti-patterns

- Reusing the training group size (G=8) or a small 32-rollout eval to filter hard prompts—at p=10%, n=8 gives 43% false zeros (AUC 0.60) and n=32 still loses 0.11 AUC (0.72 vs. 0.83).
- Trusting a high global ROC AUC (0.83) as proof that base difficulty explains individual hard-task outcomes, when the hardest band is still roughly a coin toss.
- Permanently deleting 0-base-solve prompts on Day 0, discarding ~20% of frontier tasks that cross 10% once neighbouring-task updates shift model weights.
- Trusting a 97.6% dataset-wide parser agreement rate without inspecting the stuck bucket—where the 2.4% global discrepancy concentrates into ~10% of all stuck tasks (including 0% -> 87% flips).
- Mistaking perfect cross-seed reproducibility of stuck prompts for model incapacity when a strict training parser deterministically zeros out the same valid answers on every seed.
- Stopping RL when dataset-mean reward flattens even though the hardest base-difficulty band is still climbing steeply (+18/256 in the final 20 steps).

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Verify (1) baseline eval `N` satisfies `P(0/N | p=tau) < 0.001`, (2) strict-vs-lenient audit on stuck tasks shows <1% format-only flips with 0 false positives, (3) 0/N tasks remain tracked in a mixed/re-probe pool, and (4) checkpoint reports separate hard-band slope and within-band >=2/8 telemetry across 2 seeds.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When using coding agents to implement RLVR reward parsers, explicitly require differential property tests against a symbolic/lenient oracle (e.g., SymPy, canonical ASTs, unit normalizers) on real model rollouts—agents naturally write brittle exact-string parsers that silently create 100%-reproducible 'unlearnable' tasks.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/collinear-unlearnability-rlvr#high-resolution-rlvr-measurement
- Interactive section: https://software-engineering-brain.vercel.app/articles/collinear-unlearnability-rlvr#reproducibility-and-difficulty-limits
- Interactive section: https://software-engineering-brain.vercel.app/articles/collinear-unlearnability-rlvr#slow-learning-and-zero-solve-recovery
- Interactive section: https://software-engineering-brain.vercel.app/articles/collinear-unlearnability-rlvr#within-group-signal-density
- Interactive section: https://software-engineering-brain.vercel.app/articles/collinear-unlearnability-rlvr#grader-artifacts-and-verifier-auditing
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/collinear-unlearnability-rlvr.md
- Original primary source: https://blog.collinear.ai/p/unlearnability-in-rlvr-what-more
