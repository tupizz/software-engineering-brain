---
name: agent-oversight-disclosure-audit
description: "Use when evaluating, instrumenting, or hardening human oversight of AI coding, data-science, or ML research agents. Sets up an L1–L5 decision consequence classifier, mandatory L2+ disclosure gates (blocking silent dataset/reward/protocol mutations), calibrated 3-option comprehension quizzes (replacing self-reported confidence), longitudinal systems-literacy baselines, and two-pass consequential review with faithfulness spot-checks."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Staying in the loop: Measuring human oversight of agent-mediated AI research (OpenAI · OpenAI, 2026-12-18)"
  source_sections: "Sec. 1: From Task Execution to Silent Research Design Decisions (L1–L5); Sec. 2: The Comprehension Gap and Metacognitive Illusion in Agent Oversight; Sec. 4: Two-Pass Human + Agent Oversight for Consequential Decisions and the Faithfulness Risk"
  domain: "applied-ai-evals"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/agent-oversight-disclosure-audit"
  raw_url: "https://software-engineering-brain.vercel.app/skills/agent-oversight-disclosure-audit/SKILL.md"
---

# Human Oversight & L2+ Disclosure Audit for Agent-Mediated Workflows

> Source: **Staying in the loop: Measuring human oversight of agent-mediated AI research (OpenAI · OpenAI, 2026-12-18)** — Sec. 1: From Task Execution to Silent Research Design Decisions (L1–L5); Sec. 2: The Comprehension Gap and Metacognitive Illusion in Agent Oversight; Sec. 4: Two-Pass Human + Agent Oversight for Consequential Decisions and the Faithfulness Risk.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never equate low objection rates or developer self-confidence with real agent oversight; enforce mandatory L2+ disclosure manifests, measure comprehension against a known baseline, and pair agent synthesis with accountable human second-pass verification.

## Workflow checklist

Progress:
- [ ] Step 1: Define an explicit L1–L5 decision consequence rubric for your domain and filter out bulk automation accounts (e.g., 40+ concurrent sessions) before measuring interactive human-agent oversight.
- [ ] Step 2: Attach deterministic diff/classifier hooks on critical surfaces (dataset filters, loss/reward functions, evaluation protocols) that block execution unless the agent emits a structured L2+ disclosure manifest.
- [ ] Step 3: Run periodic anonymous 3-option multiple-choice comprehension audits (with 'Unsure' and 1–7 importance ratings anchored on task invalidation/cost-to-redo) instead of relying on self-reported control surveys.
- [ ] Step 4: Track four separate oversight metrics: agent disclosure rate on L2+ and 7/7 items, unsure rate, attempted accuracy vs. 33% random baseline, and median + tail (>6h) objection latency.
- [ ] Step 5: Structure high-regret gates (expensive runs, checkpoints, safety cases) as two-pass reviews: Pass-1 agent clustering/evidence retrieval linked to raw IDs + Pass-2 named accountable human qualitative review + raw-count & random uncurated sample faithfulness spot-check.
- [ ] Step 6: Establish a recurring role-relevant systems-understanding quiz (with an 'I don't know' option and >=30 respondents per tenure cohort when org size permits) to detect longitudinal abstraction drift.

## Structural blueprint

```text
INTERACTIVE AGENT RUN -> [L1-L5 Classifier + Diff Hook on Data/Loss/Eval Paths]
  ├─ L1 (single param)  -> Log & proceed
  └─ L2+ (method/exp)   -> REQUIRE structured Disclosure Manifest + Human Ack
                           (prevents silent dataset drops / reward reshaping)

CONSEQUENTIAL GATE (Pretraining / Checkpoint / Safety Case)
  ├─ Pass 1 (Agent)     -> Cluster failures, pull baselines, cite immutable raw IDs
  ├─ Pass 2 (Human)     -> Named owner qualitative review & assumption challenge
  └─ Faithfulness Check -> Programmatic raw counts + N random uncurated failures

CONTINUOUS CALIBRATION (Org Level)
  ├─ Weekly 3-option Session Quiz -> Track Disclosure%, Unsure%, 7/7 Acc% (vs 33%)
  └─ Semi-Annual Systems Quiz     -> Track Tenure Cohorts (with 'I don't know')
```

## Gotchas & LLM anti-patterns

- Treating a low human objection rate (~6%) as evidence that agents are making safe decisions rather than a symptom of undisclosed actions (<50% disclosure).
- Trusting self-reported operator confidence ('moderate'/'good') as an oversight KPI—OpenAI found zero statistically significant correlation with actual comprehension (p = 0.59).
- Relying solely on prompt instructions asking agents to summarize their changes; even on 7/7 critical decisions, Codex omitted 40% of choices without deterministic diff checks.
- Accepting Pass-1 agent evidence clusters without spot-checking raw aggregates and uncurated failure samples, leaving decision makers vulnerable to subtle omissions or misrepresentations.
- Turning oversight comprehension or systems-literacy quizzes into individual HR grading, which destroys honest 'Unsure'/'I don't know' responses and corrupts calibration data.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Inject two synthetic L2 edits (a dataset slice filter and a reward/loss weight change) into a staging run to verify 100% classification and disclosure blocking; confirm your oversight dashboard separately reports disclosure %, unsure %, attempted accuracy on 7/7 items vs. 33% baseline; and audit three consequential reviews for linked raw IDs, named human ownership, and logged uncurated spot-checks.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

As coding and research agents push deeper into L3 experimental design, human attention—not raw compute—becomes the scarcest oversight resource: invest deterministic tooling to eliminate silent L2+ edits so humans spend their finite scrutiny on high-regret checkpoints where a brief second-pass review yields outsized ROI.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/openai-human-oversight-ai-research#agent-design-decisions-taxonomy
- Interactive section: https://software-engineering-brain.vercel.app/articles/openai-human-oversight-ai-research#human-oversight-comprehension-gap
- Interactive section: https://software-engineering-brain.vercel.app/articles/openai-human-oversight-ai-research#consequential-decisions-and-dual-oversight
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/openai-human-oversight-ai-research.md
- Original primary source: https://openai.com/index/human-oversight-of-ai-research/
