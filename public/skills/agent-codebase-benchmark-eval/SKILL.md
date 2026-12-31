---
name: agent-codebase-benchmark-eval
description: "Use before betting on a language/typing migration, new frontier model, or coding-agent harness change. Builds a reproducible Git-history benchmark using your own test suite as grader, audits task labels/difficulty mixes against confounding, and profiles step-by-step agent time budgets (reading, verifying, plumbing, type errors) across multiple trials."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Type errors cost our coding agents under 1% of their time (Irina Nazarova (with experiments by Vladimir Dementyev) · Evil Martians, 2026-11-24)"
  source_sections: "Sec. 1: The Static-Typing Consensus vs. Empirical Reality Across Ten Languages; Sec. 2: The TypeScript vs. JavaScript Rabbit Hole: Benchmark Mislabeling and Confounding; Sec. 4: Where Coding Agent Time Actually Goes: Ruby on Rails vs. Rust Step-by-Step Telemetry; Sec. 6: Stack Decisions, TypeScript Harness Hardening, and Reproducible Custom Codebase Evals"
  domain: "ai-native-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/agent-codebase-benchmark-eval"
  raw_url: "https://software-engineering-brain.vercel.app/skills/agent-codebase-benchmark-eval/SKILL.md"
---

# Custom Codebase Agent Eval & Step-Time Telemetry Audit

> Source: **Type errors cost our coding agents under 1% of their time (Irina Nazarova (with experiments by Vladimir Dementyev) · Evil Martians, 2026-11-24)** — Sec. 1: The Static-Typing Consensus vs. Empirical Reality Across Ten Languages; Sec. 2: The TypeScript vs. JavaScript Rabbit Hole: Benchmark Mislabeling and Confounding; Sec. 4: Where Coding Agent Time Actually Goes: Ruby on Rails vs. Rust Step-by-Step Telemetry; Sec. 6: Stack Decisions, TypeScript Harness Hardening, and Reproducible Custom Codebase Evals.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never commit to a stack migration, model switch, or agent plugin based on public leaderboards—run a multi-trial Git-history eval on your own codebase with step-time profiling first.

## Workflow checklist

Progress:
- [ ] Step 1: Extract 10–20 representative merged PRs from your Git history (spanning easy, medium, and hard changes), pinning each `base_sha` and holding out the PR's new/updated tests as the automated grading oracle.
- [ ] Step 2: Classify every task programmatically by the actual edited source files and nearest config (`tsconfig.json`/`jsconfig.json`/`// @ts-check`)—never trust repository-level language labels.
- [ ] Step 3: Run >=3 isolated Docker trials per condition (baseline vs. candidate model, stack variant, or harness plugin) so variance and standard errors are visible.
- [ ] Step 4: Instrument step timestamps (excluding >30-min infra stalls) and categorize active time into Read Code, Verify (tests/app/compile), Write, Fix Type/Compile Errors, and Plumbing/Timeouts.
- [ ] Step 5: Manually audit error-matching transcript steps (stripping throwaway scripts and intentional TDD failures) and verify rule-based classifications with a 60-step time-weighted blind audit.
- [ ] Step 6: Report difficulty-stratified solve rates with 95% confidence intervals, cost per solved task, top 5 longest single-step stalls, and tool-activation rates before making any architectural decision.

## Structural blueprint

```text
Git History (10-20 merged PRs, pinned base_sha + SHA-256 manifest)
  ├─> Diff & Config Classifier (ts_only | plain_js | checked_js | mixed | difficulty)
  ├─> Docker Eval Matrix (>=3 trials x [baseline, candidate_model, candidate_plugin])
  │     ├─> Agent executes with real repo tools & AGENTS.md
  │     └─> Hidden PR test patch applied as objective pass/fail grader
  └─> Telemetry & Audit Report
        ├─> Stratified solve rate (median ± SE, cluster bootstrap 95% CI) & $/solve
        ├─> Time budget: Verify (30-55%) | Read (14-44%) | Plumbing | Type Errors
        └─> 60-step blind audit (>=75% agreement) + manual error-step verification
```

## Gotchas & LLM anti-patterns

- Trusting repository-level language tags in polyglot monorepos—Evil Martians found 472 of 823 public JS/TS benchmark tasks edited the opposite code kind.
- Comparing raw averages across unbalanced difficulty sets (e.g., 68% hard vs. 29% hard) or memorized public benchmarks like SWE-bench Verified without stratification.
- Running regex grep on transcripts for `TypeError`/`NoMethodError` without manual auditing—84% of matched Ruby steps (85 of 101) were throwaway scripts, intentional TDD failures, or false matches.
- Running only 1 trial per configuration, which mistakes 2-run random noise for a real language or plugin effect.
- Ignoring environment plumbing stalls (e.g., a 13-minute browser-driver hang) that silently dominate wall-clock time more than every compiler error combined.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Confirm the eval suite reproduces cleanly from pinned SHAs, passes >=75% coarse agreement on a 60-step blind audit, reports <5% unclassified time, and outputs A/B solve rates with confidence intervals and step-time shares.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Treat every new coding-agent claim ('Model X + Plugin Y doubles quality') like a performance hypothesis: keep a permanent 15-PR private Git-history eval suite in CI so you can verify claims in an afternoon before changing your team's stack or harness.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/evil-martians-type-errors-agents#myth-vs-evidence-and-ten-language-tie
- Interactive section: https://software-engineering-brain.vercel.app/articles/evil-martians-type-errors-agents#typescript-vs-javascript-benchmark-audit
- Interactive section: https://software-engineering-brain.vercel.app/articles/evil-martians-type-errors-agents#where-agent-time-really-goes-rails-vs-rust
- Interactive section: https://software-engineering-brain.vercel.app/articles/evil-martians-type-errors-agents#practical-stack-decisions-custom-evals-and-hardening
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/evil-martians-type-errors-agents.md
- Original primary source: https://evilmartians.com/chronicles/type-errors-cost-our-coding-agents-under-one-percent-of-their-time
