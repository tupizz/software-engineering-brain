---
name: ci-performance-benchmark-noise-engineering
description: "Use when building, refactoring, or troubleshooting a noisy CI performance or pageload benchmark. Guides teams to design stateful multi-step session benchmarks aggregated by geometric mean, switch from proxy-configured replay to direct-mode loopback with deterministic network latency modelling, eliminate timing-window contamination (frame quantization, hidden startup timers, in-window harness resets), pair headline scores with subsystem counters and per-target profiles, and track lab-to-field telemetry correlation."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "A new navigation benchmark for Firefox (Kash Shampur · Mozilla, 2026-12-07)"
  source_sections: "Sec. 1: From Isolated tp6 Suites to Stateful Multi-Site Benchmarking in Raptor; Sec. 2: Direct-Mode Replay and Network Latency Modelling: Escaping the Loopback Illusion; Sec. 3: Noise Engineering, CoV Stability, and Hunting Down Harness-Induced Regressions; Sec. 4: What nav-bench Uncovered: PGO, Wasted TLS Handshakes, Happy Eyeballs v3, GPU PerfStats, and Accessibility"
  domain: "engineering-practice"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/ci-performance-benchmark-noise-engineering"
  raw_url: "https://software-engineering-brain.vercel.app/skills/ci-performance-benchmark-noise-engineering/SKILL.md"
---

# CI Performance Benchmark Design & Noise Engineering

> Source: **A new navigation benchmark for Firefox (Kash Shampur · Mozilla, 2026-12-07)** — Sec. 1: From Isolated tp6 Suites to Stateful Multi-Site Benchmarking in Raptor; Sec. 2: Direct-Mode Replay and Network Latency Modelling: Escaping the Loopback Illusion; Sec. 3: Noise Engineering, CoV Stability, and Hunting Down Harness-Induced Regressions; Sec. 4: What nav-bench Uncovered: PGO, Wasted TLS Handshakes, Happy Eyeballs v3, GPU PerfStats, and Accessibility.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Treat benchmark noise and replay distortion as first-class engineering bugs—isolate the timed window, exercise production network/TLS paths with realistic latency, and emit per-target profiles plus subsystem counters alongside every composite score.

## Workflow checklist

Progress:
- [ ] Step 1: Model a realistic multi-step stateful session (cold loads, interactive click/route transitions, and a cache-warm revisit) inside your native harness, combining scale-invariant step scores via geometric mean while keeping per-step alerting.
- [ ] Step 2: Replace proxy-configured replay with direct-mode loopback resolution (hostnames -> 127.0.0.1:80/443) so real TLS handshakes and per-origin connection pools execute, and explicitly document remaining protocol gaps (e.g., faked DNS, HTTP/3 disabled).
- [ ] Step 3: Prototype deterministic network latency (+connection setup, +uncached response) on local replay so connections are not artificially free and HTTP cache hits are rewarded; measure both CoV reduction and CPU-regression sensitivity.
- [ ] Step 4: Eliminate measurement-window contamination: disable artificial video/timer grid snapping (preserve raw timestamps), move all harness resets (telemetry, caches, markers) strictly before `measure.start`, and replace long blind startup sleeps with deterministic zero-delay startup configs.
- [ ] Step 5: Attach automated per-target profiler traces and internal subsystem counters (layout, compositing, GC, networking) to every CI run so both critical-path alerts and off-critical-path wins are immediately diagnosable.
- [ ] Step 6: Run release-like build configurations (e.g., PGO/Nightly-as-Release) and targeted capability variants (e.g., accessibility services enabled from startup) on the same session, and track lab-to-field RUM telemetry correlation before treating lab gains as user-proven.

## Structural blueprint

```text
CI BENCHMARK NOISE-ENGINEERING PIPELINE
[1] Session Design   : N real targets in 1 stateful session (cold + click subnav + cache-warm revisit)
                       Score = GeometricMean(K / SpeedIndex_i) + track experimental min-si
[2] Replay Realism   : Direct mode (no proxy; DNS->127.0.0.1:80/443 -> single mitmproxy)
                       + Deterministic latency (+100ms new conn / +50ms uncached response)
[3] Window Hygiene   : Harness resets STRICTLY before measure.start | Raw frame timestamps (no 40ms snap)
                       Deterministic startup flags (e.g. gfx.font_loader.delay=0; no blind 30s sleep)
[4] Dual Telemetry   : Headline + per-step 2% alerts + Internal Subsystem Counters + 1 Profile/target
                       + Release-config & Accessibility variants (start in non-blocking tier 3)
[5] Field Truth      : Correlate longitudinal lab deltas vs. field RUM latency (benchmark: |r| ~ 0.8)
```

## Gotchas & LLM anti-patterns

- Leaving telemetry or harness resets inside the recorded window: a slow storage change (like Glean moving to SQLite) can fabricate 3–23% visual regressions across every site while TTFB and FCP stay flat.
- Removing legacy idle sleeps without profiling startup across every OS: hidden delayed timers (such as macOS's 8-second font loader) will collide with active measurements.
- Snapping video frame timestamps to coarse intervals (like 40 ms), silently adding 20–28% avoidable CoV noise.
- Using an explicit HTTP proxy during replay, which silently diverts the client away from production TLS/per-origin connection pooling and hides wasted handshakes.
- Dismissing an optimization (like GPU-worker PGO) because the headline visual score stayed flat, without checking internal subsystem counters for 2–8% efficiency wins.
- Assuming a 1% CoV lab score automatically predicts real-user latency without verifying field RUM correlation or checking for replay-server CPU artifacts.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Measure rolling multi-week push-to-push CoV (targeting <=1.5% on desktop for a 2% alert threshold), verify via per-target profiler traces that zero harness bookkeeping or delayed startup work overlaps the timed window, confirm real-hostname TLS connections with zero proxy CONNECT calls, and verify both headline and subsystem counters respond to a known synthetic regression.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When asking coding agents to optimize performance or clean up CI benchmarks, give them the per-site profiler summary and subsystem counters alongside the headline score—and explicitly forbid 'optimizing' the benchmark by removing realism layers or masking noise with longer sleeps.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/mozilla-firefox-navigation-benchmark#raptor-session-benchmark-design
- Interactive section: https://software-engineering-brain.vercel.app/articles/mozilla-firefox-navigation-benchmark#direct-mode-and-network-realism
- Interactive section: https://software-engineering-brain.vercel.app/articles/mozilla-firefox-navigation-benchmark#benchmark-noise-engineering-and-harness-hygiene
- Interactive section: https://software-engineering-brain.vercel.app/articles/mozilla-firefox-navigation-benchmark#real-regressions-networking-and-subsystem-visibility
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/mozilla-firefox-navigation-benchmark.md
- Original primary source: https://blog.mozilla.org/performance/2026/12/07/a-new-navigation-benchmark-for-firefox/
