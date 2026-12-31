---
name: sashiko-agentic-code-review-pipeline
description: "Use when designing, debugging, or upgrading an automated LLM code-review system for a large codebase where single-pass bots miss subtle bugs or spam false alarms. Implements Sashiko's 5-stage verification pipeline: surrounding context + split domain guides, adaptive planner, single-focus parallel specialists emitting both concerns and ruled-out lists, self-dismissal triage, and isolated per-bug deep verifiers enforcing symmetrical all-call-sites proof."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Sashiko: Lessons from building an agentic code review system for Linux (Roman Gushchin & Eric Brewer (AI & Infrastructure) · Google Cloud, 2026-11-18)"
  source_sections: "Sec. 1: Why Code Review Is the True Bottleneck—and Three Unique Properties of LLM Reviewers; Sec. 2: Sashiko's Five-Stage Verification Pipeline, Self-Dismissal Triage, and Open Prompt Architecture"
  domain: "ai-native-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/sashiko-agentic-code-review-pipeline"
  raw_url: "https://software-engineering-brain.vercel.app/skills/sashiko-agentic-code-review-pipeline/SKILL.md"
---

# Multi-Stage Agentic Code Review & Symmetrical Proof Pipeline

> Source: **Sashiko: Lessons from building an agentic code review system for Linux (Roman Gushchin & Eric Brewer (AI & Infrastructure) · Google Cloud, 2026-11-18)** — Sec. 1: Why Code Review Is the True Bottleneck—and Three Unique Properties of LLM Reviewers; Sec. 2: Sashiko's Five-Stage Verification Pipeline, Self-Dismissal Triage, and Open Prompt Architecture.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Decouple single-focus candidate bug discovery from per-bug symmetrical verification, and require every specialist pass to record what it ruled out so triage can rescue shaky self-dismissals.

## Workflow checklist

Progress:
- [ ] Step 1: Gather surrounding context before review: modified functions, struct/type definitions, direct callers, and split subsystem guides (auto-generated per-branch code notes + subjective maintainer notes).
- [ ] Step 2: Use an adaptive planner to choose only applicable single-focus specialist passes (e.g., commit intent, implementation match, control flow, resource lifetimes, locking, security, hardware) and allocate complexity-scaled reasoning budgets.
- [ ] Step 3: Isolate commit-log prose from invariant-checking passes so framing bias or malicious commit text cannot suppress locking, lifetime, or security checks.
- [ ] Step 4: Give each specialist read-only git navigation tools and require two mandatory outputs: `concerns` (believed real) AND `dismissed_concerns` (investigated and ruled out, with code evidence).
- [ ] Step 5: Run a lead verifier triage pass over both lists to pass proven bugs, drop locally proven dismissals, and escalate contested issues plus shaky self-dismissals (unproven assumptions about unseen callers or locks).
- [ ] Step 6: Spawn one isolated deep-verification agent per escalated question under the symmetrical rule: neither a bug claim nor a dismissal is accepted without concrete code proof across all call sites.
- [ ] Step 7: Format final findings as grounded human-maintainer questions and expose prompts, tool traces, and ruled-out items transparently for audit.

## Structural blueprint

```text
Patch + Git Tree + Split Guides (Auto-Gen Code Notes + Subjective Maintainer Notes)
  └─> [1] Context Loader & Adaptive Planner (select specialists + reasoning budgets)
        └─> [2] Parallel Single-Focus Specialists (<=7, git tools)
              ├── concerns[]           (suspected bugs + code refs)
              └── dismissed_concerns[] (ruled-out hypotheses + code refs)
                    └─> [3] Lead Verifier Triage (flags disagreements + shaky self-dismissals)
                          └─> [4] Isolated Per-Bug Deep Verifiers (1 agent/case)
                                Rule: Symmetrical proof across ALL call sites (accept OR dismiss)
                                  └─> [5] Maintainer-Tone Report + Public Audit Trace
```

## Gotchas & LLM anti-patterns

- Combining locking, security, lifetimes, and style into one generalist prompt—the LLM spots one obvious issue and silently stops hunting deeper defects.
- Verifying only positive bug alerts while ignoring specialists' ruled-out lists—token-saving LLMs regularly talk themselves out of real bugs with unproven caller/lock assumptions.
- Packing all contested cases into one shared verification prompt, reintroducing multi-task crowding right when maximum rigor is needed.
- Feeding unverified commit-log assertions ('caller always holds lock X') as trusted context into invariant specialists.
- Maintaining one monolithic hand-written subsystem prompt instead of separating per-branch auto-generated code notes from subjective maintainer rules.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run a synthetic test patch containing both an obvious bug and a non-local locking bug plus a misleading commit message; confirm specialist isolation catches both, a seeded shaky self-dismissal is escalated to Stage 4 and promoted with call-site proof, and zero unsupported warnings reach the final report.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Exploit LLM statelessness where humans fail: run this exact pipeline across dozens of LTS or release backport branches on the same patch to catch the 1–2 branches whose surrounding invariants quietly diverged.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/google-sashiko-agentic-code-review#review-bottleneck-and-llm-properties
- Interactive section: https://software-engineering-brain.vercel.app/articles/google-sashiko-agentic-code-review#sashiko-five-stage-verification-pipeline
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/google-sashiko-agentic-code-review.md
- Original primary source: https://cloud.google.com/blog/products/application-development/lessons-from-building-sashiko-an-agentic-code-review-system
