# ART-38 · The Effectiveness Of rr Chaos Mode: A Chromium Case Study

> A 640 vCPU-hour head-to-head Chromium benchmark proving that randomized scheduling and memory allocation under rr chaos mode reproduces 63% more flaky bugs than native retries—despite running 8× slower.

- **Author / Organization:** Robert O'Callahan · Robert O'Callahan
- **Published:** 2026-12-13
- **Track:** Systems Reliability
- **Original Source:** https://robert.ocallahan.org/2026/12/effectiveness-of-rr-chaos-mode.html
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/chromium-rr-chaos-mode
- **Verification Proof:** 10/10 independent Q&A · Ledger 13/14 extracted (1 skipped)

## Understanding the Article

- **Problem solved:** Rare concurrency, timing, and memory-layout bugs in large multiprocess codebases like Chromium are routinely disabled as 'flaky' because naive repeated execution rarely triggers the exact interleaving needed to reproduce them—leaving engineers guessing whether heavy record-and-replay tools with chaos scheduling actually pay back their runtime overhead under a fixed compute budget.
- **Target audience:** Systems reliability engineers, browser and infrastructure developers, test-infrastructure and CI architects, and AI-agent tooling builders designing flaky-test triage and automated debugging pipelines.
- **Central argument:** Under an equal 640 vCPU-hour compute budget on Chromium's disabled flaky tests, rr chaos mode significantly outperforms native test execution (239 vs. 147 tests reproduced; 118 vs. 26 mode-exclusive reproductions) despite an 8× slowdown (56 vs. 477 runs/test), overtaking native execution after roughly 60 vCPU-hours while faithfully reproducing the same underlying native bugs—and because native and chaos modes expose largely uncorrelated subsets, combining perturbation with deterministic replay creates a strong foundation for both human and AI-agent debugging.
- **Progression:** O'Callahan opens with the definition of rr chaos mode and the headline 640 vCPU-hour table, analyzes why an 8× slowdown still wins after ~60 vCPU-hours via a serial time-to-reproduction curve, inspects per-test reproduction-rate scatter complementarity and Opus 5.5 bug-fidelity validation, maps future alternatives (Antithesis-style hermetic state-space exploration, faster rr, and recording-free kernel scheduler chaos with its agent-debugging trade-off), and closes with the full Chromium revision a3851baebf AI-assisted methodology and 1,256→265 filtering funnel.

### How to Explain to Humans

Imagine hunting for rare loose wires by shaking a machine instead of just flipping the switch over and over. Running Chromium's flaky tests normally lets you flip the switch 477 times per test, while rr chaos mode is 8× slower so you only get 56 tries—yet shaking thread schedules and memory addresses finds 239 broken tests instead of 147, overtakes normal retries after about 60 vCPU-hours, and hands you a rewindable video recording of every crash.

### How LLMs Should Operationalize This

Apply this case study when designing flaky-test reproduction pipelines, concurrency stress campaigns, or AI debugging loops: judge reproduction tools by unique non-timeout bugs reproduced per fixed compute budget rather than raw execution speed; expect native retries to lead briefly before chaos scheduling overtakes (~60 vCPU-hours in Chromium); combine native and chaos modes for maximum coverage since their failure rates are weakly correlated; prune broken 'always fails' tests after 3 initial failures, disable slow stack-trace printing inside rr, filter out timeout artifacts, and weigh the recording-overhead vs. agent-debuggability trade-off before dropping deterministic traces.

## Core Principles

- **Judge Fuzzing & Chaos by Bugs per Compute Dollar, Not Runs per Second:** An 8× slower execution mode that actively perturbs thread schedules and memory allocations can vastly out-discover high-throughput native retries once a campaign passes its early crossover horizon.
- **Combine Native and Chaos Modes for Orthogonal Coverage:** Because native execution and chaos scheduling have weakly correlated per-test reproduction rates and substantial exclusive subsets, running a phased or mixed portfolio outperforms betting exclusively on either.
- **Strip Broken Tests and Timeout Artifacts Before Measuring Reliability:** Comparing flaky-test tools requires removing persistently broken ('always fails') tests, filtering environment/tool-induced timeouts, and verifying that perturbed failures match real native failure modes.
- **Weigh Recording Overhead Against Deterministic Agent Debuggability:** Eliminating recording overhead (e.g., via kernel-scheduler chaos) increases raw throughput, but surrenders deterministic replay traces—shifting the bottleneck from triggering a rare failure to whether humans or AI agents can diagnose it.

---

## 1. Fixed-Budget Effectiveness: Why 8× Slower rr Chaos Mode Beats Native Retries

- **Original heading:** The Effectiveness Of rr Chaos Mode: A Chromium Case Study
- **URL:** https://software-engineering-brain.vercel.app/articles/chromium-rr-chaos-mode#fixed-budget-chaos-effectiveness

> **Plain idea:** Even though rr chaos mode ran Chromium's short multiprocess tests 8× slower than native execution—completing only 56 runs per test instead of 477—its randomized thread scheduling and memory allocation reproduced 239 flaky tests versus 147 natively in the same 640 vCPU-hour budget, overtaking native retries after about 60 vCPU-hours.

### Full Theory & Reasoning

Mozilla's `rr` is a user-space record-and-replay debugger whose **chaos mode** deliberately injects 'somewhat cleverly randomized scheduling and memory allocation' during recording to amplify the probability of hitting rare timing windows, race conditions, and address-dependent bugs. A persistent engineering objection to running chaos mode in CI or bug-hunting campaigns is raw slowdown: if instrumentation and trace recording burn 8× more CPU per test execution, wouldn't spending those exact same cloud vCPU-hours on 8× more normal test retries uncover more failures?

