---
name: experiment-interference-unit-benchmark
description: "Use when choosing between two online A/B experimentation randomization units (such as cookies/mobile devices vs. search queries) under suspected SUTVA violations and cross-arm interference, especially in pricing, ranking, or marketplace systems. Designs a cost-neutral simultaneous 2×2 test (or seasonality-corrected adapted switchback), applies Booking.com's Theorem 1 sign test (`OU_k > OU_l <=> I_k > I_l`), and enforces a two-run replication gate without sacrificing statistical power to cluster randomization."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Measuring the Difference in Interference Level between Two Online Experiment Randomization Strategies (Aurelius Zilko, Edoardo Guarnerio · Booking.com, 2026-12-17)"
  source_sections: "Sec. 1: SUTVA Violations, Randomization Unit Trade-offs, and Booking.com's Relative Interference Reframing; Sec. 2: The Simultaneous 2×2 Cost-Neutral Pricing Design and Theorem 1 Proof; Sec. 3: Experimental Power, the Independence Assumption, and the Adapted Switchback Relaxation; Sec. 4: Replicated Production Results (~2pp Gap), Impossibility of True I_k, and UX Verdict"
  domain: "applied-ai-evals"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/experiment-interference-unit-benchmark"
  raw_url: "https://software-engineering-brain.vercel.app/skills/experiment-interference-unit-benchmark/SKILL.md"
---

# Head-to-Head Online Experiment Interference Unit Benchmark

> Source: **Measuring the Difference in Interference Level between Two Online Experiment Randomization Strategies (Aurelius Zilko, Edoardo Guarnerio · Booking.com, 2026-12-17)** — Sec. 1: SUTVA Violations, Randomization Unit Trade-offs, and Booking.com's Relative Interference Reframing; Sec. 2: The Simultaneous 2×2 Cost-Neutral Pricing Design and Theorem 1 Proof; Sec. 3: Experimental Power, the Independence Assumption, and the Adapted Switchback Relaxation; Sec. 4: Replicated Production Results (~2pp Gap), Impossibility of True I_k, and UX Verdict.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Benchmark two equal-power randomization units head-to-head on identical cost-neutral symmetric treatments and interpret higher observed uplift (`OU_k > OU_l`) as higher interference bias (`I_k > I_l`)—never default to power-draining cluster randomization before measuring relative leakage across two replicated runs.

## Workflow checklist

Progress:
- [ ] Step 1: Audit both candidate randomization units for SUTVA leakage pathways (cookie clears, web<->app switching, multi-account vs. repeat queries), legal pricing consistency, and comparable statistical power (MDE).
- [ ] Step 2: Select a high-signal, cost-neutral symmetric treatment probe (Control `+δ` markup vs. Test `-δ` markdown), calibrating `δ` to half a typical discount so the additive `-2δ` cell stays within realistic business bounds.
- [ ] Step 3: Decide between simultaneous 2×2 orthogonal layers (requires additive treatments and approximate cross-experiment independence) or an adapted exclusive-period switchback (drops additivity and independence, requires counterbalanced seasonality control).
- [ ] Step 4: Pre-register runtime horizon, sample ratio mismatch (SRM) checks across all 2×2 cells, and significance threshold before launch—forbidding early stopping during initial high-variance overlap or crossovers.
- [ ] Step 5: Compare marginal observed relative uplifts `OU_k` vs. `OU_l` using Theorem 1 (`OU_k - OU_l > 0 <=> I_k > I_l`) so the higher-uplift strategy is diagnosed as the higher-interference strategy.
- [ ] Step 6: Execute an independent Measurement 2 retest to rule out false discovery before standardizing the winning unit, and document that relative superiority (`I_A < I_B`) does not imply zero absolute interference (cross-user network spillovers persist).

## Structural blueprint

```text
HEAD-TO-HEAD INTERFERENCE BENCHMARK (THEOREM 1 PROTOCOL)
1. Shortlist 2 equal-power units: Unit 1 (e.g., Search Query) vs Unit 2 (e.g., Cookie/Device)
2. Pick symmetric cost-neutral probe: Ctrl = +delta, Test = -delta (delta = 0.5x typical discount)
3. Choose Execution Mode:
   ├─ Additive + Independent? --> Simultaneous 2x2 Grid (+2d, 0, 0, -2d) | Marginal: ~+d vs ~-d
   └─ Non-additive / Coupled? --> Adapted Exclusive Switchback (ABBA/BAAB seasonality-balanced)
4. Run Measurement 1 to pre-registered horizon T (NO early peeking)
5. Apply Theorem 1: OU_k = (TU + 2*I_k)/(C - I_k)  ==>  OU_k > OU_l  <==>  I_k > I_l
6. Run Independent Measurement 2 (Retest) -> confirm matching sign & stat. significance
7. Standardize lower-OU unit (lower bias + better UX); document residual network spillover
```

## Gotchas & LLM anti-patterns

- Inverting Theorem 1 and mistaking a +2pp larger observed uplift for superior business performance when it actually proves greater cross-arm cannibalization bias.
- Stacking full production discounts in simultaneous 2×2 experiments instead of calibrating each layer to half a typical discount, exposing 25% of users to extreme `-2δ` or `+2δ` prices.
- Stopping early during initial cumulative uplift instability—as Booking.com's Measurement 2 plot shows, the two curves can cross over early before settling into true separation.
- Skipping Measurement 2 retesting on a platform-wide randomization decision, risking a false discovery that biases every subsequent pricing or ranking experiment.
- Running an uncalibrated sequential switchback (Week 1 vs. Week 2) without counterbalancing day-of-week or holiday seasonality, breaking Theorem 1's equal-`C` and equal-`TU` premise.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Verify zero SRM across the 2×2 cells (or balanced traffic/weekday parity in switchback), confirm both Measurement 1 and Measurement 2 finish their full pre-registered horizons with statistically significant `OU_k - OU_l` of matching sign, and verify the algebra against `OU_k = (TU + 2*I_k)/(C - I_k)`.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

As AI dynamic pricing, LLM-powered travel/search assistants, and multi-turn conversational shopping agents increasingly let users query the same inventory across web, mobile app, and chat interfaces simultaneously, cross-surface SUTVA leakage intensifies—making replicated relative-interference benchmarks essential before trusting online A/B lifts for AI ranking or pricing models.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/booking-experiment-interference-randomization#sutva-interference-reframing
- Interactive section: https://software-engineering-brain.vercel.app/articles/booking-experiment-interference-randomization#factorial-design-and-theorem-one
- Interactive section: https://software-engineering-brain.vercel.app/articles/booking-experiment-interference-randomization#simultaneous-vs-switchback-assumptions
- Interactive section: https://software-engineering-brain.vercel.app/articles/booking-experiment-interference-randomization#empirical-results-and-marketplace-limits
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/booking-experiment-interference-randomization.md
- Original primary source: https://booking.ai/measuring-the-difference-in-interference-level-between-two-online-experiment-randomization-5edfbc355e3f
