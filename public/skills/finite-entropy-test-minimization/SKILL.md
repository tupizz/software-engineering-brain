---
name: finite-entropy-test-minimization
description: "Use when building a lightweight deterministic simulation or property-based test harness for stateful systems (consensus protocols, storage engines, state machines, schedulers) and shrinking failing traces without heavy PBT frameworks. Implements a single-basis Finite RNG (`bytes` -> `OutOfEntropy`), unbiased closed-range sampling, online state-filtered `swarm_weights` simulation, out-of-process `stdin` crash isolation, adaptive doubling/halving entropy-size binary search, and two-integer `(size, seed)` replay."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "256 Lines or Less: Test Case Minimization (Matklad · Matklad, 2026-04-20)"
  source_sections: "Sec. 1: The Finite Random Number Generator (`FRNG.zig`) and Unbiased Primitives; Sec. 2: State-Dependent Simulation, Comptime `weighted` Dispatch, and Swarm Weights; Sec. 3: Entropy Length as Universal Complexity Metric and Fresh-Resampling Minimization; Sec. 4: Out-of-Process Crash Isolation, Explicit `std.Io`, and Two-Number `(size, seed)` Replay; Sec. 5: Doubling-and-Halving Entropy Search, Dual-Mode CLI, and Scope Boundaries"
  domain: "systems-reliability"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/finite-entropy-test-minimization"
  raw_url: "https://software-engineering-brain.vercel.app/skills/finite-entropy-test-minimization/SKILL.md"
---

# Finite-Entropy Property Testing & Counterexample Minimization

> Source: **256 Lines or Less: Test Case Minimization (Matklad · Matklad, 2026-04-20)** — Sec. 1: The Finite Random Number Generator (`FRNG.zig`) and Unbiased Primitives; Sec. 2: State-Dependent Simulation, Comptime `weighted` Dispatch, and Swarm Weights; Sec. 3: Entropy Length as Universal Complexity Metric and Fresh-Resampling Minimization; Sec. 4: Out-of-Process Crash Isolation, Explicit `std.Io`, and Two-Number `(size, seed)` Replay; Sec. 5: Doubling-and-Halving Entropy Search, Dual-Mode CLI, and Scope Boundaries.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Route every random simulation choice through a finite byte-slice RNG returning `OutOfEntropy`, then minimize assertion crashes out-of-process by binary-searching entropy length with fresh cryptographic seeds and replaying via `(size, seed)`.

## Workflow checklist

Progress:
- [ ] Step 1: Implement a finite byte-slice RNG with a single `bytes(size)` basis primitive returning `OutOfEntropy`, plus unbiased closed-range `int_inclusive` (Lemire rejection sampling, never raw `%`), `range_inclusive`, and `index`.
- [ ] Step 2: Eliminate all ambient randomness inside the SUT, randomize action weights per run via `swarm_weights` (`[1, 100]`), and draw every step's choices lazily against live simulation state.
- [ ] Step 3: Assert every domain invariant aggressively so violations abort the SUT process, while catching only `OutOfEntropy` at `init` and `step` loop boundaries to exit cleanly with status `0`.
- [ ] Step 4: Run the SUT as a separate child executable reading entropy from `stdin` until EOF; expand `(size, seed)` inside the external driver with a pinned deterministic PRNG and close child `stdin` (handling `BrokenPipe` on early crashes).
- [ ] Step 5: Implement `Driver.search` using adaptive doubling/halving step search (`size = 16`, `step = 16`, `attempts = 100` fresh cryptographic seeds, `1024`-iteration safety cap, `size_next <= buffer.len` guard, anchored on `pass or !pass_next`).
- [ ] Step 6: Expose a symmetric `replay <size> <seed>` mode inheriting `stderr` for immediate stack traces, and convert minimized counterexamples into checked-in regression fixtures once fixed.

## Structural blueprint

```text
FRNG (single basis: bytes(n) -> []const u8 | OutOfEntropy)
  ├── Primitives: int / boolean / int_inclusive (Lemire) / range_inclusive / index
  └── Simulation: weighted (comptime enum) + swarm_weights([1..100]) + online World.step()

Driver Process (.search | .replay)
  ├── .search: size=16, step=16, attempts=100, max=4MiB, cap=1024
  │     ├── Probe size_next with fresh cryptographic seeds (quiet=true)
  │     ├── Expand seed -> DefaultPrng -> pipe stdin to SUT -> close stdin (ignore BrokenPipe)
  │     ├── Exit 0 => .pass | Non-zero/crash => .fail (record found_size, found_seed)
  │     ├── Transition: (P->P: step*=2) | (F->F: keep step) | (P<->F: step/=2)
  │     └── Anchor: update (size, pass) only if (pass or !pass_next)
  └── .replay(size, seed): run_once(quiet=false) -> full assertion trace for debugging
```

## Gotchas & LLM anti-patterns

- Using `% (max + 1)` instead of unbiased rejection sampling, skewing lower outcomes up to 2× (e.g., `u8` with `max = 192`).
- Checking `size > buffer.len` instead of `size_next > buffer.len` in the adaptive search loop, causing a buffer-length assertion panic when a healthy SUT reaches `size_max`.
- Not catching `BrokenPipe` when writing large entropy buffers to a child SUT that crashes early, killing the search driver instead of recording `.fail`.
- Forgetting to close child `stdin` after writing entropy (deadlocking `allocRemaining`) or catching all errors instead of only `OutOfEntropy` (hiding real bugs).
- Expecting fresh resampling (`attempts = 100`) to minimize rare magic-value parser bugs (`p < 1e-6`), which still require coverage-guided fuzzers like AFL/libFuzzer.
- Leaving non-determinism (wall clock, OS thread interleaving, unseeded hash maps) inside the SUT, breaking `(size, seed)` reproducibility during `.replay`.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Plant a deliberate 3-step invariant bug in the SUT, run `.search` to confirm it discovers and shrinks the failure to a small `(size, seed)` (typically <128 B), verify `.replay` reproduces the identical assertion 5/5 times, then fix the bug and confirm `.search` exits cleanly with `ok` at `size_max`.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When pairing coding agents with stateful protocol or data-structure implementations, ask the agent to emit a standalone `stdin`-fed `FRNG` simulation binary plus invariant assertions first—a minimized `(size, seed)` replay trace fits cleanly in an LLM context window instead of flooding it with million-step logs.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/matklad-test-case-minimization#finite-entropy-prng-design
- Interactive section: https://software-engineering-brain.vercel.app/articles/matklad-test-case-minimization#stateful-simulation-and-swarm-weights
- Interactive section: https://software-engineering-brain.vercel.app/articles/matklad-test-case-minimization#entropy-size-complexity-and-resampling
- Interactive section: https://software-engineering-brain.vercel.app/articles/matklad-test-case-minimization#process-isolated-driver-and-seed-replay
- Interactive section: https://software-engineering-brain.vercel.app/articles/matklad-test-case-minimization#adaptive-step-search-and-replay-workflow
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/matklad-test-case-minimization.md
- Original primary source: https://matklad.github.io/2026/04/20/test-case-minimization.html
