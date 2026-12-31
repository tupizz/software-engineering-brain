---
name: golden-baseline-agent-eval
description: "Use when evaluating coding agents, auditing vendor SWE-bench claims, or comparing LLM models on real repository PR mergeability. Produces a blinded wave-review protocol calibrated against historical merged human golden patches, a severity-ordered rejection taxonomy, econometric ordering-bias checks, and honest level-vs-trend statistical reporting."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Many SWE-bench-Passing PRs Would Not Be Merged into Main (Parker Whitfill, Cheryl Wu, Joel Becker, and Nate Rush · METR, 2026-03-10)"
  source_sections: "Sec. 1: The Benchmark-to-Mergeability Gap and Explicit Non-Claims; Sec. 2: Blinded Maintainer Review Protocol, Golden-Baseline Normalization, and Methodological Hygiene; Sec. 3: Why Test-Passing AI PRs Get Rejected: Severity Taxonomy and Cross-Model Trajectories; Sec. 4: Nine Robustness Checks, Wave-Order Econometrics, and the ~7× Time-Horizon Overstatement"
  domain: "ai-native-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/golden-baseline-agent-eval"
  raw_url: "https://software-engineering-brain.vercel.app/skills/golden-baseline-agent-eval/SKILL.md"
---

# Golden-Baseline Blinded Maintainer Evaluation for Coding Agents

> Source: **Many SWE-bench-Passing PRs Would Not Be Merged into Main (Parker Whitfill, Cheryl Wu, Joel Becker, and Nate Rush · METR, 2026-03-10)** — Sec. 1: The Benchmark-to-Mergeability Gap and Explicit Non-Claims; Sec. 2: Blinded Maintainer Review Protocol, Golden-Baseline Normalization, and Methodological Hygiene; Sec. 3: Why Test-Passing AI PRs Get Rejected: Severity Taxonomy and Cross-Model Trajectories; Sec. 4: Nine Robustness Checks, Wave-Order Econometrics, and the ~7× Time-Horizon Overstatement.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never equate automated unit-test pass rates with real-world mergeability; calibrate blinded maintainer reviews against historical merged human golden patches and disaggregate rejections by severity before picking a coding agent.

## Workflow checklist

Progress:
- [ ] Step 1: Recruit active maintainers of the target repositories (not outside raters) and run reviews inside their native GitHub/GitLab PR workflow across non-overlapping issue waves.
- [ ] Step 2: Embed a blinded sample of original merged human PRs ('golden patches') alongside agent PRs—telling reviewers only that some PRs are human—to measure the baseline human acceptance rate.
- [ ] Step 3: Strip stray harness/debug artifacts uniformly before review, explicitly document any realism exceptions (e.g., missing CI or waived PR tests), and spot-check ~25–30 test-failing patches to bound automated-grader false negatives.
- [ ] Step 4: Require structured review metadata on every PR: Accept/Request Changes, primary rejection bucket (`code_quality`, `breaks_other_code`, `core_functionality`, `other`), continuous `progress` (0–100%), `review_time`, `baseline_from_scratch_time`, and `confidence` (1–10).
- [ ] Step 5: Report raw merge rates, golden-baseline-normalized merge rates (`raw / golden_rate`), conditional merge rates among test-passing PRs, and a soft progress bar (`>=80%`) with patch-level 95% bootstrap confidence intervals.
- [ ] Step 6: Run robustness checks before finalizing conclusions: wave-order fixed-effects regression (`merged ~ wave + C(model) + C(issue)`), per-repository splits, SOTA-only sensitivity, and explicit caveats on any time-horizon (`T50`) extrapolation.

## Structural blueprint

```text
Historical Repo Issues (Representative Subset)
  ├─> Automated Test Grader (spot-check ~30 fails to bound false negatives)
  └─> Blinded GitHub Review Waves (1 issue max per wave; active maintainers)
        ├── AI Passing PRs (debug artifacts stripped uniformly)
        └── Golden Human PRs (previously merged; noise calibration baseline)
              │
              ▼ Structured Review Rubric
              ├── Decision: Merge vs. Request Changes
              ├── Severity Bucket: Code Quality | Other | Breaks Other Code | Core Fn
              └── Continuous: Progress (0-100%) | Review Min | Baseline Min | Confidence
              │
              ▼ Statistical & Robustness Layer
              ├── Golden-Normalized Rate (raw / golden) + 95% patch bootstrap CIs
              ├── Progress >= 80% Check + Conditional Rate + Per-Repo / SOTA-only Slices
              └── Wave-Order FE Audit (`merged ~ wave + Model FE + Issue FE`)
```

## Gotchas & LLM anti-patterns

- Skipping the blinded golden human baseline—making it impossible to separate strict human review subjectivity (only 68% merged in METR's study) from genuine agent errors.
- Using single-shot rejection rates to declare a permanent model capability ceiling without testing CI integration, repo conventions, or review-feedback iteration loops.
- Comparing models only by scalar automated-test scores and missing massive code-quality divergence (e.g., GPT-5 matching Claude Opus 4 on automated tests while suffering far more code-quality rejections).
- Treating noisy rate-of-improvement slopes (e.g., 9.6 pp/yr at 10% significance or −158 to +2 month doubling-time CIs) as equally proven as robust level gaps.
- Forgetting to clean stray debug files or failing to log realism exceptions (like disabled CI or waived test requirements), which silently biases comparisons.
- Ignoring `review_time` vs. `baseline_from_scratch_time`—an agent that generates many rejected PRs can make senior maintainers slower overall even at 40–50% test pass rates.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Confirm the evaluation outputs: (1) golden human baseline merge rate and >=80% progress rate, (2) raw + golden-normalized + conditional agent merge rates with 95% bootstrap CIs, (3) stacked failure-bucket breakdown per model, and (4) wave-order fixed-effects p-value showing no statistically significant ordering bias.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

In METR's 2026 data, a ~24 pp linear gap between automated tests and maintainer merges translated into a ~7× drop in effective task time horizon for Claude Sonnet 4.5 (~50 min → ~8 min). Always check how your accuracy gap maps onto task duration before letting agents loose on multi-hour tickets.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/metr-swe-bench-prs-not-merged#benchmark-vs-maintainer-gap
- Interactive section: https://software-engineering-brain.vercel.app/articles/metr-swe-bench-prs-not-merged#blinded-maintainer-review-methodology
- Interactive section: https://software-engineering-brain.vercel.app/articles/metr-swe-bench-prs-not-merged#rejection-taxonomy-and-model-trajectories
- Interactive section: https://software-engineering-brain.vercel.app/articles/metr-swe-bench-prs-not-merged#robustness-checks-and-time-horizon-overstatement
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/metr-swe-bench-prs-not-merged.md
- Original primary source: https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/
