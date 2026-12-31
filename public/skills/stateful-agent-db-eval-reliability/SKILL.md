---
name: stateful-agent-db-eval-reliability
description: "Use when evaluating, selecting models for, or hardening AI agents that modify databases or external business records (tickets, refunds, bookings, claims, ledgers). Replaces trajectory/LLM-judge proxies with isolated per-trial state sandboxes, terminal DB + side-effect assertions, unsmoothed k/k repeat dependability metrics, cost-per-dependable-task Pareto filtering, operational error sidecars, and tool-handling / pre-commit production guards."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "The Agent Said It Was Done. The Database Disagreed. (Tuhin Kundu (Microsoft), with Tommy Guy, Sergio Paniego (Hugging Face), Zhuochun Li, Ali Keramati, and Youngmin Ko · Microsoft & Hugging Face, 2026-10-03)"
  source_sections: "Sec. 1: Why Clean Tool Calls and Confident Replies Hide Broken Database State; Sec. 2: Pass@1, Pass@20, and Observed 20/20: Why Capability Breadth Decouples from Dependability; Sec. 3: The Economics of Dependability: Pareto Cost Frontier vs. Cost per Dependable Task; Sec. 4: Failure Signatures: Why 79.9% of Agent Failures Are Tool Handling, Not Reasoning; Sec. 5: ThinkingBox Architecture: Isolated MCP Sessions, Side-Effect Extraction, and Trust Boundaries; Sec. 6: Reproducible Evaluation via OpenEnv: Setup, Readiness Traps, Error Sidecars, and Pinning"
  domain: "applied-ai-evals"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/stateful-agent-db-eval-reliability"
  raw_url: "https://software-engineering-brain.vercel.app/skills/stateful-agent-db-eval-reliability/SKILL.md"
---

# Stateful Agent Terminal-State Evaluation & Dependability Engineering

> Source: **The Agent Said It Was Done. The Database Disagreed. (Tuhin Kundu (Microsoft), with Tommy Guy, Sergio Paniego (Hugging Face), Zhuochun Li, Ali Keramati, and Youngmin Ko · Microsoft & Hugging Face, 2026-10-03)** — Sec. 1: Why Clean Tool Calls and Confident Replies Hide Broken Database State; Sec. 2: Pass@1, Pass@20, and Observed 20/20: Why Capability Breadth Decouples from Dependability; Sec. 3: The Economics of Dependability: Pareto Cost Frontier vs. Cost per Dependable Task; Sec. 4: Failure Signatures: Why 79.9% of Agent Failures Are Tool Handling, Not Reasoning; Sec. 5: ThinkingBox Architecture: Isolated MCP Sessions, Side-Effect Extraction, and Trust Boundaries; Sec. 6: Reproducible Evaluation via OpenEnv: Setup, Readiness Traps, Error Sidecars, and Pinning.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Grade stateful agents exclusively on deterministically reset terminal database state and side effects across repeated trials (`observed k/k`), price models by cost per dependable task, and fix tool-handling and pre-commit state guards before blaming model reasoning.

## Workflow checklist

Progress:
- [ ] Step 1: Provision an isolated, deterministically reset backend/MCP session for every single trial (zero shared DB rows or cached tool state across repeats) and keep golden assertions, grading internals, and credentials strictly on the evaluator side.
- [ ] Step 2: Replace trajectory/tool-call pass checks with conjunctive executable assertions (`V = ∏ c_i`) verifying required field values, presence of required side effects, and strict absence of unintended extra mutations; reserve narrow binary LLM rubrics solely for verbal disclosures with no database representation.
- [ ] Step 3: Run `k` independent clean repeats per task (e.g., `k=10` or `k=20`) segmented by business domain, reporting `pass@1`, `pass@k` (discovery), and literal unsmoothed `observed k/k` (dependability) with explicit metric definitions.
- [ ] Step 4: Compute both `cost per successful attempt` and `cost per dependable task` (`k-run cost ÷ observed k/k tasks`) from logged campaign tokens using undiscounted non-quantized single-endpoint list rates, and prune strictly dominated models.
- [ ] Step 5: Classify failed traces deterministically (tool usage vs. wrong state updates vs. incomplete resolution vs. no state-changing action) to verify whether ~80% of failures are tool-recovery issues before tuning prompts.
- [ ] Step 6: Harden production runtimes with minimal workflow-scoped tool surfaces, typed retryable-vs-fatal tool error payloads, deterministic pre-commit terminal-state checks, and human approval gates on hard-to-reverse writes.
- [ ] Step 7: Isolate operational/infra failures into an `errors.jsonl` sidecar (rerunning or conservatively counting unresolved errors as failed trials), run explicit preflight checks for dependencies invisible to `/ready`, and pin framework commit, dataset tag, and bundle hash.

