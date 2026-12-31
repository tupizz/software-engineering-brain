---
name: agentic-eval-infra-calibration
description: "Use when setting up, migrating, debugging, or auditing a containerized agentic coding evaluation (e.g., Terminal-Bench, SWE-bench, or internal coding-agent benchmarks) or evaluating vendor leaderboard claims. Separates guaranteed floor from hard kill ceiling, runs a controlled headroom sweep to find the stability-vs-inflation knee, controls time-of-day/concurrency/egress confounders, emits a versioned Eval Environment Card, and enforces the <3 percentage point skepticism gate."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Quantifying infrastructure noise in agentic coding evals (Gian Segato · Anthropic, 2026-02-05)"
  source_sections: "Sec. 1: Why Runtime Enforcement Breaks Static Benchmark Assumptions; Sec. 2: The Six-Configuration Sweep: Two Distinct Regimes Around 3x Headroom; Sec. 5: Dual-Parameter Per-Task Specs and Empirical Band Calibration; Sec. 6: Governance Roles and the <3 Percentage Point Skepticism Threshold"
  domain: "applied-ai-evals"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/agentic-eval-infra-calibration"
  raw_url: "https://software-engineering-brain.vercel.app/skills/agentic-eval-infra-calibration/SKILL.md"
---

# Agentic Coding Eval Infrastructure Calibration & Noise Audit

> Source: **Quantifying infrastructure noise in agentic coding evals (Gian Segato · Anthropic, 2026-02-05)** — Sec. 1: Why Runtime Enforcement Breaks Static Benchmark Assumptions; Sec. 2: The Six-Configuration Sweep: Two Distinct Regimes Around 3x Headroom; Sec. 5: Dual-Parameter Per-Task Specs and Empirical Band Calibration; Sec. 6: Governance Roles and the <3 Percentage Point Skepticism Threshold.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never pin container floor equal to hard kill ceiling or trust an undocumented <3 pp agentic leaderboard lead; calibrate a dual-parameter headroom band empirically and log runtime config alongside prompt and temperature.

## Workflow checklist

Progress:
- [ ] Step 1: Separate container infrastructure failures (`OOMKilled` / exit 137, eviction, harness crash) from logical task failures in every eval report.
- [ ] Step 2: Specify TWO resource parameters per task (`guaranteed` floor / Kubernetes `requests` AND a separate `hard_limit` ceiling / Kubernetes `limits`) instead of a single pinned value.
- [ ] Step 3: Run a controlled multi-step headroom sweep (`1x`, `1.5x`, `2x`, `3x`, `4x`, `Uncapped`) with fixed model, harness, and tasks to locate the knee where infra errors drop significantly while floor-to-ceiling score delta stays within statistical noise.
- [ ] Step 4: Audit tasks that flip from fail to pass across headroom tiers (e.g., dependency install OOMs like `bn-fit-modify` vs. memory-heavy compiles like `compile-compcert`) to verify construct validity.
- [ ] Step 5: Control non-RAM confounders: cap concurrency, log API latency (p50/p95) and egress bandwidth, separate inference wait time from sandbox execution timeouts where possible, and spread public evals across multiple times of day and multiple days.
- [ ] Step 6: Publish an Eval Environment Card alongside every benchmark result (treating resource config with the same rigor as prompt format and temperature) and flag any undocumented cross-model delta <3 percentage points as unproven.

## Structural blueprint

```text
AGENTIC EVAL INFRA CALIBRATION PIPELINE:
[1] Split Telemetry  : task_pass_rate vs. infra_error_rate (OOMKilled/137, timeout, eviction)
[2] Headroom Sweep   : Fixed model/harness across {1x, 1.5x, 2x, 3x, 4x, Uncapped}
    └─> Pick ceiling where Δinfra_err is significant (e.g. p<0.001) AND Δscore is noise (e.g. p>0.05)
[3] Dual-Param Spec  : requests = 1x per-task floor | limits = calibrated_multiplier * floor
[4] Temporal Control : Spread public runs across >=3 UTC windows x >=3 days; interleave A/B models
[5] Governance Card  : Version {floor, ceiling, enforcement, timeouts, concurrency, infra_err, dates}
[6] Decision Gate    : Undocumented |Δscore| < 3.0 pp => SKEPTICAL (binomial 1-2pp + infra <2pp)
```

## Gotchas & LLM anti-patterns

- Mapping a benchmark's single per-task memory number to both Kubernetes `requests` and `limits` (`Guaranteed` QoS), silently triggering ~5–6% transient OOM kills.
- Running internal evals `Uncapped` to eliminate flakiness and then comparing scores against a resource-capped leaderboard (can inflate scores by up to +6 pp).
- Hard-coding `3x` onto a brand-new benchmark without calibrating—`3x` was calibrated specifically for Terminal-Bench 2.0's task distribution.
- Assuming lighter repo-patching suites like SWE-bench are resource-neutral (RAM scaling to 5x still shifted SWE-bench scores monotonically by +1.54 pp).
- Treating naive 1–2 pp binomial confidence intervals as the full uncertainty budget when unstandardized infrastructure variance stacks additively on top of them.
- Running Model A and Model B on different days or peak vs. off-peak hours, allowing diurnal API latency drift to masquerade as a capability delta.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Confirm the calibration report shows (a) statistically significant infra-error reduction at the chosen ceiling, (b) non-significant floor-to-ceiling score drift, (c) zero merged `OOMKilled` counts hidden inside logical failures, (d) an attached Eval Environment Card, and (e) matched configs before acting on any <3 pp delta.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When an AI coding agent or vendor slide cites a 1–2 point benchmark edge to justify switching frontier models, immediately demand the paired Eval Environment Card—if container floor/ceiling enforcement, infra error rate, and run schedule aren't matched, treat the lead as 'maybe just a bigger VM' until verified in your own calibrated harness.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-infra-noise-coding-evals#runtime-enforcement-and-oom-spikes
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-infra-noise-coding-evals#two-regime-headroom-scaling
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-infra-noise-coding-evals#dual-parameter-band-calibration
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-infra-noise-coding-evals#eval-governance-and-uncertainty-budget
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/anthropic-infra-noise-coding-evals.md
- Original primary source: https://www.anthropic.com/research/infrastructure-noise
