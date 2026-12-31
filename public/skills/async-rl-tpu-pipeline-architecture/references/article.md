# Reference Article Sections for `async-rl-tpu-pipeline-architecture`

- Original source: https://marin.community/blog/2026/05/21/async-rl-from-scratch/

## 1. TPU Research Cloud Constraints, Prior JAX RL Gaps, and Sync Baselines

- **Original heading:** Introduction, Prior JAX RL libraries, Establishing baselines with Tinker & Sync RL
- **URL:** https://software-engineering-brain.vercel.app/articles/marin-async-rl-from-scratch-tpus#tpu-rl-ecosystem-and-baselines

> **Plain idea:** Because Marin ran on Google TPU Research Cloud—where small preemptible TPU slices are abundant but large stable slices and Pathways on GKE are unavailable—none of the seven existing JAX RL libraries fit. Before writing an async system from scratch, Marin anchored every decision to a trusted GPU LoRA baseline (Tinker) and validated synchronous RL on TPUs first.

### Full Theory & Reasoning

Following the pretraining of Marin's 32B model in October 2025, reinforcement learning was the natural post-training step, motivated by its evolution from instruction following (Constitutional AI, InstructGPT) to verifiable math and code reasoning (OpenAI o1, DeepSeek-R1). However, an LLM RL pipeline must continuously balance rollout sampling, policy training, and weight synchronization—and under Google's TPU Research Cloud (TRC), small preemptible TPU slices plus many small inference workers are far easier to obtain than a single massive, uninterrupted TPU job. That operational reality dictated a loose, worker-based architecture with TPU-first execution, asynchronous actor/trainer separation, fast weight sync, verifiable math/code reward logic, and checkpoint-and-restart resilience across preemptions.

Marin systematically evaluated seven prior JAX RL libraries and found none solved TPU-native LLM RL as a preemptible systems problem: Tunix (closest open-source match, supporting PPO/GRPO and checkpoint-and-resume, but its async/disaggregated components only landed incrementally in September–October 2025 and were immature in fall 2025; moreover, its disaggregated mode runs as a single tight sub-mesh TPU job rather than loose preemptible workers, and multi-host training requires Pathways on GKE, which Marin cannot use), Brax (physics/classic RL, lacking trainer/actor/reference/reward/verifier decomposition), DeepMind's RLax (reusable primitives only, not a full rollout/training system), PureJaxRL (compact PPO reference for standard RL environments), Stoix (single-agent standard-RL research codebase with Anakin and Sebulba patterns), Rejax and EvoRL (standard PPO libraries without an async LLM stack), and Apple's RLAX/AXLearn (architecturally closest—distributed TPU LLM RL with trainer/inference separation, verifiers, weight sync, and preemption—but as of March 2026 the paper was being withdrawn with no public RLAX repo or released RL components). Over five months (November 2025 – March 2026), Marin therefore built an async RL stack from scratch.

To avoid debugging algorithm math and distributed systems simultaneously, Marin first established baselines using Tinker, a LoRA-based RL system on GPUs—relying on Thinking Machines' finding ('LoRA Without Regret') that LoRA matches full fine-tuning for RL. Marin's first milestone was matching Tinker with a synchronous TPU RL pipeline (Generate in Flax → Train in Flax → Eval in Levanter), starting from Tinker's importance-sampling policy-gradient objective (sampling multiple responses per prompt and reinforcing above-average ones) before adopting an RLOO-style loss with leave-one-out advantages. Model selection proved immediately decisive: Llama 3.2 1B succeeded on synthetic three-digit addition/multiplication but stalled at 0.04 accuracy on GSM8K after 200 steps, whereas Llama 3.1 8B Instruct jumped from 0.69 to 0.80 on GSM8K in a single step and from 0.26 to 0.51 on MATH in 180 steps.

Comparing Tinker (LoRA) against Marin's full fine-tuning sync RL on MATH / MATH-500 confirmed reproducible convergence to ~0.43 test accuracy across 3 independent TPU runs, validating core correctness. Yet Marin took roughly 2x longer to reach 0.40 accuracy (80 steps vs. Tinker's 35 steps in prose; dashed vertical lines at step 81 vs. step 29 in the MATH-500 chart). Diagnostics ruled out exploration differences because policy entropy tracked closely between both runs (reported qualitatively by the authors without numeric entropy values). Instead, Marin's format accuracy—the only format-accuracy series reported numerically in the source—began at 0.47 and required ~80 steps to reach 0.80, indicating that full fine-tuning initially disrupted response format-following and burned early steps re-learning formatting, while LoRA's low-rank updates preserved base capabilities and improved math reasoning immediately. Marin also noted that larger sample/train log-probability divergence between vLLM inference and JAX training (as analyzed in 'Defeating the Training-Inference Mismatch via FP16') may have contributed.

### Principle & Rule

