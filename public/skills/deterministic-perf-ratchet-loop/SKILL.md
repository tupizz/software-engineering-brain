---
name: deterministic-perf-ratchet-loop
description: "Use when running a high-velocity or AI-assisted performance optimization sprint on a web, desktop, or JS/TS application. Establishes comparable interaction-to-render journey baselines, builds deterministic lab proxies (Valgrind Ir + node --predictable, React commits, Layout Instability API, 120 Hz DevTools begin-frame) proven against wall-clock latency, locks wins with daily-tightening CI ratchets and short-lived feature flags, and applies 3-pillar human steering (ambition, taste, complexity direction)."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "How we made claude.ai 3x faster in two weeks (Raymond Wang, Sam Attard, and Issac G. · Anthropic, 2026-09-23)"
  source_sections: "Sec. 1: Comparable Journey Telemetry, Standing Briefs, and Beating Day-3 Targets; Sec. 2: Deterministic Lab Proxies, Correlation Proofs, and Downward-Only CI Ratchets; Sec. 3: The Six-Step Thread Loop, Horizontal Scale (>150 Threads), and Five Count-Driven Discoveries; Sec. 4: Multi-Layer Anti-Decay Guardrails, Flag Hygiene, and Incremental Rollouts; Sec. 5: Human Steering: Ambition, Product Taste, and Complexity Direction; Sec. 6: Deterministic 120 Hz Streaming (8.33 ms Frame Budget) and the Next Frontier"
  domain: "engineering-practice"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/deterministic-perf-ratchet-loop"
  raw_url: "https://software-engineering-brain.vercel.app/skills/deterministic-perf-ratchet-loop/SKILL.md"
---

# Deterministic Performance Ratchet & Agent Steering Loop

> Source: **How we made claude.ai 3x faster in two weeks (Raymond Wang, Sam Attard, and Issac G. · Anthropic, 2026-09-23)** — Sec. 1: Comparable Journey Telemetry, Standing Briefs, and Beating Day-3 Targets; Sec. 2: Deterministic Lab Proxies, Correlation Proofs, and Downward-Only CI Ratchets; Sec. 3: The Six-Step Thread Loop, Horizontal Scale (>150 Threads), and Five Count-Driven Discoveries; Sec. 4: Multi-Layer Anti-Decay Guardrails, Flag Hygiene, and Incremental Rollouts; Sec. 5: Human Steering: Ambition, Product Taste, and Complexity Direction; Sec. 6: Deterministic 120 Hz Streaming (8.33 ms Frame Budget) and the Next Frontier.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never hill-climb on noisy wall-clock CI timers or unverified proxies: pair every narrow optimization thread with a wall-clock-proven deterministic count, a downward-only CI ratchet, a short-lived feature flag, and a named human owner ruling on ambition, visual taste, and complexity.

## Workflow checklist

Progress:
- [ ] Step 1: Normalize RUM instrumentation for the top journeys (~95% of traffic) so every metric starts at user interaction, ends at rendered output, and disambiguates client vs. server work.
- [ ] Step 2: Select a deterministic lab proxy per hot path (Valgrind `Ir` + `node --predictable` for pure JS; React commits, V8 precise coverage, style recalcs, Layout Instability `sources`, or 120 Hz DevTools `beginFrame` for browser flows).
- [ ] Step 3: Run a correlation gate before scaling: require proof that cutting the deterministic proxy yields measurable wall-clock latency wins; unship any proxy that fails.
- [ ] Step 4: Scope each agent thread to one narrow journey or benchmark and follow the 6-step loop: recording/symptom → 20/20 failing lab repro → unit-tested, risk-sized PR behind a short-lived flag → staged rollout (employees → 1% → 100%) → RUM check → ratchet down or flip flag off.
- [ ] Step 5: Check every deterministic ceiling into CI (`actual <= ceiling`) and run a daily job that automatically lowers ceilings after verified improvements while a dedicated flag thread retires stabilized flags.
- [ ] Step 6: Protect brittle optimizations (like static pre-hydration shells) with multi-layer guardrails (component-derived HTML + drift test, multi-viewport <=1 px test, keystroke handoff test, 0.1 px field telemetry).
- [ ] Step 7: Enforce named human ownership per thread across Ambition (push past cautious hedges & initial targets), Taste (require before/after visual recordings for UX changes), and Direction (gavel complex PRs with tiny ms payoffs).

## Structural blueprint

```text
1. BASELINE: Datadog/RUM MCP -> Top journeys (~95% traffic) -> Interaction-to-Render (Client vs Server)
2. PROXIES (prove wall-clock correlation first, or unship):
   - Pure JS   : valgrind Ir + node --predictable (1 run, 0 stats)
   - DOM/React : commits | V8 coverage calls | style recalcs | Layout Instability (region+phase)
   - Streaming : CDP HeadlessExperimental.beginFrame @ 120Hz (240 frames x 8.33ms)
3. THREAD LOOP (narrow scope, 1 named human owner):
   Symptom -> Lab Repro (20/20 red->green) -> Unit Tests + Flagged PR
     -> Human Gates (Approval + Visual Taste + Complexity Gavel)
     -> Staged Rollout (Employees -> 1% -> 100% + 0.1px RUM)
     -> Win: Daily CI Ratchet Down + Retire Flag | Miss: Flip Flag Off
4. FLYWHEEL: ~1/3 of PRs add new telemetry/guardrails -> spawn new threads
```

## Gotchas & LLM anti-patterns

- Hill-climbing on a deterministic proxy that was never proven to correlate with real wall-clock latency, wasting dozens of PRs optimizing the wrong metric.
- Trusting green aggregate Core Web Vitals (like CLS 0.008 < 0.1) while user recordings show frequent post-usable layout jumps.
- Shipping brittle pre-hydration or caching optimizations without component-derived drift tests, multi-viewport pixel checks, and employee-first staged rollouts.
- Letting short-lived rollout flags accumulate without a dedicated cleanup workflow, turning temporary safety switches into permanent code debt.
- Accepting complex custom build plugins or multi-hundred-line hacks for negligible 1–2 ms wins because no human owner enforced a complexity gavel.
- Assuming headless browser CI catches browser-chrome UI interactions (such as enterprise-managed Chrome's 56 px footer retracting after speculative prerendering).

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Confirm every new benchmark passes a back-to-back determinism check and a documented wall-clock correlation proof, verify CI rejects a synthetic count regression, confirm nightly ratchet-down updates ceilings cleanly, and audit sprint PRs for flags, before/after UX visuals, and timely flag cleanup.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Coding agents default to conservative scoping, ticket creation, and stopping once a target is reached—explicitly push ambition past initial KPIs, require visual recordings for every UX-facing diff, and invest ~1/3 of agent PRs in new counters and guardrails that keep feeding the flywheel.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-claude-ai-3x-faster#telemetry-brief-and-journeys
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-claude-ai-3x-faster#deterministic-benchmarks-and-ratchets
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-claude-ai-3x-faster#thread-loop-and-horizontal-scale
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-claude-ai-3x-faster#guardrails-rollouts-and-edge-cases
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-claude-ai-3x-faster#human-steering-ambition-taste-direction
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-claude-ai-3x-faster#eight-millisecond-streaming-budget
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/anthropic-claude-ai-3x-faster.md
- Original primary source: https://claude.dev/blog/how-we-made-claude-ai-faster/