Robert O'Callahan tested that hypothesis directly on hundreds of disabled Chromium flaky tests with an equalized compute budget of **640 vCPU-hours** per mode. The head-to-head results inverted the naive throughput intuition: native execution (`no-rr`) averaged **477 runs per test** and reproduced **147** tests (`26` exclusively), whereas `rr` chaos mode averaged just **56 runs per test**—roughly **8× slower** on average—yet reproduced **239** tests (`118` exclusively). In other words, `rr` chaos mode delivered **1.63×** more unique flaky-test reproductions and **4.54×** more mode-exclusive discoveries per compute dollar than brute-force native retries.

Importantly, O'Callahan highlights that this **8× slowdown** is unusually punitive compared to typical `rr` workloads for two specific architectural reasons: (1) Chromium's test suite consists heavily of **short-lived multiprocess tests**, where `rr`'s per-process startup and teardown overhead dominates, and (2) running tests in parallel pinned to **one vCPU per test** prevented `rr` from using idle extra cores to compress the recorded trace concurrently. Even under this near-worst-case overhead regime, perturbation quality dwarfed raw repetition count.

Plotting cumulative unique test reproductions over simulated serial compute time (the article's first AI-assisted chart, spanning 0–700 hours and 0–250 reproductions) explains the time-horizon dynamics cleanly. Native execution leads early because fast retries sweep up high-frequency flakes quickly (reaching ~53 reproductions by 10h and ~84 by 25h vs. `rr`'s ~32 and ~59). However, around **60 vCPU-hours** (~100 reproduced tests), `rr` chaos mode overtakes native execution and pulls steadily away (128 vs. 108 at 100h; 201 vs. 127 at 300h; 239 vs. 147 at 640h). Crucially, **neither curve has leveled out at 640 vCPU-hours**, indicating that additional compute continues yielding new flaky reproductions under both modes—just at a substantially steeper marginal rate under chaos scheduling.

### Principle & Rule

