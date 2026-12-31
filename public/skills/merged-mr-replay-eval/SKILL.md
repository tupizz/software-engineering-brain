---
name: merged-mr-replay-eval
description: "Use when evaluating whether a codebase knowledge base, agent skill, prompt change, or model stack actually improves coding-agent planning on a real repository. Sets up a leak-proof 50-MR Git backtesting harness with pre-merge worktrees, request scrubbing, blind diff-grounded 8-point grading (with open-decision cap), repeat averaging, and a CI ship-or-wait gate for material knowledge updates."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Replaying merged changes: how we test whether a knowledge base makes coding agents better (Sayam Bohra, Haotian Mi, Victor Huang · Grab, 2026-11-23)"
  source_sections: "Sec. 2: Git History as an Exam: The Six-Step Merged-MR Replay Loop; Sec. 3: Keeping the Exam Honest: Leakage Controls, MR Selection, and the 8-Point Rubric; Sec. 5: Treating Knowledge Like Code: Regression Gates, Graph vs. Chunked Search, and Replay Beyond Code"
  domain: "ai-native-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/merged-mr-replay-eval"
  raw_url: "https://software-engineering-brain.vercel.app/skills/merged-mr-replay-eval/SKILL.md"
---

# Merged-MR Replay Evaluation & Knowledge Update CI Gate

> Source: **Replaying merged changes: how we test whether a knowledge base makes coding agents better (Sayam Bohra, Haotian Mi, Victor Huang · Grab, 2026-11-23)** — Sec. 2: Git History as an Exam: The Six-Step Merged-MR Replay Loop; Sec. 3: Keeping the Exam Honest: Leakage Controls, MR Selection, and the 8-Point Rubric; Sec. 5: Treating Knowledge Like Code: Regression Gates, Graph vs. Chunked Search, and Replay Beyond Code.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Evaluate agent context changes by replaying at least 50 post-snapshot non-trivial merged MRs on isolated pre-merge worktrees, grading paired plans blindly against the shipped diff, and gating material knowledge updates on score parity.

## Workflow checklist

Progress:
- [ ] Step 1: Select ~50 recent service MRs merged strictly AFTER the knowledge base's recorded snapshot commit; exclude reverts, dependency bumps, test-only PRs, file moves, mostly-external MRs, and single-file edits under ~15 lines.
- [ ] Step 2: Scrub each MR request to keep only need and expected outcome—strip file paths, links, code, symbol names, and 'Implementation'/'Changes made' sections, using a separate LLM rewriter when stripping leaves nothing usable.
- [ ] Step 3: Create an isolated Git worktree at `mr.parent_commit`, forbid MR/history lookups, store the merged diff answer key strictly outside the worktree, and run Variant A (baseline) vs. Variant B (1-line prompt delta) under identical time budgets.
- [ ] Step 4: Grade each plan blindly (never show the paired variant) against the merged diff on the 5-dimension 8-point rubric (Code 0–2, Intent 0–2, Risks 0–2, Verification 0–1, Uncertainty honesty 0–1), enforcing diff citations, award-only scoring, and the `<=1` cap on Dims 1–2 whenever a plan punts a core decision to a human.
- [ ] Step 5: Average multiple repeat runs per MR and variant before pairing, report timeouts/missing plans separately (never as `0`), inspect `largest_movers()` manually, and wire material KB changes (new source, format, auto-learned rules) to a ship-or-wait replay gate.

## Structural blueprint

```text
50 Post-Snapshot Non-Trivial MRs
  ├── Scrub(title, desc) -> Need + Outcome ONLY (LLM rewrite fallback)
  ├── Rewind -> Isolated Git worktree @ mr.parent_commit (mr.diff external)
  ├── Plan Twice (1-line prompt delta, identical timeout, N repeats)
  │     ├── Variant A: Code only (or current KB)
  │     └── Variant B: Code + KB skill (or candidate KB)
  ├── Blind Grader (1 plan + mr.diff -> 8 pts across 5 dims, award-only)
  │     └── Hard Cap: Core decision punted to human => Dim1 <= 1 & Dim2 <= 1
  └── Paired Report (paired_means, better/tied/worse, largest_movers, timeouts separate)
        └── Material KB CI Gate: Score holds -> Ship | Score drops -> Wait + send regressed MRs
```

## Gotchas & LLM anti-patterns

- Replaying MRs that merged before the KB snapshot commit, silently leaking the solution through the KB itself.
- Leaving file paths, function names, or 'How/Implementation' bullet points inside MR descriptions so both variants tie artificially.
- Showing both plans simultaneously to the LLM grader, introducing curve-grading bias and destroying comparability across stacks.
- Omitting the open-decision cap, allowing polite, hedged 'ask the reviewer to confirm' plans to score high on fluency.
- Scoring timeouts or missing plans as zero, which turns API rate limits into fake context regressions.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Audit 10 scrubbed asks for zero leaked paths/mechanisms, confirm a synthetic 'punt to reviewer' plan caps at `<=1` on Dims 1–2, verify timeouts stay separate from paired means, and confirm a deliberately degraded KB triggers `HOLD_UPDATE` with exact regressed MR IDs.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Always pair plan-level replay (fast 50-MR iteration for context/KB engineering) with periodic execution-based code replays on high-stakes milestones—because a 7.2/8 plan can still suffer implementation or runtime bugs when translated into code.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/grab-replaying-merged-changes-kb#merged-mr-replay-loop
- Interactive section: https://software-engineering-brain.vercel.app/articles/grab-replaying-merged-changes-kb#anti-leakage-fairness-and-rubric
- Interactive section: https://software-engineering-brain.vercel.app/articles/grab-replaying-merged-changes-kb#knowledge-ci-gate-and-generalization
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/grab-replaying-merged-changes-kb.md
- Original primary source: https://engineering.grab.com/replaying-merged-changes-knowledge-base-coding-agents-better
