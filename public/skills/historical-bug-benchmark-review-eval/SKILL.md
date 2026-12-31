---
name: historical-bug-benchmark-review-eval
description: "Use when evaluating, iterating, or rolling out an AI code reviewer (or wiring an external reviewer into coding-agent loops) in any large repository. Mines historical human-missed bugs from git history for offline recall gating, tracks size-adjusted 30/60-day post-merge follow-up fix rates (clean pass vs. merged-over-warning), enforces opt-in adoption feedback loops, and dogfoods the reviewer on its own codebase."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Sashiko: Lessons from building an agentic code review system for Linux (Roman Gushchin & Eric Brewer (AI & Infrastructure) · Google Cloud, 2026-11-18)"
  source_sections: "Sec. 3: Seven Months of Linux Production Telemetry: Adoption, CVEs, Fix-Rate Drop, and Signal-to-Noise Proof; Sec. 4: Three Hard-Won Engineering Lessons, 'Sashiko for Sashiko', and the Transferable Trust-Layer Playbook"
  domain: "ai-native-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/historical-bug-benchmark-review-eval"
  raw_url: "https://software-engineering-brain.vercel.app/skills/historical-bug-benchmark-review-eval/SKILL.md"
---

# Historical Missed-Bug Benchmarking & Production Review Telemetry

> Source: **Sashiko: Lessons from building an agentic code review system for Linux (Roman Gushchin & Eric Brewer (AI & Infrastructure) · Google Cloud, 2026-11-18)** — Sec. 3: Seven Months of Linux Production Telemetry: Adoption, CVEs, Fix-Rate Drop, and Signal-to-Noise Proof; Sec. 4: Three Hard-Won Engineering Lessons, 'Sashiko for Sashiko', and the Transferable Trust-Layer Playbook.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never tune an AI code reviewer by intuition or trust coding-agent self-review; gate every change on a mined benchmark of real human-missed bugs and validate production signal with patch-size-adjusted post-merge fix rates.

## Workflow checklist

Progress:
- [ ] Step 1: Mine historical `(buggy_commit, fix_commit)` pairs from git (`Fixes:` trailers, reverts, post-incident patches) where real bugs slipped past human review into main, plus a negative control set of clean commits.
- [ ] Step 2: Gate every prompt edit, pipeline stage change, reasoning-budget adjustment, or model swap (proprietary or local/open-source) against the offline missed-bug benchmark before deploying.
- [ ] Step 3: Roll out automated review emails/PR comments strictly as opt-in per team or subsystem, capturing developer false-alarm replies as structured training/prompt-fix inputs.
- [ ] Step 4: Measure online signal separation on merged commits via 30-day and 60-day post-merge follow-up fix rates comparing clean passes against commits merged over critical warnings—explicitly controlling for patch size.
- [ ] Step 5: Wire an independent external reviewer instance into coding agents' local pre-PR loops (never rely on author self-review for the hard 90–95% integration invariants) and dogfood the reviewer on its own code and prompt pipeline.

## Structural blueprint

```text
Git History (Fixes:/reverts) ──> Offline Missed-Bug Benchmark (~500-1000 real bugs + clean controls)
                                      │ (gates EVERY prompt / verifier / model change)
                                      v
Coding Agent (writes 5-10% working patch) ──> Local External Reviewer (checks 90-95% invariants)
                                                    │
                                                    v
Opt-In Team/List Review ──> Developer False-Alarm Pushback ──> Prompt & Verifier Fixes
         │
         └──> Post-Merge Telemetry (30d/60d fix rate, stratified by diff size):
                Clean Pass << Historical Baseline << Merged Over Critical Warning
         └──> Dogfooding ('Reviewer for Reviewer') on reviewer code & prompt PRs
```

## Gotchas & LLM anti-patterns

- Evaluating a reviewer only on synthetic toy bugs instead of real mistakes that previously fooled experienced human reviewers.
- Reporting raw clean-vs-warning defect ratios without adjusting for diff size—large patches naturally have both more warnings and more follow-up fixes.
- Claiming sole causal credit for a drop in org-wide defect rates across releases without acknowledging confounding engineering changes.
- Measuring reviewer success by 'bugs prevented' alone (pre-merge fixes leave no git trace) or by total comment volume (which rewards noisy bots).
- Asking the same coding agent session that generated a patch to act as its own final code reviewer in a large codebase.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Confirm the offline benchmark runs reproducibly in CI on every reviewer PR (reporting recall + false-positive rate), verify the production telemetry query stratifies 60-day fix rates by patch-size bucket, and confirm 'Reviewer for Reviewer' gates changes to the reviewer's own prompt pipeline.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Because Sashiko's core playbook is language-agnostic (open pipeline + community domain guides + historical bug benchmark), any team with 1+ year of git history already sits on the raw training/eval goldmine needed to build an objective trust layer for coding agents.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/google-sashiko-agentic-code-review#production-telemetry-and-signal-quality
- Interactive section: https://software-engineering-brain.vercel.app/articles/google-sashiko-agentic-code-review#benchmark-driven-lessons-and-trust-layer
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/google-sashiko-agentic-code-review.md
- Original primary source: https://cloud.google.com/blog/products/application-development/lessons-from-building-sashiko-an-agentic-code-review-system