- **Anchor New Distributed ML Systems to an External Sync Baseline:** Before building asynchronous distributed infrastructure from scratch, validate your objective, data pipeline, and model choice synchronously against an independent reference system and decompose accuracy into format vs. reasoning metrics. *(A known-good baseline separates algorithmic and formatting regressions from distributed concurrency bugs, saving weeks of blind debugging when moving to async execution.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Marin pretrained a 32B model in October 2025 and spent five months (November 2025 – March 2026) building an async TPU RL pipeline from scratch because Google TRC offers small preemptible TPU slices and many small inference workers rather than one large stable job.
- Evaluated 7 prior JAX RL libraries: Tunix (disaggregated mode is a single tight sub-mesh, immature async in fall 2025, multi-host needs Pathways on GKE), Brax, DeepMind RLax, PureJaxRL, Stoix (Anakin/Sebulba), Rejax/EvoRL, and Apple RLAX/AXLearn (paper being withdrawn as of March 2026, no public RL code).
- Baselines used Tinker (LoRA RL on GPUs, citing Thinking Machines 'LoRA Without Regret'). Marin moved from importance-sampling policy gradient to RLOO leave-one-out advantages.
- Llama 3.2 1B succeeded on 3-digit addition/multiplication but reached only 0.04 on GSM8K after 200 steps; Llama 3.1 8B Instruct jumped 0.69 -> 0.80 on GSM8K in 1 step and 0.26 -> 0.51 on MATH in 180 steps.
- On MATH / MATH-500, both Tinker and Marin sync RL converged to ~0.43 (confirmed across 3 independent runs), but Marin took ~2x longer to cross 0.40 (80 vs. 35 steps in text; step 81 vs. step 29 in Figure 1). Marin's format accuracy started at 0.47 and took ~80 steps to reach 0.80, while entropy was similar between both runs; vLLM-vs-JAX sample/train log-probability divergence may also have contributed.

**What we infer for engineering:**
- Logging separate format-compliance accuracy, task correctness, and policy entropy on every RL run is essential diagnostic instrumentation: without format accuracy, a 2x convergence slowdown looks indistinguishable from a broken optimizer or bad learning rate.
- Build-vs-buy decisions for ML infrastructure must be governed by cluster topology and preemption economics (loose preemptible slices vs. gang-scheduled GKE sub-meshes), not just feature checklists like 'supports PPO/GRPO'.

*The sync-baseline gate and format-vs-reasoning telemetry blueprint below is an original creation operationalizing Marin's Tinker-to-Sync validation methodology.*

### Worked Example (Original Created Example): Pre-Async Baseline & Format-Disruption Diagnostic Gate

- **Scenario:** Your team is launching a new TPU full-fine-tuning RL stack and sees it trailing an existing GPU LoRA baseline by 2x in early steps.
- **Implementation:** Run a 3-seed synchronous smoke milestone before enabling async rollouts, logging three orthogonal curves—task accuracy, format accuracy, and policy entropy—alongside a base-model capability sanity check (1-step GSM8K lift).

```text
SYNC_BASELINE_GATE:
  1. Base-Model Viability Check (20-step probe):
     - Reject base model if real benchmark stays near noise floor (e.g., 1B -> 0.04 GSM8K)
     - Require non-trivial immediate reward gradient (e.g., 8B -> 0.69 to 0.80 in step 1)
  2. Tri-Metric Telemetry per Eval Step:
     - metric_task_acc   : exact verified answer correctness
     - metric_format_acc : regex/schema compliance independent of answer correctness
     - metric_entropy    : mean token entropy (rules out exploration collapse)
  3. Diagnosis Matrix:
     - task slow + format low (0.47->0.80) + entropy normal => Full-FT format disruption (add warmup/SFT or LoRA)
     - task slow + format high + entropy collapsing         => Learning rate / KL / exploration issue
  4. Exit Criterion to Unlock Async Build:
     - 3 independent sync runs converge within tolerance of external baseline (~0.43 MATH-500)
```

- **Outcome:** Confirms algorithm and reward wiring across 3 reproducible runs and pinpoints whether slow early convergence is format disruption rather than a systems or optimizer bug.

### How to Apply Step by Step

1. Audit target hardware topology (preemption frequency, slice sizes, scheduler constraints like absence of Pathways/GKE) before selecting or building an RL framework.
2. Establish an independent reference baseline (such as LoRA RL on GPUs) on the exact target benchmark and prompt format.
3. Screen base models on the real target benchmark—never only synthetic toy tasks—before tuning RL hyperparameters.
4. Log task accuracy, format-following accuracy, and token entropy separately across at least 3 synchronous runs before writing asynchronous infrastructure.

- **Where to use:** Any greenfield RL post-training stack, hardware-accelerator migration (GPU to TPU or custom ASIC), or full fine-tuning vs. LoRA architecture decision.
- **When NOT to use:** Teams with stable, non-preemptible single-mesh clusters where an existing maintained framework (like Pathways-backed Tunix or GPU-native RL stacks) already satisfies all workload constraints.
- **Verification check:** Verify 3 independent synchronous runs match the external baseline's asymptotic accuracy and explain any step-efficiency gap using format-accuracy and entropy logs.

### Trade-Offs

- **Build custom loose-worker RL stack vs. adopt an existing monolithic JAX library?** Building from scratch cost five months of engineering and upstream bug-fixing, but unlocked cheap, abundant preemptible TRC slices that tightly coupled sub-mesh frameworks (requiring Pathways on GKE) could not utilize.
- **Full fine-tuning vs. LoRA for early RL post-training?** Full fine-tuning offers unconstrained parameter capacity and matches Marin's end-goal pipeline, but initially disrupted format-following (0.47→0.80 over ~80 steps), making it ~2x slower to cross 0.40 on MATH-500 than Tinker's LoRA.

### Common Mistakes & Anti-Patterns

- Jumping directly to asynchronous distributed RL without first reproducing a synchronous reference baseline on the same dataset.
- Tuning RL algorithms on a weak base model (like Llama 3.2 1B scoring 0.04 on GSM8K) solely because it passes synthetic toy tasks like 3-digit arithmetic.

### Knowledge Connections

- **[updates] ai-engineering** (finetuning): Provides 2026 empirical TPU/GPU evidence on LoRA vs. full fine-tuning in RL: both reach ~0.43 MATH-500, but full FT initially disrupts format accuracy (0.47→0.80) and takes ~2x more steps.
- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Demonstrates structured build-vs-buy trade-off analysis anchored in concrete infrastructure constraints (preemptible TRC slices, no Pathways on GKE) across seven candidate libraries.

---

## 2. Decoupling Trainer and Actor: Arrow Flight, bfloat16 & In-Flight Weight Sync

- **Original heading:** ## Async RL: speeding up RL by decoupling training and inference
- **URL:** https://software-engineering-brain.vercel.app/articles/marin-async-rl-from-scratch-tpus#async-rl-decoupling-and-weight-sync

> **Plain idea:** Synchronous RL wastes hardware by running generate, train, and eval sequentially. In December 2025, Marin split training (Levanter) and rollout inference (vLLM) onto concurrent workers synced over Arrow Flight—halving weight payloads with bfloat16 and moving weight loading to background threads so actors never stall.

### Full Theory & Reasoning

In Marin's initial synchronous pipeline, every RL iteration executed three sequential stages: Generate (Flax) → Train (Flax) → Eval (Levanter). Because each stage waited for the previous one to complete, accelerators sat idle during handoffs and generation latency directly blocked gradient updates. Guided by prior async LLM RL work (Magistral), Marin rebuilt the pipeline in December 2025 into two concurrent subsystems: a Levanter trainer running gradient updates and vLLM actor workers continuously sampling rollouts, with updated model weights shipped across the cluster via Apache Arrow Flight.

Decoupling training and inference immediately exposed weight synchronization as the central systems bottleneck. On-policy RL assumes rollout actors sample from weights close to the trainer's current parameters, so weights must be pushed frequently—yet at LLM scale, each full-precision sync transfers tens of gigabytes. A slow sync forces a lose-lose choice: either stall rollout generation while transferring, or let actors sample from increasingly stale policies. Marin resolved this with two targeted infrastructure optimizations.

First, converting weights to `bfloat16` before network transfer (PR #2388) cut payload size in half from 32 GB to 16 GB and cut transfer time in half from 29 seconds to 14 seconds. Second, Marin introduced background weight-sync threads for in-flight updates (PR #2325): instead of pausing rollout generation on every update (which kept weight transfer on the inference critical path), rollout workers block only once to receive the initial weights, then continue generating rollouts uninterrupted while newer weights stream and hot-reload in the background.

On MATH-500, this first async pipeline matched sync RL quality—climbing from 0.26 to 0.50 in 10 steps—while delivering a 1.21x speedup and tightening tail latency: average iteration time dropped from 3.71 min to 3.07 min (iterations/minute rose from 0.269 to 0.326), median iteration dropped from 3.48 min to 3.02 min, minimum interval from 3.07 min to 2.40 min, and maximum interval from 5.63 min to 3.82 min. Continued pipeline engineering through March 2026 compounded these gains dramatically: on the exact same TPU v5 slice, same batch size, and same ~60s forward/backward pass, median wall-clock time per training step fell from 171s in January to 94–103s in March, while weight-transfer serve time dropped from 26s down to 8s.

### Principle & Rule

- **Keep Weight Sync Off the Rollout Critical Path:** Shrink synchronized weights to inference precision (bfloat16) before network serialization and stream/hot-reload updates on background threads so rollout workers block only once at bootstrap. *(Synchronous stop-the-world weight updates force an artificial trade-off between idle inference accelerators and policy staleness; overlapping transfer with sampling eliminates idle bubbles while keeping policy lag bounded.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Sync RL ran Generate (Flax) -> Train (Flax) -> Eval (Levanter) sequentially; Async RL (built December 2025) runs Trainer (Levanter) and Actor (vLLM) concurrently with weights synced via Arrow Flight.
- PR #2388: Converting weights to bfloat16 before transfer halved payload from 32 GB to 16 GB and cut transfer time from 29s to 14s.
- PR #2325: Background weight-sync threads configure rollout workers to wait only for initial weights, then continue sampling while newer weights transfer and hot-reload in the background.
- Initial Async vs. Sync benchmark (matching 0.26 -> 0.50 MATH-500 in 10 steps, 1.21x speedup): Avg iteration 3.71 min -> 3.07 min; Iterations/min 0.269 -> 0.326; Median 3.48 min -> 3.02 min; Min 3.07 min -> 2.40 min; Max 5.63 min -> 3.82 min.
- Later TPU v5 slice throughput (same batch size, same ~60s forward/backward): median wall-clock per training step dropped from 171s (January) to 94–103s (March), and weight-transfer serve time fell from 26s to 8s.

**What we infer for engineering:**
- Even after reaching 94–103s per step with a 60s forward/backward pass, ~34–43s of non-compute step overhead remains—making continuous step-breakdown profiling (compute vs. sync vs. eval vs. padding) essential for spotting the next bottleneck.
- Background hot-reloads introduce a subtle reproducibility trade-off: exact policy versions behind each rollout become sensitive to wall-clock timing, which must be instrumented with policy-version tags and importance-sampling ratio monitoring.

*The double-buffered Arrow Flight bfloat16 background hot-reload loop below is an original blueprint synthesizing PR #2388 and PR #2325.*

### Worked Example (Original Created Example): Non-Blocking bfloat16 Arrow Flight Weight-Sync Worker Loop

- **Scenario:** An 8B-parameter vLLM rollout worker stalls for 29 seconds every training step waiting for float32 weights from a JAX/Levanter trainer.
- **Implementation:** Cast trainer parameters to bfloat16 prior to serving over Arrow Flight, block the actor only until version 0 arrives, and run a background poller thread that fetches newer weight versions into a staging buffer before atomically swapping active inference weights between rollout batches.

```text
class AsyncRolloutActor:
    def start(self, flight_client):
        # Block ONCE for initial weights (PR #2325)
        weights, self.version = flight_client.fetch_latest(dtype="bfloat16")  # 16GB vs 32GB (PR #2388)
        self.vllm_engine.load_weights(weights)
        self.bg_thread = Thread(target=self._sync_loop, args=(flight_client,), daemon=True)
        self.bg_thread.start()

    def _sync_loop(self, flight_client):
        while self.running:
            latest_ver = flight_client.poll_version()
            if latest_ver > self.version:
                staged = flight_client.fetch_version(latest_ver, dtype="bfloat16")
                self.pending_swap.put((latest_ver, staged))  # Does not halt active generation

    def generate_batch(self, prompts):
        if not self.pending_swap.empty():
            new_ver, staged = self.pending_swap.get_nowait()
            self.vllm_engine.hot_reload(staged)
            self.version = new_ver
        return self.vllm_engine.sample(prompts, policy_version=self.version)
```

- **Outcome:** Halves network bandwidth immediately, removes weight transfer from the inference critical path, cuts max tail latency (5.63 min → 3.82 min), and tags every rollout with its exact policy version.

### How to Apply Step by Step

1. Measure exact step-time breakdown (forward/backward compute, rollout generation, weight serialization/transfer, and eval) before refactoring.
2. Decouple trainer and actor into independent worker pools connected via high-throughput streaming transport (such as Apache Arrow Flight).
3. Cast weights to `bfloat16` (matching inference dtype) on the trainer side before transfer to halve payload size and network transfer time.
4. Move weight reception and hot-reload onto background threads so actors wait only for initial bootstrap weights and tag every trajectory with its weight version.

- **Where to use:** LLM RL pipelines where rollout generation and weight transfer consume >25% of wall-clock step time or where trainer and inference run on separate accelerator slices.
- **When NOT to use:** Small toy models where sync rollout+train already fits inside milliseconds, or strictly on-policy debugging runs where zero wall-clock policy staleness is required to isolate an algorithmic bug.
- **Verification check:** Confirm async RL matches sync RL reward/eval curves over 10+ steps while decreasing both median and max iteration intervals and keeping weight-transfer time off the actor's active sampling timeline.

### Trade-Offs

- **In-flight background hot-reload vs. synchronous stop-and-sync weight barriers?** In-flight updates eliminate idle inference bubbles and compress tail latency (5.63→3.82 min max), at the cost of slight wall-clock-dependent policy lag (mild off-policyness) that requires importance-sampling correction and ratio tracking.
- **Transferring bfloat16 vs. full float32 master weights?** Shipping bfloat16 cuts payload and transfer latency 2x (32→16 GB, 29s→14s) with negligible impact because vLLM inference executes in lower precision anyway, though optimizer master weights must remain in float32 on the trainer.

### Common Mistakes & Anti-Patterns

- Streaming full float32 trainer checkpoints to inference workers that immediately downcast them to bfloat16 on arrival.
- Pausing all rollout workers at a global barrier during every weight push, erasing the throughput advantage of async actor/trainer decoupling.

### Knowledge Connections

- **[updates] ai-engineering** (inference-optimization): Extends AIE Ch. 9 inference optimization to RL post-training: treating rollout engines as continuously hot-reloaded bfloat16 Arrow Flight consumers removes inference from the training critical path.
- **[confirms] philosophy-design** (designing-for-performance): Confirms Ousterhout's Ch. 20 critical-path principle: halving payload size (32→16 GB) and moving transfer off the critical path cut total step wall-clock from 171s to 94–103s even while core compute stayed fixed at ~60s.

---

## 4. 500-Step Preemption Resilience, Reproducibility Diagnostics & KL-Free Drift

- **Original heading:** ## Longer runs: 500 steps with preemption
- **URL:** https://software-engineering-brain.vercel.app/articles/marin-async-rl-from-scratch-tpus#preemption-resilience-and-long-horizon-drift

> **Plain idea:** Migrating to Marin's Iris scheduler unlocked 500-step preemptible RL runs with invisible checkpoint recovery—revealing an atomic temp-checkpoint crash at step 469, a steady ~5-point policy drift without KL regularization, unseeded TPU vLLM sampling, and a rock-solid 0.94–0.96 importance-sampling ratio proving trainer/inference numeric parity.

### Full Theory & Reasoning

Through February 2026, Marin's longest completed run was 186 steps; Code-R1 and AIME experiments had destabilized around step 240, and no run had yet survived a live TPU preemption. In March 2026, Marin migrated the RL stack onto its new Iris scheduler, gaining an in-cluster coordinator, checkpoint-based resume, and per-phase watchdogs—timeouts on every phase of a rollout step so hangs fail loudly instead of silently stalling expensive TPU slices. To stress-test long-horizon stability and preemption recovery, Marin launched three identical 500-step MATH-500 runs (same config, seed 0) on Llama 3.1 8B Instruct using RLOO with no KL regularization term.

The runs delivered a major operational milestone alongside a classic storage-safety lesson. Runs 2 and 3 were preempted mid-training twice and once, respectively; both resumed automatically from the latest checkpoint, and the resume points are completely invisible in the training and eval curves. Run 1 died at step 469—not from a preemption, but because a checkpoint write failed after the previous temporary checkpoint had already been deleted. Marin immediately fixed checkpoint durability to retain the previous temporary checkpoint until the new checkpoint write lands atomically.

Scientifically, all three runs exposed the exact nature of long-horizon instability without KL regularization: held-out MATH-500 Pass@1 peaked at 0.51–0.53 between steps 76 and 247, then drifted steadily down by ~5 points to 0.43–0.45 by step 500. Crucially, training accuracy followed the same arc—peaking at 0.71–0.78 around steps 250–360 and then declining—ruling out classic overfitting (memorization) and proving the policy was actively deteriorating on its own training set. Observing this exact pattern for a third time (after Code-R1 and AIME) across three replicated runs elevated KL regularization to Marin's top priority.

Finally, Marin investigated why three identical seed-0 runs tracked within ~2 points of each other (matching the noise floor σ ≈ 0.02 of a 500-problem eval) yet were not bitwise identical. Because Levanter training on TPU is bitwise reproducible on fixed hardware and earlier preemption resumes did not alter trajectories, variation had to originate on the rollout side. Investigation uncovered two causes: (1) vLLM on TPU silently ignored per-request sampling seeds, causing every rollout worker to sample from an unseeded generator (PR #5256 later added an engine-level seed); and (2) under in-flight updates, the exact weight version serving each rollout depends on wall-clock timing, which preemptions further perturb. To rule out numeric drift, weight-sync bugs, stale policies, or JAX-vs-vLLM kernel mismatches, Marin inspected the trainer/inference importance-sampling ratio (comparing trainer token probability against vLLM sampling probability): it averaged 0.94–0.96 across all three runs and never drifted over 500 steps—confirming both policies stayed aligned.

### Principle & Rule

- **Instrument Trainer/Inference Parity and Protect Checkpoints Atomically:** Never delete the previous temporary checkpoint before the new checkpoint lands, guard every rollout phase with a watchdog timeout, and continuously track the trainer/inference importance-sampling ratio (~1.0) alongside both train and eval accuracy. *(Atomic commit-then-prune prevents fatal step-469 data loss, watchdogs turn silent hangs into actionable alerts, and a flat ~0.95 IS ratio cleanly separates healthy stochastic variance from catastrophic sync or kernel bugs.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Before March 2026, longest run was 186 steps; Code-R1 and AIME destabilized around step 240 and no run had survived preemption. March migration to Iris scheduler added in-cluster coordinator, checkpoint-based resume, and per-phase watchdogs.
- Three identical seed-0 500-step MATH-500 runs on Llama 3.1 8B Instruct (RLOO, no KL): Runs 2 and 3 survived 2 and 1 preemptions invisibly; Run 1 died at step 469 because a checkpoint write failed after deleting the previous temporary checkpoint (fixed by keeping previous temp checkpoint until new one lands).
- Without KL, eval Pass@1 peaked at 0.51–0.53 (steps 76–247) then drifted ~5 pts to 0.43–0.45 by step 500; train accuracy also peaked at 0.71–0.78 (steps 250–360) and declined, ruling out overfitting.
- Runs tracked within ~2 pts (σ ≈ 0.02 noise floor of 500-problem eval) but weren't identical despite Levanter's bitwise reproducibility on TPU: vLLM on TPU silently ignored per-request sampling seeds (PR #5256 later added engine-level seed) and in-flight weight versions depend on wall-clock timing/preemptions.
- Trainer/inference importance-sampling ratio averaged 0.94–0.96 across all three runs and did not drift over 500 steps, ruling out weight-sync bugs, stale policies, or JAX/vLLM kernel mismatch.

**What we infer for engineering:**
- Alerting when the trainer/inference importance-sampling ratio drifts outside a healthy band (e.g., <0.85 or >1.15, or trending monotonically away from 1.0) serves as an early-warning canary for silent weight-sync corruption or kernel mismatches across heterogeneous stacks.
- Preemption resilience must be tested deliberately across multi-hundred-step horizons because transient bugs like non-atomic checkpoint pruning only surface when a storage error coincides with a cleanup window.

*The atomic double-slot checkpoint manager and per-phase watchdog / IS-ratio monitor below is an original blueprint capturing Marin's Iris scheduler and step-469 lessons.*

### Worked Example (Original Created Example): Atomic Two-Slot Checkpoint Manager & IS-Ratio Drift Watchdog

- **Scenario:** A 500-step RL job runs on preemptible TPU slices where storage writes occasionally fail mid-commit and actor workers can hang on network stalls.
- **Implementation:** Write every new temporary checkpoint to a fresh versioned path, atomically flip a `LATEST` pointer only after checksum verification, and prune the prior temporary checkpoint strictly afterward—while wrapping each rollout phase in a watchdog timeout and logging the trainer/vLLM IS ratio every step.

```text
def save_checkpoint_atomic(store, step, state, prev_temp_path):
    new_path = f"ckpt/step_{step:06d}.tmp"
    store.write_and_fsync(new_path, state)
    store.verify_manifest(new_path)
    store.atomic_rename(new_path, f"ckpt/step_{step:06d}")
    store.atomic_write("ckpt/LATEST", f"step_{step:06d}")
    # ONLY delete previous temporary checkpoint AFTER new one has landed!
    if prev_temp_path and store.exists(prev_temp_path):
        store.delete(prev_temp_path)

def monitor_step_health(phase_durations, phase_limits, is_ratio):
    for phase, sec in phase_durations.items():
        if sec > phase_limits[phase]:
            raise WatchdogTimeout(f"Rollout phase '{phase}' hung ({sec:.1f}s > {phase_limits[phase]}s)")
    if not (0.85 <= is_ratio <= 1.15):
        alert(f"Policy/kernel parity drift detected: IS ratio = {is_ratio:.3f} (expected ~0.94-0.96)")
```

- **Outcome:** Eliminates step-469-style fatal checkpoint loss, surfaces hung rollout phases immediately, and proves numeric alignment between trainer and inference throughout multi-preemption runs.

### How to Apply Step by Step

1. Implement commit-then-prune checkpointing: keep the previous temporary checkpoint intact until the new checkpoint write is verified and committed.
2. Attach per-phase watchdogs to every stage of a rollout step (prompt dispatch, vLLM generation, reward/verifier execution, weight sync) so hangs abort loudly instead of burning idle TPU hours.
3. Log trainer/inference importance-sampling ratio continuously (healthy target near 1.0, e.g. 0.94–0.96) to distinguish stochastic rollout variance from stale weights or JAX/vLLM kernel mismatches.
4. Plot training accuracy alongside held-out eval accuracy over 300–500 steps; if both decline after peaking around ~250 steps, enable KL regularization rather than blaming overfitting.

- **Where to use:** Long-horizon (>200 steps) distributed RL runs on preemptible cloud compute (TRC TPUs, spot GPUs) using separate training and inference engines.
- **When NOT to use:** Short <50-step smoke tests where checkpoint rotation overhead is unnecessary, though per-phase watchdogs and IS-ratio logging remain cheap enough to keep always-on.
- **Verification check:** Inject a simulated preemption and a failed checkpoint write during a test run: confirm resume produces no discontinuity in curves and never loses the last valid temporary checkpoint, while IS ratio stays flat near ~0.95.

### Trade-Offs

- **Retaining an extra temporary checkpoint until commit vs. minimizing peak checkpoint storage?** Keeping the prior temporary checkpoint doubles transient storage for the brief commit window, but prevents catastrophic unrecoverable job crashes like Run 1 dying at step 469.
- **Omitting KL regularization for faster peak gains vs. including KL for long-horizon stability?** RLOO without KL climbs rapidly to 0.51–0.53 on MATH-500, but consistently degrades ~5 points over the next 300 steps (and destabilizes Code-R1 after ~240 steps), making KL essential for sustained training.

### Common Mistakes & Anti-Patterns

- Deleting the previous temporary checkpoint before the new checkpoint write succeeds, leaving a single I/O hiccup able to wipe out 469 steps of progress.
- Assuming a 5-point eval drop after step 250 is overfitting without checking whether training accuracy is simultaneously declining.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Reinforces PRAG Ch. 4 defensive design: crash-safe atomic checkpoint replacement and per-phase watchdogs assume storage and network failures will happen during 500-step runs.
- **[updates] ai-engineering** (finetuning): Adds concrete 2026 long-horizon RL evidence: without KL regularization, RLOO policies deteriorate on both train and eval sets after ~250 steps, while a flat 0.94–0.96 IS ratio validates trainer/inference policy parity.

---

## 6. Five Systems Lessons & Next Frontier: KL, Karmarkar-Karp Batching & Eval Hygiene

- **Original heading:** ## What’s next & ## Five lessons from building an RL pipeline from scratch
- **URL:** https://software-engineering-brain.vercel.app/articles/marin-async-rl-from-scratch-tpus#rl-systems-lessons-and-next-frontier

> **Plain idea:** While pausing RL temporarily to focus on SFT for the next Marin release, the authors distill five field-tested lessons—chief among them that infrastructure is most of the battle—and lock in three concrete next-stage priorities: KL regularization, Karmarkar-Karp length-grouped dynamic batching for 10x longer AIME responses, and closing the AIME25 Pass@1 gap.

### Full Theory & Reasoning

Looking ahead after five months of pipeline construction, Marin notes it is temporarily shifting from RL to supervised fine-tuning (SFT) for its next model release, while locking in three highest-leverage priorities for when RL resumes. First is KL regularization: because Code-R1, AIME, and all three 500-step MATH-500 runs peaked and degraded after ~250 steps without a KL penalty—and because preemption recovery and 500-step infrastructure now work cleanly—the remaining stability bottleneck is the RL objective itself.

Second is dynamic batching for extreme response-length skew. AIME25 reasoning responses are roughly 10x longer than MATH-500 responses, so naively padding every batch to its single longest sequence wastes the majority of accelerator FLOPs and memory bandwidth on pad tokens. Marin identifies grouping samples by sequence length using the Karmarkar-Karp partitioning algorithm (largest differencing method for balanced multi-way number partitioning) as the clean systems solution to eliminate padding waste. Third is closing the AIME25 Pass@1 convergence gap—where Pass@16 climbs steadily to 0.40 while Pass@1 stalls—via prompts better aligned to the base model and longer training horizons.

Stepping back from the five-month build, Marin synthesizes five enduring lessons for any team building LLM RL from scratch: (1) Establish baselines first—Tinker GPU baselines saved weeks of debugging by verifying sync RL before async concurrency entered the picture. (2) Base model choice > algorithm tuning—Llama 1B failed GSM8K while Llama 8B solved it in 1 step, proving pretraining and mid-training dominate objective tweaks. (3) Verify environments end-to-end—Code-R1 and MATH baselines caught verifier and prompt bugs (like the ~100% evaluator that never called the validator) that would otherwise silently poison every experiment.

(4) Evaluation needs care—on AIME25 a single question shifts Pass@1 by 3%; subsampling k trials from a pool of 16 suffers high variance for small k, whereas a combinatorial estimator over all trials (PR #2493) is far more stable; furthermore, different prompt formatters for MATH-500 materially change scores, so the prompt formatter must remain strictly fixed across every comparison. (5) Infrastructure is most of the battle—the best-performing RL algorithms today are simple variants of policy gradient, while managing memory, logging, weight synchronization, preemption, and upstream library dependencies correctly and efficiently is the truly hard engineering problem.

### Principle & Rule

- **Treat RL Performance as a Systems, Variance, and Packaging Problem:** Invest engineering budget primarily in infrastructure (balanced length-partitioned batching, weight sync, KL stability, dependency hygiene) and strict evaluation controls (fixed prompt formatters, combinatorial estimators) rather than complex policy-gradient algorithm variations. *(Padding 10x length skews wastes most TPU compute, drifting prompt formatters invalidate cross-run comparisons, and simple policy-gradient objectives already unlock frontier gains once infrastructure bugs are eliminated.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Shifting temporarily from RL to SFT for the next Marin release; top 3 RL priorities on return: (1) KL regularization (fixing ~250-step degradation across Code-R1, AIME, MATH-500), (2) dynamic batching via Karmarkar-Karp partitioning because AIME25 responses are 10x longer than MATH-500 responses, and (3) AIME25 Pass@1 convergence via better-aligned prompts and longer training.
- Five lessons: (1) Establish baselines first (Tinker saved weeks); (2) Base model choice > algorithm tuning (Llama 1B failed GSM8K vs. Llama 8B solved in 1 step; mid-training/pretraining matter); (3) Verify environments end-to-end (caught ~100% code evaluator and MATH prompt bugs); (4) Evaluation needs care (AIME25 3% per question; combinatorial estimator over all 16 trials beats subsampling k from 16; fixed MATH-500 prompt formatter required across comparisons); (5) Infrastructure is most of the battle (modern RL algorithms are simple policy-gradient variants; memory, logging, weight sync, and dependencies are harder).

**What we infer for engineering:**
- On TPU XLA compilation, dynamic batching must pair Karmarkar-Karp sequence-length packing with a small fixed set of bucketed static shapes (e.g., powers of two or fixed token-budget microbatches) to avoid triggering catastrophic XLA recompilation stalls on every step.
- Version-controlling prompt formatters alongside benchmark hashes in experiment metadata prevents silent score shifts when comparing runs across months.

*The Karmarkar-Karp length-balanced microbatch packer below is an original implementation illustrating how to reduce 10x AIME25 padding waste while keeping balanced TPU microbatch budgets.*

### Worked Example (Original Created Example): Karmarkar-Karp Balanced Sequence-Length Microbatch Partitioning

- **Scenario:** An AIME25 rollout batch mixes 400-token short answers with 4,000-token reasoning chains (10x skew), causing >65% of padded TPU compute to go into pad tokens.
- **Implementation:** Sort trajectories by token length and partition them into `num_buckets` balanced length groups (or pack into static-shape TPU token budgets using Largest Differencing / Karmarkar-Karp heuristics) so long reasoning chains train together and short sequences pack densely without XLA shape thrashing.

```text
import heapq

def karmarkar_karp_partition(lengths_with_ids, num_microbatches):
    """Balanced multi-way token-load partitioning (Karmarkar-Karp LDM heuristic)."""
    # Initialize each item as a sorted-load tuple of bins; merge highest-spread pairs
    bins = [[0, []] for _ in range(num_microbatches)]
    heap = [(0, i) for i in range(num_microbatches)]
    heapq.heapify(heap)
    for seq_len, sample_id in sorted(lengths_with_ids, reverse=True):
        load, idx = heapq.heappop(heap)
        bins[idx][0] += seq_len
        bins[idx][1].append((sample_id, seq_len))
        heapq.heappush(heap, (bins[idx][0], idx))
    # Result: near-equal total tokens per microbatch; pad each bucket to static XLA token budget
    return bins
```

- **Outcome:** Balances total token compute across TPU microbatches and eliminates the severe padding waste caused by 10x response-length variance between short and long reasoning chains.

### How to Apply Step by Step

1. Measure real pad-token ratio across RL training batches; whenever response lengths span 5–10x (e.g., MATH-500 vs. AIME25), adopt length-grouped or Karmarkar-Karp dynamic batching with fixed XLA shape buckets.
2. Pin and hash the exact prompt formatter template inside every benchmark configuration so cross-run comparisons never mix incompatible formatters.
3. Enable KL regularization before scaling RL past ~200 steps to prevent the systematic peak-and-drift degradation observed across MATH-500, AIME, and Code-R1.
4. Budget engineering headcount primarily for RL systems infrastructure (weight sync, logging, memory, verifiers, dependency testing) rather than exotic loss variants.

- **Where to use:** Reasoning-model RL pipelines with long-tail Chain-of-Thought completions, multi-month post-training programs, and teams scaling from small math benchmarks to competition math and code.
- **When NOT to use:** Short, uniform-length classification or single-sentence preference tasks where padding waste is negligible (<10%) and dynamic packing adds XLA shape-compilation complexity without meaningful gain.
- **Verification check:** Confirm pad-token fraction drops sharply without triggering per-step XLA recompilations, prompt-formatter hashes match across compared runs, and KL-regularized runs hold accuracy past step 300–500.

### Trade-Offs

- **Dynamic length-grouped batching vs. static max-length padding on TPUs?** Static padding is trivial for XLA compilation but wastes most TPU FLOPs when AIME25 responses are 10x longer than MATH-500; Karmarkar-Karp packing recovers massive throughput but requires careful static-bucket shape design to avoid XLA recompilation storms.
- **Investing in SFT/mid-training vs. pushing harder on RL tuning?** Because base model capability dominated algorithm tweaks (Llama 1B vs. 8B) and AIME Pass@1 lagged Pass@16, Marin pragmatically pivoted to SFT for the next release before returning to KL-regularized RL.

### Common Mistakes & Anti-Patterns

- Comparing MATH-500 RL runs across different prompt formatters and attributing formatter-induced score shifts to algorithm changes.
- Padding entire reasoning RL batches to the single longest outlier response when completion lengths span an order of magnitude (10x).

### Knowledge Connections

- **[updates] ai-engineering** (inference-optimization): Connects continuous/dynamic batching from inference to RL training: extreme 10x response-length skew in reasoning tasks makes Karmarkar-Karp sequence partitioning essential for TPU utilization.
- **[confirms] philosophy-design** (decide-what-matters): Confirms Ousterhout's principle of focusing on what actually moves the needle: in LLM RL, base model quality, verifier integrity, and systems infrastructure dwarf subtle policy-gradient math variations.

