---
name: rl-verifier-and-sampling-parity-audit
description: "Use before launching RL training on a new accelerator backend (TPU/GPU), new model family (e.g., Qwen 2.5), new loss normalization, or new math/code verifier. Catches silent sampling bugs (`top_k=-1` clamped to greedy, unseeded per-request generators), silent PyTorch fallbacks, weight-sync projection/vocab mismatches, per-example loss distortion, uninvoked code validators, drifting prompt formatters, and high-variance small-benchmark Pass@k evaluation."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Async RL from Scratch on TPUs (Ahmed Ahmed, Kevin Li, Christopher Chou, Russell Power, Romain Yon, David Hall, Percy Liang · Marin, 2026-05-21)"
  source_sections: "Sec. 3: Debugging Silent Divergence: The TPU `top_k=-1` Bug and Loss Normalization; Sec. 5: Porting New Model Families (Qwen 2.5) and Hardening Verifiers (AIME25 & HumanEval+); Sec. 6: Five Systems Lessons & Next Frontier: KL, Karmarkar-Karp Batching & Eval Hygiene"
  domain: "performance-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/rl-verifier-and-sampling-parity-audit"
  raw_url: "https://software-engineering-brain.vercel.app/skills/rl-verifier-and-sampling-parity-audit/SKILL.md"
---

# RL Verifier, Model-Porting & Cross-Platform Sampling Parity Audit

> Source: **Async RL from Scratch on TPUs (Ahmed Ahmed, Kevin Li, Christopher Chou, Russell Power, Romain Yon, David Hall, Percy Liang · Marin, 2026-05-21)** — Sec. 3: Debugging Silent Divergence: The TPU `top_k=-1` Bug and Loss Normalization; Sec. 5: Porting New Model Families (Qwen 2.5) and Hardening Verifiers (AIME25 & HumanEval+); Sec. 6: Five Systems Lessons & Next Frontier: KL, Karmarkar-Karp Batching & Eval Hygiene.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Prove behavioral parity on target hardware with executable sampling, shape/vocab, adversarial-verifier, and unbiased combinatorial Pass@k gates before spending RL compute.

## Workflow checklist

Progress:
- [ ] Step 1: Run a cross-platform `temp=0.0` vs. `temp=1.0` with `top_k=-1` sampling parity test on target hardware to confirm stochastic diversity and rule out silent greedy clamps (like `tpu-inference #1386`).
- [ ] Step 2: Verify sampling determinism explicitly (per-request vs. engine-level seeds) so unseeded rollout generators do not silently introduce unexplained run-to-run variance.
- [ ] Step 3: On every new model family, assert native accelerator registration (zero silent PyTorch fallback), exact weight-sync tensor shapes (`q_proj` reshapes), and padded vocabulary alignment (e.g., Qwen's 152,064 tokens).
- [ ] Step 4: Unit-test RL loss normalization with mismatched response lengths (e.g., 20 vs. 200 tokens) to confirm global token normalization rather than per-example short-response bias.
- [ ] Step 5: Gate every execution/code verifier with a 3-case adversarial check: golden reference returns 1.0, syntactically valid wrong stub returns 0.0, and empty output returns 0.0.
- [ ] Step 6: Lock and hash the exact prompt formatter across all compared runs, and use an unbiased combinatorial Pass@k estimator over a larger pool (e.g., K=32) on small benchmarks like 30-problem AIME25.

## Structural blueprint

```text
PRE-FLIGHT RL PARITY & VERIFIER AUDIT
  [1] Sampling Parity     : temp=0 vs temp=1 (top_k=-1) on TPU vs GPU + seed determinism test
  [2] Model Adapter Check : native kernel registered (no PyTorch fallback) + q_proj/vocab sync test
  [3] Loss Math Invariant : short (20 tok) vs long (200 tok) equal per-token gradient check
  [4] Adversarial Verifier: golden -> 1.0 | wrong valid stub -> 0.0 | empty -> 0.0
  [5] Eval Hygiene        : prompt_formatter_sha pinned + combinatorial Pass@k (K=32 for <=50 tasks)
```

## Gotchas & LLM anti-patterns

- Testing only `temp=0.0` parity between GPU and TPU—greedy decoding passes even when `top_k=-1` is silently clamped to `1` and completely breaks stochastic sampling.
- Trusting a sudden spike to ~100% reward on a new code benchmark instead of verifying that the test runner actually invokes the validation function.
- Comparing RL runs across slightly different MATH-500 prompt formatters, which shifts accuracy independently of model quality.
- Subsampling k trials from a small pool (e.g., 16) on 30-problem AIME25 instead of computing the exact combinatorial Pass@k estimator over all trials.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Execute all five pre-flight audit gates in CI on target accelerator hardware and confirm: temperature shifts accuracy as expected, native kernels run with zero fallback, loss weights tokens uniformly, wrong/empty code stubs score 0.0, and combinatorial Pass@k matches reference math.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When an AI coding agent ports a new model architecture or writes a benchmark verifier, never accept a green happy-path test alone—require the agent to prove negative-case rejection (wrong stub -> 0.0) and non-greedy sampling diversity on the actual target accelerator.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/marin-async-rl-from-scratch-tpus#silent-inference-and-loss-bugs
- Interactive section: https://software-engineering-brain.vercel.app/articles/marin-async-rl-from-scratch-tpus#model-porting-and-hard-benchmark-verifiers
- Interactive section: https://software-engineering-brain.vercel.app/articles/marin-async-rl-from-scratch-tpus#rl-systems-lessons-and-next-frontier
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/marin-async-rl-from-scratch-tpus.md
- Original primary source: https://marin.community/blog/2026/05/21/async-rl-from-scratch/
