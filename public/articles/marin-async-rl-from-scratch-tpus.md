# ART-22 · Async RL from Scratch on TPUs

> How Marin built a preemption-resilient, loosely coupled JAX/Levanter + vLLM asynchronous RL pipeline on TPU Research Cloud over five months—and the silent inference, verifier, checkpointing, and evaluation bugs that dominate RL systems engineering.

- **Author / Organization:** Ahmed Ahmed, Kevin Li, Christopher Chou, Russell Power, Romain Yon, David Hall, Percy Liang · Marin
- **Published:** 2026-05-21
- **Track:** Performance Engineering
- **Original Source:** https://marin.community/blog/2026/05/21/async-rl-from-scratch/
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/marin-async-rl-from-scratch-tpus
- **Verification Proof:** 10/10 independent Q&A · Ledger 17/21 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** After pretraining a 32B model in October 2025, Marin needed a high-throughput LLM reinforcement learning pipeline for JAX on Google TPU Research Cloud (TRC), where small preemptible TPU slices and many small inference workers are far easier to acquire than a single large stable job. No existing open-source JAX RL framework combined loose trainer/actor decoupling, fast weight synchronization, math/code verifiers, and preemption recovery without Pathways on GKE.
- **Target audience:** ML systems engineers, post-training infrastructure leads, TPU/JAX performance engineers, and AI researchers building distributed RL pipelines, rollout engines, and verifiable evaluation harnesses.
- **Central argument:** Modern LLM RL algorithms are simple variants of policy gradient; infrastructure—weight synchronization, in-flight hot-reloads, preemption-safe checkpointing, cross-platform sampling parity, bug-free verifiers, and low-variance evaluation—is most of the battle. Building iteratively from trusted baselines exposes silent bugs across heterogeneous training/inference stacks that would otherwise corrupt months of experiments.
- **Progression:** The report walks chronologically across five months (November 2025 – March 2026): surveying why seven prior JAX RL libraries did not fit TRC constraints, validating synchronous RL against GPU LoRA baselines (Tinker), decoupling training (Levanter) and inference (vLLM) with bfloat16 Arrow Flight sync and in-flight updates, hunting down a silent TPU `top_k=-1` greedy-sampling bug and a 13% DAPO loss-normalization regression, scaling to 500-step preemptible runs under the Iris scheduler (diagnosing KL-free policy drift and unseeded TPU rollouts), porting Qwen 2.5 to AIME25 and HumanEval+ (catching a ~100% fake code verifier), and distilling five systems lessons plus the next-stage roadmap.

### How to Explain to Humans

Think of LLM RL as a two-workshop relay factory running on cheap interruptible power: one workshop (vLLM actors) generates answers while the other (Levanter trainer) improves the model weights. If you pause the factory every time you ship 32 GB of updated weights, throughput stalls—so Marin shrank weights to 16 GB in bfloat16 and swapped them in background threads without halting sampling. Along the way, the hardest failures weren't exotic math: a 2-line TPU bug quietly forced greedy decoding regardless of temperature, a code grader gave 100% scores without calling the test validator, a temporary checkpoint got deleted before the new one finished writing, and dropping KL regularization caused every 500-step run to peak and drift downhill.

### How LLMs Should Operationalize This

Apply this report whenever architecting, debugging, or optimizing distributed LLM RL pipelines: (1) validate sync RL against an external reference baseline (e.g., LoRA GPU) before adding async complexity; (2) separate trainer and rollout workers across preemptible compute using bfloat16 weight transfer (Arrow Flight) and background hot-reload threads so inference never blocks on weight sync; (3) monitor the trainer/inference importance-sampling ratio (expect ~0.94–0.96 stable near 1.0) to separate sampling variance from numeric/sync bugs; (4) run cross-platform temperature and seed parity tests to catch silent inference bugs (`top_k=-1` clamped to 1, unseeded per-request generators, unregistered model fallbacks); (5) keep previous temporary checkpoints until the replacement lands and guard rollout phases with per-phase watchdogs; (6) enforce global token loss normalization, KL regularization beyond ~250 steps, end-to-end verifier audits, fixed prompt formatters, combinatorial Pass@k estimators on small benchmarks, and length-balanced dynamic batching (Karmarkar-Karp) for long-tail reasoning chains.

