---
name: offline-eval-shipping-gate
description: "Use when a team proposes skipping online A/B tests and making Ship/Kill product decisions from offline LLM evals alone. Audits homogeneity against Simpson's paradox, de-attenuates measurement error with meta-analytic R², checks LLM judges for arm-dependent bias, derives surrogacy-scaled Kill/A/B/Ship thresholds, and configures a random A/B audit pool to detect post-deployment drift."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "When Can You Ship on Offline Evals Alone? (Mårten Schultzberg (Principal Product Manager, Data Science) · Spotify, 2026-11-19)"
  source_sections: "Sec. 1: Formalizing Eval-Only Shipping Risk and the Four-Assumption Working Model; Sec. 2: Measurement-Error Attenuation: Why Noise Hides Strong Offline-Online Surrogacy; Sec. 3: Constructing a Three-Way Kill / A/B Test / Ship Decision Gate; Sec. 4: Two Silent Killers of Eval Gates: Simpson's Paradox Pooling and Arm-Dependent Judge Bias; Sec. 5: Post-Deployment Censoring, Random Audit Pools, and Spotify's Production Verdict"
  domain: "applied-ai-evals"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/offline-eval-shipping-gate"
  raw_url: "https://software-engineering-brain.vercel.app/skills/offline-eval-shipping-gate/SKILL.md"
---

# Offline-Eval Shipping Gate Calibration & Drift Audit

> Source: **When Can You Ship on Offline Evals Alone? (Mårten Schultzberg (Principal Product Manager, Data Science) · Spotify, 2026-11-19)** — Sec. 1: Formalizing Eval-Only Shipping Risk and the Four-Assumption Working Model; Sec. 2: Measurement-Error Attenuation: Why Noise Hides Strong Offline-Online Surrogacy; Sec. 3: Constructing a Three-Way Kill / A/B Test / Ship Decision Gate; Sec. 4: Two Silent Killers of Eval Gates: Simpson's Paradox Pooling and Arm-Dependent Judge Bias; Sec. 5: Post-Deployment Censoring, Random Audit Pools, and Spotify's Production Verdict.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Default to pairing fast offline evals with online A/B tests; only allow eval-only Ship/Kill decisions inside a verified homogeneous change class with meta-analytically de-attenuated R², proven arm-independent judging, surrogacy-scaled thresholds, and a permanent random A/B audit pool on Ship and Kill tails.

## Workflow checklist

Progress:
- [ ] Step 1: Archive paired historical observations for one target online metric including BOTH point deltas and standard errors (offline sampling/judge SE + online A/B SE), tagged by homogeneous change class and model/judge versions.
- [ ] Step 2: Stratify by change class and verify within-class surrogacy before ever trusting a pooled slope (explicitly ruling out Simpson's-paradox cross-class illusions).
- [ ] Step 3: Estimate de-attenuated latent R² using bivariate random-effects meta-analysis (not naive Pearson R²) so measurement noise does not disguise a strong surrogate (e.g., 24% naive vs. 60% true).
- [ ] Step 4: Audit LLM judges specifically for arm-dependent bias (`mean(judge - human)_trt - mean(judge - human)_ctrl ~= 0`) on blinded human labels; block eval-only gates on base-LLM swaps using a same-family judge.
- [ ] Step 5: Compute explicit Kill and Ship thresholds from conditional tail-risk bounds (alpha_ship, alpha_kill) and verify on historical data that bypass yield justifies gate maintenance over plain paired A/B testing.
- [ ] Step 6: Attach a mandatory random A/B audit pool (e.g., 10%–20% of Ship and Kill tail decisions) plus a rolling drift circuit-breaker that reverts to paired online A/B testing when surrogacy decays or long-term guardrails move.

## Structural blueprint

```text
Paired Historical Archive (delta_off, se_off, delta_on, se_on, change_class, judge_id)
  │
  ├─[1] Homogeneity Check    : Stratify by change_class -> verify within-class slope (no Simpson's paradox)
  ├─[2] De-Attenuation       : Fit bivariate REML meta-analysis -> recover true latent R^2 (vs. naive R^2)
  ├─[3] Arm-Bias Audit       : Blinded human slice -> assert |err_trt - err_ctrl| ~= 0 (block same-family swap)
  ├─[4] 3-Way Gate           : P(online<0|x)<=a_ship -> SHIP | P(online>0|x)<=a_kill -> KILL | else -> A/B TEST
  └─[5] Random Tail Audit    : Route 10%-20% of SHIP & KILL randomly to A/B -> rolling R^2 & harm circuit-breaker
        (Default fallback whenever assumptions fail or long-term outcomes matter: Offline Funnel + Online A/B)
```

## Gotchas & LLM anti-patterns

- Computing naive R² without accounting for offline and online sampling error, falsely discarding a strong surrogate (e.g., 60% true R² attenuated to 24%).
- Pooling experiments from heterogeneous product programs or change types, creating an illusory high R² via Simpson's paradox when within-class slope is zero.
- Treating offline statistical significance (p < 0.05 vs. zero) as sufficient to ship when R² < 1, ignoring residual online uncertainty.
- Checking only overall LLM-judge agreement instead of arm-dependent differential bias—missing self-preference that flips the sign during underlying-LLM swaps.
- Deploying an offline Ship/Kill gate without a random audit pool on the Ship/Kill tails, blinding the team to post-deployment drift because middle-band A/B tests cannot reveal tail drift.
- Assuming an eval-only gate captures longer-term user outcomes (retention, trust, ecosystem effects) that only online experiments observe.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Confirm within-class de-attenuated R² (via meta-analysis) and held-out SHIP harm rate <= alpha_ship, verify arm-dependent judge bias is statistically indistinguishable from zero on blinded human ratings, and verify live random audit records appear in both SHIP and KILL regions.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

In agentic systems where teams swap frontier LLMs every few weeks, arm-dependent judge self-preference breaks offline Ship gates fastest—use offline evals aggressively as a fast Kill/pre-filter funnel, but keep randomized online A/B tests for every base-model switch and long-term metric.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/spotify-ship-on-offline-evals#conditional-online-risk-and-working-model
- Interactive section: https://software-engineering-brain.vercel.app/articles/spotify-ship-on-offline-evals#measurement-error-attenuation-and-deattenuation
- Interactive section: https://software-engineering-brain.vercel.app/articles/spotify-ship-on-offline-evals#surrogacy-calibrated-decision-gate
- Interactive section: https://software-engineering-brain.vercel.app/articles/spotify-ship-on-offline-evals#corpus-homogeneity-and-arm-dependent-judge-bias
- Interactive section: https://software-engineering-brain.vercel.app/articles/spotify-ship-on-offline-evals#post-deployment-drift-audits-and-production-verdict
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/spotify-ship-on-offline-evals.md
- Original primary source: https://engineering.atspotify.com/2026/11/when-can-you-ship-on-offline-evals-alone
