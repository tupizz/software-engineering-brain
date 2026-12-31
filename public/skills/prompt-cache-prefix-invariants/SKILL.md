---
name: prompt-cache-prefix-invariants
description: "Use when implementing or auditing LLM context pruning, extended-thinking retention, idle-session compaction, or prompt-caching headers across an agent client and API. Prevents sticky one-shot flags from mutating historical prefixes every turn—eliminating both multi-turn reasoning amnesia and continuous cache-miss quota drain—via fake-clock post-idle tests, mid-tool-use interrupt tests, and multi-repo code review."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "An update on recent Claude Code quality reports (Anthropic Engineering · Anthropic, 2026-04-23)"
  source_sections: "Sec. 3: The Sticky Idle-Session Thinking Bug: Reasoning Amnesia, Cache-Miss Drain, and Cross-Repo Blind Spots; Sec. 5: Release Governance for AI Agent Harnesses: Public-Build Dogfooding, Soak Periods, and Transparent Feedback Loops"
  domain: "ai-native-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/prompt-cache-prefix-invariants"
  raw_url: "https://software-engineering-brain.vercel.app/skills/prompt-cache-prefix-invariants/SKILL.md"
---

# Prompt-Cache Prefix Immutability & Stateful Context-Pruning Verification

> Source: **An update on recent Claude Code quality reports (Anthropic Engineering · Anthropic, 2026-04-23)** — Sec. 3: The Sticky Idle-Session Thinking Bug: Reasoning Amnesia, Cache-Miss Drain, and Cross-Repo Blind Spots; Sec. 5: Release Governance for AI Agent Harnesses: Public-Build Dogfooding, Soak Periods, and Transparent Feedback Loops.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Enforce edge-triggered reset semantics and append-only prefix immutability for every context-pruning or caching optimization, verified across at least 3 post-idle turns and mid-tool-use interruptions.

## Workflow checklist

Progress:
- [ ] Step 1: Implement idle-resume pruning flags (e.g., `clear_thinking` with `keep:1`) as atomic one-shot transitions cleared immediately upon dispatch, never persistent session booleans.
- [ ] Step 2: Write fake-clock multi-turn tests that cross the idle eviction threshold (>60m) and then assert behavior across Turn N (resume), Turn N+1, and Turn N+2.
- [ ] Step 3: Include an explicit mid-tool-use user follow-up test confirming that interrupting an active tool turn never drops the current turn's reasoning block.
- [ ] Step 4: Assert byte-identical prompt-prefix stability (`isExactPrefix(turnN, turnN+1)`) on every post-resume active turn so cache-hit economics cannot silently regress.
- [ ] Step 5: Monitor production prompt-cache hit rate segmented by `turn_index_after_idle_resume >= 2` to alert immediately on sticky-prune quota drain.
- [ ] Step 6: Attach all interacting repositories (client harness, SDK, and API contract/server) to automated AI Code Review whenever a PR touches context headers or thinking retention.

## Structural blueprint

```text
Turn 2..3 (active) -> [idle > 1h: cache evicted]
  -> Turn 4 (resume): emit prune header ONCE (`keep:1`), atomically clear pending flag
  -> Turn 5 (incl. mid-tool-use follow-up): NO prune header; keep Turn 4+5 thinking -> CACHE HIT
  -> Turn 6 (active): NO prune header; prompt(T5) is strict prefix of prompt(T6) -> CACHE HIT
Telemetry Alert: alert if cache_read_ratio(resumed_turn >= 2) drops below baseline.
```

## Gotchas & LLM anti-patterns

- Checking only Turn 4 (the resume turn itself) in tests—Turn 4 looks identical in both intended and buggy flows; the sticky bug only appears on Turn 5+.
- Forgetting mid-tool-use follow-up messages, which spawn a fresh turn under a broken flag and erase even the in-progress turn's reasoning.
- Treating 'faster usage-limit drain' as a separate billing complaint instead of correlating it with prefix-mutating prompt-cache misses.
- Running AI or human code review on only the client repository when the bug emerges from the interaction between client state, API headers, and extended thinking.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run the 6-turn fake-clock test (with >60m idle jump and mid-tool-use follow-up) and confirm Turn 4 emits the prune header once, Turns 5–6 emit zero prune headers, all post-resume thinking blocks survive, and prefix-match assertions pass 100%.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When reviewing cross-seam agent PRs with frontier models (like Opus 4.7), explicitly mount both the harness repo and the API/protocol repo in the review workspace—Anthropic's own postmortem proved full multi-repo context was what enabled automated detection.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-claude-code-quality-postmortem#sticky-idle-thinking-cache-bug
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-claude-code-quality-postmortem#harness-release-governance
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/anthropic-claude-code-quality-postmortem.md
- Original primary source: https://www.anthropic.com/research/april-23-postmortem