- **Optimize Discovery Yield per vCPU-Hour, Not Raw Test Speed:** When hunting intermittent concurrency or memory bugs over a multi-hour compute budget, prefer scheduling/allocation perturbation over naive repetition once your budget exceeds the short native warm-up crossover. *(Repeating an unperturbed schedule samples the same narrow timing distribution hundreds of times, whereas randomized scheduling explores fresh interleavings fast enough to overcome an 8× per-run slowdown.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- rr chaos mode records and replays program executions with 'somewhat cleverly randomized scheduling and memory allocation' to make rare bugs reproduce more frequently.
- In 640 vCPU-hours per mode on Chromium flaky tests: no-rr achieved 477 runs/test, 147 total tests reproduced, and 26 mode-only reproductions; rr achieved 56 runs/test, 239 total tests reproduced, and 118 mode-only reproductions.
- Recording with rr chaos mode was 8× slower on average, unusually high because short-lived multiprocess tests have high rr overhead and pinning to 1 vCPU prevents using extra cores to compress the recording.
- Serial time-to-reproduction chart (inline SVG #c2): normal execution initially reproduces bugs faster, rr chaos mode overtakes around 60 vCPU-hours (~100 tests), and neither curve has leveled out by 640 hours.

**What we infer for engineering:**
- The crossover point (~60 vCPU-hours in Chromium's 958-test sweep, or ~3.8 minutes of compute per test) means short 5-minute PR deflake checks still favor native retries, whereas overnight or multi-hour fleet campaigns strongly favor rr chaos mode.
- Allocating 2 vCPUs per worker (or relaxing strict 1-vCPU pinning) when running rr on multiprocess suites may recover trace-compression parallelism and shrink the 8× slowdown, pulling the crossover point even earlier.

*The two-phase budget allocation policy below is an original engineering blueprint translating O'Callahan's 60 vCPU-hour crossover finding into a practical CI deflaking pipeline.*

### Worked Example (Original Created Example): Two-Phase Flaky-Reproduction Budget Allocator (Fast Native Skim + rr Chaos Deep Sweep)

- **Scenario:** A platform team has 400 quarantined flaky tests and a nightly 120 vCPU-hour CI budget on Linux runners. Running only native retries misses deep race conditions; running only rr from minute zero delays quick reproductions of frequent flakes.
- **Implementation:** Spend the first 15% of the budget (18 vCPU-hours) on native retries to harvest easy high-frequency flakes and eliminate persistently broken tests, then shift the remaining 85% (102 vCPU-hours) to `rr record --chaos` across surviving tests, archiving deterministic trace directories for every non-timeout failure.

```text
# Phase 1: Fast native skim (15% of compute budget) -> quick wins + prune 'always fails'
python3 run_flaky_sweep.py --mode=native --budget-vcpu-hours=18 \
  --always-fails-threshold=3 --out=results_native.jsonl

# Phase 2: Chaos sweep (85% of budget) on remaining un-reproduced or hard flakes
# Give 2 vCPUs/job so rr trace compression doesn't contend with test processes
python3 run_flaky_sweep.py --mode=rr-chaos --rr-flags="--chaos" \
  --disable-test-stacktraces --vcpus-per-job=2 --budget-vcpu-hours=102 \
  --exclude-from=results_native.jsonl:always_fails \
  --save-traces-on-failure=/artifacts/rr-traces/
```

- **Outcome:** Captures the fast initial slope of native execution before the crossover while harnessing rr chaos mode's superior long-tail discovery and producing replayable traces for root-cause debugging.

### How to Apply Step by Step

1. Measure your baseline native slowdown under `rr record --chaos` on a representative 10-test slice so you know your real multiplier (short multiprocess tests can hit ~8×; long single-process tests are typically much faster).
2. Budget compute in vCPU-hours rather than fixed iteration counts so slower perturbation modes are judged fairly against fast native loops.
3. Track cumulative unique non-timeout reproductions over elapsed vCPU-hours to locate your codebase's empirical crossover point between native and chaos runs.
4. Avoid starving `rr` of spare cores for trace compression when running multiprocess binaries, or test 1-vCPU vs. 2-vCPU-per-worker throughput on your runner fleet.

- **Where to use:** Multi-hour flaky-test reproduction campaigns, quarantined race-condition backlogs, and release-blocking heisenbugs on Linux x86-64/ARM64 environments where `rr` is supported.
- **When NOT to use:** Ultra-short per-commit PR checks (<5 minutes total budget) where native retries have not yet been overtaken, or platforms/kernels lacking hardware performance counters required by `rr`.
- **Verification check:** Plot unique non-timeout bugs reproduced vs. vCPU-hours for both native and chaos modes on a pilot batch; verify rr chaos mode exceeds native cumulative yield past the crossover and that saved traces replay cleanly with `rr replay`.

### Trade-Offs

- **Fixed compute budget (equal vCPU-hours) vs. fixed iteration count (equal runs/test)?** Comparing equal iteration counts unfairly flatters slow perturbation tools (ignoring their 8× runtime cost), whereas equal vCPU-hours reflects actual cloud spend and still proves rr chaos mode wins by 239 vs. 147 tests.
- **1 vCPU per test (maximum parallel test slots) vs. 2+ vCPUs per test (headroom for rr trace compression)?** 1 vCPU per test keeps scheduling identical to native 1-per-vCPU baselines and maximizes concurrent jobs, but starves rr's background compression threads and inflates slowdown on short multiprocess tests.

### Common Mistakes & Anti-Patterns

- Rejecting record-and-replay chaos testing after seeing an 8× per-run slowdown benchmark without measuring unique bugs found per compute hour.
- Stopping a flaky-test benchmark after a few minutes when native execution is still ahead on high-frequency flakes, never reaching the ~60 vCPU-hour crossover.

### Knowledge Connections

- **[updates] pragmatic-programmer** (concurrency): Extends PRAG's concurrency chapter with empirical 2026 evidence that deliberate schedule/memory randomization outperforms brute-force timing retries by 1.63× under equal compute.
- **[updates] legacy-code** (working-with-feedback): Refines Feathers' feedback-speed heuristic: raw test speed is secondary when fast native loops fail to surface intermittent failures that slower chaos scheduling reliably triggers.

---

## 2. Orthogonal Discovery Surface and Native Bug Fidelity

- **Original heading:** The Effectiveness Of rr Chaos Mode: A Chromium Case Study (Reproduction Rate & Log Analysis)
- **URL:** https://software-engineering-brain.vercel.app/articles/chromium-rr-chaos-mode#mode-complementarity-and-bug-fidelity

> **Plain idea:** Native runs and rr chaos mode do not simply find the same bugs at different speeds—their per-test failure rates are weakly correlated, with 118 bugs caught only by rr and 26 only natively. Crucially, Opus 5.5 log analysis confirmed rr is not inventing fake bugs: in 95 of 98 overlapping non-timeout tests it plausibly reproduced the exact same native bug (85% matching the exact failure point).

### Full Theory & Reasoning

A common fear with heavy perturbation tools is a two-sided validity trap: either the tool only accelerates bugs that native retries already catch easily, or its exclusive failures are synthetic artifacts caused by instrumentation rather than genuine product bugs. O'Callahan addresses both questions directly using per-test reproduction-rate visualization and automated log-equivalence auditing.

The article's second chart plots each test's reproduction rate (`successful reproductions / number of runs`) on log-scale axes (`0%` to `100%`) for `rr` versus `no-rr`, grouping identical rate pairs into bubbles sized by test count (151 bubble clusters totaling all **265** reproduced tests in the underlying SVG). Visually and statistically, the two modes are **weakly correlated** and highly complementary: **118 tests** reproduced *only* under `rr` chaos mode (including a large cluster of 41 tests failing at 1.79%—1 in 56 runs—under `rr` and 0% across 477 native runs), **26 tests** reproduced *only* natively (`0%` under `rr`), and **121 tests** reproduced under both modes (with `rr` exhibiting a higher per-run failure rate on 88 of those 121 and `no-rr` higher on 33). Relying solely on `rr` would have missed 26 natively reproducible tests (nearly 10% of the 265-test union), while relying solely on native retries would have missed 118 tests (44.5% of the union).

To test whether `rr` chaos mode's non-timeout failures represent real bugs rather than `rr`-induced quirks, O'Callahan asked **Opus 5.5** to analyze the failure logs of tests that exhibited non-timeout failures under *both* `rr` and `no-rr`. The model concluded: *"So for 95 of the 98 tests, rr reproduces what is plausibly the same bug seen natively, and in 85% the failure point matches exactly."* This gives strong empirical evidence that chaos perturbation preserves real failure semantics rather than distorting execution into irrelevant crash paths.

O'Callahan pairs this positive verdict with disciplined scientific restraint: while `rr` chaos mode clearly works well enough to merit trying in a 'long-ish running campaign to reproduce flaky tests,' he explicitly cautions that **"in some sense this is only one data point."** Different codebases—such as single-process server daemons, lock-free data structures, or GPU/kernel-driver heavy apps—may exhibit different native-vs-chaos overlap ratios and overhead profiles.

### Principle & Rule

- **Treat Perturbation Modes as Complementary Portfolios and Audit Bug Identity:** Run both native and chaos execution modes to maximize unique flaky-bug coverage, and audit overlapping failure logs to confirm the perturbation tool reproduces authentic native failure signatures. *(Execution modes perturb timing and memory differently, leaving uncorrelated blind spots (26 native-only vs. 118 rr-only); verifying cross-mode log equivalence prevents teams from chasing tool-induced ghost bugs.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Scatter plot compares reproduction rate (successful reproductions / runs) for rr vs. no-rr with dot size roughly proportional to test count; substantial tests reproduce only with one method or the other, and reproduction rates do not look very correlated.
- Inline SVG scatter data covers 265 total tests across 151 dot clusters on 0%–100% log scales: 118 rr-only (largest cluster: 41 tests at rr 1.79%, no-rr 0%), 26 no-rr-only, and 121 reproduced in both modes.
- Opus 5.5 analyzed failure logs for tests with non-timeout failures under both modes and concluded: 'So for 95 of the 98 tests, rr reproduces what is plausibly the same bug seen natively, and in 85% the failure point matches exactly.'
- Author concludes rr chaos mode is worth trying in a long-ish running flaky-test campaign, while warning 'in some sense this is only one data point.'

**What we infer for engineering:**
- Why did 26 tests reproduce only natively? Because rr serializes thread execution onto a single logical core under deterministic recording, true simultaneous multi-core data races (two CPUs racing within nanoseconds without preemption) or timing windows shrunk by rr's 8× slowdown can disappear under rr while surfacing natively.
- Using an LLM to audit cross-mode failure equivalence (assertion message, crash site, stack/log signature) turns a tedious manual validation step across ~100 overlapping tests into a fast automated quality gate for any new chaos or sanitizer backend.

*The automated cross-mode bug-fidelity auditor below is an original prompt-and-pipeline specification implementing O'Callahan's Opus 5.5 equivalence check.*

### Worked Example (Original Created Example): Cross-Mode Failure-Equivalence Auditor (Verifying Chaos Bugs Match Native Bugs)

- **Scenario:** Before rolling out `rr --chaos` to a 200-engineer monorepo, skeptical team leads ask whether chaos mode is just manufacturing instrumentation artifacts instead of real production/CI failures.
- **Implementation:** Take every test that produced non-timeout failures in both native and chaos sweeps, pair their sanitized logs (stripping PIDs/timestamps/addresses), and run a structured LLM audit classifying each pair as `EXACT_MATCH`, `SAME_BUG_DIFFERENT_SITE`, or `DIVERGENT_ARTIFACT`, requiring >=85% plausible-same-bug fidelity before broad rollout.

```text
CROSS-MODE BUG FIDELITY AUDIT PIPELINE:
1. Select overlap set: tests with >=1 non-timeout failure in BOTH native & chaos
2. Normalize logs: mask PIDs, wall-clock timestamps, hex addresses, temp paths
3. LLM Auditor Output Schema (per test_id):
   {
     "test_id": "...",
     "plausibly_same_bug": true | false,
     "exact_failure_point_match": true | false,
     "native_signature": "CHECK_EQ failed at foo.cc:142",
     "chaos_signature": "CHECK_EQ failed at foo.cc:142",
     "artifact_suspicion_reason": null | "rr syscall / ptrace quirk"
   }
4. Rollout Gate:
   - plausibly_same_bug >= 90% (Chromium reference: 95/98 = 96.9%)
   - exact_failure_point_match >= 80% (Chromium reference: 85%)
   - Manually inspect 100% of divergent pairs for tool bugs.
```

- **Outcome:** Provides hard quantitative proof of bug fidelity to skeptical teams while immediately surfacing the rare ~3%–5% cases where the chaos tool alters the failure signature.

### How to Apply Step by Step

1. Allocate your flaky-test reproduction budget as a portfolio (e.g., 20% native retries + 80% rr chaos mode) rather than 100% chaos, so you do not miss native-only multicore timing bugs.
2. Plot per-test reproduction rates of mode A vs. mode B on a log-log scatter plot to see whether a new perturbation technique adds truly orthogonal coverage or just duplicates existing detections.
3. Run an automated cross-mode log equivalence audit on overlapping non-timeout failures before declaring a chaos backend trustworthy.
4. Treat results from any single repository (like Chromium) as a directional prior and re-measure overlap on your own workload before committing permanent CI capacity.

- **Where to use:** Evaluating any new fuzzing, sanitizer (TSan/ASan), chaos scheduler, or deterministic simulation tool against an existing native CI retry loop.
- **When NOT to use:** When a test suite has fewer than ~20 intermittent failures (too small a sample to estimate correlation or cross-mode fidelity reliably).
- **Verification check:** Confirm your campaign report outputs three explicit counts—mode-A-only, mode-B-only, and overlap—plus a fidelity rate across overlapping non-timeout logs.

### Trade-Offs

- **100% rr chaos mode vs. 80/20 rr-chaos + native portfolio?** Pure rr maximizes total yield per hour on Chromium, but misses native-only multi-core races (26 tests); a split portfolio sacrifices a few chaos runs to recover the fast native-only segment.
- **Automated LLM log-fidelity audit vs. manual engineer triage?** Manual review of ~100 pairs of verbose Chromium crash logs takes days; an LLM audit like Opus 5.5 completes in minutes with structured output, though edge-case divergences (~3/98) still warrant quick human spot-checks.

### Common Mistakes & Anti-Patterns

- Assuming a chaos tool is 'useless' because it fails to reproduce a handful of native-only bugs—ignoring that it uniquely uncovers 4.5× more bugs the native runner never sees.
- Counting raw chaos crashes as valid bug reproductions without checking whether the chaos runner actually reproduces the same failure signatures seen in native execution.

### Knowledge Connections

- **[confirms] ai-engineering** (evaluate-ai-systems): Demonstrates high-leverage LLM-as-judge log comparison (Opus 5.5 verifying 95/98 bug equivalence and 85% exact failure-point match) to validate empirical systems benchmarks.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Applies Pragmatic Paranoia to test tooling itself: verify that your debugger/chaos harness is surfacing authentic bugs rather than artifacts of its own instrumentation.

---

## 3. AI-Assisted Experimental Methodology and Noise-Filtering Funnel

- **Original heading:** Methodology
- **URL:** https://software-engineering-brain.vercel.app/articles/chromium-rr-chaos-mode#ai-assisted-flaky-test-benchmark-methodology

> **Plain idea:** O'Callahan used AI agents end-to-end to mine 1,256 disabled flaky tests from Chromium revision a3851baebf, build the test runner, run equal 64-vCPU × 10-hour AWS campaigns with two key harness optimizations (3-strike 'always fails' pruning and disabling slow stack-trace printing under rr), and classify logs to filter out timeouts—distilling 1,256 candidates down to 265 clean flaky reproductions.

### Full Theory & Reasoning

Flaky-test benchmarks are notoriously easy to poison with measurement bias: broken tests waste hours failing deterministically, timeout slowdowns under instrumentation masquerade as 'extra bugs found,' and manual setup on a giant codebase like Chromium normally consumes weeks. O'Callahan's methodology is a textbook example of both clean experimental hygiene and AI-accelerated systems benchmarking.

First, he pinned Chromium to a recent revision (**`a3851baebf`**) and tasked an **AI agent** with inspecting commit logs and test metadata to assemble a corpus of tests disabled probably due to flakiness—yielding **1,256 unique tests** (explicitly treating each instance of a parameterized test as a separate test; he notes Chromium was chosen specifically because this discovery step produced a large corpus). Next, an AI agent built Chromium, verified executing the tests both natively and under `rr` chaos mode, and then generated a single **Python sweep script** toggled by an `rr` flag so both arms shared identical orchestration.

The sweep harness embedded three disciplined runtime controls: (1) **round-robin sweeps** running through all tests one at a time until the 10-hour wall-clock limit expired; (2) an **early-exit `'always fails'` cutoff**—if a test failed its **first three runs**, it was marked `'always fails'` and skipped for the remainder of the campaign so deterministically broken tests would not burn compute; and (3) **parallel execution at one test per vCPU** across two separate identical **64-vCPU AWS VMs** for **10 hours each** (`640 vCPU-hours` per mode). Crucially, under `rr` he **disabled printing stack traces on test failures**, because symbolization/printing is slow under `rr` and completely redundant when `rr`'s replay debugger can extract full stack traces offline after the fact.

After both VMs finished, an **AI agent inspected every failure log** to classify whether the failure was **'timeout-related'** or not. Only **non-timeout-related failures** counted as successful reproductions—treating timeouts as 'not real' because they could be artifacts of `rr`'s slowdown, VM load, or uninteresting stalls. Applying the strict post-run filtering funnel narrowed the corpus cleanly from **1,256** mined tests → **958** (after discarding tests marked `'always fails'` both with and without `rr`, which are probably broken rather than flaky) → **374** (after discarding tests that never failed in either mode—either already fixed without re-enabling or too rare to hit) → **265** tests with at least one verified non-timeout reproduction.

### Principle & Rule

- **Eliminate Deterministic Brokenness and Instrumentation Timeouts from Flake Metrics:** Enforce identical hardware/sweep scripts across modes, stop running tests that fail their first 3 runs, turn off expensive in-process diagnostics recoverable from replay, and exclude timeout failures from reproduction scores. *(Without 3-strike pruning and timeout exclusion, a slower chaos runner either wastes compute on permanently broken tests or gets inflated credit for self-inflicted timeout failures.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Pinned Chromium revision a3851baebf; AI agent examined commit logs etc. to find 1,256 unique disabled-for-flakiness tests (parameterized test instances counted separately).
- AI agent built Chromium, got tests running natively and under rr chaos mode, then produced a Python script with a flag controlling rr; script sweeps all tests one at a time repeatedly until time limit.
- If the first 3 runs of a test fail, mark as 'always fails' and stop running it; tests run 1 per vCPU on separate identical 64-vCPU AWS VMs for 10 hours each (640 vCPU-hours per config).
- Under rr, stack-trace printing on test failure is disabled because it is slow under rr and recoverable from rr's replay debugger.
- Post-run AI agent classified every failure log as timeout-related or not; timeouts excluded as 'not real'; funnel: 1,256 -> 958 (discard dual always-fails) -> 374 (discard never-failed) -> 265 (tests with >=1 non-timeout reproduction).

**What we infer for engineering:**
- Notice a subtle nuance in the funnel: discarding tests marked `'always fails'` in *both* modes (`1,256 → 958`) preserves tests that failed 3/3 times in *only one* mode (such as a bug made 100% deterministic by rr chaos mode, which is visible in the SVG scatter plot's `rr 100%, no-rr 0.21%` cluster!).
- Disabling in-test stack-trace symbolization under `rr` is a transferable general pattern for all record-and-replay systems: defer every expensive diagnostic formatting step out of recording time and into post-mortem replay.

*The Python sweep-and-funnel skeleton below is an original implementation codifying O'Callahan's exact methodology (round-robin 1-per-vCPU workers, 3-strike cutoff, rr stack-trace suppression, and 4-stage filtering funnel).*

### Worked Example (Original Created Example): Fair A/B Flaky-Test Sweep Harness with 3-Strike Cutoff and Timeout Funnel

- **Scenario:** You want to reproduce O'Callahan's evaluation protocol on your own C++/Rust monorepo to compare native execution against `rr --chaos` without skewing results via broken tests or timeout noise.
- **Implementation:** Use one shared Python sweep script parameterized by `--use-rr`, enforce 1 worker per vCPU across identical isolated VMs for a fixed wall-clock window, drop a test locally after 3/3 initial failures, suppress in-test stack traces only under `--use-rr`, and run the 4-stage post-run funnel after AI timeout triage.

```text
# Unified round-robin sweep runner (identical control flow for --use-rr=0|1)
from concurrent.futures import ProcessPoolExecutor
import time

def run_campaign(tests, use_rr: bool, hours: float, workers: int):
    deadline = time.monotonic() + hours * 3600
    stats = {t: {"runs": 0, "fails": 0, "always_fails": False} for t in tests}
    with ProcessPoolExecutor(max_workers=workers) as pool:
        while time.monotonic() < deadline:
            active = [t for t in tests if not stats[t]["always_fails"]]
            for t, res in zip(active, pool.map(lambda x: exec_one(x, use_rr), active)):
                s = stats[t]; s["runs"] += 1; s["fails"] += int(not res.ok)
                if s["runs"] == 3 and s["fails"] == 3:
                    s["always_fails"] = True  # 3-strike early exit
                log_result(t, use_rr, res)     # stack traces disabled when use_rr=True

# Post-run 4-stage funnel (after LLM timeout classification on every failure log):
# Stage 1: Mined disabled-flaky corpus (N0)
# Stage 2: Drop tests marked always_fails in BOTH modes (N1)
# Stage 3: Drop tests with 0 failures in BOTH modes (N2)
# Stage 4: Keep tests with >=1 NON-TIMEOUT failure in either mode (N3)
```

- **Outcome:** Guarantees apples-to-apples compute accounting, eliminates wasted VM hours on broken tests, removes slow stack-trace bias under rr, and produces a clean, auditable dataset of genuine flaky reproductions.

### How to Apply Step by Step

1. Mine your git/issue history with an AI agent for tests disabled or quarantined due to flakiness, expanding parameterized test instances into separate unique test IDs.
2. Run both arms on separate identical VMs (avoiding noisy-neighbor interference between native and chaos runs) using a single toggle-controlled sweep script.
3. Implement the 3-initial-failures `'always fails'` early exit and turn off expensive in-process crash symbolization/stack-trace printing inside `rr` (deferring symbolization to `rr replay`).
4. Classify every failure log post-run to separate timeout-related stalls from authentic assertions/crashes, and publish the full 4-stage filtering funnel alongside headline counts.

- **Where to use:** Any large-scale empirical comparison of test runners, sanitizers, chaos schedulers, or flaky-test hunting infrastructure.
- **When NOT to use:** Tests whose primary bug *is* a deadlock or infinite hang—where excluding all timeout-related failures would discard the target defect unless deadlocks are detected via watchdog/signal dumps.
- **Verification check:** Verify that (a) zero tests failed >3 times while marked `'always fails'`, (b) stack-trace dumping is verified off in `rr` logs yet recoverable via `rr replay`, and (c) every stage of the filtering funnel sums cleanly with zero unaccounted tests.

### Trade-Offs

- **Exclude all timeout-related failures vs. manually inspect timeouts for real deadlocks?** Excluding all timeouts prevents an 8× slower `rr` mode from getting bogus credit for timing out under fixed test deadlines, at the cost of potentially discarding genuine intermittent deadlocks.
- **Keep tests that are 'always fails' in only one mode vs. drop any 'always fails' test?** Discarding only tests that always fail in *both* modes preserves a major victory case—flaky bugs that chaos mode turns into 100%-reproducible failures—while still filtering genuinely broken tests.

### Common Mistakes & Anti-Patterns

- Leaving in-process stack-trace symbolization enabled under `rr`, needlessly multiplying recording slowdown for data that `rr replay` already gives for free.
- Counting timeout errors as valid reproductions when comparing an instrumented/slow runner against a fast native runner.

### Knowledge Connections

- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Applies FSA2's governance discipline to reliability experiments: clean denominators, identical baselines, and explicit noise filtering prevent misleading fitness metrics.
- **[updates] ai-engineering** (rag-and-agents): Illustrates practical 2026 agent leverage in systems research: agents mined 1,256 flaky tests from commit history, built Chromium, generated the Python benchmark harness, and triaged failure logs.

---

## 4. Beyond rr Chaos Mode: State-Space Exploration, Kernel Schedulers, and Agent Debuggability

- **Original heading:** The Effectiveness Of rr Chaos Mode: A Chromium Case Study (Future Directions)
- **URL:** https://software-engineering-brain.vercel.app/articles/chromium-rr-chaos-mode#chaos-design-space-and-agent-debuggability

> **Plain idea:** rr chaos mode sits in the sweet spot of low packaging friction plus deterministic replay traces. Stronger Antithesis-style state-space exploration requires hermetic packaging, while faster recording-free kernel chaos shifts the hardest problem downstream: how well can AI agents debug rare concurrency bugs without a replayable recording?

### Full Theory & Reasoning

Having shown that `rr` chaos mode already beats native retries by 239 vs. 147 tests on Chromium, O'Callahan zooms out to map four concrete technical avenues for pushing flaky-bug reproduction—and ultimately automated bug fixing—much further. Each avenue represents a distinct point on the triangle between **exploration power**, **adoption friction**, and **debuggability**.

First is **Antithesis-style state-space exploration**: instead of blindly randomizing each independent run, guided deterministic simulation explores system states systematically (forking/branching from interesting states to drive deeper coverage). O'Callahan notes this should be **much more powerful** than `rr` chaos mode, but comes with a heavy architectural prerequisite: **requiring the tests to be packaged hermetically**—a high bar for sprawling legacy/browser suites like Chromium.

Second and third are incremental improvements inside the record-and-replay family itself: **improving `rr` chaos mode's heuristics** directly, and building **more efficient record-and-replay** to slash the 8× slowdown on short-lived multiprocess tests. Reducing recording overhead directly accelerates runs per vCPU-hour without sacrificing deterministic reverse debugging.

Fourth is a radical decoupling: **ditching record-and-replay altogether** and implementing chaos scheduling without recording—for example, as a **Linux kernel scheduler extension** (such as a `sched_ext` / kernel-level randomized scheduler). Eliminating trace recording removes the primary throughput penalty and preserves true multi-core execution. Yet O'Callahan closes with the defining AI-era systems question: **"The question then is, how hard would it be for agents to debug those failures without a recording?"** Triggering a 1-in-500 race condition once in a log file is only half the battle; turning that trigger into a verified patch depends heavily on whether an engineer or coding agent can deterministically inspect memory, reverse-step, and verify hypotheses against a captured execution.

### Principle & Rule

- **Co-Design Bug Reproduction With Downstream Debuggability:** Choose between native retries, rr chaos mode, kernel-scheduler chaos, and hermetic state-space exploration based on both packaging hermeticity and whether downstream humans or coding agents need a deterministic replay artifact to fix the bug. *(Maximizing crash discovery without preserving diagnosable state creates an unactionable alert backlog—especially for autonomous coding agents that cannot easily guess complex multi-thread interleavings from sparse crash logs alone.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Antithesis-style state-space exploration should be much more powerful than rr chaos mode, with tradeoffs such as requiring tests to be packaged hermetically.
- rr chaos mode itself can be improved, and more efficient record-and-replay would be a significant help.
- Another tack is ditching record-and-replay altogether and implementing chaos mode without recording, e.g., as a kernel scheduler extension.
- Explicit open question: 'The question then is, how hard would it be for agents to debug those failures without a recording?'

**What we infer for engineering:**
- A pragmatic two-stage architecture bridges the recording-free vs. replay dilemma: use low-overhead kernel-scheduler chaos (or fast native runs) to flag flaky tests cheaply across all of CI, then automatically escalate flagged tests into targeted `rr record --chaos` capture jobs to hand coding agents a deterministic replay trace.
- For greenfield distributed systems or critical storage/consensus engines where hermetic packaging can be designed from day one, Antithesis-style deterministic simulation testing (DST) yields the highest ceiling; for existing massive non-hermetic codebases (browsers, desktop apps, monoliths), `rr` chaos mode offers immediate ROI without a multi-year hermetic rewrite.

*The decision rubric below is an original synthesis operationalizing O'Callahan's four technical paths into an architectural selection tree for engineering teams.*

### Worked Example (Original Created Example): Tiered Chaos & Replay Escalation Pipeline for Agent-Assisted Bug Fixing

- **Scenario:** An engineering organization wants coding agents to autonomously diagnose and fix quarantined flaky tests across both a greenfield Rust consensus service and a 15-year-old C++ service that cannot be hermetically packaged quickly.
- **Implementation:** Route the hermetic Rust consensus service to deterministic simulation / state-space exploration (seeded replay + branching), and route the non-hermetic legacy C++ service through a two-tier funnel: cheap native/kernel-chaos detection -> targeted `rr record --chaos` trace capture -> coding agent armed with `rr replay` GDB commands to root-cause and patch.

```text
ARCHITECTURAL ROUTING FOR FLAKY BUG REPRODUCTION & AGENT FIXING:

[Can the system + tests be packaged hermetically?]
  ├── YES (Greenfield / Distributed Storage / Consensus)
  │     └─> Antithesis-style State-Space Exploration (DST)
  │         • Highest bug-finding power + deterministic seed replay
  │
  └── NO (Legacy C++/Browser/Multiprocess Monolith)
        ├─> Tier 1 (Cheap Detection): Native retries + recording-free chaos
        │     • Fast flake detection, low CPU cost; log-only diagnostics
        └─> Tier 2 (Agent Capture): Targeted `rr record --chaos` campaign
              • Captures deterministic trace for reverse-debugging by humans/agents
              • Agent verifies fix by re-running chaos sweep (N=50+) with 0 non-timeout fails
```

- **Outcome:** Matches each codebase's hermeticity reality to the right chaos technique while ensuring coding agents receive deterministic replay artifacts whenever log-only diagnosis stalls.

### How to Apply Step by Step

1. Audit whether your target system can be packaged hermetically (deterministic clock, network, disk, and dependencies) before budgeting for Antithesis-style state-space exploration.
2. On non-hermetic Linux systems, deploy `rr record --chaos` immediately for multi-hour reproduction campaigns instead of waiting for a multi-quarter hermetic refactor.
3. Benchmark your AI coding agents on real flaky bugs *with* vs. *without* an `rr` replay trace to measure your team's concrete debuggability gap before investing in recording-free kernel chaos.
4. Track end-to-end 'time-to-verified-patch' (trigger + root-cause + fix), not just 'time-to-first-crash,' when comparing recording vs. non-recording chaos tools.

- **Where to use:** Platform and reliability roadmap planning: choosing between deterministic simulation testing, `rr`/Pernosco record-and-replay, and kernel-level chaos scheduling.
- **When NOT to use:** Attempting to force Antithesis-style hermetic packaging onto a massive external-dependency test suite before validating whether simple `rr` chaos mode already resolves the majority of your flaky backlog.
- **Verification check:** Confirm that your reliability architecture decision record (ADR) explicitly evaluates all three axes—exploration power, hermetic packaging cost, and human/agent debuggability with vs. without replay traces.

### Trade-Offs

- **Antithesis-style state-space exploration vs. rr chaos mode?** State-space exploration explores far deeper concurrency paths systematically, but demands hermetic packaging; `rr` chaos mode runs directly on messy, existing Linux test binaries with zero hermetic rewrite.
- **Recording-free kernel scheduler chaos vs. record-and-replay (`rr`)?** Kernel-level chaos without recording removes the ~8× slowdown and supports true multi-core execution, but leaves engineers and AI agents with only crash logs—potentially trading faster crash discovery for much harder root-cause debugging.

### Common Mistakes & Anti-Patterns

- Optimizing purely for crash-trigger rate (removing replay recording) without verifying whether engineers or AI agents can actually diagnose the resulting unreplayable crash logs.
- Blocking all flaky-test improvements on a multi-quarter 'make everything hermetic' initiative when `rr` chaos mode can reproduce >60% more flakes today.

### Knowledge Connections

- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Exemplifies SAHP's structured trade-off analysis: no silver bullet exists across hermetic state-space exploration, rr chaos replay, and recording-free kernel schedulers.
- **[extends] legacy-code** (the-seam-model): Shows how OS-level scheduling and memory allocation act as an external perturbation seam when legacy test suites lack the hermeticity needed for full deterministic simulation.

---

## Diagrams & Visual Models

### Chart 1 (Inline SVG #c2) — Cumulative Flaky Test Reproductions Over Serial Compute Time (no-rr vs. rr Chaos)

- **What it shows:** Two monotonic step curves plotting cumulative unique Chromium tests with non-timeout reproductions (y-axis, 0 to 250) against serial compute time in hours (x-axis, 0 to 700, ending at 640 vCPU-hours). Native execution (`no-rr`) rises steeper initially but slows sharply, ending at 147; `rr` chaos mode starts slower due to 8× per-run overhead, overtakes `no-rr` around 60 vCPU-hours (~100 tests), and climbs steadily to 239 with neither curve plateauing.
- **How to read:** Read left-to-right as compute budget grows from 0 to 640 vCPU-hours: the vertical gap to the left of ~60h shows native execution's short-horizon speed advantage; the rapidly widening gap to the right of ~60h shows rr chaos mode's compounding discovery advantage.
- **Key insight:** A 60 vCPU-hour crossover separates short-horizon native retries from long-horizon chaos dominance—and because neither curve flattens by 640h, longer chaos budgets keep paying off.

```text
Unique Tests Reproduced (non-timeout)
250 |                                                       rr: 239
    |                                                   .--*
200 |                                          .-------'
    |                                   .-----'      [rr chaos mode]
150 |                           .------'                    no-rr: 147
    |                   .------'              .------------*
100 |         X .------'        .------------'     [no-rr native]
    |        / /      .--------'
 50 |     o / /.-----'    X = Crossover (~60 vCPU-h, ~100 tests)
    |    o / /
  0 +----+----+----+----+----+----+----+----> Serial Compute (vCPU-hours)
    0   60  100  200  300  400  500  600  640

Milestones from SVG #c2:
  10h: no-rr ~53 vs rr ~32  |  60h: no-rr ~100 vs rr ~103 (crossover)
 200h: no-rr ~119 vs rr ~174| 640h: no-rr 147 vs rr 239 (neither flat)
```

### Chart 2 (Inline SVG Scatter Plot) — Per-Test Reproduction Rate Complementarity (Log-Scale rr vs. no-rr)

- **What it shows:** A log-scale bubble scatter plot (`0%` to `100%` on both axes; 151 bubble clusters totaling 265 tests) plotting each test's reproduction rate under `rr` chaos mode (x-axis) against native `no-rr` (y-axis), with circle area proportional to test count. Heavy clusters sit directly on the `no-rr = 0%` bottom axis (118 rr-only tests, led by a 41-test bubble at rr=1.79%, no-rr=0%) and along the `rr = 0%` left axis (26 native-only tests), while the 121 overlapping tests scatter broadly with low correlation.
- **How to read:** Points on the bottom axis (`y = 0%`) are bugs native execution never caught in 477 runs; points on the left axis (`x = 0%`) are bugs rr missed in 56 runs; points in the interior reproduced in both modes, where points below the diagonal failed more frequently per run under rr (88 tests) and points above failed more frequently natively (33 tests).
- **Key insight:** The two modes expose weakly correlated, orthogonal bug slices (118 rr-only + 26 native-only + 121 shared = 265 total), making a combined portfolio strictly stronger than either mode alone.

```text
no-rr failure rate (log scale)
100% | .                                      *
     | |                                  .
 10% | | [no-rr only: 26 tests]      .  *   .
     | |   (rr = 0%)              *   .   *    [Both modes: 121 tests]
  1% | | o                      .   *  .       (rr > no-rr: 88 tests)
     | | o   o               .    *     .      (no-rr > rr: 33 tests)
0.2% | | O                 *    .         *
     | |
  0% +-+------------------(41)---(19)--(7)-(9)-(5)-(5)-o-o-o-o----->
      0%                 1.79%  3.57%  5%  7% 10%      25%     100%
                    [rr-only axis: 118 tests, no-rr = 0%]
                          rr chaos mode failure rate (log scale)
```

## Flaky-Bug Reproduction Strategies: Empirical Results & Architectural Trade-Offs

| Approach | Chromium 640 vCPU-h Result | Perturbation & Packaging Requirement | Deterministic Replay / Agent Debuggability |
| --- | --- | --- | --- |
| Native Execution (`no-rr`) | 477 runs/test · 147 reproduced (26 exclusive); leads up to ~60 vCPU-h | None (OS default scheduling); zero extra packaging friction | No replay trace; agents must diagnose from crash logs and re-runs |
| `rr` Chaos Mode | 56 runs/test (~8× slower) · 239 reproduced (118 exclusive); overtakes at ~60 vCPU-h | Randomized thread scheduling & memory allocation; works directly on existing Linux binaries | Full deterministic reverse-debugging trace; high fidelity (95/98 same bug, 85% exact) |
| Recording-Free Kernel Chaos (Proposed) | Not measured in study; eliminates recording slowdown & keeps multi-core execution | Kernel scheduler extension (no trace recording); low test-packaging friction | Open question: no recording artifact — unclear how hard agent debugging becomes |
| Antithesis-Style State-Space Exploration | Not measured in study; author notes it should be much more powerful than rr chaos | Guided systematic state exploration; high barrier — requires hermetic test packaging | Full deterministic simulation replay; highest ceiling when hermetic packaging is feasible |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] pragmatic-programmer#concurrency** (2026-12-13): Adds 2026 large-scale empirical evidence (640 vCPU-hours on Chromium) proving that deliberate scheduling and memory-allocation randomization (`rr` chaos mode) reproduces 1.63× more intermittent concurrency/timing bugs than native retries (239 vs. 147) despite an 8× per-run slowdown.
- **[UPDATES] legacy-code#working-with-feedback** (2026-12-13): Updates Feathers' fast-feedback guidance for flaky legacy suites: fast native execution leads only briefly (~60 vCPU-hours) before slower chaos record-and-replay overtakes it and turns rare heisenbugs into deterministic, replayable debugging artifacts.
- **[CONFIRMS] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-12-13): Confirms that architectural characteristics like hermetic testability directly gate which reliability tools a team can adopt (Antithesis-style state-space exploration vs. `rr` chaos mode), and that fair reliability benchmarks require filtering broken tests and timeout noise.
- **[UPDATES] ai-engineering#evaluate-ai-systems** (2026-12-13): Illustrates a 2026 AI-assisted systems-benchmarking loop (mining 1,256 flaky tests from commit history, generating the Python harness, classifying timeout logs, and auditing 95/98 cross-mode bug equivalence with Opus 5.5) while highlighting the open tension between recording-free speed and agent debuggability.
