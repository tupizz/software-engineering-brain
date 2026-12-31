---
name: ai-productivity-experiment-design
description: "Use when designing an internal AI coding-tool productivity trial, auditing a published AI speedup/slowdown RCT, or building a DevEx measurement program for agentic workflows. Prevents two-layer selection bias (developer opt-out and pre-randomization task censoring), separates active human time from async multi-agent wall-clock time, controls for quality shifts and arm attrition, and triangulates across fixed-task RCTs, observational telemetry, time-use studies, and task evals."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "We are Changing our Developer Productivity Experiment Design (Joel Becker, Nate Rush, Tom Cunningham, David Rein, and Khalid Mahamud · METR, 2026-02-24)"
  source_sections: "Sec. 1: From +19% Slowdown to Unreliable Speedup: Why Raw Follow-Up Numbers Are Only a Lower Bound; Sec. 2: Two-Layer Selection Bias: Developer Opt-Out and 30%–50% Pre-Randomization Task Censoring; Sec. 3: Four Secondary Confounders: Task Substitution, Quality Shift, Arm Attrition, and Async Agent Multitasking; Sec. 4: Redesigning Productivity Measurement: METR's Six-Pronged Research Portfolio"
  domain: "engineering-practice"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/ai-productivity-experiment-design"
  raw_url: "https://software-engineering-brain.vercel.app/skills/ai-productivity-experiment-design/SKILL.md"
---

# AI Developer Productivity Experiment & Bias-Audit Design

> Source: **We are Changing our Developer Productivity Experiment Design (Joel Becker, Nate Rush, Tom Cunningham, David Rein, and Khalid Mahamud · METR, 2026-02-24)** — Sec. 1: From +19% Slowdown to Unreliable Speedup: Why Raw Follow-Up Numbers Are Only a Lower Bound; Sec. 2: Two-Layer Selection Bias: Developer Opt-Out and 30%–50% Pre-Randomization Task Censoring; Sec. 3: Four Secondary Confounders: Task Substitution, Quality Shift, Arm Attrition, and Async Agent Multitasking; Sec. 4: Redesigning Productivity Measurement: METR's Six-Pronged Research Portfolio.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never trust a voluntary self-selected task RCT or bare developer self-report as ground truth for AI productivity; freeze task intake or use fixed-task/intensive trials paired with multi-channel quality, attrition, concurrency, and observational telemetry.

## Workflow checklist

Progress:
- [ ] Step 1: Audit both intake gates before trusting any RCT estimate: recruitment refusal rate segmented by prior AI usage, and pre-randomization task coverage (submitted tasks vs. total completed PRs) to catch 30%–50% task censoring.
- [ ] Step 2: Replace long, low-incentive voluntary coin-flip studies with either short intensive high-compliance experiments or standardized fixed-task experiments so high-uplift tasks cannot be withheld.
- [ ] Step 3: Track arm-specific completion rates and keep unfinished/abandoned control-arm tasks in intent-to-treat (ITT) sensitivity bounds instead of silently dropping them.
- [ ] Step 4: Decompose timing telemetry into wall-clock duration, active human focus time, background agent runtime, and concurrent active task count so async multi-agent workflows are measured accurately.
- [ ] Step 5: Attach blinded deliverable-quality rubrics (code quality, automated tests, documentation depth) and task-category tags to detect quality divergence and task-type substitution across arms.
- [ ] Step 6: Triangulate causal estimates against passive observational data (AI-authored commit share, fine-grained session transcripts), structured time-use diaries, and frozen autonomous repo task evals—and redesign the measurement stack every 6 months as model capabilities shift.

## Structural blueprint

```text
AI PRODUCTIVITY MEASUREMENT & AUDIT BLUEPRINT
1. INTAKE & COMPLIANCE AUDIT (Kill Two-Layer Selection Bias)
   ├─ Recruitment check : invited vs enrolled by baseline AI usage tier
   ├─ Backlog freeze    : PR coverage >= 85% (or switch to Fixed-Task / Intensive RCT)
   └─ Incentive parity  : never change compensation/rules mid-longitudinal series
2. MULTI-CHANNEL INSTRUMENTATION (Kill Async & Quality Confounders)
   ├─ Timing      : wall_clock_min | human_active_min | agent_async_min | concurrency
   ├─ Attrition   : completed vs abandoned per arm -> mandatory ITT bounds
   └─ Deliverable : blind review score (code quality + test depth + docs) + task class
3. SIX-METHOD TRIANGULATION PORTFOLIO
   ├─ Causal core : Intensive High-Pay RCT + Fixed-Task Benchmark Sprint
   ├─ Wild signal : Observational Telemetry (AI commit share + transcripts)
   └─ Calibration : Structured Time-Use Diaries + Autonomous Task Evals
   (Avoid naive developer-level RCTs unless sample is large & refusal is controlled)
```

## Gotchas & LLM anti-patterns

- Cutting participant compensation or incentives across longitudinal study waves (e.g., $150/hr to $50/hr) and comparing raw point estimates across waves as if compliance stayed constant.
- Treating pre-specified self-selected tasks as bias-free when 30%–50% of participants withhold 10×-uplift issues before randomization to avoid the pain of manual execution.
- Dropping incomplete AI-disallowed tasks from the denominator—making the no-AI control arm look artificially fast when hard tasks are abandoned.
- Using a single wall-clock timer for asynchronous coding agents while engineers work on unrelated tasks or multiplex multiple concurrent agents during wait windows.
- Switching blindly from task-level to developer-level randomization without budgeting for worse recruitment opt-out and dramatically lower statistical power.
- Falling back on uncalibrated developer self-report surveys ('how much faster did AI make you?') when RCTs break, ignoring well-documented perception distortion.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Before publishing any AI productivity finding, confirm the report includes sample sizes (devs + tasks), 95% confidence intervals, recruitment opt-out rate, task-backlog coverage (>=85% or fixed-task design), arm-specific completion rates with ITT bounds, blind quality scores, concurrency-adjusted human time, and triangulation from at least one observational or eval track.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

As coding agents evolve from synchronous autocomplete to background multi-agent fleets, the metric that matters shifts from single-PR wall-clock latency to quality-adjusted, merged-value throughput per active human hour—re-audit your measurement design whenever agent autonomy doubles.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/metr-developer-productivity-experiment-design#rct-results-and-selection-reversal
- Interactive section: https://software-engineering-brain.vercel.app/articles/metr-developer-productivity-experiment-design#two-layer-selection-bias
- Interactive section: https://software-engineering-brain.vercel.app/articles/metr-developer-productivity-experiment-design#secondary-confounders-and-measurement-drift
- Interactive section: https://software-engineering-brain.vercel.app/articles/metr-developer-productivity-experiment-design#multi-method-measurement-portfolio
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/metr-developer-productivity-experiment-design.md
- Original primary source: https://metr.org/blog/2026-02-24-uplift-update/
