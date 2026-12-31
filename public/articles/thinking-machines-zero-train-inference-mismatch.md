# ART-23 · Zero Train-Inference Mismatch on Tinker

> Why bitwise-identical trainer and sampler outputs (KL0) matter less as an RL stabilizer alone and more as a zero-noise correctness oracle that exposes subtle bugs from PyTorch to NVIDIA drivers.

- **Author / Organization:** Thinking Machines Lab · Thinking Machines Lab
- **Published:** 2026-12-14
- **Track:** Performance Engineering
- **Original Source:** https://thinkingmachines.ai/news/zero-train-inference-mismatch/
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/thinking-machines-zero-train-inference-mismatch
- **Verification Proof:** 10/10 independent Q&A · Ledger 11/13 extracted (1 skipped)

## Understanding the Article

- **Problem solved:** In reinforcement learning for LLMs, trainers optimize for large-batch throughput while samplers balance throughput with small-batch low latency, producing KL divergence > 0 between forward passes of the exact same weights. Even when algorithmic tricks like importance sampling and clipping absorb unbiased noise, that persistent background KL floor conceals compounding biased bugs—scheduler race conditions, attention off-by-one errors, precision truncations, and broken checkpoint loaders—especially on managed RL services where users have no infrastructure visibility.
- **Target audience:** ML systems and performance engineers building LLM RL stacks (PyTorch, SGLang, vLLM, Triton, CuteDSL), post-training researchers debugging reward collapse, and AI platform leads operating managed fine-tuning and RL services.
- **Central argument:** Achieving bitwise-identical trainer and sampler forward passes (KL0) at negligible throughput cost turns KL divergence from an ambiguous background noise metric into a razor-sharp correctness invariant: any non-zero KL on identical weights and inputs immediately exposes silent infrastructure bugs that tolerance-based monitoring misses—from one-in-millions-of-tokens KV-cache races to FlashAttention sliding-window off-by-one parameters, BF16 LM-head truncations, and partial-precision checkpoint loads.
- **Progression:** The report introduces Tinker's zero-cost KL0 rollout across 5 model families and explains the trainer-vs-sampler systems mismatch via a bit-by-bit Galton-board analogy, contrasts unbiased floating-point noise against compounding biased bugs using synchronous DeepMath LoRA benchmarks (Qwen3.6-35B-A3B and Qwen3.8-27B), walks through four real production bugs caught exclusively because of KL0 (overlap scheduler/Mamba radix cache races, FlashAttention window_size=W-1 off-by-one, Inkling LM-head BF16 truncation, and BF16/FP32 checkpoint mismatch), and closes by mapping the three legitimate non-zero KL regimes (async policy lag with StableReinforce, transient restarts/rolling updates, and non-free-lunch architectures like MLA and SWA bounded replay).

### How to Explain to Humans

Imagine two machines dropping balls down the exact same pegboard. Normally, tiny floating-point rounding differences scatter the balls randomly, so if one peg is secretly bent and sends one machine left and the other right, you never notice it inside the jitter. KL0 makes both machines follow the exact same bit-for-bit path with zero jitter—so the instant even one peg in PyTorch, SGLang, Triton, or a checkpoint loader is bent, a red alarm goes off immediately.

### How LLMs Should Operationalize This

Operationalize KL0 whenever designing, auditing, or debugging an LLM RL or fine-tuning stack: (1) treat bitwise trainer-sampler logprob parity (`KL = 0.0` in synchronous mode) primarily as a zero-noise correctness invariant rather than merely an RL stabilizer; (2) replace fuzzy tolerance thresholds with exact-zero checks so rare KV-cache/overlap-scheduler races, off-by-one attention API parameters (`window_size = W - 1`), BF16 matmul truncations (`torch.mm(..., out_dtype=torch.float32)`), and partial-BF16 checkpoint loads surface immediately; (3) in async RL, keep bitwise-matched numerics alongside off-policy stabilizers like `StableReinforce`; and (4) on architectures where runtime KL0 has throughput overhead (`MLA`, `SWA bounded replay`), keep an internal KL0 build as a CI correctness oracle.

## Core Principles

- **An Exact Zero Baseline Beats Tolerance Thresholds:** When normal operation produces KL > 0 noise (even 0.00019–0.00112), subtle bugs hide indefinitely inside the tolerance band; enforcing bitwise equality (KL = 0) turns any unexpected non-zero signal into an immediate, unambiguous fault detector.
- **KL0's Highest Leverage Is Full-Stack Correctness Verification:** Even when algorithmic fixes like importance sampling and clipping can tolerate small unbiased mismatches, bitwise train-inference parity catches silent bugs across PyTorch, SGLang, vLLM, Triton, CuteDSL, checkpoint loaders, and GPU drivers.
- **Separate Unbiased Noise from Compounding Biased Errors:** Unbiased noise from batch-order non-associativity or async policy lag can be mitigated statistically, whereas systematic biased errors from kernel or checkpoint bugs compound across steps and destabilize RL runs.
- **Keep KL0 as an Internal Correctness Oracle When Runtime Is Expensive:** For architectures where batch-invariant bitwise parity is not a free lunch in production (such as MLA or SWA bounded replay), implementing KL0 internally still pays off by verifying kernel, cache, and checkpoint correctness.

---

## 1. Bitwise Train-Inference Parity (KL0) and the Systems Divergence Gap

- **Original heading:** # Zero Train-Inference Mismatch on Tinker
- **URL:** https://software-engineering-brain.vercel.app/articles/thinking-machines-zero-train-inference-mismatch#kl0-bitwise-parity-and-systems-gap

> **Plain idea:** RL trainers and inference samplers are engineered for opposing goals—large-batch throughput versus small-batch low latency—so the same weights normally output slightly different token logprobs (KL > 0). Tinker's KL0 eliminates that gap bit-for-bit across mainstream models at no extra cost, turning any unexpected mismatch into an instant infrastructure bug detector.

### Full Theory & Reasoning

On December 14, 2026, Thinking Machines Lab announced that Tinker now supports reinforcement learning training with zero trainer-sampler mismatch (`KL0`) for most models, with negligible impact on throughput and at no additional cost to customers. Under KL0, the trainer and sampler produce bitwise-identical outputs on forward passes, guaranteeing identical logprobs for every token. At launch, KL0 is enabled by default across five model families: Inkling (`Inkling 2 Small`, `Inkling 2 Mini`, `Inkling`, `Inkling Small`), Kimi (`Kimi 3.1 Pro`), GLM (`GLM 5.3` and `GLM 5.3 Flash`), Qwen (`Qwen3.8 27B`, `Qwen3.5 4B`, `Qwen3.5 9B`, `Qwen3.6/3.5 35B-A3B`, `Qwen4 35B-A3B`), and Nemotron (`Nemotron 3.5 Super`, `Nemotron 3.5 Lightning`, `Nemotron 3 Super 120B-A12B`).

The root cause of train-inference mismatch is architectural specialization inside RL systems. A trainer can optimize exclusively for the throughput of large batches, while a sampler must balance throughput against low latency at small batch sizes. Running different execution paths, batch shapes, and kernels causes the exact same model weights to emit slightly different token probabilities on forward passes in training versus inference—yielding Kullback–Leibler (`KL`) divergence greater than zero.

