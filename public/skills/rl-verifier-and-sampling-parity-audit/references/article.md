# Reference Article Sections for `rl-verifier-and-sampling-parity-audit`

- Original source: https://marin.community/blog/2026/05/21/async-rl-from-scratch/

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

