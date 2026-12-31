---
name: agent-harness-regression-governance
description: "Use when changing an AI coding-agent harness—system prompts, default reasoning effort, model-specific tuning, or UX verbosity controls—or investigating fuzzy 'model degradation' reports. Enforces layer isolation (API vs. harness), model-gating rules in CLAUDE.md, broad per-model line-by-line prompt ablations, high-intelligence defaults, public-build dogfooding, soak periods, and gradual rollouts."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "An update on recent Claude Code quality reports (Anthropic Engineering · Anthropic, 2026-04-23)"
  source_sections: "Sec. 1: How Three Staggered Harness Regressions Looked Like Model Degradation; Sec. 2: Test-Time-Compute Tradeoffs and the Iron Law of Default Stickiness; Sec. 4: How a 25/100-Word Verbosity Cap Cost 3% Coding Quality Across Models; Sec. 5: Release Governance for AI Agent Harnesses: Public-Build Dogfooding, Soak Periods, and Transparent Feedback Loops"
  domain: "ai-native-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/agent-harness-regression-governance"
  raw_url: "https://software-engineering-brain.vercel.app/skills/agent-harness-regression-governance/SKILL.md"
---

# Agent Harness Release & Prompt-Ablation Governance

> Source: **An update on recent Claude Code quality reports (Anthropic Engineering · Anthropic, 2026-04-23)** — Sec. 1: How Three Staggered Harness Regressions Looked Like Model Degradation; Sec. 2: Test-Time-Compute Tradeoffs and the Iron Law of Default Stickiness; Sec. 4: How a 25/100-Word Verbosity Cap Cost 3% Coding Quality Across Models; Sec. 5: Release Governance for AI Agent Harnesses: Public-Build Dogfooding, Soak Periods, and Transparent Feedback Loops.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Treat every system prompt edit, effort default, and harness flag as production-critical code: model-gate it, ablate it across every served model, dogfood the exact public build, and soak-rollout any intelligence tradeoff.

## Workflow checklist

Progress:
- [ ] Step 1: Tag every agent session with `{client_version, model_id, effective_effort, prompt_sha, active_experiments}` so quality complaints can be sliced immediately against raw API baselines.
- [ ] Step 2: Calibrate default reasoning effort at the high-intelligence knee of each model's Score-vs-Tokens curve (e.g., `xhigh`/`high`) and fix tail-latency UX via live progress indicators instead of downgrading defaults.
- [ ] Step 3: Codify and lint a `CLAUDE.md` model-gating rule: any workaround for a specific model's quirk (such as verbosity) MUST be scoped to that exact `model_id` allowlist.
- [ ] Step 4: Run a broad per-model evaluation suite plus leave-one-out line ablations on every system prompt PR, preferring UI presentation controls over hard word-count caps between tool calls.
- [ ] Step 5: Require a substantial share of internal engineers to dogfood the exact public binary/flag set (zero hidden server-side or UI-masking experiments).
- [ ] Step 6: Gate any intelligence-tradeoff change behind a canary soak period, gradual rollout, structured `/feedback` trace capture, and a public engineering decision log.

## Structural blueprint

```text
Harness Change PR (Prompt / Default Effort / Model Tuning)
  ├── [Gate 1] CLAUDE.md + Linter : model-specific rules scoped to explicit `targetModels`
  ├── [Gate 2] Prompt Audit Tool  : atomic rule diff + leave-one-out line ablation
  ├── [Gate 3] Broad Per-Model CI : evaluate ALL served models (fail on >0.5% drop)
  ├── [Gate 4] Public Dogfooding  : internal ring runs exact public build & flags
  └── [Gate 5] Staged Soak        : 5% -> 25% -> 100% + `/feedback` cohort telemetry + public changelog
```

## Gotchas & LLM anti-patterns

- Assuming a startup banner or inline effort toggle offsets a lowered default—most users stay on the default and blame model quality.
- Shipping a new model's verbosity workaround globally in the shared prompt without model-gating, silently regressing older models.
- Trusting a narrow smoke eval or weeks of experimental-build internal dogfooding when prompt interactions or stale-session bugs live outside that slice.
- Bundling multiple prompt edits and overlapping harness rollouts in the same week, destroying root-cause attribution when quality dips.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Verify that a synthetic cross-model prompt edit (like a `≤25 words` cap) is blocked automatically by both the model-gating linter and per-model ablation CI, and confirm public-ring dogfooders run identical flags to external users.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Put model-gating and prompt-ablation rules directly into `CLAUDE.md` (or `AGENTS.md`) as well as CI—when coding agents edit your own harness repo, repo-level rules stop them from leaking single-model tweaks globally.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-claude-code-quality-postmortem#overlapping-harness-degradation
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-claude-code-quality-postmortem#effort-default-stickiness
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-claude-code-quality-postmortem#verbosity-prompt-ablation-regression
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-claude-code-quality-postmortem#harness-release-governance
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/anthropic-claude-code-quality-postmortem.md
- Original primary source: https://www.anthropic.com/research/april-23-postmortem
