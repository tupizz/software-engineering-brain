---
name: ai-skill-preserving-workflow
description: "Use when learning an unfamiliar library, language, or subsystem with AI assistance, or when designing AI-assisted onboarding and PR review norms for junior engineers. Routes tasks between Execute Mode (familiar domains) and Learn Mode (unfamiliar domains), enforces high-mastery AI interaction patterns (Conceptual Inquiry, Hybrid Code-Explanation, Generation-then-Comprehension), stops iterative AI debugging traps, and verifies debugging, code-reading, and conceptual oversight without AI."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "How AI assistance impacts the formation of coding skills (Judy Hanwen Shen & Alex Tamkin (Societal Impacts team) · Anthropic, 2026-01-29)"
  source_sections: "Sec. 1: RCT Study Design, Four-Stage Protocol, and Oversight-Weighted Evaluation; Sec. 2: The 17-Point Mastery Penalty, Non-Significant Speedup, and Query Overhead; Sec. 3: Six Modes of AI Usage: Separating Cognitive Offloading (<40%) from Comprehension Workflows (>=65%); Sec. 4: The Oversight Paradox, Reconciling 80% Productivity Gains, Study Limits, and the Agentic Horizon"
  domain: "engineering-practice"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/ai-skill-preserving-workflow"
  raw_url: "https://software-engineering-brain.vercel.app/skills/ai-skill-preserving-workflow/SKILL.md"
---

# Skill-Preserving AI Coding & Onboarding Protocol

> Source: **How AI assistance impacts the formation of coding skills (Judy Hanwen Shen & Alex Tamkin (Societal Impacts team) · Anthropic, 2026-01-29)** — Sec. 1: RCT Study Design, Four-Stage Protocol, and Oversight-Weighted Evaluation; Sec. 2: The 17-Point Mastery Penalty, Non-Significant Speedup, and Query Overhead; Sec. 3: Six Modes of AI Usage: Separating Cognitive Offloading (<40%) from Comprehension Workflows (>=65%); Sec. 4: The Oversight Paradox, Reconciling 80% Productivity Gains, Study Limits, and the Agentic Horizon.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Before invoking AI on an unfamiliar library or onboarding ticket, classify the task as Learn Mode (not Execute Mode), default to Conceptual Inquiry or comprehension-checked generation, and protect hands-on debugging struggle.

## Workflow checklist

Progress:
- [ ] Step 1: Classify the task first: if the engineer already holds verified debugging mastery in this stack/subsystem, allow full Execute Mode acceleration; if unfamiliar or onboarding, enforce Learn Mode.
- [ ] Step 2: In Learn Mode, enable dedicated learning/study interfaces when available (e.g., Claude Code Learning and Explanatory mode or ChatGPT Study Mode) and default to Conceptual Inquiry prompts (ask about mental models and library invariants, write code yourself).
- [ ] Step 3: When code generation is used in Learn Mode (Hybrid Code-Explanation or Generation-then-Comprehension), require an explicit follow-up comprehension check covering control flow, library invariants, and failure edge cases before moving to the next subtask.
- [ ] Step 4: Protect productive error exposure: apply a 5–10 minute independent diagnostic pass on conceptual errors before consulting AI, and hard-stop any Iterative AI Debugging loop after two failed AI patch attempts.
- [ ] Step 5: Guard against Progressive AI Reliance on multi-part tasks: verify that later subtasks (Task 2+) maintain the same comprehension rigor as Task 1 even under sprint time pressure.
- [ ] Step 6: Validate readiness with a short AI-free oversight checkpoint weighted heavily toward debugging, code reading, and conceptual principles (not syntax recall) before granting unassisted ownership.

## Structural blueprint

```text
TASK INTAKE -> Has engineer proven AI-free debugging mastery in this library/subsystem?
  ├── YES -> [EXECUTE MODE]
  │           ├── Full agentic/AI acceleration (capture familiar-task speedup)
  │           └── Standard automated tests + peer code review
  └── NO  -> [LEARN MODE]
              ├── Tooling : Learning/Explanatory or Study Mode ON
              ├── Allowed : (1) Conceptual Inquiry [default, fast + high mastery]
              │             (2) Hybrid Code-Explanation
              │             (3) Generation-then-Comprehension (mandatory follow-up Qs)
              ├── Blocked : Blind AI Delegation | Mid-task Progressive Reliance |
              │             Iterative AI Debugging (hard stop after 2 failed AI fixes)
              ├── Errors  : 5–10 min independent hypothesis & repro before AI conceptual hint
              └── Gate    : 25-min AI-free check (Debugging + Code Reading + Conceptual)
```

## Gotchas & LLM anti-patterns

- Falling into Iterative AI Debugging (repeatedly pasting stack traces asking AI to patch code), which Anthropic observed as both the slowest (31 min) and lowest-mastery (24%) mode.
- Assuming a junior engineer learned a new library just because their AI-assisted PR passed tests and merged quickly—Anthropic's RCT showed a 17-point mastery drop even when participants knew a quiz was coming.
- Slipping into Progressive AI Reliance halfway through a multi-feature ticket once fatigue or deadline pressure builds, leaving Task 2 concepts completely unlearned.
- Conflating Anthropic's earlier 80% speedup on familiar tasks with unfamiliar-skill acquisition, where prompt-writing overhead can eat up to 30% of task time with no statistically significant speedup.
- Underestimating fully agentic coding tools (e.g., Claude Code): Footnote 01 warns that autonomous agents likely intensify skill-formation impacts beyond the sidebar assistant tested in the RCT.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run a 25-minute AI-free oversight check on the newly learned library (40% debugging broken code, 30% code reading, 20% conceptual invariants, 10% design approach) and confirm the engineer can diagnose failure modes unaided without reopening AI chat logs.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Remember that fully agentic CLIs (like Claude Code) remove even more friction than a sidebar assistant—so explicitly toggle Learning/Explanatory mode or ask the agent to critique your own debugging hypothesis instead of editing files directly whenever you are building mastery in a new domain.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-ai-assistance-coding-skills#study-and-evaluation-design
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-ai-assistance-coding-skills#mastery-gap-and-interaction-overhead
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-ai-assistance-coding-skills#ai-interaction-modes-taxonomy
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-ai-assistance-coding-skills#oversight-paradox-reconciliation-and-limits
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/anthropic-ai-assistance-coding-skills.md
- Original primary source: https://www.anthropic.com/research/AI-assistance-coding-skills
