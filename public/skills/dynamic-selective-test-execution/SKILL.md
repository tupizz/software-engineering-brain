---
name: dynamic-selective-test-execution
description: "Use when designing, scaling, or debugging selective test execution (test impact analysis) for a large dynamic-language or polyglot monorepo (Ruby, Python, JS/TS) whose CI compute and latency are growing rapidly under high commit rates or AI-assisted development. Covers OS-level `LD_PRELOAD` `open` syscall interception with child propagation, append-only hot-path logging, hierarchical scope stacks, roaring-bitmap inverted indexes, post-codegen `hashdeep` inventories, mandatory/prior-failure/linter guardrails, and MongoDB + Monotonic Revision ID reproducible baselines."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Selective Test Execution at Stripe: Fast CI for a 50M-line Ruby monorepo (Aditya Anchuri (Tech Lead, Ruby Infra Platform) · Stripe, 2026-04-09)"
  source_sections: "Sec. 1: 50M-Line CI Scale and Dynamic File-Access Interception via LD_PRELOAD; Sec. 2: Hot-Path Syscall Performance, Hierarchical Scopes, and Non-Open Edge Cases; Sec. 3: Distributed Log Aggregation and 3-Billion-Point Roaring Bitmap Selection Index; Sec. 4: Content Hashing with hashdeep and Pragmatic Safety/Ergonomics Guardrails; Sec. 5: MongoDB + Monotonic Revision IDs for Single-Query, Reproducible STE Baselines"
  domain: "ai-native-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/dynamic-selective-test-execution"
  raw_url: "https://software-engineering-brain.vercel.app/skills/dynamic-selective-test-execution/SKILL.md"
---

# Dynamic Selective Test Execution (STE) Pipeline Design

> Source: **Selective Test Execution at Stripe: Fast CI for a 50M-line Ruby monorepo (Aditya Anchuri (Tech Lead, Ruby Infra Platform) · Stripe, 2026-04-09)** — Sec. 1: 50M-Line CI Scale and Dynamic File-Access Interception via LD_PRELOAD; Sec. 2: Hot-Path Syscall Performance, Hierarchical Scopes, and Non-Open Edge Cases; Sec. 3: Distributed Log Aggregation and 3-Billion-Point Roaring Bitmap Selection Index; Sec. 4: Content Hashing with hashdeep and Pragmatic Safety/Ergonomics Guardrails; Sec. 5: MongoDB + Monotonic Revision IDs for Single-Query, Reproducible STE Baselines.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Observe OS-level `open` syscalls with minimal append-only logging and hierarchical scopes, invert dependencies into roaring bitmaps indexed by post-codegen content hashes, enforce explicit safety guardrails, and select reproducible baselines via single-query Monotonic Revision IDs.

## Workflow checklist

Progress:
- [ ] Step 1: Intercept `open` (and variant) syscalls via an `LD_PRELOAD` shared library that exposes a scope-setting API to the test runner and propagates `LD_PRELOAD` into all forked/spawned child processes.
- [ ] Step 2: Keep the intercepted `open` hot path strictly append-only to a per-process temp log file; offload all deduplication, indexing, and inversion to post-test worker tooling and the build scheduler.
- [ ] Step 3: Model attribution with a hierarchical scope stack starting at root scope `r` and pushing `//r/file-<test_path>` on fork so preloaded shared primitives honestly trigger all dependent tests.
- [ ] Step 4: Build a post-codegen workspace file inventory using parallel content hashing (`hashdeep` or equivalent) covering both git-tracked and generated files, and invert `opened file -> scopes` into a roaring-bitmap selection index uploaded to object storage (e.g., S3).
- [ ] Step 5: Apply all three safety & ergonomics guardrails at build time: (1) always rerun previously failing tests on the branch, (2) always run mandatory directory-globbing / file-discovery tests, and (3) feed changed-file lists directly to linters (RuboCop, YAML lint, ESLint) for selective linting.
- [ ] Step 6: Persist completed baseline metadata in a database (e.g., MongoDB) keyed by strictly increasing Monotonic Revision IDs (`MRI(ancestor) < MRI(child)`), pick the latest completed `STE base` in one fast query, and expose `--ste-base=<id>` for deterministic replay.

## Structural blueprint

```text
Test Execution (Baseline Build)
  └─> Wrapper sets LD_PRELOAD=libfile_access_interceptor.so (propagated to children)
        ├─> Scope stack: //r (preloaded global primitives) -> //r/file-<test_file>
        ├─> Hot path open(): append (scope, path) to /tmp/ste/<pid>.log ONLY
        └─> Workers stream indexed logs -> Build Scheduler -> Invert to Roaring Bitmaps -> S3
              + Post-codegen hashdeep inventory (git + generated files) -> S3
              + Mark COMPLETED with Monotonic Revision ID (MRI) in MongoDB

New Build Selection
  ├─> 1. Run pre-test codegen + hashdeep workspace inventory
  ├─> 2. Single MongoDB query (mri <= base_mri, status=COMPLETED) -> pin STE base
  ├─> 3. Diff inventories -> map changed paths to file_ids -> Roaring Bitmap OR union
  └─> 4. Union guardrails: + prior failing tests + mandatory glob tests + selective linters
```

## Gotchas & LLM anti-patterns

- Relying on static AST/import graphs in dynamic languages (Ruby, Python, JS), silently missing metaprogramming, env-driven branches, YAML/JSON configs, and fixtures.
- Forgetting to propagate `LD_PRELOAD` across `fork`/`exec` child processes, making helper binaries and shell scripts invisible dependency blind spots.
- Doing locking, deduplication, or path normalization inside the intercepted `open` syscall hot path and erasing CI savings through CPU overhead.
- Using `git diff` alone instead of post-codegen content hashing (`hashdeep`), silently skipping tests broken by regenerated artifacts.
- Omitting directory-globbing tests from a mandatory list or dropping previously failing tests on subsequent commits, causing silent regressions and false green builds.
- Publishing a baseline record in MongoDB before the S3 index/inventory upload finishes, or omitting the chosen `STE base` ID from logs so selection bugs cannot be reproduced.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run a shadow-mode audit comparing STE selections against full-suite builds across >=1 week of commits: verify ~0 escaped regressions, confirm mean/median test selection percentages and <10% compute target, validate all four edge cases (subprocess read, generated file change, new globbed file, prior failing test), and verify `--ste-base=<id>` reproduces selection deterministically.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI coding agents dramatically increase commit and PR volume (as Stripe already sees past 50,000 weekly builds) and routinely iterate in rapid fix-and-retry loops: pairing fast sub-1%-median STE with strict prior-failure persistence keeps agent feedback loops under a few minutes without letting agents accidentally merge red code on a false green selective run.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/stripe-selective-test-execution#ste-scale-and-dynamic-file-interception
- Interactive section: https://software-engineering-brain.vercel.app/articles/stripe-selective-test-execution#syscall-hot-path-scopes-and-edge-cases
- Interactive section: https://software-engineering-brain.vercel.app/articles/stripe-selective-test-execution#roaring-bitmap-index-and-distributed-pipeline
- Interactive section: https://software-engineering-brain.vercel.app/articles/stripe-selective-test-execution#hashdeep-change-detection-and-guardrails
- Interactive section: https://software-engineering-brain.vercel.app/articles/stripe-selective-test-execution#monotonic-revision-ids-and-reproducible-baselines
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/stripe-selective-test-execution.md
- Original primary source: https://stripe.dev/blog/selective-test-execution-at-stripe-fast-ci-for-a-50m-line-ruby-monorepo
