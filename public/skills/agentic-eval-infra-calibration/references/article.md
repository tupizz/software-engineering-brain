# Reference Article Sections for `agentic-eval-infra-calibration`

- Original source: https://www.anthropic.com/research/infrastructure-noise

## 1. Why Runtime Enforcement Breaks Static Benchmark Assumptions

- **Original heading:** Introduction & How we got here (Enforcement Semantics)
- **URL:** https://software-engineering-brain.vercel.app/articles/anthropic-infra-noise-coding-evals#runtime-enforcement-and-oom-spikes

> **Plain idea:** In static benchmarks, the environment never touches the score. In agentic coding evals, the container is part of the test—and setting Kubernetes resource requests equal to hard kill limits causes transient memory spikes to OOM-kill pods up to 6% of the time, creating big score mismatches against lenient sandboxes.

### Full Theory & Reasoning

Frontier coding benchmarks such as SWE-bench and Terminal-Bench increasingly steer high-stakes model deployment decisions, even when top leaderboard positions are separated by only a few percentage points. That reliance silently borrows an assumption from static evaluations—where a model emits a single text response that is scored offline without any runtime interaction.

Agentic coding evals break that assumption completely. Models operate inside a live execution environment where they author code, install packages, run test suites, spawn compilers, and iterate across many turns. Because every action interacts with CPU scheduling, memory ceilings, and timeouts, the runtime ceases to be a passive container and becomes an active component of problem solving: two agents running under different resource budgets and time limits are literally not taking the same test.

Even when benchmark authors try to standardize environments—as Terminal-Bench 2.0 does by publishing recommended per-task CPU and RAM specs—specifying a number is not equivalent to enforcing it identically across infrastructures. While calibrating Terminal-Bench 2.0 on a Google Kubernetes Engine (GKE) cluster, Anthropic found that their scores diverged from the official Terminal-Bench leaderboard and suffered unexpectedly high infrastructure error rates: as many as 6% of tasks failed with pod errors largely unrelated to model capability.

Root-cause analysis traced the discrepancy to container runtime enforcement semantics. Container runtimes govern resources via two distinct controls: a guaranteed allocation reserved up front (the floor) and a hard limit at which the container is immediately terminated (the ceiling). Anthropic's GKE setup pinned both parameters to the exact same per-task spec, leaving zero headroom for transient spikes—so a brief memory fluctuation OOM-killed containers that might otherwise have succeeded. By contrast, Terminal-Bench's official leaderboard relied on a different sandboxing provider with a more lenient policy that tolerated temporary overallocation without killing the container in order to favor infrastructural stability.

### Principle & Rule