## Structural blueprint

```text
PREFLIGHT (Pinned commit + dataset tag + bundle hash)
  └─> Verify ALL deps (Search/Typesense + MCP Proxy + API /ready + Live Model Probe)
        │
        ▼
EVAL CAMPAIGN (N domain tasks × k isolated clean-reset MCP sessions)
  ├─> Agent sees ONLY policy, dialogue, scoped MCP tool schemas [Trust Boundary]
  ├─> Operational/infra failures -> errors.jsonl sidecar (never silently dropped)
  └─> Evaluator extracts final DB state (s_T) + side effects (e) -> V = prod c_i(s_T, e, rho)
        │
        ▼
DECISION & HARDENING
  ├─> Report per domain: pass@1 | pass@k | literal observed k/k | $/dependable task
  ├─> Prune Pareto-dominated models; classify failure signatures (tool vs state vs resolution)
  └─> Production guards: narrow tool surface -> typed retryable errors -> pre-commit state check -> human gate on irreversible writes
```

## Gotchas & LLM anti-patterns

- Trusting clean agent exits or HTTP 200 tool calls—67.24% of failed stateful trials exit cleanly without final tool errors while corrupting fields or leaving extra side effects.
- Picking a production model from `pass@20` or cheapest single-attempt cost—high-breadth models (Kimi-K3: 93.89% pass@20 vs. 13.41% 20/20) and cheapest single-hit models (GPT-5.6 Sol: $0.127/hit vs. $9.76/dependable task) invert rankings under 20/20 dependability.
- Assuming a newer model version with higher `pass@1` improves dependability (Opus 5.5 beat Opus 5 on `pass@1` yet passed the exact same 241 tasks on 20/20).
- Sharing mutable staging state across repeat trials or relying on `/ready` alone when external search indexes (Typesense) or LLM endpoints are not live-probed.
- Silently filtering operational timeouts out of `results.jsonl` instead of isolating them in `errors.jsonl` and resolving or counting them explicitly.
- Benchmark contamination: reusing evaluation benchmark tasks directly inside RL training loops instead of keeping training on separate non-benchmark scenarios.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Inject a synthetic clean-exit defect (valid tool calls + 'resolved' reply + wrong DB status + extra row) and verify the evaluator rejects it; confirm zero state leakage across two sequential trials; confirm `errors.jsonl` captures simulated API failures separately; and verify the selected model is non-dominated on the `observed k/k` cost frontier.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Before spending weeks swapping prompts or waiting for a stronger model, inspect five clean-exit production runs directly in the database and measure `observed 20/20` on your top domain workflow—you will almost always find a higher-ROI win in scoped tool surfaces, typed tool-error recovery, and pre-commit state assertions.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/microsoft-hf-agent-database-disagreed#state-over-trajectories
- Interactive section: https://software-engineering-brain.vercel.app/articles/microsoft-hf-agent-database-disagreed#reliability-vs-breadth-metrics
- Interactive section: https://software-engineering-brain.vercel.app/articles/microsoft-hf-agent-database-disagreed#economics-of-dependability
- Interactive section: https://software-engineering-brain.vercel.app/articles/microsoft-hf-agent-database-disagreed#failure-signatures-and-production-defenses
- Interactive section: https://software-engineering-brain.vercel.app/articles/microsoft-hf-agent-database-disagreed#thinkingbox-sandbox-architecture
- Interactive section: https://software-engineering-brain.vercel.app/articles/microsoft-hf-agent-database-disagreed#openenv-reproducible-evaluation-pipeline
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/microsoft-hf-agent-database-disagreed.md
- Original primary source: https://huggingface.co/blog/microsoft/thinkingbox
