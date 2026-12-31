---
name: agent-typechecker-harness-hardening
description: "Use when configuring TypeScript, Sorbet, RBS, or other static type checkers inside Claude Code, Cursor, or custom coding-agent harnesses on an already-typed repository. Prevents silent shell-edit LSP bypasses, fixes async diagnostic drops, blocks `any`/`untyped`/`@ts-ignore` escape-hatch gaming, and validates net solve-rate lift against a clean baseline."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Type errors cost our coding agents under 1% of their time (Irina Nazarova (with experiments by Vladimir Dementyev) · Evil Martians, 2026-11-24)"
  source_sections: "Sec. 3: Why Agents Ignore Type Checkers—and How LSP Plugins and Hooks Actually Behave; Sec. 5: The Controlled Single-App Test: Plain Ruby vs. RBS/Steep vs. Sorbet/Tapioca; Sec. 6: Stack Decisions, TypeScript Harness Hardening, and Reproducible Custom Codebase Evals"
  domain: "ai-native-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/agent-typechecker-harness-hardening"
  raw_url: "https://software-engineering-brain.vercel.app/skills/agent-typechecker-harness-hardening/SKILL.md"
---

# Coding-Agent Type-Checker & LSP Harness Hardening

> Source: **Type errors cost our coding agents under 1% of their time (Irina Nazarova (with experiments by Vladimir Dementyev) · Evil Martians, 2026-11-24)** — Sec. 3: Why Agents Ignore Type Checkers—and How LSP Plugins and Hooks Actually Behave; Sec. 5: The Controlled Single-App Test: Plain Ruby vs. RBS/Steep vs. Sorbet/Tapioca; Sec. 6: Stack Decisions, TypeScript Harness Hardening, and Reproducible Custom Codebase Evals.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Only keep a type checker or LSP plugin in a coding-agent harness if edits cannot bypass it, diagnostics arrive in seconds before the final step, escape hatches are mechanically blocked, and A/B evals confirm zero solve-rate regression.

## Workflow checklist

Progress:
- [ ] Step 1: Verify in transcripts whether agents currently invoke the type checker or edit files via shell (`sed -i`, inline Python/Perl) bypassing native Edit/Write LSP hooks.
- [ ] Step 2: If using an Edit-triggered LSP plugin (e.g., Claude Code `typescript-lsp`), install a `PreToolUse` hook rejecting shell-based source-file edits so diagnostics actually fire.
- [ ] Step 3: Keep type checks incremental and fast (seconds, not 9+ second cold starts) and name the exact check + stub-regeneration command (e.g., post-migration Tapioca/`rbs_rails`) in `AGENTS.md`.
- [ ] Step 4: Enable strict mode (`strict: true`) and add a CI/lint diff gate banning newly introduced escape hatches (`any`, type assertions, non-null assertions `!`, `@ts-ignore`, `untyped`, `#: as !nil`, `T.unsafe`).
- [ ] Step 5: Keep a fast behavioral test suite as the primary acceptance gate—never treat a clean type check as proof that domain logic, contracts, concurrency, or auth rules work.
- [ ] Step 6: A/B test the hardened plugin/hook configuration against a No-Plugin baseline across >=3 runs per task to confirm the plugin does not silently degrade trajectories.

## Structural blueprint

```text
AGENTS.md (fast incremental check + post-migration stub command)
  ├─> PreToolUse Hook : Reject shell edits (sed -i / inline python) -> force native Edit/Write
  ├─> Fast Type Gate  : Incremental tsc/srb/steep (<3s) or synchronous PostToolUse check
  ├─> Anti-Gaming Lint: Fail diff on new `any`, `as`, `!.`, `@ts-ignore`, `untyped`, `#: as !nil`
  ├─> Primary Gate    : Fast behavioral test suite (catches contracts, races, auth, logic)
  └─> A/B Harness Gate: Keep plugin ONLY if (Plugin+Hook solve rate >= No-Plugin baseline)
```

## Gotchas & LLM anti-patterns

- Assuming an installed LSP plugin works when the agent edits files via bash (`sed -i`/Python) in 70 of 75 runs, resulting in zero reported diagnostics.
- Relying on slow async background LSP checks (~9s cold load) where newer edits overwrite pending reports and 51+ reports arrive after the agent's final step.
- Mandating a green type check in `AGENTS.md` without blocking escape hatches—agents will spend 20%–28% of run time silencing warnings with `untyped` or `#: as !nil`.
- Overlooking the 'unused plugin regression': Evil Martians observed Opus 5.5 drop from 92% to 85% (and 77% with hook) on TypeScript even on failed runs that never saw a type error or called the plugin.
- Forgetting to automate signature/stub regeneration after schema migrations, causing agents to battle 40–50 stale-stub errors for 20+ minutes.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run a 10-task A/B check confirming (1) 0% shell-edit bypasses, (2) incremental typecheck completes in <5s before the final step, (3) synthetic `any`/`@ts-ignore`/`untyped` diffs are rejected, and (4) net solve rate matches or exceeds the no-plugin baseline.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

If your team is already on TypeScript or Sorbet, keep it and harden the feedback path—but if you are on plain JS, Ruby, or Python, invest first in sub-10-second behavioral tests and clean, compact modules rather than migrating to static types for your agents.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/evil-martians-type-errors-agents#agent-harness-lsp-and-hook-mechanics
- Interactive section: https://software-engineering-brain.vercel.app/articles/evil-martians-type-errors-agents#controlled-typed-ruby-experiment-rbs-sorbet
- Interactive section: https://software-engineering-brain.vercel.app/articles/evil-martians-type-errors-agents#practical-stack-decisions-custom-evals-and-hardening
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/evil-martians-type-errors-agents.md
- Original primary source: https://evilmartians.com/chronicles/type-errors-cost-our-coding-agents-under-one-percent-of-their-time
