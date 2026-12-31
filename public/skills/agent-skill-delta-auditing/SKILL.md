---
name: agent-skill-delta-auditing
description: "Use when authoring, trimming, or evaluating third-party or internal Agent Skills (`SKILL.md`) for coding agents. Converts bulky human-tutorial skills (>20k tokens) into concise behavior-nudging deltas, audits invocation rates, prompt-cache token overhead, and exposure-gradient illusions against a Default no-skill baseline."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "How well do agents use test/verification techniques? (Dan Luu · Dan Luu, 2026)"
  source_sections: "Sec. 1: 30-Condition Benchmark Design, Pre-Registered Predictions, and Why Default Beats Almost Everything; Sec. 5: Agent Skills Under the Microscope: Cost Explosions, Exposure Mirages, and Behavior-Nudging Deltas"
  domain: "ai-native-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/agent-skill-delta-auditing"
  raw_url: "https://software-engineering-brain.vercel.app/skills/agent-skill-delta-auditing/SKILL.md"
---

# Agent Skill Delta Authoring & Empirical ROI Auditing

> Source: **How well do agents use test/verification techniques? (Dan Luu · Dan Luu, 2026)** — Sec. 1: 30-Condition Benchmark Design, Pre-Registered Predictions, and Why Default Beats Almost Everything; Sec. 5: Agent Skills Under the Microscope: Cost Explosions, Exposure Mirages, and Behavior-Nudging Deltas.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Treat every Agent Skill as an empirical hypothesis against a Default no-skill baseline: author concise behavior-nudging deltas (<2k tokens) for concrete failure modes, never ship unchecked agent-generated tutorials, and audit both cost overhead and exposure gradients.

## Workflow checklist

Progress:
- [ ] Step 1: Measure total loaded token footprint of the skill PLUS all linked reference documents (flag anything >2k–3k tokens, since 20k+ token skills inflate cost +26%–41% even at 99.85% cache hit).
- [ ] Step 2: Strip tutorial explanations of concepts the frontier model already knows, keeping only crisp behavioral deltas that counter specific observed default failure modes.
- [ ] Step 3: Remove interactive blockers (such as 'ask human approval before adding a dependency') from skills intended for autonomous or single-turn runs.
- [ ] Step 4: Benchmark the skill against an unprompted Default baseline across >=30 trials per effort tier using an independent hidden evaluation suite—never rely on 2–3 vibe runs or GitHub star counts.
- [ ] Step 5: Segment pass rates by actual skill exposure (`never_read` vs. `late_read` vs. `early_read`) and inspect traces manually to catch 'good luck charm' illusions where unread runs carry the average.
- [ ] Step 6: Re-benchmark critical skills after every major model release or effort-tier shift (e.g., GPT-5.5 -> GPT-5.6), and prefer reusable skills for concrete APIs/workflows over generic universal testing checklists.

## Structural blueprint

```text
Candidate SKILL.md
  ├── [1] Footprint Audit : SKILL.md + linked refs < 2k tokens? No human-approval deadlocks?
  ├── [2] Style Rewrite   : Replace 'How X works' tutorial -> 'Counter default Y with Z' delta
  ├── [3] A/B Eval        : Candidate vs. Default (no skill) x [medium, xhigh] x N>=30
  ├── [4] Exposure Slice  : Compare score(early_read) vs. score(late_read) vs. score(never_read)
  └── [5] Gate Decision   : Keep ONLY if influenced runs beat Default at acceptable $/pass
```

## Gotchas & LLM anti-patterns

- Trusting popular community skills by star count (ECC had 250k GitHub stars yet lowered correctness whenever agents actually read and followed it early).
- Assuming 99.85% prompt cache hit rates eliminate the cost of 20k-token skills (Hegel Skill still added +900k/+1.8M raw tokens and +26%–41% total spend).
- Having an LLM auto-write your `SKILL.md` without human curation or benchmarking—producing verbose tutorial boilerplate that hurts agent performance (David MacIver's warning).
- Failing to audit the evaluation harness itself or letting another LLM summarize eval results without human trace inspection.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run a controlled A/B against Default confirming that runs which actually opened and applied the trimmed skill outperform both Default and the original bloated skill on hidden-test pass rate and cost per passing run.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When a skill's top-line score looks 'okay' despite awkward instructions, immediately stratify by read timing: if the runs that *ignored* the skill scored 100% while early readers scored lower, delete the skill.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/dan-luu-agentic-testing#experiment-setup-and-overall-findings
- Interactive section: https://software-engineering-brain.vercel.app/articles/dan-luu-agentic-testing#agent-skills-economics-and-design
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/dan-luu-agentic-testing.md
- Original primary source: https://danluu.com/agentic-testing/
