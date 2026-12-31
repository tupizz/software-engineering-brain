---
name: ai-delivery-bottleneck-audit
description: "Use when evaluating the real ROI of AI coding tools (autocomplete, sync agents, or async agents), designing engineering productivity metrics, or diagnosing why rising commit/LOC volume is not increasing shipped releases or user adoption. Instruments the full 6-stage software production hierarchy plus 90-day cohort usage, applies matched historical controls against shadow-AI bias, computes stage-to-stage attenuation ratios, and redirects investment to downstream weak-link bottlenecks."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Writing Code vs. Shipping Code: Productivity Effects Across Generations of AI Coding Tools (Mert Demirer, Leon Musolff & Liyuan Yang · Demirer, Musolff & Yang · NBER, 2026-05-28)"
  source_sections: "Sec. 2: Three Generations of AI Coding Tools and Matched One-Year-Lag Identification; Sec. 3: Steep Attenuation Across the Production Hierarchy and the 0.23 Elasticity Ceiling; Sec. 4: Aggregate Supply Expansion vs. Flat Consumption Across Four Software Marketplaces; Sec. 5: Shifting Downstream Bottlenecks and the General-Purpose Technology J-Curve"
  domain: "engineering-practice"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/ai-delivery-bottleneck-audit"
  raw_url: "https://software-engineering-brain.vercel.app/skills/ai-delivery-bottleneck-audit/SKILL.md"
---

# AI Coding Delivery-Hierarchy & Bottleneck Audit

> Source: **Writing Code vs. Shipping Code: Productivity Effects Across Generations of AI Coding Tools (Mert Demirer, Leon Musolff & Liyuan Yang · Demirer, Musolff & Yang · NBER, 2026-05-28)** — Sec. 2: Three Generations of AI Coding Tools and Matched One-Year-Lag Identification; Sec. 3: Steep Attenuation Across the Production Hierarchy and the 0.23 Elasticity Ceiling; Sec. 4: Aggregate Supply Expansion vs. Flat Consumption Across Four Software Marketplaces; Sec. 5: Shifting Downstream Bottlenecks and the General-Purpose Technology J-Curve.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never extrapolate lines of code, token counts, or commit surges to shipped output; measure all six hierarchy stages plus 90-day user adoption and invest in the saturated downstream bottleneck first.

## Workflow checklist

Progress:
- [ ] Step 1: Tag AI tool adoption cleanly by generation (Gen 1 autocomplete, Gen 2 local sync agents, Gen 3 remote async agents) so cumulative vs. marginal gains are separated.
- [ ] Step 2: Instrument all six software production-hierarchy metrics—lines of code, files touched, commits, merged pull requests, active repositories/projects, and shipped releases—plus a 90-day post-launch user engagement cohort metric.
- [ ] Step 3: Build a matched historical control group (e.g., matching developer/team baselines from 12 months earlier) and verify flat pre-trends plus a non-AI placebo check to avoid shadow-AI contamination.
- [ ] Step 4: Compute stage-to-stage pass-through multipliers and PR diff bloat (`LOC_multiplier / PR_multiplier`) to locate the exact O-ring chokepoint (code review wait, CI integration flakiness, release gates, or low-adoption feature sprawl).
- [ ] Step 5: Rebalance engineering investment across the three downstream J-Curve margins—review-light verifiable code (types, contracts, AI pre-review), automated integration/testing/merge queues, and user discovery/onboarding—before buying additional code-generation throughput.
- [ ] Step 6: Enforce a 90-day modest-usage floor on new launches so doubled software supply does not degrade marginal quality or accumulate unmaintained feature sprawl.

## Structural blueprint

```text
6-STAGE DELIVERY FUNNEL + DEMAND CHECK (NBER w35275 Audit)
[Gen 1 Autocomplete -> Gen 2 Sync Agent -> Gen 3 Async Agent]
  1. Lines of Code      (check PR diff bloat = LOC / PRs)
  2. Files Touched      (blast radius per change)
  3. Commits            (task-level coding activity)
  4. Pull Requests      <-- Bottleneck A: Human review wait & AI pre-review
  5. Projects / Repos   <-- Bottleneck B: Integration, CI & test harnesses
  6. Shipped Releases   <-- Bottleneck C: Release automation & QA gates
  7. 90-Day Cohort Use  <-- Bottleneck D: Marginal quality & user discovery
Control: Matched 1-year-lag baseline + flat pre-trends + non-AI placebo
Action : Fund the first stage whose pass-through ratio drops <0.65x.
```

## Gotchas & LLM anti-patterns

- Using developer-level token counts, AI LOC, or commit volume in performance reviews, which immediately games volume upward while choking human reviewers.
- Comparing licensed AI users against contemporaneous 'non-users' without accounting for quiet shadow-AI adoption on personal accounts.
- Rolling out remote autonomous async agents before automating CI, merge queues, and pre-review checks—producing huge PR spikes with near-zero marginal release lift.
- Mistaking doubled app or feature launches for business growth when 90-day cohort usage is flat and the share of unused features is climbing.
- Under-budgeting complementary J-Curve infrastructure (test harnesses, static contracts, observability) while spending 100% of AI budget on coding-model tokens.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Confirm the audit report outputs all six hierarchy multipliers, a matched pre-trend sanity check, PR diff-size trend, explicit bottleneck attribution, and 90-day cohort adoption before recommending any new AI coding spend.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When evaluating a new coding agent model release, run a 4-week pilot measuring review-hours-per-merged-PR and release pass-through alongside commits; if review hours grow faster than releases, pair the agent with stricter type/contract verifiers and automated pre-review before expanding seats.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/nber-writing-code-vs-shipping-code-ai#three-generations-and-event-study-design
- Interactive section: https://software-engineering-brain.vercel.app/articles/nber-writing-code-vs-shipping-code-ai#hierarchy-attenuation-and-human-bottlenecks
- Interactive section: https://software-engineering-brain.vercel.app/articles/nber-writing-code-vs-shipping-code-ai#marketplace-supply-boom-vs-flat-usage
- Interactive section: https://software-engineering-brain.vercel.app/articles/nber-writing-code-vs-shipping-code-ai#shifting-the-bottlenecks-and-measurement
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/nber-writing-code-vs-shipping-code-ai.md
- Original primary source: https://www.nber.org/papers/w35275