- **Enforcement Semantics Define the Effective Test Environment:** Never equate a published per-task CPU/RAM recommendation with identical enforcement across runtimes; audit both guaranteed reservation and hard kill behavior whenever reproducing an agentic benchmark. *(Setting floor equal to hard ceiling eliminates burst tolerance and injects up to ~6% spurious pod-error failures that diverge sharply from lenient burst-capable sandboxes.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Agentic coding benchmarks like SWE-bench and Terminal-Bench often have top leaderboard spots separated by just a few percentage points, yet infrastructure configuration alone produced a 6 percentage point gap (p < 0.01) on Terminal-Bench 2.0.
- Static benchmarks score output directly without runtime effects, whereas agentic coding evals make the runtime an integral part of problem solving ('Two agents with different resource budgets and time limits aren't taking the same test').
- Terminal-Bench 2.0 specifies recommended CPU and RAM per task, but specifying resources is not the same as enforcing them consistently.
- Running Terminal-Bench 2.0 on Google Kubernetes Engine (GKE) with per-task specs as both floor and hard ceiling caused up to 6% pod infra errors unrelated to model ability, leaving zero headroom for transient spikes; Terminal-Bench's official leaderboard uses a more lenient sandboxing provider allowing temporary overallocation without terminating containers.

**What we infer for engineering:**
- In Kubernetes terms, setting `resources.requests == resources.limits` places pods in the `Guaranteed` QoS class—great for predictable bin-packing in multi-tenant production clusters, but fragile for bursty compiler/package-installer workloads inside agentic evals.
- Whenever an internal reproduction of a public agentic benchmark disagrees with the published leaderboard, checking pod exit codes (especially exit code 137 / `OOMKilled` and cgroup memory pressure) should happen before suspecting prompt regressions or model bugs.

*The Kubernetes pod-spec diff and exit-code triage command below are original creations illustrating the strict `Guaranteed` (1x floor = ceiling) trap documented by Anthropic on GKE.*

### Worked Example (Original Created Example): Diagnosing Strict 1x Kubernetes OOM Kills vs. Burstable Eval Pods

- **Scenario:** Your platform team deploys Terminal-Bench 2.0 on GKE by mapping each task's `memory_mb` directly to both `requests.memory` and `limits.memory`, and immediately sees 5–6% unexplained pod terminations and lower scores than the official leaderboard.
- **Implementation:** Separate container crash telemetry (OOMKilled / Evicted / ContainerStatusUnknown) from task failures, and decouple Kubernetes `requests` (guaranteed floor) from `limits` (hard kill ceiling) so transient bursts do not trigger immediate SIGKILL.

```text
# FRAGILE: Strict 1x Guaranteed QoS (zero headroom -> transient spike = SIGKILL 137)
resources:
  requests:
    cpu: "2"
    memory: "2Gi"
  limits:
    cpu: "2"
    memory: "2Gi"   # <-- Floor == hard ceiling; causes ~5.8% infra error rate

# DIAGNOSTIC: Split infra crashes from model failures after every eval sweep
kubectl get pods -n eval-runner -o json | jq -r '
  .items[] | [.metadata.name,
    (.status.containerStatuses[0].lastState.terminated.reason // .status.containerStatuses[0].state.terminated.reason // "OK"),
    (.status.containerStatuses[0].state.terminated.exitCode // 0)
  ] | @tsv' | sort | uniq -c
```

- **Outcome:** Immediately reveals what fraction of apparent agent failures are actually cgroup OOM kills (`exitCode=137`, `OOMKilled`), exposing runtime enforcement drift before wasting weeks debugging prompts.

### How to Apply Step by Step

1. Instrument your eval harness to separate infrastructure errors (OOMKilled, pod eviction, container timeout, node preemption) from logical task failures on every run.
2. Audit how your sandbox runtime (Kubernetes cgroups, Docker, Firecracker, Modal, Daytona) enforces soft reservations versus hard OOM/CPU limits.
3. Check whether an external leaderboard's sandboxing provider allows temporary overallocation before comparing your internal numbers against its published scores.
4. Never publish or compare agentic benchmark numbers without explicitly logging both `requests` (floor) and `limits` (ceiling) per task.

- **Where to use:** Any containerized or VM-based agentic evaluation harness (Terminal-Bench, SWE-bench, internal coding-agent CI evals) running on Kubernetes or cloud sandboxes.
- **When NOT to use:** Purely static text-only benchmarks (e.g., MMLU, closed-form QA) where the model produces a string scored offline without executing code in a runtime container.
- **Verification check:** Confirm that your eval summary table reports `infra_error_rate` separately from `task_pass_rate`, broken down by termination reason (`OOMKilled`, timeout, harness crash).

### Trade-Offs

- **Strict Kubernetes `requests == limits` vs. Burstable `requests < limits`?** Strict `Guaranteed` QoS simplifies cluster capacity planning and prevents noisy neighbors, but causes up to ~6% transient OOM kills on bursty eval tasks; `Burstable` pods stabilize execution at the cost of requiring node headroom monitoring so bursty tasks do not starve co-scheduled pods.
- **Match an official leaderboard's lenient sandbox vs. enforce strict standardized limits?** Matching the leaderboard's sandboxing provider improves apples-to-apples score parity for external comparison, whereas enforcing explicit documented floor/ceiling bands yields higher scientific reproducibility across clouds.

### Common Mistakes & Anti-Patterns

- Folding `OOMKilled` pod crashes silently into the denominator as 'model failed task', hiding a 5–6% infrastructure defect inside model capability metrics.
- Assuming that copying a benchmark's YAML `cpu`/`memory` specs into Kubernetes `requests` and `limits` automatically reproduces the official leaderboard environment.

### Knowledge Connections

- **[updates] ai-engineering** (evaluation-methodology): Updates AIE Ch. 3 by showing that agentic benchmarks couple evaluation validity directly to container cgroup enforcement semantics, unlike static offline scoring.
- **[extends] metr-swe-bench-prs-not-merged** (harness-and-evaluator-gaps): Complements ART-07 (METR): while METR showed that passing SWE-bench tests diverges from real maintainer mergeability, Anthropic shows that even the raw test pass rate itself shifts with container resource enforcement.

---

## 2. The Six-Configuration Sweep: Two Distinct Regimes Around 3x Headroom

- **Original heading:** How we got here (Six-Configuration Headroom Experiment)
- **URL:** https://software-engineering-brain.vercel.app/articles/anthropic-infra-noise-coding-evals#two-regime-headroom-scaling

> **Plain idea:** Sweeping Terminal-Bench 2.0 from strict 1x to Uncapped while holding model, harness, and tasks identical revealed a sharp two-regime curve: from 1x to 3x, infra errors plunge from 5.8% to 2.1% while scores stay inside noise (p = 0.40); from 3x to Uncapped, infra errors drop just 1.6 pp more, yet success jumps almost 4 pp (+6 pp total, p < 0.01).

### Full Theory & Reasoning

To isolate the exact causal impact of scaffold resource allocation, Anthropic executed a controlled experiment on Terminal-Bench 2.0 across six resource headroom configurations (`1x`, `1.5x`, `2x`, `3x`, `4x`, and `Uncapped`), holding everything else strictly constant: the same Claude model, the same harness, and the same task set. At `1x`, per-task specs served simultaneously as floor and hard ceiling; at `Uncapped`, containers faced no hard cap.

Across the six steps, infrastructure error rates fell monotonically from 5.8% at strict `1x` enforcement down to 0.5% when `Uncapped`. The initial drop from `1x` to `3x` headroom (5.8% down to 2.1%—roughly a two-thirds reduction) was highly significant at p < 0.001, directly reflecting fewer containers getting terminated for momentary resource spikes.

Crucially, success rates did NOT track infra error reductions linearly—instead, the data split cleanly into two regimes around the `3x` inflection point. In Regime 1 (`1x` through `3x`), success scores fluctuated merely within the margins of statistical noise (p = 0.40). Inspecting trajectories revealed why: most of the tasks crashing at `1x` would have failed regardless. The agent explored, hit a resource wall, and got preempted, but it was never on a trajectory toward a valid solution.

In Regime 2 (starting around `3x` up to `Uncapped`), the relationship inverted: success rates climbed significantly faster than infrastructure errors declined. Between `3x` and `Uncapped`, infra errors fell only an additional 1.6 percentage points (2.1% → 0.5%), yet task success jumped almost 4 percentage points, bringing the total lift at `Uncapped` over `1x` to +6 percentage points (p < 0.01). Extra headroom unlocked qualitatively different solution strategies—pulling in large dependencies, spawning expensive subprocesses, and running memory-intensive test suites. At the margins, concrete tasks such as `rstan-to-pystan` and `compile-compcert` showed marked success-rate gains once given generous memory headroom.

### Principle & Rule

- **Distinguish Crash-Elimination Headroom from Capability-Inflating Headroom:** Compare the slope of `Δsuccess_rate` against `Δinfra_error_rate` across headroom multipliers: once success climbs faster than infra errors fall, extra resources are actively altering task difficulty rather than merely preventing crashes. *(If eliminating an infra error only rescues doomed trajectories (1x–3x, p = 0.40), headroom improves reliability cleanly; if success outpaces error reduction (3x–Uncapped, ~+4 pp vs. −1.6 pp), the benchmark itself has become easier.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Controlled experiment on Terminal-Bench 2.0 across six resource configurations (from strict 1x to Uncapped; chart shows exact levels: `1x`, `1.5x`, `2x`, `3x`, `4x`, `Uncapped`) keeping Claude model, harness, and task set constant.
- Infra error rates dropped monotonically: 5.8% (1x) -> 2.1% (3x, significant at p < 0.001) -> 0.5% (Uncapped).
- From 1x through 3x, success scores fluctuated within noise (p = 0.40); data showed most tasks crashing at 1x would have failed regardless because the agent was never on a path to a correct solution.
- From 3x to Uncapped, infra errors dropped an additional 1.6 percentage points while success jumped almost 4 percentage points, yielding a +6 percentage point total lift over 1x (p < 0.01).
- Extra resources enabled pulling in large dependencies, spawning expensive subprocesses, and running memory-intensive test suites; marginal tasks `rstan-to-pystan` and `compile-compcert` significantly improved with memory headroom.
- Reporting scope in source: Anthropic publishes p-values specifically for the 1x-to-3x infra-error drop (p < 0.001), 1x-to-3x score noise (p = 0.40), and the 1x-to-Uncapped +6 pp total score lift (p < 0.01); the article does not report an exact point estimate for the 1x-to-3x score delta or separate p-values for the 3x-to-uncapped sub-interval or full infra-error drop.

**What we infer for engineering:**
- The ratio `|Δsuccess| / |Δinfra_error|` serves as a practical diagnostic indicator during eval calibration: a ratio <= 1 suggests recovered crashes at best, whereas a ratio > 1 (here ~4 / 1.6 ≈ 2.5 between 3x and Uncapped) proves that agents are unlocking strategies previously infeasible under tighter caps.
- Because compilation-heavy and scientific-computing tasks (`compile-compcert`, `rstan-to-pystan`) sit right on the memory cliff, benchmark suites weighted toward build/compilation workloads will exhibit much steeper headroom sensitivity than lightweight Python unit-test suites.

*The headroom-sweep analyzer script below is an original creation implementing Anthropic's two-regime diagnostic check (comparing infra-error reduction vs. score lift and p-value gating).*

### Worked Example (Original Created Example): Detecting the Stability-vs-Inflation Knee in a Headroom Sweep

- **Scenario:** Before locking container limits for a new internal 150-task coding benchmark, your eval team sweeps headroom multipliers (`1x`, `1.5x`, `2x`, `3x`, `4x`, `Uncapped`) using one fixed model and harness.
- **Implementation:** Compute pairwise `Δinfra_err`, `Δsuccess`, and statistical significance against `1x` at each multiplier; pick the highest ceiling where `infra_err` drops meaningfully while `Δsuccess` remains statistically indistinguishable from `1x` (non-significant p-value).

```text
# Conceptual calibration output (matching Anthropic Terminal-Bench 2.0 findings)
# Step     | InfraErr | dInfra(vs 1x) | ScoreShift | Regime Diagnosis
# ---------+----------+---------------+------------+---------------------------------
# 1x       |   5.8%   |     0.0 pp    |  baseline  | Strict floor=ceiling (OOM storm)
# 1.5x     |  ~3.3%   |    -2.5 pp    |   noise    | Stability recovery zone
# 2x       |  ~3.0%   |    -2.8 pp    |   noise    | Stability recovery zone
# 3x  <--  |   2.1%   |    -3.7 pp*   |  p = 0.40  | OPTIMAL CEILING (*p < 0.001)
# 4x       |  ~1.6%   |    -4.2 pp    |  climbing  | Strategy inflation begins
# Uncapped |   0.5%   |    -5.3 pp    | +6.0 pp**  | INFLATED (**p < 0.01; ~+4pp >3x)
```

- **Outcome:** Pinpoints the exact multiplier (here `3x`) that eliminates roughly two-thirds of spurious pod crashes without crossing into the strategy-inflation regime.

### How to Apply Step by Step

1. Hold model weights, system prompt, temperature, harness code, and task set strictly constant while varying only the container ceiling multiplier (e.g., `1x`, `1.5x`, `2x`, `3x`, `4x`, `Uncapped`).
2. Plot both mean reward (success rate) and infrastructure error rate on dual axes across all configurations.
3. Inspect failing trajectories from `1x` that survive at `3x` to verify whether rescued pods were genuinely solved or still failed logically.
4. Identify the knee where `Δsuccess` begins exceeding `|Δinfra_error|` and check which specific tasks (e.g., compilers, Bayesian/ML toolchains) drive the jump.

- **Where to use:** Benchmark design, harness migrations (e.g., moving from Docker/Modal to GKE), and calibrating container limits for new agentic eval suites.
- **When NOT to use:** Routine per-PR regression checks once the benchmark's calibrated floor/ceiling band is already locked and unchanged—repeating full 6-point sweeps on every commit wastes compute.
- **Verification check:** Verify you have statistical p-values for both infra-error reduction (`1x -> calibrated_ceiling`) and score difference (`1x -> calibrated_ceiling`), plus a per-task delta list showing no single resource-hungry outlier silently skewed the calibration.

### Trade-Offs

- **Run a full multi-point headroom sweep upfront vs. guess a fixed 2x/4x multiplier?** A 6-point sweep costs ~6x one benchmark run upfront, but prevents months of silently inflated or noisy comparisons across every subsequent model evaluation.
- **Allow uncapped containers for zero OOM errors vs. keep a calibrated ceiling?** Uncapped drops infra errors to 0.5%, but injects +6 pp of resource-driven score inflation (nearly +4 pp above 3x) and destabilizes shared cluster nodes via unbounded memory spikes.

### Common Mistakes & Anti-Patterns

- Assuming every 1% drop in infra error translates 1:1 into a 1% gain in real pass rate without checking trajectory outcomes.
- Running internal evals `Uncapped` 'just to avoid flakiness' and then comparing the resulting score against a capped leaderboard.

### Knowledge Connections

- **[updates] ai-engineering** (evaluate-ai-systems): Adds empirical two-regime calibration evidence to AIE Ch. 4: in agentic suites, runtime resource sweeps must separate infrastructure reliability gains from genuine difficulty shifts.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirms FSA2 Ch. 6: measurement instruments must be calibrated against confounding noise before their outputs are used as architectural or model-selection gates.

---

## 5. Dual-Parameter Per-Task Specs and Empirical Band Calibration

- **Original heading:** What we recommend
- **URL:** https://software-engineering-brain.vercel.app/articles/anthropic-infra-noise-coding-evals#dual-parameter-band-calibration

> **Plain idea:** When identical hardware everywhere is impractical, match how container runtimes actually work: specify TWO parameters per task—a guaranteed allocation floor and a separate hard kill ceiling—empirically calibrated so floor and ceiling scores stay within statistical noise (e.g., 3x ceiling on Terminal-Bench 2.0 cuts infra errors by ~two-thirds at p < 0.001 while score lift stays noise at p = 0.40).

### Full Theory & Reasoning

The theoretical gold standard for agentic benchmark reproducibility is running every evaluation on identical hardware—both the eval execution scaffold and the inference serving stack. While that guarantees exact apples-to-apples comparison, Anthropic recognizes it is rarely practical across independent labs, open-source maintainers, and cloud providers.

The practical engineering solution is to align benchmark specifications directly with how container runtimes actually enforce resources: via two distinct parameters—a guaranteed allocation (floor/request) and a separate hard kill threshold (ceiling/limit). Benchmarks should publish BOTH parameters per task rather than a single pinned value. A single exact specification forces operators to set guaranteed allocation equal to the hard kill threshold, leaving zero margin so transient memory spikes destabilize the run. Separating the two parameters gives containers enough breathing room to absorb momentary spikes without spurious OOM kills while preserving a hard ceiling that blocks uncapped score inflation.

How wide should the band between floor and ceiling be? Anthropic formulates a clean, general empirical calibration principle: calibrate the ceiling so that evaluation scores at the floor and at the ceiling fall within statistical noise of each other. That criterion simultaneously prevents infrastructure crashes and prevents changing what the benchmark measures.

In Terminal-Bench 2.0, applying this rule selects a `3x` hard ceiling above the per-task recommended spec: it cuts infrastructure error rates by roughly two-thirds (from 5.8% down to 2.1%, significant at p < 0.001) while keeping the score lift modest and well within noise (p = 0.40). Anthropic emphasizes that `3x` is NOT a magic universal constant—the exact calibrated multiplier will vary with each benchmark's task distribution and workload profile, and must always be empirically determined and explicitly reported.

### Principle & Rule

- **Two-Parameter Noise-Bounded Resource Bands:** Publish every agentic benchmark task with both `guaranteed_allocation` (floor) and `hard_kill_limit` (ceiling), calibrated empirically so infra errors drop sharply while floor-vs-ceiling score difference remains statistically non-significant. *(Separating floor and ceiling absorbs transient memory spikes without removing resource pressure, neutralizing the infrastructure confounder while preserving construct validity.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Ideal scenario is running every eval under identical hardware conditions (both eval scaffold and inference stack), though not always practical.
- Recommend specifying BOTH container runtime parameters per task—guaranteed allocation and a separate hard kill threshold—never a single pinned value.
- Empirical calibration principle: calibrate the band between floor and ceiling so scores at the floor and ceiling fall within noise of each other.
- On Terminal-Bench 2.0, a 3x ceiling over per-task specs cut infra error rates by roughly two-thirds (5.8% to 2.1%, p < 0.001) while keeping score lift modest and within noise (p = 0.40).
- The exact multiplier varies by benchmark and task distribution and should always be reported, while the empirical calibration principle is general.

**What we infer for engineering:**
- In Kubernetes task manifests, this maps directly to `resources.requests` (per-task floor) and `resources.limits` (calibrated multiplier × floor, e.g., `3x` on Terminal-Bench 2.0), paired with node-level overcommit guardrails so concurrent pods do not exhaust physical host RAM simultaneously.
- Benchmark maintainers should ship a small calibration script in their repo so third-party clusters (Docker, GKE, EKS, Firecracker) can verify their observed `infra_error_rate` matches the reference band before publishing scores.

*The dual-parameter task YAML and Kubernetes pod template below are original creations translating Anthropic's floor-vs-ceiling recommendation into a concrete schema.*

### Worked Example (Original Created Example): Dual-Parameter Benchmark Task Spec & Kubernetes Burstable Pod Manifest

- **Scenario:** You maintain an open-source agentic coding benchmark and want external labs on Kubernetes, Docker, and cloud sandboxes to enforce identical resource boundaries without suffering 6% OOM rates or uncapped inflation.
- **Implementation:** Extend `task.yaml` with explicit `guaranteed` and `hard_limit` fields plus a `calibration_metadata` block recording the empirical sweep p-values, and map them 1:1 into Kubernetes `requests` and `limits`.

```text
# task.yaml (Dual-parameter benchmark contract)
resources:
  guaranteed:        # Floor reserved up front (Kubernetes requests)
    cpu: "2"
    memory: "2Gi"
  hard_limit:        # Calibrated kill ceiling (Kubernetes limits)
    cpu: "6"
    memory: "6Gi"    # 3x ceiling calibrated for this benchmark's task distribution
  enforcement: "cgroup_v2_hard_oom_kill"
  calibration_metadata:
    multiplier: "3x"
    infra_error_drop: "5.8% -> 2.1% (p < 0.001)"
    floor_to_ceiling_score_p_value: 0.40

# Generated Kubernetes container spec
resources:
  requests: { cpu: "2", memory: "2Gi" }
  limits:   { cpu: "6", memory: "6Gi" }
```

- **Outcome:** Eliminates ambiguity across Kubernetes and sandbox providers, slashes transient OOM crashes by roughly two-thirds, and preserves meaningful resource constraints without inflating scores.

### How to Apply Step by Step

1. Replace single-number resource specs in your benchmark schema with explicit `guaranteed` (floor) and `hard_limit` (ceiling) fields per task.
2. Run a controlled sweep (`1x`, `1.5x`, `2x`, `3x`, `4x`, `Uncapped`) on a representative fixed model to measure both `infra_error_rate` and `mean_reward` at each step.
3. Select the ceiling multiplier where infra errors drop substantially (statistically significant) while the score delta versus `1x` stays inside statistical noise.
4. Publish the chosen multiplier, enforcement mechanism (e.g., cgroup v2 hard OOM kill), and calibration stats in the benchmark's README and leaderboard metadata.

- **Where to use:** Authoring or updating any containerized agentic benchmark specification (Terminal-Bench, SWE-bench variants, internal coding-agent eval suites).
- **When NOT to use:** Blindly copying Terminal-Bench 2.0's `3x` multiplier onto a completely different benchmark without calibrating—lighter or heavier task distributions will have different optimal knees.
- **Verification check:** Verify that every task definition carries both floor and ceiling values, that the cluster enforces the ceiling deterministically, and that calibration evidence (`infra_error` p-value + floor-to-ceiling score p-value) is versioned in the repo.

### Trade-Offs

- **Uniform multiplier across all tasks (e.g., 3x) vs. per-task custom multipliers?** A single empirically calibrated multiplier over per-task floors is simple to govern, audit, and report; per-task multipliers can squeeze slightly tighter bounds on outliers like `compile-compcert`, at the risk of overfitting the ceiling to one model's habits.
- **Dedicated bare-metal parity vs. portable dual-parameter container specs?** Identical dedicated hardware gives the highest theoretical reproducibility, whereas dual-parameter container specs sacrifice microscopic hardware parity in exchange for practical cross-lab portability.

### Common Mistakes & Anti-Patterns

- Hard-coding `3x` as a universal constant across all benchmarks without running an empirical sweep on the target task distribution.
- Publishing only a single `memory_limit` field in a benchmark spec, leaving each lab to guess whether it is a soft request, a hard OOM limit, or a lenient sandbox hint.

### Knowledge Connections

- **[updates] ai-engineering** (evaluate-ai-systems): Operationalizes AIE Ch. 4 with a concrete dual-parameter resource contract and empirical noise-bounded calibration criterion for containerized agentic evaluations.
- **[confirms] philosophy-design** (define-errors-out-of-existence): Echoes Ousterhout's design instinct: separating floor from kill ceiling defines transient spike OOM errors largely out of existence by construction instead of patching around flaky runs.

---

## 6. Governance Roles and the <3 Percentage Point Skepticism Threshold

- **Original heading:** Why we care
- **URL:** https://software-engineering-brain.vercel.app/articles/anthropic-infra-noise-coding-evals#eval-governance-and-uncertainty-budget

> **Plain idea:** Naive binomial confidence intervals already span 1–2 percentage points, and infrastructure confounders stack ON TOP of them (just under 2 pp across moderate configs, up to 6 pp at extremes). Until resource methodology is standardized, treat undocumented leaderboard leads below 3 percentage points with skepticism—a small lead may just be a bigger VM.

### Full Theory & Reasoning

The practical stakes of infrastructure noise reach far beyond evaluation engineering teams. Benchmark leaderboards directly influence multi-million-dollar model procurement, developer tool defaults, and public perception of frontier progress—yet reporting rigor has not kept pace with that reliance. Under current industry norms, a 2-percentage-point lead on a leaderboard might signal a genuine capability advantage, or it might simply reflect beefier hardware, a more lenient container sandbox, a luckier time of day, or a combination of all three. Without published and standardized setup configurations, external readers cannot tell the difference unless they expend the effort to reproduce both models under identical conditions.

Anthropic lays out clear responsibilities across three ecosystem stakeholders. First, **AI labs** (like Anthropic itself) must treat resource configuration for agentic evaluations as a **first-class experimental variable**, documented and controlled with the exact same rigor already expected for prompt format or sampling temperature. Second, **benchmark maintainers** should go beyond publishing recommended per-task resource specs (as Terminal-Bench 2.0 already does) by explicitly specifying **enforcement methodology** to close the floor-vs-ceiling gap. Third, **benchmark consumers** must recalibrate how they read reported precision, recognizing that small score differences carry substantially more uncertainty than single decimal-place numbers imply—especially since some system confounders remain hard to control completely.

To make this skepticism actionable, Anthropic derives a concrete quantitative uncertainty budget. Naive binomial confidence intervals on benchmark pass rates already span **1–2 percentage points**. Crucially, infrastructure confounders **stack on top of** that sampling uncertainty rather than fitting inside it: across the moderate range of resource configurations on Terminal-Bench, the observed spread sits **just below 2 percentage points**, while across the extremes of the allocation range it reaches **6 percentage points**.

Putting those components together yields Anthropic's headline decision rule: **until resource methodology is standardized, leaderboard differences below 3 percentage points deserve skepticism until the evaluation configuration is documented and matched.** As the authors close bluntly: a few-point lead might signal a real capability gap—or it might just be a bigger VM.

### Principle & Rule

- **Treat <3 pp Undocumented Leaderboard Leads as Unproven:** Require matched, documented infrastructure configurations (floor, ceiling, enforcement, timeouts, schedule) before acting on any agentic benchmark difference under 3 percentage points. *(Because moderate infrastructure spread (<2 pp) stacks additively on top of 1–2 pp naive binomial confidence intervals (and extremes reach 6 pp), sub-3-point gaps without matched configs cannot separate model capability from hardware.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- A 2-point lead on a leaderboard might reflect a genuine capability difference, beefier hardware, luckier time of day, or both.
- For labs: treat resource configuration for agentic evals as a first-class experimental variable, documented and controlled with the same rigor as prompt format or sampling temperature.
- For benchmark maintainers: publish recommended resource specs AND specify enforcement methodology.
- For consumers: until resource methodology is standardized, leaderboard differences below 3 percentage points deserve skepticism until eval configuration is documented and matched.
- Moderate-range resource spread in Terminal-Bench is just below 2 percentage points; naive binomial confidence intervals already span 1–2 percentage points; infrastructure confounders stack on top of that, not within it; extremes reach 6 percentage points ('or it might just be a bigger VM').

**What we infer for engineering:**
- In enterprise model procurement, switching providers solely because Model B leads Model A by 1.5–2.5 pp on a public agentic leaderboard is statistically unjustified unless both models are re-evaluated side-by-side in the buyer's own matched container harness.
- Publishing an 'Eval Environment Card' (analogous to Model Cards) alongside every benchmark submission—listing floor/ceiling specs, cgroup enforcement, concurrency, infra error rate, and run dates—immediately resolves the consumer verification gap.

*The Eval Environment Card & procurement decision gate below is an original creation operationalizing Anthropic's three stakeholder obligations and <3 pp skepticism rule.*

### Worked Example (Original Created Example): Eval Environment Card & Model-Procurement Skepticism Gate

- **Scenario:** A vendor pitches a new frontier coding model showing a +2.3 percentage point lead over your incumbent model on Terminal-Bench 2.0, reported as a single headline percentage with no container config details.
- **Implementation:** Require a complete Eval Environment Card before treating any <3 pp claim as signal; if missing or mismatched, run a matched internal paired evaluation in your own calibrated harness.

```text
EVAL ENVIRONMENT CARD (REQUIRED WITH EVERY BENCHMARK CLAIM):
  benchmark        : "Terminal-Bench 2.0"
  prompt_and_temp  : "standard-v2 | temp=0.0"
  resource_floor   : "per-task spec (1x)"
  resource_ceiling : "3x per-task spec (hard cgroup v2 OOM kill)"
  infra_error_rate : "2.1% (reported separately from pass rate)"
  time_limits      : "per-task wall-clock; API latency logged separately"
  run_schedule     : "3 days x 3 UTC waves (interleaved A/B)"

PROCUREMENT GATE:
  IF |delta_pp| < 3.0 AND configs_not_documented_and_matched:
      STATUS = "UNPROVEN (inside binomial 1-2pp + infra <2pp uncertainty stack)"
      ACTION = "Run matched in-house eval before switching production models"
```

- **Outcome:** Prevents costly model migrations triggered by hardware-inflated 2-point leaderboard deltas and establishes auditable parity standards across vendor claims.

### How to Apply Step by Step

1. Record container resource specs (floor + ceiling), enforcement semantics, time limits, concurrency, and run timestamps in the same experiment config file as prompt template and sampling temperature.
2. Report infrastructure error rates alongside pass rates and confidence intervals on every internal and external evaluation report.
3. When consuming external leaderboards, apply a hard skepticism gate to any difference below 3 percentage points until both runs' runtime configurations are documented and matched.
4. When maintaining a benchmark, publish explicit enforcement rules alongside per-task specs so submissions cannot quietly win via uncapped VMs.

- **Where to use:** Model-selection reviews, benchmark leaderboard governance, lab release announcements, and internal eval reproducibility standards.
- **When NOT to use:** Do not mistake the <3 pp skepticism rule for a claim that 1–2 pp differences can NEVER be real—when two models are evaluated side-by-side under matched, calibrated, multi-day infrastructure with adequate sample sizes, smaller deltas can become statistically detectable.
- **Verification check:** Confirm that every internal model-comparison doc includes an Eval Environment Card and explicitly states whether compared scores share identical floor/ceiling enforcement.

### Trade-Offs

- **Trust vendor-reported leaderboard deltas vs. fund matched in-house re-evaluation?** In-house re-evaluation costs API spend and cluster time, but prevents making multi-quarter architectural or vendor-lock decisions based on a 2-point gap caused by a bigger VM.
- **Strict leaderboard submission audits vs. rapid self-reported community scores?** Mandatory config manifests and standardized enforcement slow down submissions slightly, but preserve leaderboard credibility by preventing silent hardware arms races.

### Common Mistakes & Anti-Patterns

- Citing a 1.5%–2.5% leaderboard lead as decisive proof of model superiority without checking container resource configs or enforcement rules.
- Treating naive binomial confidence intervals (1–2 pp) as the total uncertainty of an agentic eval while ignoring additive infrastructure variance.

### Knowledge Connections

- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirms FSA2 Ch. 6: governance metrics only drive sound engineering decisions when the measurement harness itself is standardized, versioned, and protected against confounding drift.
- **[extends] anthropic-claude-code-quality-postmortem** (eval-telemetry-and-regression-gates): Extends ART-10 (Anthropic's Claude Code postmortem): harness and infrastructure behavior can move real-world and benchmark quality metrics independently of model weights.