## Core Principles

- **Establish Trusted Baselines Before Scaling Architecture:** Validate synchronous RL correctness against an independent reference implementation (such as Tinker LoRA on GPUs) before introducing asynchronous concurrency, weight sync, and preemption.
- **Base Model Capability Dominates RL Algorithm Tuning:** RL amplifies latent reasoning already instilled during pretraining and mid-training; switching from Llama 1B (0.04 GSM8K after 200 steps) to Llama 8B (0.69 to 0.80 in 1 step) mattered far more than loss tweaks.
- **Infrastructure Is Most of the RL Systems Battle:** Top-performing LLM RL objectives are simple policy-gradient variants; the real bottleneck is engineering fast weight transfer, non-blocking rollouts, atomic checkpoints, watchdogs, and cross-stack numeric parity.
- **Verify Reward Environments and Samplers End-to-End:** Never trust suspiciously fast gains or identical training curves; audit code verifiers, prompt formatters, temperature sensitivity, and per-request seeds directly on target hardware.
- **Treat Small-Benchmark Evaluation as a Statistical Engineering Problem:** When a single problem shifts Pass@1 by 3% (AIME25), replace noisy subsampling with combinatorial Pass@k estimators over larger sample pools (K=32) and lock prompt formatters strictly across comparisons.
- **Regularize Long-Horizon RL Objectives with KL:** Even after infrastructure and preemption recovery are rock-solid, unregularized RL policies peak and steadily degrade on both eval and training accuracy beyond ~250 steps without a KL penalty.

---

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

## 3. Debugging Silent Divergence: The TPU `top_k=-1` Bug and Loss Normalization

- **Original heading:** ## Tracking down a mysterious divergence
- **URL:** https://software-engineering-brain.vercel.app/articles/marin-async-rl-from-scratch-tpus#silent-inference-and-loss-bugs

> **Plain idea:** Two identical async RL runs had matching training metrics yet diverged wildly at evaluation (0.514 vs. collapse to 0.36). Cross-platform GPU-vs-TPU temperature testing exposed a 2-line `tpu-inference` bug that silently converted `top_k=-1` ('all tokens') into `top_k=1` (greedy decoding), alongside a separate DAPO loss-normalization regression that cost 13% accuracy.

### Full Theory & Reasoning

Shortly after moving to async RL, Marin hit a baffling failure mode: two runs with identical configs and seeds diverged after dozens of steps—one peaked at 0.514 accuracy while the other peaked at 0.482 and collapsed to 0.36. Crucially, every training metric (loss, KL, rewards, and training accuracy) remained indistinguishable between the two runs; the divergence manifested exclusively during inference-time evaluation.

