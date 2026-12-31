---
name: chaos-flaky-test-reproduction-campaign
description: "Use when reproducing quarantined flaky tests, hunting intermittent concurrency or memory-layout bugs, or benchmarking chaos/record-and-replay tools (`rr --chaos`, kernel chaos, deterministic simulation) against native retries under a fixed vCPU-hour compute budget."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "The Effectiveness Of rr Chaos Mode: A Chromium Case Study (Robert O'Callahan · Robert O'Callahan, 2026-12-13)"
  source_sections: "Sec. 1: Fixed-Budget Effectiveness: Why 8× Slower rr Chaos Mode Beats Native Retries; Sec. 2: Orthogonal Discovery Surface and Native Bug Fidelity; Sec. 3: AI-Assisted Experimental Methodology and Noise-Filtering Funnel; Sec. 4: Beyond rr Chaos Mode: State-Space Exploration, Kernel Schedulers, and Agent Debuggability"
  domain: "systems-reliability"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/chaos-flaky-test-reproduction-campaign"
  raw_url: "https://software-engineering-brain.vercel.app/skills/chaos-flaky-test-reproduction-campaign/SKILL.md"
---

# Fixed-Budget Chaos Flaky-Test Reproduction Campaign

> Source: **The Effectiveness Of rr Chaos Mode: A Chromium Case Study (Robert O'Callahan · Robert O'Callahan, 2026-12-13)** — Sec. 1: Fixed-Budget Effectiveness: Why 8× Slower rr Chaos Mode Beats Native Retries; Sec. 2: Orthogonal Discovery Surface and Native Bug Fidelity; Sec. 3: AI-Assisted Experimental Methodology and Noise-Filtering Funnel; Sec. 4: Beyond rr Chaos Mode: State-Space Exploration, Kernel Schedulers, and Agent Debuggability.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Evaluate and run flaky-test reproduction as a fixed-compute-budget portfolio—pairing a fast native skim with `rr record --chaos` sweeps, 3-strike broken-test pruning, timeout filtering, and cross-mode bug-fidelity checks—before trading away deterministic replay traces.

## Workflow checklist

Progress:
- [ ] Step 1: Mine disabled/quarantined flaky tests from commit history and expand parameterized tests into separate unique test IDs.
- [ ] Step 2: Equalize compute budgets across identical isolated VMs (measured in vCPU-hours, not fixed run counts) using one shared sweep script toggled by execution mode.
- [ ] Step 3: Add a 3-initial-failure `'always fails'` early-exit cutoff per mode so deterministically broken tests do not waste compute, and discard tests that always fail in both modes during analysis.
- [ ] Step 4: Disable slow in-test stack-trace symbolization/printing when running under `rr`, relying on `rr replay` to extract full stack traces post-mortem.
- [ ] Step 5: Run a post-campaign log classifier to exclude timeout-related stalls from reproduction counts and publish the full filtering funnel (mined -> non-broken -> failed -> non-timeout reproduced).
- [ ] Step 6: Audit overlapping non-timeout failure logs across native and chaos modes (e.g., via LLM log comparison) to verify genuine bug fidelity, and preserve deterministic replay traces for downstream human or AI-agent debugging.

## Structural blueprint

```text
1. CORPUS MINING : Git history -> unique disabled-flaky tests (parameterized expanded)
2. PORTFOLIO RUN : Identical VMs, equal vCPU-hour budget
   ├── Arm A (Native)   : Fast retries (captures early high-freq + multi-core native-only races)
   └── Arm B (rr Chaos) : `rr record --chaos` + stack-trace printing OFF + trace capture ON
       • Round-robin sweep; 3-strike 'always fails' early exit; avoid starving trace compression
3. NOISE FUNNEL  : All mined -> drop dual always-fails -> drop never-failed -> drop timeouts
4. VALIDATION    : Plot cumulative repros vs vCPU-h (find crossover) + log-log rate scatter
                   + cross-mode LLM bug-fidelity audit (>=90% plausibly same bug)
5. ESCALATION    : Hand saved `rr` traces to engineers/agents; evaluate hermetic DST only when
                   packaging cost is justified.
```

## Gotchas & LLM anti-patterns

- Rejecting `rr --chaos` solely on per-run slowdown (e.g., 8× on short multiprocess tests) without measuring unique bugs found per vCPU-hour past the early crossover (~60 vCPU-hours in Chromium).
- Pinning `rr` strictly to 1 vCPU per job on multiprocess tests without realizing trace compression competes for that single core and inflates recording overhead.
- Leaving in-process stack-trace dumping enabled under `rr`, burning huge recording overhead for information `rr replay` recovers cheaply offline.
- Counting timeout failures under slower instrumented runs as 'successful reproductions,' artificially inflating chaos effectiveness with self-inflicted stalls.
- Dropping deterministic recording in favor of faster kernel-scheduler chaos without checking whether engineers or AI agents can actually debug the resulting rare failures from logs alone.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Confirm the campaign produces: (1) equal vCPU-hour accounting across modes, (2) a closed 4-stage filtering funnel with zero timeout failures counted, (3) mode-exclusive and overlap counts, (4) a verified cross-mode bug-fidelity check, and (5) replayable `rr` traces that open cleanly in `rr replay`.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Use coding agents across the whole reliability loop—mining commit logs for disabled flakes, generating the unified sweep script, triaging timeout vs. real failure logs, and auditing cross-mode bug equivalence—then feed captured `rr` replay traces directly into an agent debugging session rather than forcing the agent to guess race conditions from static logs alone.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/chromium-rr-chaos-mode#fixed-budget-chaos-effectiveness
- Interactive section: https://software-engineering-brain.vercel.app/articles/chromium-rr-chaos-mode#mode-complementarity-and-bug-fidelity
- Interactive section: https://software-engineering-brain.vercel.app/articles/chromium-rr-chaos-mode#ai-assisted-flaky-test-benchmark-methodology
- Interactive section: https://software-engineering-brain.vercel.app/articles/chromium-rr-chaos-mode#chaos-design-space-and-agent-debuggability
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/chromium-rr-chaos-mode.md
- Original primary source: https://robert.ocallahan.org/2026/12/effectiveness-of-rr-chaos-mode.html