Thinking Machines illustrates what bitwise parity achieves through a pegboard (Galton-board) trajectory model: each ball represents one trajectory whose path through the pegs is a string of bits, histogram bars compare where sampler and trainer balls land, and red markers beneath bins highlight count discrepancies. Without KL0, random numerical scatter creates noisy mismatches across bins even with no bug, completely masking a deterministic small sampler bug (represented by the fourth peg on the fifth row always sending the sampler right and the trainer left). With KL0 enabled, bug-free trajectories follow identical paths with zero histogram KL—so the single faulty peg immediately creates an unmistakable, isolated divergence.

Although `KL > 0` can directly hurt RL stability and is often patched algorithmically, the authors emphasize a deeper second property: expecting bitwise-identical outputs turns any unexpected divergence into a sharp diagnostic for hidden bugs in the training and inference engines. That property proved invaluable while training their own `Inkling` models, surfacing subtle correctness bugs across even the most battle-tested layers of the ML infrastructure stack—`PyTorch`, `SGLang`, `vLLM`, `Triton`, `CuteDSL`, and even the `NVIDIA driver` (many of which Thinking Machines' own engineers helped build). For users of managed RL platforms like Tinker, who have minimal visibility into the underlying infrastructure and no way to debug engine internals themselves, KL0 establishes operational trust that failing runs stem from data, rewards, or environments rather than silent platform bugs.

### Principle & Rule

- **Turn Determinism Into a Zero-Noise Correctness Invariant:** When two execution engines (trainer and sampler) evaluate the same model weights on the same inputs, enforce bitwise-identical forward passes whenever throughput allows so any non-zero KL immediately triggers a correctness investigation. *(Full-stack ML bugs occur across PyTorch, inference engines, Triton/CuteDSL kernels, and GPU drivers; an exact-zero baseline removes the ambiguity that lets platform bugs masquerade as normal RL variance.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Tinker offers zero trainer-sampler mismatch (`KL0`) for most models with negligible impact on throughput and at no additional cost; trainer and sampler generate bitwise-identical outputs, ensuring identical logprobs for every token.
- Currently enabled models: `Inkling 2 Small`, `Inkling 2 Mini`, `Inkling`, `Inkling Small`; `Kimi 3.1 Pro`; `GLM 5.3` and `GLM 5.3 Flash`; `Qwen3.8 27B`, `Qwen3.5 4B`, `Qwen3.5 9B`, `Qwen3.6/3.5 35B-A3B`, `Qwen4 35B-A3B`; `Nemotron 3.5 Super`, `Nemotron 3.5 Lightning`, `Nemotron 3 Super 120B-A12B`.
- Systems split: trainer optimizes solely for large-batch throughput; sampler balances throughput with low latency at small batch sizes, causing KL divergence > 0.
- Pegboard illustration: each ball is a trajectory (bit string through pegs); red under a bin marks trainer/sampler count mismatch; the bug highlights the fourth peg on the fifth row sending sampler right and trainer left.
- Correctness bugs were uncovered while training `Inkling` models across `PyTorch`, `SGLang`, `vLLM`, `Triton`, `CuteDSL`, and even the `NVIDIA driver`; managed-service customers have little infra visibility and need trust that runs aren't failing for reasons out of their control.

**What we infer for engineering:**
- For multi-tenant managed AI platforms, publishing an exact, customer-observable invariant like synchronous `KL = 0.0` at every step is a stronger reliability SLA than opaque internal QA because every training run continuously audits the serving-and-training stack end to end.
- The fact that bugs appeared even in layers authored by the team's own engineers implies that code-review rigor alone cannot substitute for runtime bitwise cross-verification between two independently optimized execution paths.

*The synchronous KL0 invariant assertion hook below is an original creation illustrating how an RL platform enforces bitwise logprob equality between rollout sampler and trainer.*

### Worked Example (Original Created Example): Synchronous RL Bitwise Logprob Parity Gate (`KL0` Assertion Hook)

- **Scenario:** Your RL platform runs a separate inference engine (SGLang/vLLM) for rollouts and a PyTorch trainer for policy updates on the same synchronous policy weight version, and you want zero-noise detection of any silent numerical or engine regression.
- **Implementation:** Compare raw IEEE-754 bit representations (via `view(torch.int32)`) of sampler logprobs and trainer logprobs whenever `sampler_weight_version == trainer_weight_version` and `kl0_enabled` is true; fail fast and capture a reproducer bundle on the first mismatched token.

```text
import torch

def assert_synchronous_kl0(
    sampler_logprobs: torch.Tensor,
    trainer_logprobs: torch.Tensor,
    sampler_step: int,
    trainer_step: int,
    kl0_enabled: bool,
) -> float:
    kl = (sampler_logprobs.exp() * (sampler_logprobs - trainer_logprobs)).sum(dim=-1).mean().item()
    if kl0_enabled and sampler_step == trainer_step:
        s_bits = sampler_logprobs.contiguous().view(torch.int32)
        t_bits = trainer_logprobs.contiguous().view(torch.int32)
        mismatch_mask = (s_bits != t_bits)
        if mismatch_mask.any():
            first_idx = mismatch_mask.nonzero(as_tuple=False)[0].tolist()
            raise RuntimeError(
                f"KL0 violation at step={trainer_step} idx={first_idx}: "
                f"sampler={sampler_logprobs[tuple(first_idx)].item():.9g} "
                f"trainer={trainer_logprobs[tuple(first_idx)].item():.9g} kl={kl:.3e}"
            )
    return kl
```

- **Outcome:** Turns silent engine regressions into deterministic, token-localized stack failures with exact reproducer coordinates instead of letting them corrupt reward curves weeks later.

### How to Apply Step by Step

1. Audit whether your trainer and inference engine currently run different kernels, batch-dependent reductions, or precision paths on identical weights.
2. Adopt batch-invariant deterministic kernels where supported so synchronous rollouts and trainer forward passes match bit-for-bit (`KL = 0.0`).
3. Expose per-step sampler-trainer KL as a first-class telemetry metric to both platform engineers and RL users.
4. Wire an automated failure or reproducer-dump alert on any non-zero synchronous KL when KL0 is enabled and no rolling update is active.

- **Where to use:** Managed or internal LLM post-training/RL platforms pairing separate inference and training engines (e.g., SGLang/vLLM + PyTorch/FSDP/Megatron).
- **When NOT to use:** Single-engine supervised fine-tuning (SFT) with no rollout sampler, or production architectures like MLA / SWA bounded replay where runtime KL0 throughput cost is prohibitive (restrict KL0 to CI correctness suites there).
- **Verification check:** Run 100 synchronous RL steps with `kl0_enabled=True` across varying batch sizes and verify `max_abs_logprob_diff == 0.0` and `KL == 0.0` at every single step, plus verify that injecting a synthetic single-token perturbation triggers the parity alarm immediately.

### Trade-Offs

- **Enforce bitwise KL0 parity vs. accept small KL > 0 and rely on RL algorithms?** Accepting small KL > 0 avoids kernel alignment engineering up front, but permanently blinds your team and managed-service customers to silent engine, cache, precision, and driver bugs hiding below the noise floor.
- **Include KL0 by default at zero customer surcharge vs. offer it as a paid debug tier?** Making KL0 default at no extra cost (when throughput impact is negligible) turns every customer's RL workload into continuous correctness assurance and removes platform-blame doubt from post-training.

### Common Mistakes & Anti-Patterns

- Assuming battle-tested OSS/vendor layers (PyTorch, SGLang, vLLM, Triton, CuteDSL, NVIDIA drivers) are bug-free simply because standard unit tests pass.
- Hiding trainer-sampler KL metrics from users of a managed RL service, leaving them unable to tell reward/data flaws apart from infrastructure bugs.

### Knowledge Connections

- **[updates] ai-engineering** (finetuning): Extends AIE Ch. 7 post-training coverage with 2026 systems evidence showing that zero-cost bitwise train-inference parity (`KL0`) is practical in production across major LLM families.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirms FSA2 Ch. 6: an automated, exact fitness function (`KL == 0` every step) governs system correctness continuously far better than manual audits.

---

## 2. Floating-Point Non-Associativity, Unbiased Noise, and Compounding Bias

- **Original heading:** ## Where Bitwise Identical Outputs Matter in RL
- **URL:** https://software-engineering-brain.vercel.app/articles/thinking-machines-zero-train-inference-mismatch#unbiased-noise-vs-compounding-bias

> **Plain idea:** Floating-point non-associativity makes batched LLM inference non-deterministic, creating small baseline KL noise (like 0.00019–0.00112). Importance sampling and clipping can tolerate unbiased noise, but compounding biased errors from bugs hide inside that noise unless KL0 flattens the baseline to exact zero.

### Full Theory & Reasoning

Thinking Machines Lab traces KL0 back to their post published more than a year earlier on LLM nondeterminism: because floating-point addition is non-associative, changing batch sizes changes the reduction order of operations in GPU kernels, making LLM inference non-deterministic. Eliminating batch-order non-associativity makes it possible to achieve exact `KL0` between trainer and sampler. In that earlier work, they also showed that trainer-sampler mismatch can destabilize RL runs and cause reward collapse.

In everyday RL practice, however, train-inference divergence is frequently treated as harmless unbiased noise whose impact can be absorbed algorithmically via importance sampling and clipping. Furthermore, asynchronous RL introduces additional divergence due to policy lag, where the trainer has already stepped to a newer policy/weight version than the version the samplers held when generating a rollout.

To quantify the synchronous baseline empirically, the authors measured sampler-trainer KL at every step of synchronous RL using Tinker LoRA (rank 32) on `DeepMath` for `100 steps` with `256 rollouts per step`. With KL0 turned off, `Qwen3.6-35B-A3B` exhibited a mean KL of `0.00112` and `Qwen3.8-27B` exhibited a mean KL of `0.00019`. With KL0 turned on, both models recorded exactly `0` at every single step across all 100 steps.

Those seemingly tiny means (`0.00019` and `0.00112`) explain why noisy baselines are so treacherous. The far greater danger in RL is not unbiased jitter, but biased errors that compound over many training steps until they destabilize the run. Biased errors can arise from the mismatch itself—such as applying a systematic positive or negative shift to the reward—or, more commonly, from software bugs. The article's step-change comparison ('The same bug, with and without an exact reference') drives the signal-to-noise lesson home: when a subtle change makes trainer and sampler disagree slightly at a specific step, the jump blends invisibly into the fluctuating non-KL0 curve, whereas against a flat zero KL0 baseline the bug has nowhere to hide and becomes immediately obvious.

### Principle & Rule

- **Eliminate the Noise Floor to Expose Compounding Bias:** Do not mistake a tiny average divergence (1e-4 to 1e-3) for safety; remove avoidable non-associativity noise so small biased shifts stand out with infinite signal-to-noise ratio. *(Importance sampling and clipping smooth over zero-mean noise, but systematic biased bugs compound across steps and remain undetectable whenever their magnitude is smaller than the background numerical jitter.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Prior post (>1 year ago) on LLM nondeterminism explained how floating-point non-associativity makes LLM inference non-deterministic when batching changes operation order, and fixing this enables KL0.
- Trainer-sampler mismatch is commonly treated as unbiased noise mitigated by importance sampling and clipping; async RL adds further noise via policy lag (trainer at newer weight version than rollout samplers).
- Synchronous RL benchmark (`Tinker LoRA rank 32`, `DeepMath`, `100 steps`, `256 rollouts per step`): `Qwen3.6-35B-A3B` KL0-off mean `0.00112`, `Qwen3.8-27B` KL0-off mean `0.00019`; both hit `0` at every step with KL0 on.
- Biased errors compounding over many steps are more concerning than unbiased noise—caused by mismatch itself (e.g., positive/negative reward shift) or more commonly by bugs.
- Step-change interactive ('The same bug, with and without an exact reference'): a slight trainer-sampler disagreement at a marked step is hard to distinguish from noise without KL0, but immediately clear with KL0.

**What we infer for engineering:**
- Notice that the MoE model (`Qwen3.6-35B-A3B`, mean KL `0.00112`) exhibited ~5.9× higher non-KL0 baseline divergence than the dense model (`Qwen3.8-27B`, mean KL `0.00019`) on the same DeepMath LoRA setup—making sparse/MoE pipelines even more vulnerable to hidden bugs without KL0.
- Any monitoring system that sets a static alert threshold like `KL > 0.005` on a noisy stack mathematically guarantees blindness to every bug whose per-step KL footprint is `1e-5` to `1e-3`, even though such bugs easily poison long-horizon RL training.

*The signal-to-noise comparison script below is an original creation illustrating why a 5e-4 biased bug disappears in a 0.00112 noisy baseline yet triggers an immediate alert on a KL0 reference.*

### Worked Example (Original Created Example): Detecting a Subtle 5e-4 Step-Change Bug: Tolerance Band vs. KL0 Reference

- **Scenario:** At step 42 of a 100-step synchronous RL run on a 35B MoE model, a kernel upgrade introduces a small biased discrepancy adding ~5e-4 to per-step KL.
- **Implementation:** Compare a traditional 3-sigma tolerance detector calibrated on noisy non-KL0 runs (mean `0.00112`, std `~0.0004`) against a strict KL0 exact-reference detector (`kl > 0.0`).

```text
def evaluate_step_alert(step: int, kl: float, mode: str) -> str:
    if mode == "tolerance_non_kl0":
        # Calibrated on noisy Qwen3.6-35B-A3B baseline (mean ~0.00112, std ~0.0004)
        upper_bound = 0.00112 + 3 * 0.0004  # 0.00232
        # A +0.0005 biased bug lifts mean to 0.00162 -> STILL BELOW 0.00232!
        return "ALERT" if kl > upper_bound else "SILENT_PASS"
    if mode == "kl0_exact_reference":
        # Exact zero reference: any non-zero bit triggers immediately at step 42
        return "ALERT_BUG_EXPOSED" if kl > 0.0 else "EXACT_ZERO_OK"

# Step 42 with +0.0005 biased kernel bug:
# tolerance_non_kl0  (kl=0.00162) -> SILENT_PASS (compounds for 58+ steps)
# kl0_exact_reference (kl=0.00050) -> ALERT_BUG_EXPOSED (caught at step 42)
```

- **Outcome:** The tolerance-based monitor silently passes the biased regression across the remaining 58 steps, while the KL0 exact-reference check catches it on the very first step it activates.

### How to Apply Step by Step

1. Measure baseline synchronous KL across 100 steps on both dense and MoE models before and after enabling batch-invariant kernels.
2. Distinguish explicitly in dashboards between synchronous KL (expected `0.0` under KL0) and asynchronous policy-lag KL so teams never conflate policy staleness with numerical bugs.
3. Eliminate fuzzy static tolerance bands (e.g., `KL < 1e-2`) on synchronous parity checks; enforce exact zero (`0.0`) whenever weights and inputs match.
4. Run a short synchronous KL0 canary (e.g., 10–100 steps) on every kernel, runtime, or driver upgrade before rolling it out to long async RL jobs.

- **Where to use:** RL post-training monitoring, release qualification for inference/training upgrades, and debugging unexplained reward degradation.
- **When NOT to use:** Do not apply synchronous `KL == 0` assertions directly to off-policy async rollouts where policy lag legitimately produces non-zero KL (validate KL0 on a synchronous shadow or canary pass instead).
- **Verification check:** Verify that synchronous KL sits flat at `0.0` across 100 steps on a benchmark like DeepMath LoRA, and confirm that an injected `1e-4` logit bias fires an alert on step 1.

### Trade-Offs

- **Rely on importance sampling + clipping vs. fix root-cause non-associativity?** Importance sampling and clipping remain essential for genuine off-policy/async drift, but using them as an excuse to leave synchronous non-determinism unfixed sacrifices your best diagnostic against compounding bugs.
- **Track mean KL over steps vs. alert on any single-step non-zero spike?** Averaging smooths out rare one-in-millions-of-tokens failures; under KL0, alerting on the very first non-zero token or step preserves exact fault localization.

### Common Mistakes & Anti-Patterns

- Dismissing `0.0002`–`0.001` baseline KL as 'small enough' without realizing that biased bugs of similar scale compound across hundreds of RL steps.
- Blending synchronous numeric mismatch and asynchronous policy lag into a single unlabeled KL chart, making it impossible to attribute regressions.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirms PRAG Ch. 4 ('Crash Early' and assertive invariants): replacing fuzzy tolerance checks with an exact `KL = 0` invariant stops silent corruption from compounding unnoticed.
- **[confirms] ai-engineering** (evaluation-methodology): Reinforces AIE Ch. 3 measurement rigor: distinguishing zero-mean variance from systematic bias is essential before diagnosing model degradation.

---

## 3. Exposing Rare Scheduler Races and Kernel API Off-by-One Bugs

- **Original heading:** ### Race conditions in the scheduler & ### FlashAttention sliding window API subtleties
- **URL:** https://software-engineering-brain.vercel.app/articles/thinking-machines-zero-train-inference-mismatch#catching-concurrency-and-kernel-api-bugs

> **Plain idea:** KL0 caught two notoriously slippery classes of systems bugs: one-in-millions-of-tokens KV/radix-cache race conditions inside overlap schedulers, and a widespread FlashAttention sliding-window off-by-one bug (passing 1024 instead of 1023) that lurked in SGLang, unsloth, Miles, and Thinking Machines' own internal stack.

### Full Theory & Reasoning

Modern LLM inference engines aggressively overlap CPU/metadata preparation of the next batch while the GPU computes the current batch, all while concurrently reading and writing shared KV caches and prefix caches. Without airtight synchronization between these overlapping phases, concurrent steps race and interfere with one another. Thinking Machines reports observing such races corrupt the KV-cache, leak information across independent requests, and trigger other severe failure modes. Because a given race might occur only once in millions of tokens, traditional evals or noisy KL baselines almost never catch it. Under KL0, even a single corrupted token in millions produces an immediate non-zero signal.

As a concrete field example, the team highlights a race condition between the `Mamba radix cache` and the `overlap scheduler`. KL0 allowed them to both detect and root-cause the interaction. Even more tellingly, after the bug was fixed, the `SGLang` core developer did not feel confident that the patch had truly eliminated the race without verifying it on a KL0 RL setup—which Thinking Machines Lab assisted in providing. Beyond that case, KL0 continued to uncover many additional bugs around KV cache management.

A second bug class revealed by KL0 lives at the semantic boundary of high-performance kernel APIs—specifically FlashAttention's sliding window parameter. In FlashAttention's API, setting `window_size = W` allows each token to attend to `W` tokens to the left of the current token (excluding the current token itself). Consequently, to implement a sliding window of size `1024`, callers must pass `1023` to the FlashAttention kernel, not `1024`.

Passing `1024` instead of `1023` is extraordinarily easy to overlook—especially when an inference engine uses a different attention kernel from the trainer—because a single extra attended token on long sequences shifts probabilities subtly enough to vanish into standard non-KL0 noise. Without bitwise-identical trainer-sampler outputs, teams rarely suspect anything is wrong. Thinking Machines notes they encountered this exact bug across multiple widely used open-source libraries—including `SGLang`, `unsloth`, and `Miles` (several with PRs in progress)—and candidly admits their own internal stack carried the exact same bug until they implemented KL0.

### Principle & Rule

- **Use Bitwise Parity to Catch Rare Concurrency and Off-by-One Boundary Bugs:** Validate overlap schedulers, shared prefix/radix caches, and divergent attention kernels against a bitwise-identical trainer oracle across millions of tokens and sequence lengths exceeding every sliding-window boundary. *(One-in-millions-of-tokens KV-cache races (including cross-request data leaks) and off-by-one kernel API semantics (`window_size = W - 1`) produce tiny aggregate metric shifts that escape tolerance tests yet immediately break exact bitwise parity.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Inference engines overlap next-batch prep with current-batch compute and concurrently read/write shared KV and prefix caches; missing synchronization corrupts KV-cache and leaks information across requests.
- Races may occur only once in millions of tokens; KL0 turns rare races into an immediate nonzero signal.
- Illustrative bug: interaction between `Mamba radix cache` and `overlap scheduler` detected and root-caused via KL0; even after fixing, the `SGLang` core developer didn't feel confident without a KL0 RL setup (which Thinking Machines assisted with); KL0 continued finding many more KV cache management bugs.
- FlashAttention sliding window API: setting `window_size = W` attends to `W` tokens to the left of the current token, so a sliding window of `1024` requires passing `1023`.
- Seen across popular OSS libraries (`SGLang`, `unsloth`, `Miles`, with PRs in progress) and in Thinking Machines' own internal stack until KL0 was implemented.

**What we infer for engineering:**
- Cross-request KV-cache leakage under an overlap scheduler is not merely an RL convergence bug—it is also a multi-tenant data-isolation and security vulnerability, making KL0 stress testing valuable even for pure inference serving teams.
- Unit tests for sliding-window attention must explicitly include sequences with length `L > W` (e.g., `L = 1025` for `W = 1024`) comparing both kernels; short-sequence unit tests (`L <= W`) never exercise the off-by-one boundary at all.

*The FlashAttention window boundary check and overlap-scheduler stress harness below are original creations encoding the exact `1024 -> 1023` contract and multi-million-token KL0 soak validation.*

### Worked Example (Original Created Example): Explicit Sliding-Window Kernel Adapter & Multi-Request KL0 Cache Soak Test

- **Scenario:** You are integrating a FlashAttention sliding-window kernel alongside an overlap-scheduled radix KV cache in your inference engine and want to prevent both the `W` vs `W-1` trap and rare cross-request cache corruption.
- **Implementation:** Wrap the kernel boundary in a typed helper converting inclusive `sliding_window_tokens` to FlashAttention's `left_window = sliding_window_tokens - 1`, and gate PRs with a long-sequence (`L > W`) + concurrent shared-prefix KL0 soak test.

```text
def flash_attn_window_arg(sliding_window_tokens: int) -> tuple[int, int]:
    """FlashAttention window_size=(W_left, 0) attends to W_left tokens LEFT of current.
    For a total causal sliding window of 1024 tokens (including self), pass (1023, 0)."""
    assert sliding_window_tokens >= 1
    return (sliding_window_tokens - 1, 0)

# Mandatory CI gate before merging scheduler/cache or attention PRs:
# 1. Sequence lengths MUST exceed window boundary (e.g., L = 1025, 2048 for window=1024)
# 2. Mix overlapping shared prefixes + cache evictions + overlap scheduling across >=10M tokens
# 3. Assert trainer_logprobs == sampler_logprobs BIT-FOR-BIT (KL == 0.0) on every token
```

- **Outcome:** Eliminates off-by-one sliding-window regressions at compile/test time and gives engine maintainers high-confidence verification that scheduler/KV-cache race fixes actually hold under load.

### How to Apply Step by Step

1. Audit every FlashAttention `window_size` call site across both training and inference stacks to ensure inclusive window `N` passes `N - 1` left-context tokens.
2. Write differential KL0 tests specifically at sequence lengths `L = N + 1` and `L = 2 * N` so any off-by-one attention boundary triggers immediate bit divergence.
3. Require a multi-million-token KL0 soak test with overlap scheduling and prefix/radix caching enabled before declaring any KV-cache concurrency fix complete.
4. Treat any rare non-zero KL spike under concurrent serving as a potential cross-request cache corruption or privacy leak, not benign noise.

- **Where to use:** Inference engine development (SGLang, vLLM, custom Triton/FlashAttention kernels), radix/KV/Mamba cache refactors, and overlap-scheduler changes.
- **When NOT to use:** Models without sliding-window attention do not need the `W - 1` check (though full-attention prefix/radix cache soak testing under KL0 still applies).
- **Verification check:** Confirm `flash_attn_window_arg(1024) == (1023, 0)`, run a `seq_len = 1025` trainer-vs-sampler comparison asserting `KL == 0.0`, and run an overlap-scheduler + prefix-cache stress test confirming zero bit mismatches across millions of tokens.

### Trade-Offs

- **Enable overlap scheduling + radix caching for throughput vs. simplify synchronization?** Overlap scheduling and prefix/radix caching deliver huge serving speedups, but introduce subtle concurrency races; pairing them with a KL0 soak gate captures the throughput win without accepting silent KV corruption or cross-request leaks.
- **Use different specialized attention kernels for train vs. serve vs. share one kernel?** Separate kernels optimize each workload's memory layout (prefill/decode vs. training backward), but double the risk of subtle API mismatches like `1024` vs. `1023` unless locked together by a KL0 differential test.

### Common Mistakes & Anti-Patterns

- Testing sliding-window attention only on short prompts (`L <= window_size`), which leaves off-by-one `window_size` bugs completely unexercised.
- Signing off on a concurrency/KV-cache race fix using small smoke tests instead of a multi-million-token KL0 soak test.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (concurrency): Confirms PRAG Ch. 6: shared mutable state (KV/radix caches) accessed across overlapping concurrent steps produces rare, non-deterministic corruption unless synchronization is explicitly designed and verified.
- **[updates] ai-engineering** (inference-optimization): Updates AIE Ch. 9 inference optimization practices with 2026 production evidence that prefix/radix caching, overlap scheduling, and attention kernels require bitwise parity testing to prevent silent correctness and cross-request leakage bugs.

---

## 4. Uncovering Silent Precision Truncation and Asymmetric Checkpoint Loading

- **Original heading:** ### Extra truncation & ### Incorrect checkpoints
- **URL:** https://software-engineering-brain.vercel.app/articles/thinking-machines-zero-train-inference-mismatch#catching-precision-and-checkpoint-bugs

> **Plain idea:** Even when concurrency and kernel arguments are spotless, tiny precision mismatches between trainer and sampler—such as truncating LM-head matmul outputs to BF16 before upcasting to FP32, or loading a small subset of FP32 parameters as BF16—slip straight past tolerance checks and only show up under KL0.

### Full Theory & Reasoning

Because trainers and inference samplers typically maintain separate codebases, custom kernels, and quantization/dtype pipelines, tiny numerical precision divergences easily creep in even when the mathematical formulas look identical on paper. Thinking Machines highlights two concrete precision bugs that their KL0 oracle exposed in production.

First, under `Extra truncation`, the team caught a subtle LM-head precision bug while training `Inkling`. On the trainer side, logits in the LM head were computed from two `BF16` inputs directly into an `FP32` output using PyTorch's native `out_dtype` argument in `torch.mm`, preserving full accumulation precision without intermediate truncation. On the sampling side, however, the kernel produced the `torch.mm` output in `BF16`—truncating precision—and only afterward cast it back up to `FP32`. Because the output tensor ended up in `FP32` on both sides, a naive dtype check on the final logits would look identical; KL0 caught the precision loss, and Thinking Machines upstreamed the fix to `SGLang`.

Second, under `Incorrect checkpoints`, the authors point out that checkpoint-loading logic for trainers and samplers is generally convoluted and maintained along two divergent code paths. In an internal checkpoint, a small subset of parameters was accidentally stored in `BF16` even though those parameters were meant to remain in `FP32` for the trainer. The sampler's separate checkpoint-loading logic happened to avoid this bug, creating an asymmetric weight precision gap between the two engines.

Crucially, this tiny precision discrepancy produced a non-zero KL under KL0 that immediately led engineers to the bad checkpoint subset—whereas Thinking Machines explicitly notes that their previous tolerance-based, non-KL0 validation path failed to detect the issue. Together, these two incidents prove why 'close enough in FP32/BF16' tolerances fail in real ML engineering: precision loss concentrated in high-leverage tensors (like LM-head logits or FP32-sensitive parameters such as norms/router weights) silently skews logprobs while remaining invisible below conventional floating-point tolerances.

### Principle & Rule

- **Verify Intermediate Accumulation Precision and End-to-End Weight Parity:** Treat final-tensor dtype checks and loose numerical tolerances as insufficient; verify both intermediate kernel accumulation (`out_dtype`) and per-tensor loaded checkpoint dtypes across trainer and sampler via bitwise KL0 parity. *(Truncating BF16 before upcasting to FP32 or loading a small parameter subset in BF16 instead of FP32 produces matching final tensor types and sub-tolerance errors while silently corrupting token logprobs.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Inkling LM-head bug (`Extra truncation`): trainer computed logits from 2 `BF16` inputs with `FP32` output using native `out_dtype` in `torch.mm`, preventing truncation loss; sampling side truncated `torch.mm` output to `BF16` and cast back up to `FP32`.
- Their fix for the LM-head truncation bug was upstreamed to `SGLang`.
- Checkpoint bug (`Incorrect checkpoints`): checkpoint loading logic for trainers and samplers is convoluted; an internal checkpoint stored a small subset of parameters in `BF16` that were meant to be `FP32` for the trainer, while the sampler's separate loader avoided the bug.
- Non-zero KL under KL0 revealed this tiny precision difference; their previous tolerance-based, non-KL0 path failed to detect the issue.

**What we infer for engineering:**
- Because the LM head projects directly to vocabulary-sized logits feeding `log_softmax`, even 7-bit BF16 mantissa truncation on large logits causes noticeable tail-probability shifts that distort importance-sampling ratios.
- Any stack with two separate checkpoint loaders (trainer vs. inference engine) should run an automated manifest comparison of `(parameter_name, loaded_dtype, sha256_of_raw_bytes)` on every checkpoint sync in addition to KL0 forward parity.

*The Python diagnostic below is an original creation demonstrating both the `torch.mm(..., out_dtype=torch.float32)` vs. BF16-truncation pitfall and a trainer-vs-sampler checkpoint dtype manifest diff.*

### Worked Example (Original Created Example): Catching LM-Head BF16 Truncation and Checkpoint Dtype Asymmetry

- **Scenario:** Your inference engine returns `FP32` logits and loads the same checkpoint path as your trainer, yet synchronous KL0 fires a small non-zero mismatch.
- **Implementation:** First diff loaded parameter dtypes and raw tensor digests between trainer and sampler; second audit LM-head projection kernels to ensure native `out_dtype=torch.float32` rather than `BF16` output followed by `.float()`.

```text
import torch

# 1) LM-Head Precision Contract (Trainer vs Sampler)
def lm_head_correct(hidden_bf16: torch.Tensor, weight_t_bf16: torch.Tensor) -> torch.Tensor:
    # Native FP32 output directly from BF16 matmul (no intermediate BF16 truncation)
    return torch.mm(hidden_bf16, weight_t_bf16, out_dtype=torch.float32)

def lm_head_buggy(hidden_bf16: torch.Tensor, weight_t_bf16: torch.Tensor) -> torch.Tensor:
    # BUG: truncates matmul output to BF16, then upcasts -> looks FP32, breaks KL0!
    return torch.mm(hidden_bf16, weight_t_bf16).to(torch.float32)

# 2) Checkpoint Loader Parity Audit
def audit_checkpoint_dtypes(trainer_state: dict, sampler_state: dict) -> list[str]:
    diffs = []
    for name in sorted(set(trainer_state) | set(sampler_state)):
        t_dt = trainer_state[name].dtype
        s_dt = sampler_state[name].dtype
        if t_dt != s_dt:
            diffs.append(f"{name}: trainer={t_dt} vs sampler={s_dt}")
    return diffs  # Must be [] before trusting any RL run
```

- **Outcome:** Pinpoints hidden BF16 truncation inside FP32-typed wrappers and immediately flags any subset of checkpoint weights loaded in mismatched precision between trainer and sampler.

### How to Apply Step by Step

1. Audit LM-head and precision-sensitive projections on both trainer and inference engines to verify native `out_dtype=torch.float32` accumulation without hidden BF16 output truncation.
2. Compare `(param_name, dtype, exact_bytes)` manifests between trainer and sampler after checkpoint save/load and after weight-sync transfers.
3. Never rely solely on `torch.allclose(..., atol=1e-3, rtol=1e-2)` for trainer-sampler parity tests when KL0 is supported—assert bitwise equality on logits/logprobs.
4. Upstream fixes discovered via internal KL0 audits (as Thinking Machines did to SGLang) so future engine upgrades do not reintroduce the same precision regression.

- **Where to use:** Mixed-precision LLM training/serving pipelines (BF16/FP8/FP32), custom LM-head or fused matmul kernels, and dual-loader checkpoint architectures.
- **When NOT to use:** Intentional post-training quantization experiments where the inference engine deliberately serves lower-precision quantized weights (e.g., FP8/INT4) relative to an FP16/BF16 trainer—though you should still run a full-precision KL0 check first to separate quantization error from loader bugs.
- **Verification check:** Run `audit_checkpoint_dtypes` returning zero mismatches, verify LM-head logits match bit-for-bit across trainer and sampler (`(t_logits.view(torch.int32) == s_logits.view(torch.int32)).all()`), and verify upstream tests guard the `out_dtype` path.

### Trade-Offs

- **Maintain separate trainer and sampler checkpoint loaders vs. unify behind one schema/loader?** Separate loaders accommodate distinct sharding topologies (FSDP/PP vs. TP), but multiply silent dtype and key-mapping bugs; if separation is unavoidable, enforce automated dtype-manifest diffs plus KL0 forward checks on every load.
- **Output FP32 directly via `out_dtype` vs. write BF16 logits to save memory bandwidth?** Writing BF16 logits halves LM-head output traffic at the cost of precision truncation right before softmax; if trainer uses FP32 output while sampler truncates to BF16, the hidden mismatch breaks KL0 and subtly biases RL updates.

### Common Mistakes & Anti-Patterns

- Trusting `torch.allclose` tolerance checks to validate trainer-sampler parity, which explicitly failed to catch the BF16-vs-FP32 checkpoint subset bug.
- Assuming two kernels have identical precision simply because their final returned tensors share the same `torch.float32` dtype.

### Knowledge Connections

- **[extends] legacy-code** (characterization-tests): Extends Feathers' Characterization Tests into mixed-precision ML infrastructure: bitwise KL0 acts as an exact behavioral lock catching tiny precision regressions across convoluted dual checkpoint loaders.
- **[confirms] ai-engineering** (evaluate-ai-systems): Confirms AIE Ch. 4: subtle infrastructure and precision discrepancies distort model outputs silently unless measured with high-resolution verification checks.

---

## 5. Legitimate Non-Zero KL Regimes, Architectural Limits, and Operational Trade-Offs

- **Original heading:** ## Non-zero KL cases & ## Conclusion
- **URL:** https://software-engineering-brain.vercel.app/articles/thinking-machines-zero-train-inference-mismatch#nonzero-kl-regimes-and-architectural-tradeoffs

> **Plain idea:** KL0 guarantees zero KL only when trainer and sampler run identical inputs on identical weights. Three real-world regimes still produce non-zero KL or disable KL0 by default—async RL policy lag, transient restarts/rolling updates, and architectures like MLA or SWA bounded replay where KL0 is not a free lunch—yet bitwise numerics still help in every one of them.

### Full Theory & Reasoning

Thinking Machines is careful to define the exact contract boundary of KL0: it guarantees bitwise-identical logprobs when the trainer and sampler run the exact same inputs with the exact same weights. Outside that synchronous identical-weight regime, engineers must understand three distinct cases where KL can legitimately be non-zero or where KL0 is not enabled by default.

First, in asynchronous RL, KL will naturally be non-zero due to policy lag because the trainer has advanced to a newer policy/weight version than the samplers used when generating rollouts. Crucially, the authors report that even in asynchronous RL, keeping bitwise-matched numerics between training and sampling performs as well as or better than default non-KL0 baselines—because you still eliminate engine-level numerical bias on top of policy staleness. For intentional off-policy drift where trainer and sampler cannot be identical, Tinker also offers `StableReinforce`, a method specifically designed to stabilize RL runs under trainer-sampler divergence.

Second, operational lifecycle events on a managed distributed platform can cause brief policy mismatches: specifically, system restarts and rolling updates on Tinker can temporarily produce mismatched policies. Thinking Machines flags this transparently as a current known limitation, noting that `KL = 0` is restored shortly afterwards once the restart or rollout settles.

Third, KL0 is not enabled by default on every model architecture because certain architectural mechanisms prevent doing KL0 efficiently—specifically citing `MLA` (Multi-Head Latent Attention) and `SWA bounded replay` (Sliding Window Attention bounded replay). In those architectures, KL0 is no longer a 'free lunch' in production throughput. Even so, Thinking Machines frequently still implements KL0 internally for correctness verification so engine bugs cannot hide during development. Closing the post, the authors frame the big-picture goal: RL already forces teams to make plenty of hard choices around data, rewards, and environments—KL0 on Tinker's most used models frees users from second-guessing the infrastructure and worrying about subtle numerics bugs, just as it simplified Thinking Machines' own post-training.

### Principle & Rule

- **Decouple Numerical Parity From Policy Staleness and Runtime Cost:** Preserve bitwise-matched numerics in async RL alongside off-policy stabilizers (`StableReinforce`), annotate transient restart/rolling-update windows explicitly, and run KL0 as an internal CI correctness gate when production architectures (`MLA`, `SWA bounded replay`) make runtime KL0 expensive. *(Confusing legitimate policy lag or operational restarts with engine bugs causes alert fatigue, while abandoning KL0 entirely on expensive architectures forfeits its bug-finding power during kernel and checkpoint development.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- KL0 guarantees bitwise-identical logprobs when trainer and sampler run the same inputs with the same weights, but three non-zero KL regimes exist.
- Async RL: KL is nonzero due to policy lag, yet bitwise matching of numerics performs as well or better than default non-KL0 baselines; Tinker handles intentional off-policy drift with `StableReinforce`.
- System restarts and rolling updates on Tinker: mismatched policies can temporarily occur (current known limitation), returning to KL = 0 shortly afterwards.
- Models without default KL0: architectural aspects prevent doing KL0 efficiently—specifically `MLA` and `SWA bounded replay`—so it is no longer a 'free lunch'; Thinking Machines often still implements KL0 internally for correctness purposes.
- Conclusion: RL involves plenty of hard choices (data, rewards, environments); KL0 frees Tinker users from second-guessing infrastructure and subtle numerics bugs, and made their own post-training easier.

**What we infer for engineering:**
- Separating 'production KL0 default-on' from 'CI-only KL0 verification mode' lets platform teams keep 100% bug-detection coverage on MLA and SWA bounded replay architectures without paying a permanent production GPU tax.
- Annotating rollout telemetry with `restart_or_rolling_update_epoch` metadata prevents automated KL0 parity monitors from paging on-call engineers during planned rolling updates while still guaranteeing immediate recovery checks right afterward.

*The operational mode router configuration below is an original creation codifying Tinker's three non-zero KL regimes and CI-only fallback for MLA/SWA bounded replay.*

### Worked Example (Original Created Example): KL0 Operational Policy Matrix Across Sync, Async, Rolling Updates, and MLA/SWA Models

- **Scenario:** Your post-training platform serves standard dense/MoE models alongside MLA and SWA bounded replay models, runs both synchronous and asynchronous RL jobs, and performs rolling infrastructure updates.
- **Implementation:** Classify every model and job into an explicit KL0 policy profile so alerts fire strictly on real bugs while preserving throughput on non-free-lunch architectures.

```text
kl0_policy_profiles:
  standard_sync_rl:        # e.g. Inkling, Qwen3.8/3.6/4, GLM 5.3, Kimi 3.1, Nemotron
    prod_kl0_default: true
    kl_invariant: "exact_zero_unless_rolling_update"
    rolling_update_grace_steps: 2  # Must return to KL == 0 immediately after

  async_rl_with_policy_lag:
    prod_kl0_numerics: true        # Matches/beats non-KL0 baseline even with lag
    off_policy_stabilizer: "StableReinforce"
    ci_sync_shadow_kl0_gate: true  # Verifies zero numeric drift on equal weights

  non_free_lunch_arch:     # e.g. MLA, SWA bounded replay
    prod_kl0_default: false        # Avoid runtime throughput tax
    internal_ci_kl0_oracle: true   # Still run KL0 internally on kernel/checkpoint PRs
```

- **Outcome:** Prevents false alarms during async policy lag or rolling updates, preserves production GPU throughput on MLA/SWA bounded replay, and retains full bitwise bug detection across every architecture in CI.

### How to Apply Step by Step

1. Keep bitwise-matched KL0 numerics turned on during asynchronous RL runs and pair them with an off-policy stabilizer such as `StableReinforce` to handle legitimate policy lag.
2. Instrument system restarts and rolling updates with explicit step tags so temporary policy-mismatch spikes are separated from persistent bugs and automatically verified to return to `KL = 0`.
3. Benchmark KL0 throughput overhead per model architecture; enable KL0 by default wherever overhead is negligible and opt out of default runtime KL0 only for high-overhead designs like `MLA` or `SWA bounded replay`.
4. Maintain an internal KL0 correctness suite even for non-default architectures so scheduler, kernel, and checkpoint bugs are still caught before release.

- **Where to use:** Multi-model RL platforms supporting both synchronous and asynchronous training, rolling deployments, and heterogeneous attention architectures (GQA, MoE, MLA, SWA).
- **When NOT to use:** Never use 'we run async RL' or 'we use MLA' as an excuse to drop KL0 correctness testing altogether—at minimum run a synchronous KL0 oracle in pre-release CI.
- **Verification check:** Verify that async runs with KL0 numerics match or beat non-KL0 baselines, that rolling updates return to `KL = 0` within the bounded grace window, and that MLA/SWA models pass an internal synchronous KL0 CI gate.

### Trade-Offs

- **Production KL0 always-on vs. CI-only KL0 for MLA and SWA bounded replay?** When an architecture prevents efficient batch-invariant execution, running KL0 only in internal correctness pipelines preserves production GPU throughput while still catching deterministic kernel, cache, and checkpoint bugs—at the cost of not detecting rare live-traffic races during customer runs.
- **Tolerate brief restart/rolling-update KL spikes vs. drain all rollouts synchronously?** Allowing transient policy mismatches during rolling updates preserves cluster availability and utilization, provided the platform documents the limitation transparently and asserts rapid return to `KL = 0`.

### Common Mistakes & Anti-Patterns

- Turning off bitwise-matched numerics in async RL simply because policy lag already makes KL non-zero.
- Leaving MLA or SWA bounded replay stacks with zero internal KL0 testing just because KL0 is disabled by default in production.

### Knowledge Connections

- **[confirms] philosophy-design** (designing-for-performance): Confirms APOSD Ch. 20: measure actual performance cost before assuming a clean invariant is expensive—KL0 has negligible overhead on most models and is selectively deferred to CI only where MLA/SWA bounded replay proves costly.
- **[updates] philosophy-design** (define-errors-out-of-existence): Refines APOSD Ch. 10 for ML numerics: eliminating avoidable non-determinism defines away the ambiguous 'noise vs. bug' class of failures, leaving only genuine off-policy drift or real bugs.

---

## Diagrams & Visual Models

### Figure 1 (Interactive Galton Pegboard) — Galton Pegboard Analogy: Bitwise Trajectory Parity vs. Hidden Sampler Bug

- **What it shows:** Compares sampler and trainer trajectories as balls dropping through pegs (each path = a string of bits) under 'Without KL0' vs. 'With KL0', with and without a small deterministic sampler bug at the fourth peg on the fifth row (sending sampler right and trainer left).
- **How to read:** Compare the bottom histogram bars left vs. right: red mismatch markers (`!`) beneath bins show where trainer counts differ from sampler counts. On the left (Without KL0), noisy scatter produces red markers across almost every bin, hiding the faulty peg; on the right (With KL0), bug-free paths match 100% (`KL = 0`), so the faulty peg creates an isolated, unmistakable spike.
- **Key insight:** A deterministic single-point bug (4th peg, 5th row) disappears inside floating-point scatter without KL0, but immediately shatters exact bit-for-bit path identity when KL0 is enabled.

```text
        WITHOUT KL0 (Noisy Scatter)                  WITH KL0 (Bitwise Identical)
       ============================                 ==============================
                 ( ball )                                     ( ball )
                o  o  o  o                                   o  o  o  o
               o  o  o  o  o                                o  o  o  o  o
  Row 5 -->  o  o  o [BUG] o  o   (4th peg: S->R, T->L)   o  o  o [BUG] o  o
             / \  / \  / \  / \                           |      /  \      |
  Bins:   [S!=T] [S!=T] [S!=T] [S!=T]                   [S=T]  [T>S] [S>T]  [S=T]
  Red:      !      !      !      !                        .      !     !      .
  Result: Noise hides faulty peg (KL > 0 always)        No bug: 100% identical, KL=0
          Cannot tell bug from batch jitter             Bug: exact isolated mismatch!
```

### Figure 2 & 3 (DeepMath LoRA KL Chart + Step-Change Reference) — Synchronous RL KL Baselines (DeepMath LoRA) and Exact-Reference Bug Detection

- **What it shows:** Top: empirical per-step KL over 100 synchronous RL steps (Tinker LoRA rank 32, DeepMath, 256 rollouts/step) comparing KL0 off (`Qwen3.6-35B-A3B` mean `0.00112`; `Qwen3.8-27B` mean `0.00019`) against KL0 on (`0` at every step). Bottom: the same small sampler-trainer bug injected at a marked step, obscured by noise without KL0 vs. jumping cleanly off zero with KL0.
- **How to read:** Trace horizontally across training steps 0 to 100: without KL0, both models oscillate above zero (5.9x higher on MoE 35B-A3B than dense 27B), swallowing a small step-change bug at the dashed marker; with KL0, the curve stays flat on the x-axis until the exact step where a bug introduces non-zero divergence.
- **Key insight:** Flattening synchronous KL from 0.00019–0.00112 down to exact 0 turns subtle infrastructure regressions into unmistakable step-change alarms on the exact step they occur.

```text
1) SYNCHRONOUS RL KL (Tinker LoRA rank 32, DeepMath, 100 steps, 256 rollouts/step)
KL
0.0015 |  ~^~v~~^~~v~^~~v~~^~v~~^~   Qwen3.6-35B-A3B (KL0 off, mean 0.00112)
0.0005 |  ._.-._.-._.-._.-._.-._.-   Qwen3.8-27B     (KL0 off, mean 0.00019)
0.0000 |__________________________   BOTH MODELS     (KL0 on:  0 EVERY STEP)
       0                        100 (steps)

2) THE SAME SMALL BUG: NOISY BASELINE vs. EXACT ZERO REFERENCE
Without KL0:  ~^~v~~^~|~~^~v~^~~v~   <-- Bug starts at '|', invisible in jitter
With KL0:     ________|^^^^^^^^^^^   <-- Exact 0 before '|', instant alarm at '|'
                      ^ bug injected
```

## Train-Inference Parity Regimes: Signal Quality, Bug Visibility, and Operational Cost

| Regime | Expected KL Signal | Hidden-Bug Detection Power | Throughput / Cost Profile | Best Operational Use |
| --- | --- | --- | --- | --- |
| Non-KL0 (Tolerance-Based) | Noisy > 0 (e.g., 0.00019–0.00112 sync mean) | Low — misses rare KV races, SWA 1024 vs 1023, BF16 LM-head truncation, BF16/FP32 checkpoint subsets | Baseline throughput; relies on importance sampling & clipping | Legacy baseline only; unsafe as sole correctness gate |
| KL0 Synchronous RL (Default on Tinker) | Exact 0 at every step (bitwise identical logprobs) | Maximum — turns 1-in-millions scheduler races and 1-bit precision/API bugs into instant alarms | Negligible throughput impact; $0 extra on Inkling/Kimi/GLM/Qwen/Nemotron | Default production RL & continuous full-stack correctness oracle |
| KL0 Numerics + Async RL (Policy Lag) | Non-zero due solely to policy staleness (weight lag) | High when paired with sync KL0 canary; eliminates numeric bias on top of policy lag | Full async throughput; matches/beats non-KL0 baselines (+ StableReinforce for drift) | High-throughput async RL where intentional off-policy lag is required |
| Internal CI-Only KL0 (MLA / SWA Bounded Replay) | Exact 0 in internal CI; prod KL0 off by default | High pre-release (catches kernel, cache, checkpoint bugs); no live-run zero baseline | Avoids production runtime overhead where KL0 is not a free lunch | Architectures where batch-invariant runtime execution carries real throughput cost |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] ai-engineering#finetuning** (2026-12-14): Demonstrates in Dec 2026 that bitwise-identical trainer-sampler RL (`KL0`) can ship by default at negligible throughput overhead across 5 major LLM families (Inkling, Kimi 3.1, GLM 5.3, Qwen3.5–4, Nemotron 3–3.5), shifting KL monitoring from noisy reward-stability tuning into an exact full-stack correctness invariant while pairing with `StableReinforce` under async policy lag.
- **[UPDATES] ai-engineering#inference-optimization** (2026-12-14): Updates inference optimization trade-offs with production bug evidence: aggressive serving optimizations (overlap scheduling, Mamba/prefix radix KV caches, specialized FlashAttention sliding-window kernels passing `1024` instead of `1023`, and BF16-truncated LM-head matmuls) introduce rare corruption, cross-request leaks, and biased logprob shifts unless verified against a KL0 oracle—while noting `MLA` and `SWA bounded replay` still impose runtime efficiency trade-offs.
- **[CONFIRMS] pragmatic-programmer#pragmatic-paranoia** (2026-12-14): Confirms Pragmatic Paranoia ('Crash Early' and assertive contracts) in modern GPU/ML infrastructure: replacing tolerance-based numerical checks (which missed an internal BF16-vs-FP32 checkpoint bug) with an exact `KL = 0` invariant exposes silent faults across PyTorch, SGLang, vLLM, Triton, CuteDSL, and NVIDIA drivers.
- **[UPDATES] philosophy-design#define-errors-out-of-existence** (2026-12-14): Applies Ousterhout's principle to numerical ML systems: removing batch-order floating-point non-associativity eliminates the entire ambiguous 'benign noise vs. compounding bug' failure state on synchronous runs, leaving only clean zero baselines or unmistakable bug signals.