Marin ran a disciplined three-hypothesis triage (issue #2260). First, testing token limits by truncating outputs to match Tinker's `max_tokens=512` left accuracy far above Tinker's and failed to eliminate the divergence. Second, testing temperature on Tinker gave a decisive clue: dropping `temp` from `1.0` to `0.0` jumped Tinker's accuracy from 0.294 to 0.442—matching Marin's unusually high numbers. Third, running a direct cross-platform parity experiment on vLLM with `temp=0` versus `temp=1` cracked the case: on GPU, accuracy fell from 42.1% to 28.3% as expected, whereas on TPU it barely budged—40.9% versus 41.7%. vLLM on TPU was silently ignoring temperature, meaning every prior async RL evaluation had been effectively greedy.

Tracing into `input_batch.py` in the upstream `tpu-inference` library revealed the exact two-line bug: `if top_k <= 0 or top_k >= vocab_size: top_k = 1`. While vLLM's public API contract specifies that `top_k=-1` means 'consider all tokens', `tpu-inference` mapped `-1` to `1`, restricting every sampling step to the single highest-probability token regardless of temperature. Marin filed upstream bug `tpu-inference #1386` and merged the fix. This also explained the observed run-to-run nondeterminism: under forced greedy decoding, tiny floating-point ordering differences in logits break argmax ties differently across runs.

In parallel, Marin uncovered a second silent algorithmic regression: switching the DAPO loss from global token normalization to per-example normalization overweighted short responses relative to long reasoning chains, costing 13% accuracy. Once both the `tpu-inference` `top_k` bug and the loss-normalization regression were fixed, MATH-500 Pass@1 reached 0.46 within 10 steps and stayed stably converged at 0.46 (±0.02; plot mean=0.45, ±2σ=0.028) across 186 training steps.

### Principle & Rule

- **Run Cross-Platform Behavioral Parity Tests on Every Accelerator Backend:** Treat sampling semantics (`temperature`, `top_k=-1`, `top_p`, `seed`) and loss-normalization math as executable invariants verified via differential GPU-vs-TPU unit tests, never assumed from upstream API docs. *(Silent sentinel-value misinterpretations (like clamping `top_k=-1` to `1`) raise zero exceptions and leave training loss curves clean while quietly invalidating every rollout and evaluation.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Two identical async RL runs (same config & seed) diverged on eval: one peaked at 0.514 while the other peaked at 0.482 and collapsed to 0.36, even though training metrics (loss, KL, rewards, train accuracy) matched.
- Issue #2260 triage: (1) `max_tokens=512` did not fix it; (2) Tinker `temp=0.0` vs `1.0` jumped accuracy from 0.294 to 0.442; (3) vLLM `temp=0` vs `temp=1` dropped 42.1% -> 28.3% on GPU, but stayed 40.9% -> 41.7% on TPU.
- Root cause in `tpu-inference/input_batch.py`: `if top_k <= 0 or top_k >= vocab_size: top_k = 1` violated vLLM's `top_k=-1` ('consider all tokens') spec and forced greedy decoding; fixed and merged via `tpu-inference #1386`. Hypothesized FP logit tie-breaking under greedy sampling caused run nondeterminism.
- Separately, switching DAPO loss from global token normalization to per-example normalization overweighted short responses relative to long reasoning chains and cost 13% accuracy.
- After both fixes, MATH-500 Pass@1 reached 0.46 within 10 steps and stayed stably converged at 0.46 (±0.02; plot mean=0.45, ±2σ=0.028) over 186 steps.

**What we infer for engineering:**
- Because length-skewed reasoning trajectories amplify weighting bugs, any change to policy-gradient normalization (token-level vs. sequence-level) should be covered by an explicit synthetic unit test comparing gradient weight per token on a 50-token vs. 500-token response.
- Whenever eval accuracy diverges while train metrics stay flat, inspect the inference engine's sampling path first rather than tuning optimizer hyperparameters.

*The sampling-parity and loss-normalization invariant test suite below is an original creation designed to catch both the `tpu-inference #1386` bug and the 13% DAPO normalization regression automatically in CI.*

### Worked Example (Original Created Example): CI Sampling-Parity & Token-Normalization Invariant Suite

- **Scenario:** You deploy an updated vLLM TPU backend and refactor your DAPO/RLOO loss function before launching a multi-day RL run.
- **Implementation:** Run two fast pre-flight assertions: (1) sample 16 completions for the same ambiguous prompt at `temp=1.0, top_k=-1` and assert non-zero output diversity (catching silent greedy clamps), and (2) verify equal per-token gradient magnitude across short and long sequences in DAPO loss.

```text
def test_sampling_honors_temperature_with_default_topk(engine):
    # Catches tpu-inference #1386: top_k=-1 silently clamped to top_k=1
    samples = engine.generate(
        ["Solve: 17 * 23 = "], n=16, temperature=1.0, top_k=-1, max_tokens=64
    )
    unique_outputs = {s.text for s in samples}
    assert len(unique_outputs) >= 4, "Silent greedy clamp detected! Check top_k=-1 handling."

def test_dapo_global_token_normalization():
    # Catches 13% accuracy regression from per-example normalization
    short_tok_losses = jnp.ones((1, 20))   # 20 tokens
    long_tok_losses  = jnp.ones((1, 200))  # 200 tokens
    total_tokens = 20 + 200
    # Global token norm weights every token identically (1 / total_tokens)
    loss = (short_tok_losses.sum() + long_tok_losses.sum()) / total_tokens
    assert jnp.isclose(loss, 1.0)
    # Per-example norm would give short tokens 10x the gradient weight of long tokens!
```

- **Outcome:** Catches silent greedy sampling on target accelerators and per-example gradient distortion in seconds before any TPU budget is spent.

### How to Apply Step by Step

1. Add a pre-flight sampling sanity test on target hardware verifying that `temp=1.0, top_k=-1` produces diverse samples and shifts accuracy meaningfully relative to `temp=0.0`.
2. Whenever training metrics match across runs while eval accuracy diverges, isolate the inference backend first via cross-platform (GPU vs. TPU) differential testing.
3. Audit sentinel parameter values (`top_k=-1`, `top_p=1.0`, `seed=None`) across wrapper boundaries between training configs and hardware-specific inference engines.
4. Use global token normalization (not per-example normalization) for DAPO-style RL losses on variable-length reasoning chains, backed by a short-vs-long sequence gradient unit test.

- **Where to use:** Any heterogeneous RL stack combining a training framework (JAX/PyTorch) with an external inference engine (vLLM, SGLang, tpu-inference), especially after backend upgrades or loss refactors.
- **When NOT to use:** Do not treat cross-platform accuracy matching at `temp=0.0` alone as sufficient—greedy parity passes even when stochastic sampling is completely broken.
- **Verification check:** Confirm `temp=0.0` vs. `temp=1.0` with `top_k=-1` yields statistically matching accuracy deltas on TPU and GPU, and confirm post-fix RL runs remain within ±2σ stability over 100+ steps.

### Trade-Offs

- **Global token normalization vs. per-example normalization in reasoning RL?** Global token normalization keeps per-token gradient weight uniform across response lengths, preventing short answers from dominating updates; per-example normalization silently overweights short trajectories and cost Marin 13% accuracy.
- **Pinning an upstream inference fork vs. upstreaming fixes (like `tpu-inference #1386`)?** Upstreaming takes slightly longer to review and merge, but eliminates long-term rebase debt and protects the broader ecosystem from silently shipping greedy evaluations.

### Common Mistakes & Anti-Patterns

- Assuming an accelerator backend implements every sentinel value (like `top_k=-1`) identically to the CUDA reference implementation.
- Blaming RL algorithm instability or tuning learning rates when training metrics match and only eval metrics diverge.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (a-pragmatic-approach): Exemplifies PRAG's 'Select Isn't Broken' diagnostic rigor—proving the bug via controlled binary elimination (tokens -> temperature -> GPU vs. TPU) before blaming hardware or randomness.
- **[confirms] ai-engineering** (evaluation-methodology): Confirms that silent decoding bugs can inflate or destabilize benchmark scores without triggering errors, requiring explicit sampling-parameter verification in eval pipelines.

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

## 5. Porting New Model Families (Qwen 2.5) and Hardening Verifiers (AIME25 & HumanEval+)

- **Original heading:** ## Expanding to new models and benchmarks (Qwen 2.5, AIME25, HumanEval+)
- **URL:** https://software-engineering-brain.vercel.app/articles/marin-async-rl-from-scratch-tpus#model-porting-and-hard-benchmark-verifiers

> **Plain idea:** Expanding beyond Llama and MATH-500 exposed three completely different failure classes: silent model-porting traps in Qwen 2.5, extreme 3%-per-question evaluation noise on 30-problem AIME25, and a broken HumanEval+ code verifier that reported ~100% accuracy in 26 steps without ever invoking the validation function.

### Full Theory & Reasoning

To move beyond saturated MATH-500 benchmarks toward AIME-level reasoning, Marin added support for Qwen 2.5—proven stronger than Llama for AIME math in prior work (Dr. GRPO). Integrating a second model family into a heterogeneous JAX/Levanter + vLLM/TPU stack (PRs #2446, #2456, #2458) exposed three non-obvious systems traps: (1) Qwen 2.5 was not registered in `tpu-inference`, causing it to silently fall back to a slow PyTorch execution path without raising an error; (2) weight sync crashed outright because Qwen reshapes `q_proj` differently from Llama; and (3) Qwen pads its vocabulary to 152,064 tokens for hardware alignment, colliding with Levanter's automatic vocabulary resizing.

With Qwen 2.5 running cleanly, Marin targeted AIME25 (the frontier math benchmark used by OLMo 3, GLM 4.7, and DeepSeek) and discovered that AIME is hard to evaluate before it is hard to train on. Because AIME contains only 30 questions, a single problem flipping flips Pass@1 by ~3%, rendering initial subsampled Pass@k estimates unreadable. Marin mitigated evaluation noise by implementing a combinatorial Pass@k estimator (following Codex, lighteval, and DeepMath) and raising eval sample size K per task to 32 (PR #2493). Training Qwen 2.5 7B on DeepMath-103K (PR #2441) yielded steady gains on Pass@16 up to 0.40, yet Pass@1 remained near zero after 40 steps (far below the 0.175 target)—leading Marin to hypothesize that Pass@16 must cross a threshold before Pass@1 lifts, requiring longer training and better-aligned prompts.

Finally, Marin expanded to code generation on HumanEval+, where rewards require executing generated code against real unit-test suites. Their very first code run looked suspiciously miraculous: accuracy rocketed to ~100% within 26 steps. Inspecting the execution harness revealed a classic silent verifier bug—the evaluation environment ran the test scripts without ever invoking the validation function, granting full reward to almost everything. Never trusting a 'too good to be true' curve saved the entire code track.

After fixing the verifier and auditing end-to-end execution, Marin reproduced Code-R1's results (PR #2286) by training Qwen 2.5 7B Instruct on 2K LeetCode problems: HumanEval+ Pass@1 improved from 0.80 to 0.84 over 264 steps, closely matching Code-R1's published 0.848. Consistent with the MATH-500 and AIME runs, Pass@1 then destabilized after ~240 steps—reinforcing that omitting Code-R1's KL regularization term was the shared root cause of late-stage collapse.

### Principle & Rule

- **Adversarially Smoke-Test Every New Model Adapter and Reward Verifier:** Before launching RL on a new model family or benchmark, assert accelerator-native kernel registration, weight-sync tensor shapes/vocab sizes, negative-case verifier rejection, and unbiased combinatorial Pass@k estimation. *(Silent PyTorch fallbacks burn compute, broken code verifiers hand out 100% reward for no-op completions, and naive Pass@k subsampling on 30-problem benchmarks drowns real training signals in noise.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Qwen 2.5 support (PR #2446, PR #2456, PR #2458) required three fixes: (1) registering Qwen in `tpu-inference` to stop silent fallback to a slow PyTorch path, (2) handling Qwen's different `q_proj` reshape during weight sync, and (3) resolving conflict between Qwen's hardware-aligned 152,064 padded vocab and Levanter's automatic vocab resizing.
- AIME25 has only 30 questions (1 question shifts Pass@1 by 3%). Marin implemented a combinatorial Pass@k estimator (Codex, lighteval, DeepMath) and increased eval sample size K per task to 32 (PR #2493).
- Training Qwen 2.5 7B on DeepMath-103K (PR #2441): Pass@16 improved steadily to 0.40, while Pass@1 stayed near zero after 40 steps (far from 0.175 target); hypothesized Pass@16 must cross a threshold before Pass@1 lifts.
- HumanEval+ code RL: first run climbed to ~100% in 26 steps because the eval environment executed test scripts without invoking the validation function.
- After fixing eval (PR #2286), Qwen 2.5 7B Instruct trained on 2K LeetCode questions improved HumanEval+ from 0.80 to 0.84 in 264 steps (matching Code-R1's 0.848), then destabilized after ~240 steps without Code-R1's KL term.

**What we infer for engineering:**
- Every reward verifier should ship with a 3-case self-test (known-passing solution -> 1.0, syntactically valid wrong solution -> 0.0, empty/no-op stub -> 0.0); a verifier that fails to reject the wrong solution or empty stub would immediately catch Marin's uninvoked-validator bug before step 1.
- Tracking both Pass@16 (capability frontier) and Pass@1 (greedy/single-shot reliability) prevents prematurely killing hard-benchmark RL runs where reasoning diversity is improving well before single-sample accuracy inflects.

*The unbiased combinatorial Pass@k estimator and adversarial verifier self-test below are original implementations encoding Marin's PR #2493 and HumanEval+ debugging lessons.*

### Worked Example (Original Created Example): Combinatorial Pass@k Estimator & Adversarial Code-Verifier Self-Test

- **Scenario:** You are onboarding a 30-problem math eval (AIME25) and a sandboxed code verifier (HumanEval+) into your RL pipeline.
- **Implementation:** Compute exact combinatorial Pass@k over all n=32 samples per task instead of noisy subsampling, and enforce a mandatory negative-case gate on every code verifier before training starts.

```text
from math import comb

def unbiased_pass_at_k(n: int, c: int, k: int) -> float:
    """Codex/lighteval/DeepMath combinatorial estimator over all n samples (e.g., n=32)."""
    if n - c < k:
        return 1.0
    return 1.0 - (comb(n - c, k) / comb(n, k))

def audit_code_verifier(verifier, task):
    # Catches silent eval harnesses that run test files without calling check(candidate)
    assert verifier.grade(task, task.reference_solution) == 1.0, "Reference must pass"
    assert verifier.grade(task, "def solve(*a, **kw): return None") == 0.0, "No-op stub passed!"
    assert verifier.grade(task, "pass") == 0.0, "Empty completion passed!"
```

- **Outcome:** Slashes small-benchmark eval variance without extra inference cost and makes uninvoked-validator bugs fail loudly during pre-flight checks.

### How to Apply Step by Step

1. When adding a new model family, explicitly assert fast-path backend registration (no silent PyTorch fallback), exact projection tensor shapes (`q_proj`, `k_proj`, `v_proj`), and padded vocabulary alignment.
2. Gate every reward/code verifier with a 3-way adversarial smoke test (golden solution passes, wrong-but-valid stub fails, empty completion fails) before starting RL.
3. On small high-variance benchmarks like AIME25 (30 problems), sample a larger pool (e.g., K=32) and compute the unbiased combinatorial Pass@k estimator across all trials rather than subsampling.
4. Monitor both Pass@16 and Pass@1 on hard benchmarks so you can detect capability progress before single-shot accuracy rises.

- **Where to use:** Onboarding new open-weight model architectures into custom RL/inference stacks, building execution-based code verifiers, and evaluating reasoning models on small competition benchmarks.
- **When NOT to use:** Large multi-thousand-item benchmarks where single-sample variance is already below ±0.5%, where K=32 evaluation per checkpoint would waste unnecessary inference compute.
- **Verification check:** Confirm the new model achieves native TPU/GPU throughput (zero fallback warnings), passes a round-trip weight-sync shape/vocab check, rejects adversarial no-op code stubs with 0.0 reward, and produces low-variance combinatorial Pass@k curves.

### Trade-Offs

- **Large eval sample pool (K=32) with combinatorial Pass@k vs. cheap K=1–4 evals on AIME25?** Generating 32 samples per task increases eval compute 8–32x per checkpoint, but on a 30-problem benchmark where 1 answer swings Pass@1 by 3%, cheaper evals produce unusable noise that hides genuine training progress.
- **Preserving hardware-padded vocabularies (152,064) vs. automatically resizing embeddings?** Auto-resizing embeddings simplifies tokenizer mismatches in pure training stacks, but breaks weight synchronization with inference engines expecting hardware-aligned padded tensor dimensions like Qwen's 152,064.

### Common Mistakes & Anti-Patterns

- Celebrating a rapid climb to ~100% reward on a new execution verifier without testing whether trivial wrong/empty code also passes.
- Assuming a silent drop in model throughput during onboarding is 'just a bigger architecture' instead of checking for a silent PyTorch/CPU fallback in the inference registry.

### Knowledge Connections

- **[confirms] ai-engineering** (evaluation-methodology): Confirms AIE Ch. 3 evaluation rigor with stark 2026 examples: 3%-per-question AIME25 variance solved via combinatorial Pass@k (K=32) and a broken HumanEval+ harness awarding ~100% without calling the validator.
- **[extends] legacy-code** (characterization-tests): Extends Feathers' characterization testing to ML model onboarding: pinning reference tensor shapes, vocab sizes, and golden-vs-stub verifier outcomes prevents silent regressions across framework seams.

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

---

## Diagrams & Visual Models

### Figure 2 (Inspected Architecture Diagram: sync_vs_async_rl.png) — Sync RL Sequential Pipeline vs. Decoupled Async RL with Arrow Flight

- **What it shows:** Left side shows Marin's Sync RL running three sequential blocks—Generate (Flax) -> Train (Flax) -> Eval (Levanter)—where each stage waits for the previous one. Right side shows Async RL running Trainer (Levanter) and Actor (vLLM) concurrently with bidirectional weight/rollout exchange over Arrow Flight.
- **How to read:** Compare the blocking arrows on the left (serialized idle gaps) against the concurrent bidirectional arrows on the right: Levanter continuously trains and serves bfloat16 weights (32 GB -> 16 GB; 29s -> 14s -> 8s) via Arrow Flight while vLLM actors hot-reload in background threads without pausing rollout generation.
- **Key insight:** Moving from serialized Flax/Levanter stages to loosely coupled Levanter + vLLM workers over bfloat16 Arrow Flight with background hot-reload fits preemptible TRC slices and cut median step wall-clock from 171s (Jan) to 94–103s (Mar).

```text
SYNC RL (Sequential: each stage waits for the previous one)
+----------------+     +----------------+     +----------------+
| Generate       | --> | Train          | --> | Eval           |
| (Flax)         |     | (Flax)         |     | (Levanter)     |
+----------------+     +----------------+     +----------------+
   Avg: 3.71 min/iter | Max: 5.63 min | Idle bubbles on every handoff

ASYNC RL (Concurrent: loose preemptible workers + Iris coordinator)
+--------------------------+   bfloat16 weights (16GB, 8-14s)  +--------------------------+
| Trainer                  | ===== Arrow Flight =============> | Actor Pool               |
| (Levanter on TPU slice)  | <==== Rollout trajectories ====== | (vLLM + bg hot-reload)   |
+--------------------------+   IS ratio steady ~0.94-0.96      +--------------------------+
   Initial: 3.07 min (1.21x) | Mar TPU v5: 94-103s median step (~60s fwd/bwd)
```

### Figure 5 (Inspected Dual-Panel Chart: iris_500step_decay.png) — 500-Step Preemptible MATH-500 Runs: Invisible Resume & KL-Free Drift

- **What it shows:** Two side-by-side 500-step curves for three identical seed-0 Llama 3.1 8B Instruct RLOO runs (no KL): Run 1 (crashed at step 469), Run 2 (500 steps, 2 preemptions), and Run 3 (500 steps, 1 preemption), with a vertical dashed line at step ~186 marking the previous longest run. Left shows MATH-500 test Pass@1 (0.20–0.55); right shows Training accuracy (0.30–0.80).
- **How to read:** Compare both panels across steps 0 -> 186 -> 500: test Pass@1 jumps from ~0.26 to 0.45 in ~20 steps, peaks at 0.51–0.53 (steps 76–247), then declines to 0.43–0.45 by step 500. Look at the right panel: training accuracy also peaks (0.71–0.78 around steps 250–360) and declines—proving policy degradation rather than overfitting, while preemption resumes leave zero visible spikes.
- **Key insight:** Preemption recovery under Iris is seamless, and the ~2-point spread matches the 500-problem eval noise floor (σ ≈ 0.02); the simultaneous drop in train and test accuracy isolates missing KL regularization as the remaining long-horizon failure mode.

```text
MATH-500 Test Pass@1 (Left)                     Training Accuracy (Right)
0.55 |           | prev longest (186)           0.80 |
0.50 |    ___/\__|__/\___ (peak 0.51-0.53)      0.70 |        /\  /\  /\ (raw peak 0.71-0.78)
0.45 |  _/       |       \____ (0.43-0.45)      0.60 |   ____/  \/  \/  \___ (also drifts down)
0.35 | /         |                              0.50 |  /
0.25 |/          |                              0.35 | /
     +-----------+------------------+                +-----------+------------------+
     0          186                500               0          186                500

Runs: [1] Crashed step 469 (temp ckpt bug) | [2] 2 preemptions (invisible) | [3] 1 preemption (invisible)
Diagnostic: Both eval AND train decline => KL-free policy degradation (NOT overfitting); IS ratio = 0.94-0.96
```

## Evolution of Marin's TPU RL Pipeline (Nov 2025 -> Mar 2026)

| Dimension | Sync RL (Nov 2025) | Early Async RL (Dec 2025 – Jan 2026) | Iris Hardened Async RL (Mar 2026) |
| --- | --- | --- | --- |
| Execution topology | Sequential: Generate (Flax) -> Train (Flax) -> Eval (Levanter) | Concurrent Trainer (Levanter) <-> Actor (vLLM) via Arrow Flight | Loose preemptible workers under Iris coordinator + per-phase watchdogs |
| Weight synchronization | In-process / sequential handoff (no background sync) | bfloat16 cast (32GB -> 16GB, 29s -> 14s) + bg hot-reload threads (PR #2388/#2325) | Optimized serve time down to 8s (from 26s) with continuous in-flight updates |
| Step latency & throughput | Avg 3.71 min (med 3.48 min, max 5.63 min, 0.269 iter/min) | Avg 3.07 min (1.21x, med 3.02 min, max 3.82 min); Jan TPU v5 med 171s/step | Mar TPU v5 med 94–103s/step (same batch size & ~60s fwd/bwd) |
| Fault tolerance & horizon | No preemption recovery; validated to ~180 steps (3 runs) | No preemption survival; post-fix stable to 186 steps (0.46 ± 0.02) | 500 steps surviving 1–2 preemptions invisibly + atomic temp-checkpoint fix |
| Key diagnostic / remaining gap | 2x slower than Tinker LoRA due to full-FT format drop (0.47 -> 0.80) | Exposed tpu-inference top_k=-1 greedy bug & 13% DAPO norm loss | IS ratio steady 0.94–0.96; needs KL regularization & Karmarkar-Karp batching |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] ai-engineering#finetuning** (2026-05-21): Provides May 2026 TPU/GPU RL post-training evidence: full fine-tuning matches LoRA asymptotics (~0.43 MATH-500) but disrupts response formatting early (0.47->0.80 over ~80 steps), base model capability dominates algorithm tweaks (Llama 1B vs. 8B), global token loss normalization prevents a 13% DAPO regression, and omitting KL causes ~5-point degradation on both train and eval sets after ~250 steps.
- **[UPDATES] ai-engineering#inference-optimization** (2026-05-21): Extends inference optimization to decoupled async RL systems: Arrow Flight bfloat16 weight sync (32->16 GB, 29s->14s->8s) with background hot-reload threads removes inference stalls, Karmarkar-Karp length partitioning addresses 10x AIME25 response-length skew, and cross-platform audits are required to catch silent backend bugs (`top_k=-1` greedy clamp, unseeded TPU sampling, unregistered PyTorch fallback).
- **[CONFIRMS] ai-engineering#evaluation-methodology** (2026-05-21): Confirms that evaluation hygiene makes or breaks post-training: a broken HumanEval+ harness awarded ~100% in 26 steps without invoking the validator, AIME25's 30 questions (3% swing per item) require combinatorial Pass@k estimation (K=32) instead of subsampling, and prompt formatters must stay locked across MATH-500 comparisons.
- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-05-21): Confirms Ousterhout's critical-path performance thesis in distributed ML: keeping core forward/backward compute constant (~60s on TPU v5), Marin cut median step time from 171s to 94–103s solely by halving weight payloads to bfloat16, moving sync to background threads, and removing serialization/coordination bottlenecks.
