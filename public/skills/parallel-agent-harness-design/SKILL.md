---
name: parallel-agent-harness-design
description: "Use when building or fixing an autonomous long-running coding-agent loop or multi-agent coding team. Produces a container-isolated loop, git-backed task locking (`current_tasks/`), LLM-ergonomic test output (terse stdout, grepable single-line `ERROR` logs, per-agent deterministic `--fast` subsampling), persistent orientation docs, specialized maintenance roles, and CI regression gates."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Building a C compiler with a team of parallel Claudes (Nicholas Carlini (Safeguards team) · Anthropic, 2026-02-05)"
  source_sections: "Sec. 1: From Interactive Pair-Programming to Containerized Autonomous Loops; Sec. 2: Decentralized Multi-Agent Coordination via Bare Git and Task Locks; Sec. 3: High-Quality Verifiers, Regression CI, and LLM-Ergonomic Harnesses"
  domain: "ai-native-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/parallel-agent-harness-design"
  raw_url: "https://software-engineering-brain.vercel.app/skills/parallel-agent-harness-design/SKILL.md"
---

# Parallel Autonomous Coding-Agent Harness Design

> Source: **Building a C compiler with a team of parallel Claudes (Nicholas Carlini (Safeguards team) · Anthropic, 2026-02-05)** — Sec. 1: From Interactive Pair-Programming to Containerized Autonomous Loops; Sec. 2: Decentralized Multi-Agent Coordination via Bare Git and Task Locks; Sec. 3: High-Quality Verifiers, Regression CI, and LLM-Ergonomic Harnesses.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Engineer the sandbox, git lock protocol, and LLM-ergonomic verifier harness before scaling agent count or writing complex orchestrator prompts.

## Workflow checklist

Progress:
- [ ] Step 1: Run every unattended agent inside an ephemeral container (`--network=none` when offline, CPU/memory/time caps) with the loop supervisor outside the container.
- [ ] Step 2: Coordinate workers via a shared bare git `/upstream` repo and `current_tasks/<task>.txt` lock files (with worker ID + expiry timestamp) before adding any central orchestrator.
- [ ] Step 3: Wrap test runners for LLM ergonomics: cap stdout to <=10 summary lines with pre-computed stats, route verbose traces to logfiles, and format every failure as `ERROR <target> | <single-line reason>` for `grep`.
- [ ] Step 4: Add a default `--fast` flag sampling 1%–10% of tests deterministically per `AGENT_ID` (and randomly across workers) to defeat LLM time blindness while preserving local regression detection.
- [ ] Step 5: Enforce a full-suite CI regression gate (including non-functional size/latency budgets) and dedicate parallel agent roles to code deduplication, performance, structural refactoring, and documentation.
- [ ] Step 6: Require persistent `README.md` and `PROGRESS.md` updates (including dead-end notes when stuck) so every fresh zero-context container orients in seconds.

## Structural blueprint

```text
Host Supervisor (budget + timeout caps)
  └─> Ephemeral Docker Workers [1..N] (--network=none)
        ├── Clone /upstream -> /workspace (fresh context)
        ├── Read README.md + PROGRESS.md -> claim current_tasks/<id>.txt
        ├── Edit + run LLM-ergonomic verifier (--fast 1%-10% seeded by AGENT_ID)
        │     ├── Stdout: <=4 summary lines (no context pollution)
        │     └── Logfile: single-line `ERROR <unit> | <reason>` (grep-ready)
        ├── Pull + resolve merge conflicts + pass full CI regression gate
        └── Push + release lock + exit (next clean container spawns)
Roles: 70% Feature/Bugfix | 30% Dedup + Perf + Design Critique + Docs
```

## Gotchas & LLM anti-patterns

- Running `--dangerously-skip-permissions` on the host machine or putting the while-loop inside the agent's own PID namespace (an agent can literally `pkill -9 bash` itself).
- Dumping thousands of lines of human-formatted test logs to stdout, silently burning context window and degrading reasoning quality.
- Using unseeded random `--fast` subsampling, which breaks repeatability and leaves agents unable to verify whether an edit caused a regression.
- Skipping CI regression gates until late in the project, allowing new features to repeatedly break already-working subsystems.
- Leaving 100% of agents on feature writing without a deduplication/refactoring role, causing runaway code duplication.
- Treating a 99% functional pass rate as production sign-off without auditing non-functional budgets, hidden fallbacks, and security.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run a 2-worker contention test confirming atomic lock exclusion on `current_tasks/`, verify `--fast` emits <=10 stdout lines with deterministic per-agent subsets, confirm a synthetic regression is rejected by CI, and confirm killing the inner shell does not stop the outer supervisor.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

In Carlini's 2,000-session run, input tokens outnumbered output tokens ~14:1 (2B vs. 140M). Every kilobyte shaved off test stdout and every orientation shortcut in `PROGRESS.md` directly slashes cost and raises autonomous accuracy.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-parallel-c-compiler#autonomous-container-loop
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-parallel-c-compiler#decentralized-git-parallelism
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-parallel-c-compiler#verifier-and-llm-ergonomics
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/anthropic-parallel-c-compiler.md
- Original primary source: https://www.anthropic.com/research/building-c-compiler
